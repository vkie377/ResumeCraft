import { useCallback, useEffect, useRef, useState } from 'react';
import { ConfirmDialog } from './components/ConfirmDialog';
import { LandingPage } from './components/LandingPage';
import { Toast } from './components/Toast';
import type { ToastMessage } from './components/Toast';
import { AuthModal } from './components/auth/AuthModal';
import type { AuthModalMode } from './components/auth/AuthModal';
import { MyResumesModal } from './components/auth/MyResumesModal';
import { EditorWorkspace } from './components/editor/EditorWorkspace';
import { ResumeDocument } from './components/templates/ResumeDocument';
import type { FitReport } from './components/templates/ResumeDocument';
import { useAuth } from './contexts/AuthContext';
import {
  createUserResume,
  deleteUserResume,
  deriveResumeTitle,
  ensureUserProfile,
  getUserResume,
  listUserResumes,
  renameUserResume,
  updateUserResume,
} from './lib/resumeRepository';
import type {
  AppView,
  EditorTab,
  MarginChoice,
  ResumeData,
  SavedResumeSummary,
  TemplateId,
} from './types/resume';
import {
  TEMPLATE_META,
  createEmptyResume,
  createId,
  hasResumeContent,
} from './utils/resumeDefaults';
import {
  clearStoredResume,
  loadActiveCloudResumeId,
  loadJobDescription,
  loadLastSaved,
  loadResume,
  loadTrialState,
  markFreeResumeUsed,
  saveActiveCloudResumeId,
  saveJobDescription,
  saveResume,
  saveTrialState,
} from './utils/storage';

interface ConfirmState {
  open: boolean;
  title: string;
  description: string;
  destructive: boolean;
  onConfirm: () => void;
}

const PRINT_MARGIN_MM: Record<MarginChoice, string> = {
  narrow: '10mm',
  standard: '14mm',
  wide: '18mm',
};

function formatSavedTime(iso: string | null): string | null {
  if (!iso) return null;
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return null;
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return null;
  }
}

export default function App() {
  const { authReady, user, emailVerified, signOutUser } = useAuth();

  const [resume, setResume] = useState<ResumeData>(() => loadResume());
  const [jobDescription, setJobDescription] = useState<string>(() => loadJobDescription());
  const [lastSavedIso, setLastSavedIso] = useState<string | null>(() => loadLastSaved());
  const [view, setView] = useState<AppView>('landing');
  const [editorTab, setEditorTab] = useState<EditorTab>('content');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [fitReport, setFitReport] = useState<FitReport>({
    fitTier: 'normal',
    estimatedPages: 1,
    overflowsSinglePage: false,
  });

  // Account & multi-resume cloud state
  const [savedResumes, setSavedResumes] = useState<SavedResumeSummary[]>([]);
  const [activeCloudId, setActiveCloudId] = useState<string | null>(() => loadActiveCloudResumeId());
  const [activeTitle, setActiveTitle] = useState<string>('');
  const [resumesLoading, setResumesLoading] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncStatusLabel, setSyncStatusLabel] = useState<string | null>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('signup');
  const [authReason, setAuthReason] = useState<string | null>(null);
  const [myResumesOpen, setMyResumesOpen] = useState(false);

  const [confirm, setConfirm] = useState<ConfirmState>({
    open: false,
    title: '',
    description: '',
    destructive: false,
    onConfirm: () => {},
  });

  const isFirstRender = useRef(true);
  const skipNextSave = useRef(false);
  const lastSyncedSignature = useRef<string>('');
  const loadedUidRef = useRef<string | null>(null);
  const pendingActionAfterAuth = useRef<'new_resume' | 'my_resumes' | null>(null);

  const notify = useCallback((tone: ToastMessage['tone'], text: string) => {
    setToast({ id: createId(), tone, text });
  }, []);

  // Keep @page A4 print margins identical to the preview margin setting.
  useEffect(() => {
    const margin = PRINT_MARGIN_MM[resume.design.pageMargin] ?? '14mm';
    let styleEl = document.getElementById('rc-print-page-style') as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'rc-print-page-style';
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `@media print { @page { size: A4; margin: ${margin}; } }`;
  }, [resume.design.pageMargin]);

  // Debounced autosave to localStorage (keeps active draft safe offline / during free trial)
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      const result = saveResume(resume);
      if (result.ok) {
        setLastSavedIso(result.savedAt);
        if (!user && hasResumeContent(resume)) {
          markFreeResumeUsed();
        }
      } else if (result.error) {
        notify('error', result.error);
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [resume, notify, user]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (jobDescription.trim()) {
        saveJobDescription(jobDescription);
      } else {
        try {
          window.localStorage.removeItem('resumecraft_job_description_v1');
        } catch {
          // Ignore storage access errors
        }
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [jobDescription]);

  const hydrateAccountResumes = useCallback(
    async (uid: string, email: string, displayName: string) => {
      setResumesLoading(true);
      setSyncError(null);
      try {
        const trial = loadTrialState();
        await ensureUserProfile({
          uid,
          email,
          displayName,
          freeTrialUsed: trial.usedFreeResume || hasResumeContent(resume),
        });

        let items = await listUserResumes(uid);

        // Migrate the local free-trial resume into the user's account once.
        const currentHasContent = hasResumeContent(resume);
        if (currentHasContent && trial.migratedForUid !== uid && !activeCloudId) {
          const title = deriveResumeTitle(resume);
          const created = await createUserResume(uid, title, resume);
          items = [created, ...items];
          setActiveCloudId(created.id);
          setActiveTitle(created.title);
          saveActiveCloudResumeId(created.id);
          saveTrialState({
            usedFreeResume: true,
            migratedForUid: uid,
            startedAt: trial.startedAt ?? new Date().toISOString(),
          });
          lastSyncedSignature.current = JSON.stringify({ title: created.title, resume });
          setSyncStatusLabel('Synced');
          notify('success', 'Your free-trial resume was saved to your account.');
        } else if (activeCloudId && items.some((item) => item.id === activeCloudId)) {
          const loaded = await getUserResume(uid, activeCloudId);
          if (loaded) {
            setActiveTitle(loaded.title);
            lastSyncedSignature.current = JSON.stringify({ title: loaded.title, resume });
          }
        } else if (items.length > 0 && !currentHasContent) {
          const first = items[0];
          const loaded = await getUserResume(uid, first.id);
          if (loaded) {
            skipNextSave.current = true;
            setResume(loaded.data);
            setActiveCloudId(loaded.id);
            setActiveTitle(loaded.title);
            saveActiveCloudResumeId(loaded.id);
            lastSyncedSignature.current = JSON.stringify({ title: loaded.title, resume: loaded.data });
          }
        }

        setSavedResumes(items);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to load account resumes.';
        setSyncError(msg);
        notify('error', 'Could not sync saved resumes right now.');
      } finally {
        setResumesLoading(false);
      }
    },
    [activeCloudId, notify, resume],
  );

  // Sync user profile and saved resumes when a verified user signs in.
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      loadedUidRef.current = null;
      setSavedResumes([]);
      setSyncStatusLabel(null);
      setSyncError(null);
      return;
    }
    if (!emailVerified) {
      setSyncStatusLabel('Verify email to sync');
      return;
    }
    if (loadedUidRef.current === user.uid) return;
    loadedUidRef.current = user.uid;

    void hydrateAccountResumes(user.uid, user.email ?? '', user.displayName ?? '').then(() => {
      if (pendingActionAfterAuth.current === 'my_resumes') {
        setMyResumesOpen(true);
      }
      pendingActionAfterAuth.current = null;
    });
  }, [authReady, user, emailVerified, hydrateAccountResumes]);

  // Debounced cloud sync (>= 1.2s, skipping no-op writes)
  useEffect(() => {
    if (!authReady || !user || !emailVerified || !activeCloudId) return;
    if (loadedUidRef.current !== user.uid) return;

    const title = activeTitle.trim() || deriveResumeTitle(resume);
    const sig = JSON.stringify({ title, resume });
    if (sig === lastSyncedSignature.current) return;

    const timer = window.setTimeout(() => {
      setSyncStatusLabel('Saving…');
      void updateUserResume(user.uid, activeCloudId, title, resume)
        .then(() => {
          lastSyncedSignature.current = sig;
          setSyncStatusLabel('Synced');
          setSavedResumes((prev) =>
            prev
              .map((item) =>
                item.id === activeCloudId
                  ? { ...item, title, updatedAtMs: Date.now(), template: resume.design.template }
                  : item,
              )
              .sort((a, b) => b.updatedAtMs - a.updatedAtMs),
          );
        })
        .catch(() => {
          setSyncStatusLabel('Sync paused');
        });
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [authReady, user, emailVerified, activeCloudId, activeTitle, resume]);

  const openConfirm = useCallback(
    (title: string, description: string, action: () => void, destructive = false) => {
      setConfirm({
        open: true,
        title,
        description,
        destructive,
        onConfirm: () => {
          setConfirm((prev) => ({ ...prev, open: false }));
          action();
        },
      });
    },
    [],
  );

  const openAuthPrompt = useCallback((mode: AuthModalMode, reason: string | null) => {
    setAuthModalMode(mode);
    setAuthReason(reason);
    setAuthModalOpen(true);
  }, []);

  const handleOpenAccount = useCallback(() => {
    if (user) {
      if (!emailVerified) {
        openAuthPrompt(
          'signin',
          'Verify your email to save resumes to your account and unlock multiple resumes.',
        );
        return;
      }
      setMyResumesOpen(true);
    } else {
      pendingActionAfterAuth.current = 'my_resumes';
      openAuthPrompt(
        'signin',
        'Sign in or create an account with your email to access saved resumes and create more than one.',
      );
    }
  }, [user, emailVerified, openAuthPrompt]);

  const handleCreateResume = (template?: TemplateId) => {
    const trial = loadTrialState();
    const alreadyHasFreeResume = trial.usedFreeResume || hasResumeContent(resume);

    // After the 1 free resume trial, creating another resume requires verified email login.
    if (!user && alreadyHasFreeResume && !template) {
      pendingActionAfterAuth.current = 'my_resumes';
      openAuthPrompt(
        'signup',
        'Your free trial includes 1 resume. Create an account or sign in with your email to save it and start another resume.',
      );
      return;
    }

    if (template) {
      const meta = TEMPLATE_META.find((t) => t.id === template);
      setResume((prev) => ({
        ...prev,
        design: {
          ...prev.design,
          template,
          fontFamily: meta?.recommendedFont ?? prev.design.fontFamily,
        },
      }));
    }

    setEditorTab('content');
    setView('editor');
    window.scrollTo({ top: 0 });
  };

  const handleCreateNewCloudResume = async () => {
    if (!user || !emailVerified) {
      openAuthPrompt(
        'signup',
        'Verify your email to create and save additional resumes to your account.',
      );
      return;
    }
    const blank = createEmptyResume();
    try {
      const created = await createUserResume(user.uid, 'Untitled Resume', blank);
      setSavedResumes((prev) => [created, ...prev]);
      setResume(blank);
      setActiveCloudId(created.id);
      setActiveTitle(created.title);
      saveActiveCloudResumeId(created.id);
      lastSyncedSignature.current = JSON.stringify({ title: created.title, resume: blank });
      setMyResumesOpen(false);
      setEditorTab('content');
      setView('editor');
      notify('success', 'Created a new blank resume.');
    } catch {
      notify('error', 'Could not create a new resume right now.');
    }
  };

  const handleSelectCloudResume = async (id: string) => {
    if (!user) return;
    try {
      const loaded = await getUserResume(user.uid, id);
      if (!loaded) {
        notify('error', 'That resume could not be found.');
        return;
      }
      skipNextSave.current = true;
      setResume(loaded.data);
      saveResume(loaded.data);
      setActiveCloudId(loaded.id);
      setActiveTitle(loaded.title);
      saveActiveCloudResumeId(loaded.id);
      lastSyncedSignature.current = JSON.stringify({ title: loaded.title, resume: loaded.data });
      setMyResumesOpen(false);
      setEditorTab('content');
      setView('editor');
    } catch {
      notify('error', 'Could not load that resume.');
    }
  };

  const handleRenameCloudResume = async (id: string, nextTitle: string) => {
    if (!user) return;
    try {
      const saved = await renameUserResume(user.uid, id, nextTitle);
      setSavedResumes((prev) =>
        prev.map((item) => (item.id === id ? { ...item, title: saved, updatedAtMs: Date.now() } : item)),
      );
      if (id === activeCloudId) {
        setActiveTitle(saved);
        lastSyncedSignature.current = JSON.stringify({ title: saved, resume });
      }
      notify('success', 'Resume renamed.');
    } catch {
      notify('error', 'Could not rename resume.');
    }
  };

  const handleDuplicateCloudResume = async (id: string) => {
    if (!user) return;
    try {
      const loaded = await getUserResume(user.uid, id);
      if (!loaded) return;
      const copyTitle = `${loaded.title} (Copy)`.slice(0, 160);
      const created = await createUserResume(user.uid, copyTitle, loaded.data);
      setSavedResumes((prev) => [created, ...prev]);
      notify('success', 'Resume duplicated.');
    } catch {
      notify('error', 'Could not duplicate resume.');
    }
  };

  const handleDeleteCloudResume = (id: string) => {
    if (!user) return;
    openConfirm(
      'Delete this saved resume?',
      'This permanently removes the resume from your account.',
      () => {
        void deleteUserResume(user.uid, id)
          .then(() => {
            setSavedResumes((prev) => prev.filter((item) => item.id !== id));
            if (activeCloudId === id) {
              setActiveCloudId(null);
              setActiveTitle('');
              saveActiveCloudResumeId(null);
              setResume(createEmptyResume());
            }
            notify('info', 'Saved resume deleted.');
          })
          .catch(() => {
            notify('error', 'Could not delete resume.');
          });
      },
      true,
    );
  };

  const handleSignOut = () => {
    void signOutUser().then(() => {
      setMyResumesOpen(false);
      setActiveCloudId(null);
      setActiveTitle('');
      saveActiveCloudResumeId(null);
      notify('info', 'Signed out.');
    });
  };

  const handleImportResume = () => {
    setEditorTab('import');
    setView('editor');
    window.scrollTo({ top: 0 });
  };

  const handleContinueDraft = () => {
    setEditorTab('content');
    setView('editor');
    window.scrollTo({ top: 0 });
  };

  const handleClearAll = () => {
    openConfirm(
      'Clear current resume draft?',
      'This clears the resume fields and saved job description in this browser. Export or sign in first if you want to keep a copy.',
      () => {
        skipNextSave.current = true;
        clearStoredResume();
        setResume(createEmptyResume());
        setJobDescription('');
        setLastSavedIso(null);
        notify('info', 'Resume draft cleared.');
      },
      true,
    );
  };

  const handleFitReport = useCallback((report: FitReport) => {
    setFitReport((prev) =>
      prev.fitTier === report.fitTier &&
      prev.estimatedPages === report.estimatedPages &&
      prev.overflowsSinglePage === report.overflowsSinglePage
        ? prev
        : report,
    );
  }, []);

  const savedDraft = hasResumeContent(resume);

  return (
    <>
      <div id="app-shell-root">
        {view === 'landing' ? (
          <LandingPage
            hasSavedDraft={savedDraft}
            isSignedIn={Boolean(user)}
            onOpenAccount={handleOpenAccount}
            onCreateResume={handleCreateResume}
            onImportResume={handleImportResume}
            onContinueDraft={handleContinueDraft}
          />
        ) : (
          <EditorWorkspace
            resume={resume}
            jobDescription={jobDescription}
            activeTab={editorTab}
            lastSavedLabel={formatSavedTime(lastSavedIso)}
            fitReport={fitReport}
            onFitReport={handleFitReport}
            isSignedIn={Boolean(user)}
            emailVerified={emailVerified}
            syncStatusLabel={syncStatusLabel}
            onOpenAccount={handleOpenAccount}
            onChangeTab={setEditorTab}
            onUpdateResume={(updater) => setResume(updater)}
            onChangeJobDescription={setJobDescription}
            onGoHome={() => {
              setView('landing');
              window.scrollTo({ top: 0 });
            }}
            onClearAll={handleClearAll}
            onConfirm={openConfirm}
            onNotify={notify}
          />
        )}

        <AuthModal
          open={authModalOpen}
          initialMode={authModalMode}
          reasonMessage={authReason}
          onClose={() => setAuthModalOpen(false)}
          onAuthenticated={() => {
            setAuthModalOpen(false);
          }}
        />

        <MyResumesModal
          open={myResumesOpen}
          userEmail={user?.email ?? ''}
          emailVerified={emailVerified}
          resumes={savedResumes}
          activeResumeId={activeCloudId}
          loading={resumesLoading}
          syncError={syncError}
          onClose={() => setMyResumesOpen(false)}
          onVerifyClick={() => {
            setMyResumesOpen(false);
            openAuthPrompt('signin', 'Verify your email to save resumes to your account.');
          }}
          onSelect={(id) => void handleSelectCloudResume(id)}
          onCreateNew={() => void handleCreateNewCloudResume()}
          onRename={handleRenameCloudResume}
          onDuplicate={handleDuplicateCloudResume}
          onDelete={handleDeleteCloudResume}
          onSignOut={handleSignOut}
        />

        <ConfirmDialog
          open={confirm.open}
          title={confirm.title}
          description={confirm.description}
          confirmLabel={confirm.destructive ? 'Remove' : 'Confirm'}
          destructive={confirm.destructive}
          onConfirm={confirm.onConfirm}
          onCancel={() => setConfirm((prev) => ({ ...prev, open: false }))}
        />

        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </div>

      {/* Dedicated print-only target free of editor controls and navigation */}
      <div id="print-resume-root" aria-hidden="true">
        <ResumeDocument resume={resume} isPrint forcedFitTier={fitReport.fitTier} />
      </div>
    </>
  );
}
