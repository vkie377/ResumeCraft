# ResumeCraft

ResumeCraft is a responsive, editorial resume builder designed for students, early-career applicants, and experienced professionals. Build a resume step by step or import an existing PDF, DOCX, or pasted draft, refine it with optional Gemini-assisted writing suggestions, run transparent ATS and job-description checks, customize one of four templates, and export a clean PDF.

## Features

- **Two starting paths**: Guided step-by-step creation from a blank slate, or import via pasted text, PDF (PDF.js), or DOCX (Mammoth.js) with a full review step before applying.
- **Complete, flexible sections**: Personal details, summary, experience, education, projects, categorized skills, plus eight optional sections (certifications, awards, publications, volunteering, extracurriculars, languages, relevant coursework, and references). Every section can be added, edited, deleted, toggled, and reordered.
- **Design Studio**: Four live templates — **Classic ATS**, **Modern**, **Minimal**, and **Technical** — with font pairing, font size, accent color, page margins, line spacing, and section ordering controls.
- **AI Resume Assistant**: Powered by the Gemini API (`gemini-4-hydrogen`) through server-side Express routes (`store: false`). Helps structure pasted notes, polish summaries, rewrite bullets, suggest grounded skills and missing sections, and adapt wording to a job description. Every suggestion shows the original beside the revision and requires explicit approval.
- **ATS Resume Checker**: Deterministic client-side checks covering contact details, section completeness, bullet phrasing, layout/parsing, date consistency, readability, and keyword relevance.
- **Job Description Matcher**: Compares your resume against a pasted job description to highlight matching keywords, weakly represented terms, missing terms, and relevant roles — with an optional AI comparison pass.
- **Export & persistence**: Browser print-to-PDF formatted for **A4** (`210mm × 297mm`) with matching print margins (`10mm` / `14mm` / `18mm`), default 1-page readable auto-fit with a 2-page option, one-click plain-text copy, local browser saving for your first free resume, and Firebase Auth + Firestore for account-linked saved resumes.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide icons
- **Document extraction**: `pdfjs-dist` (PDF) and `mammoth` (DOCX), running strictly in the browser
- **Backend**: Express + Zod (`server.ts`) wrapping `@google/genai` (Interactions API)
- **Storage & Auth**: Browser `localStorage` (1 free resume) + Firebase Auth (Email/Password) and Firestore (account resumes)

## Getting Started

Requires Node.js 22.12 or newer. The commands below work on Windows, macOS and Linux.

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env` and add your server-side Gemini API key if you want to enable AI features:

   ```bash
   cp .env.example .env      # Windows Command Prompt: copy .env.example .env
   ```

   - `GEMINI_API_KEY` — Required on the server for `/api/ai/*` endpoints. Never expose this in client-side code or prefix it with `VITE_`.
   - `APP_URL` — Optional public URL of the deployment (logged at startup).
   - `PORT` — Optional port (defaults to `3000`).
   - `CORS_ORIGIN` — Optional comma-separated list of allowed origins when deploying the frontend on a separate domain.
   - `VITE_API_BASE_URL` — Optional backend URL for standalone static frontend builds.
   - `VITE_BASE_PATH` — Optional base path for subpath hosting (for example, `/resumecraft/`).

3. **Run in development**

   ```bash
   npm run dev
   ```

   Opens Express + Vite middleware at `http://localhost:3000`.

4. **Build and run in production**

   ```bash
   npm run build
   npm start
   ```

## Deploy on Render

1. Push the project to GitHub. `.gitignore` already excludes `.env`, `node_modules` and `dist`.
2. In Render, choose **New → Blueprint** and select the repository (`render.yaml` is used automatically). Or choose **New → Web Service** and set:

   | Setting | Value |
   | --- | --- |
   | Runtime | Node |
   | Build command | `npm install && npm run build` |
   | Start command | `npm start` |
   | Health check path | `/api/health` |

3. Add the environment variables:

   | Variable | Value |
   | --- | --- |
   | `GEMINI_API_KEY` | Your Gemini key (secret) |
   | `NODE_ENV` | `production` |
   | `APP_URL` | Optional; your public URL. Falls back to Render's own URL |

   Do not set `PORT`; Render assigns it. Leave `CORS_ORIGIN`, `VITE_API_BASE_URL` and `VITE_BASE_PATH` unset for this single-service setup.

4. Configure Firebase (project `able-amulet-33zd3`):
   - **Authentication → Sign-in method:** enable Email/Password.
   - **Authentication → Settings → Authorized domains:** add your `*.onrender.com` domain and any custom domain.
   - **Google Cloud → APIs & Services → Credentials:** if the browser API key has website restrictions, add the same domains.
   - **Firestore rules:** publish them to the named database listed in `firebase.json`:

     ```bash
     npx firebase-tools login
     npx firebase-tools deploy --only firestore:rules --project able-amulet-33zd3
     ```

5. Verify the live site: open `/api/health` (expect `"ok": true` and `"aiAvailable": true`), sign up, click the verification email, save a resume, reload, run one AI suggestion and export a PDF.

`firebase-applet-config.json` holds the Firebase **web** configuration. It is sent to every browser by design and is not a secret; access is protected by Authentication and `firestore.rules`. The Gemini key is the secret, and it stays on the server.

## Hosting the frontend separately (optional)

Deploy the backend as above with `CORS_ORIGIN` set to the frontend's origin, then build the frontend with `VITE_API_BASE_URL=https://your-backend.example.com` (and `VITE_BASE_PATH=/<repo-name>/` for GitHub Pages) and publish `dist/`.

## Privacy & Limitations

- **No unnecessary server storage**: Uploaded PDF and DOCX files are parsed directly inside your browser and are never written to server storage. AI requests send only the relevant text snippet to `/api/ai/*` with `store: false`.
- **Scanned PDFs**: Optical character recognition (OCR) is not included. If a PDF is image-based, ResumeCraft alerts you so you can paste the text or upload a text-based PDF/DOCX.
- **Legacy `.doc` files**: Only `.docx` and `.pdf` are supported for upload.
- **ATS scores are estimates**: Automated screening systems vary by employer; scores highlight common formatting and content signals and do not guarantee passing a recruiter screen.
- **AI quotas and accuracy**: AI features depend on available Gemini API quota. The assistant is instructed never to invent qualifications, history, or metrics; always verify suggestions before approving.
