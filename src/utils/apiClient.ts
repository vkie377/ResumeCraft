import type {
  AiAnalyzeResult,
  AiBulletResult,
  AiMatchResult,
  AiSummaryResult,
} from '../types/resume';

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      'Unable to reach the server. Check your connection or confirm the backend is running.',
      0,
      'NETWORK_ERROR',
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const rec = payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : {};
    const message =
      typeof rec.error === 'string' && rec.error.trim()
        ? rec.error
        : `Request failed with status ${response.status}.`;
    const code = typeof rec.code === 'string' ? rec.code : undefined;
    throw new ApiError(message, response.status, code);
  }

  return payload as T;
}

export async function checkServerHealth(): Promise<{ ok: boolean; aiAvailable: boolean }> {
  try {
    const res = await fetch(`${API_BASE}/api/health`);
    if (!res.ok) return { ok: false, aiAvailable: false };
    const data = (await res.json()) as { ok?: boolean; aiAvailable?: boolean };
    return { ok: Boolean(data.ok), aiAvailable: Boolean(data.aiAvailable) };
  } catch {
    return { ok: false, aiAvailable: false };
  }
}

export async function parseResumeWithAi(rawText: string): Promise<Record<string, unknown>> {
  const data = await postJson<{ parsed: Record<string, unknown> }>('/api/ai/parse-resume', {
    rawText,
  });
  return data.parsed;
}

export async function improveSummaryWithAi(params: {
  summary: string;
  title: string;
  resumeContext: string;
  jobDescription?: string;
  mode: 'improve' | 'concise' | 'draft' | 'tailor';
}): Promise<AiSummaryResult> {
  return postJson<AiSummaryResult>('/api/ai/improve-summary', params);
}

export async function rewriteBulletWithAi(params: {
  bullet: string;
  roleContext: string;
  action: 'strengthen' | 'concise' | 'grammar' | 'verbs' | 'tailor';
  jobDescription?: string;
}): Promise<AiBulletResult> {
  return postJson<AiBulletResult>('/api/ai/rewrite-bullet', params);
}

export async function analyzeResumeWithAi(params: {
  resumeText: string;
  enabledSections: string[];
}): Promise<AiAnalyzeResult> {
  return postJson<AiAnalyzeResult>('/api/ai/analyze-resume', params);
}

export async function matchJobWithAi(params: {
  resumeText: string;
  jobDescription: string;
}): Promise<AiMatchResult> {
  return postJson<AiMatchResult>('/api/ai/match-job', params);
}
