import { Loader2, MailCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatAuthError, useAuth } from '../../contexts/AuthContext';

export type AuthModalMode = 'signin' | 'signup' | 'reset';

interface AuthModalProps {
  open: boolean;
  initialMode?: AuthModalMode;
  reasonMessage?: string | null;
  onClose: () => void;
  onAuthenticated?: () => void;
}

export function AuthModal({
  open,
  initialMode = 'signup',
  reasonMessage,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const {
    user,
    emailVerified,
    signInWithEmail,
    signUpWithEmail,
    resendVerificationEmail,
    refreshVerificationStatus,
    resetPassword,
    signOutUser,
  } = useAuth();

  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setError(null);
    setNotice(null);
    setSubmitting(false);
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const needsVerification = Boolean(user && !emailVerified);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!email.trim()) {
      setError('Enter your email address.');
      return;
    }

    if (mode !== 'reset' && password.length < 6) {
      setError('Enter a password with at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
        onAuthenticated?.();
      } else if (mode === 'signup') {
        await signUpWithEmail(email, password, displayName);
        setNotice(
          'Account created. We sent a verification link to your email so your resumes can sync securely.',
        );
      } else {
        await resetPassword(email);
        setNotice('If an account exists for that email, a password reset link has been sent.');
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckVerified = async () => {
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      const ok = await refreshVerificationStatus();
      if (ok) {
        onAuthenticated?.();
        onClose();
      } else {
        setNotice('Your email is not verified yet. Open the link from your inbox and try again.');
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      await resendVerificationEmail();
      setNotice('Verification email sent again. Check your inbox and spam folder.');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md border border-line bg-surface p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="auth-modal-title" className="font-display text-2xl font-normal text-ink tracking-tight">
              {needsVerification
                ? 'Verify your email'
                : mode === 'signup'
                  ? 'Save with an account'
                  : mode === 'reset'
                    ? 'Reset password'
                    : 'Sign in'}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
              {needsVerification
                ? `We sent a verification link to ${user?.email ?? 'your email'}. Your current draft stays safe in this browser until verified.`
                : reasonMessage ||
                  'Use your email to save resumes to your account and create more than one resume.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="h-8 w-8 shrink-0 flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-subtle rc-transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {needsVerification ? (
          <div className="mt-6 space-y-4">
            <div className="border border-sage-line bg-sage-soft px-4 py-3 text-sm text-ink-secondary flex items-start gap-2.5">
              <MailCheck className="h-4 w-4 text-sage shrink-0 mt-0.5" />
              <span>
                Click the verification link in your inbox, then select <strong>I have verified</strong> to enable account sync.
              </span>
            </div>

            {error ? (
              <div className="border border-status-err/30 bg-status-err-bg px-3.5 py-2.5 text-sm text-status-err">
                {error}
              </div>
            ) : null}

            {notice ? (
              <div className="border border-line bg-surface-subtle px-3.5 py-2.5 text-sm text-ink-secondary">
                {notice}
              </div>
            ) : null}

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={handleCheckVerified}
                className="h-10 w-full bg-sage text-white text-sm font-medium hover:bg-sage-hover disabled:opacity-60 rc-transition inline-flex items-center justify-center gap-2"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                <span>I have verified</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleResend}
                className="h-10 w-full border border-line-strong bg-surface text-ink text-sm font-medium hover:bg-surface-subtle disabled:opacity-60 rc-transition"
              >
                Resend verification email
              </button>
              <div className="flex items-center justify-between pt-2 text-xs text-ink-muted">
                <button type="button" onClick={onClose} className="hover:text-ink underline underline-offset-2">
                  Continue editing locally
                </button>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="hover:text-ink underline underline-offset-2"
                >
                  Sign out
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-5 flex border-b border-line text-sm">
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                  setNotice(null);
                }}
                className={`pb-2.5 pr-4 font-medium border-b-2 -mb-px rc-transition whitespace-nowrap ${
                  mode === 'signup'
                    ? 'border-sage text-ink'
                    : 'border-transparent text-ink-muted hover:text-ink'
                }`}
              >
                Create account
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError(null);
                  setNotice(null);
                }}
                className={`pb-2.5 px-4 font-medium border-b-2 -mb-px rc-transition whitespace-nowrap ${
                  mode === 'signin'
                    ? 'border-sage text-ink'
                    : 'border-transparent text-ink-muted hover:text-ink'
                }`}
              >
                Sign in
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {mode === 'signup' ? (
                <label className="block">
                  <span className="block text-xs font-medium text-ink-secondary mb-1.5">
                    Name (optional)
                  </span>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="YOUR NAME"
                    maxLength={120}
                    autoComplete="name"
                    className="h-10 w-full border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-sage focus:outline-none"
                  />
                </label>
              ) : null}

              <label className="block">
                <span className="block text-xs font-medium text-ink-secondary mb-1.5">Email</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  maxLength={254}
                  autoComplete="email"
                  className="h-10 w-full border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-sage focus:outline-none"
                />
              </label>

              {mode !== 'reset' ? (
                <label className="block">
                  <span className="block text-xs font-medium text-ink-secondary mb-1.5">
                    Password
                  </span>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signup' ? 'At least 6 characters' : 'Your password'}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    className="h-10 w-full border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-sage focus:outline-none"
                  />
                </label>
              ) : null}

              {error ? (
                <div className="border border-status-err/30 bg-status-err-bg px-3.5 py-2.5 text-sm text-status-err">
                  {error}
                </div>
              ) : null}

              {notice ? (
                <div className="border border-sage-line bg-sage-soft px-3.5 py-2.5 text-sm text-ink-secondary">
                  {notice}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={submitting}
                className="h-10 w-full bg-sage text-white text-sm font-medium hover:bg-sage-hover disabled:opacity-60 rc-transition inline-flex items-center justify-center gap-2"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                <span>
                  {mode === 'signup'
                    ? 'Create account'
                    : mode === 'reset'
                      ? 'Send reset link'
                      : 'Sign in'}
                </span>
              </button>

              {mode === 'signin' ? (
                <div className="text-right">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('reset');
                      setError(null);
                      setNotice(null);
                    }}
                    className="text-xs text-ink-muted hover:text-ink underline underline-offset-2"
                  >
                    Forgot password?
                  </button>
                </div>
              ) : null}
            </form>
          </>
        )}
      </div>
    </div>
  );
}
