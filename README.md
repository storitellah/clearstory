# Narretrieve Consent

A field-ready, offline-first consent form app for **Narretrieve** (narretrieve.com) — built for collecting signed multimedia consent (photography, video, audio, interviews, documentary storytelling) during field assignments.

**STORIES FOR A BETTER WORLD**

## What it does

- **Single-page, mobile-first PWA** — works on phones, tablets, and laptops; installable to the home screen; fully offline after first load.
- **Consent form in English, Kiswahili, and Français** — all labels, consent statements, and the legal text switch language, and the generated PDF follows the selected language.
- **Digital signature pad** — finger, stylus, or mouse, with Clear/Undo. Optional staff signature.
- **Bio photo** — live camera capture (front/back) or upload, compressed on-device for small PDFs, with clear camera-permission error messages.
- **One-page branded PDF** — Narretrieve wordmark, coral/ink/paper palette, participant details, consent grid, legal text, bio photo, signature, and signing timestamp. Generated entirely on-device (works offline).
- **Offline queue + auto email** — submissions are saved in IndexedDB and automatically emailed to **hello@narretrieve.com** (via Resend, with SendGrid fallback) when internet returns. Nothing is lost if the browser closes or the phone goes offline; every form shows a clear status: *Draft → Waiting for internet → Synced*.
- **Share & export** — Web Share API (AirDrop on Apple devices, Nearby/Quick Share + Bluetooth targets on Android) with a local PDF download fallback everywhere else.
- **Staff PIN lock** — optional 4-digit PIN that locks the app on shared devices (set from the ⋮ menu; re-locks after 5 minutes idle).
- **Admin dashboard** (`/admin.html`, password-protected):
  - **Submissions archive** — every received form with email status, PDF download, resend, and delete.
  - **Assignment PIN codes** — generate short codes tied to a project (name, location, client, expiry). Field staff enter the code to prefill the assignment; codes are cached on-device for offline reuse.
  - **Client consent forms** — upload a client's own consent PDF and attach it to an assignment PIN. Field staff then gather signatures on the client's form: the app appends a branded signature page (participant details, consents, photo, signature, timestamp) to the client's PDF.

## File structure

```
├── backend/
│   ├── server.js          Express server: static hosting + JSON API
│   ├── email.js           Resend (primary) / SendGrid (fallback) delivery
│   ├── store.js           File-backed store (submissions, PINs, client forms)
│   ├── .env.example       Environment template — copy to .env
│   └── data/              Runtime data (gitignored; needs a persistent disk)
├── frontend/
│   ├── index.html         Field consent form (the PWA)
│   ├── admin.html         Staff/admin dashboard
│   ├── css/app.css        Narretrieve brand styling
│   ├── js/
│   │   ├── app.js         Form controller, autosave, submit, share/export
│   │   ├── i18n.js        EN / SW / FR dictionaries
│   │   ├── db.js          IndexedDB (forms, cached assignments, client PDFs)
│   │   ├── pdf.js         PDF generation (standard + client-form addendum)
│   │   ├── signature.js   Canvas signature pad
│   │   ├── camera.js      Camera capture + image compression
│   │   ├── sync.js        Offline submission queue + auto-sync
│   │   ├── pin.js         Staff PIN lock (hashed, on-device)
│   │   └── admin.js       Admin dashboard logic
│   ├── vendor/pdf-lib.min.js   Vendored so PDF generation works offline
│   ├── sw.js              Service worker (offline app shell)
│   ├── manifest.webmanifest
│   └── icons/
├── scripts/gen-icons.js   Regenerates the PWA icons (no dependencies)
└── docs/                  Privacy notice, legal text, PDF layout, roadmap
```

### Why plain HTML/CSS/JS (and not React/Next.js)?

This is deliberate, and it *is* the production version. For an offline-first field tool, a no-build vanilla PWA is the stronger choice: a tiny payload that first-loads fast on rural connections, zero build/dependency chain to maintain, and a service worker that caches a handful of static files completely. A React/Next port would add build tooling and hydration weight without adding capability here — every requirement (offline, IndexedDB, PDF, camera, signatures, share) is browser-API work that is identical in any framework. If the app later grows real UI complexity (multi-step routing, shared state across many views), `frontend/js/` modules are cleanly separated and straightforward to port.

## Setup (local)

Requirements: Node 18+.

```bash
npm install
cp backend/.env.example backend/.env   # then fill in values (see below)
npm start                              # → http://localhost:3000
```

- Field app: `http://localhost:3000/`
- Admin: `http://localhost:3000/admin.html`

## Environment variables (`backend/.env`)

| Variable | Required | Purpose |
|---|---|---|
| `RESEND_API_KEY` | one of the two | Resend API key (primary email provider) — create at resend.com/api-keys |
| `SENDGRID_API_KEY` | one of the two | SendGrid key (fallback provider) |
| `SUBMISSION_EMAIL` | no (default `hello@narretrieve.com`) | Where consent PDFs are delivered |
| `SENDER_EMAIL` | yes | The From: address. **Verify `narretrieve.com` at resend.com/domains** (or SendGrid sender auth), then set `SENDER_EMAIL=hello@narretrieve.com` for a branded From:. Until verified, Resend only allows `onboarding@resend.dev`. |
| `SENDER_NAME` | no | From: display name (default "Narretrieve Consent") |
| `ADMIN_PASSWORD` | yes (for admin) | Password for the admin dashboard |
| `ADMIN_TOKEN_SECRET` | no | Explicit secret for admin session tokens (derived from password if unset) |
| `PORT` | no (default 3000) | Server port |
| `DATA_DIR` | no (default `backend/data`) | Storage directory — point at a persistent disk in production |

API keys live only in `backend/.env` on the server. Nothing secret ships to the frontend.

## Deployment

The app is a single Node service (static frontend + API), deployable to any standard Node host.

**Render / Railway / Fly.io / a VPS (recommended):**
1. Push this repo; set the start command to `npm start`.
2. Add the environment variables above (don't upload `.env` — use the host's env settings).
3. Attach a persistent disk and set `DATA_DIR` to it (submissions, PINs, and uploaded client forms are stored there).
4. Ensure the site is served over **HTTPS** (all these hosts do this by default). HTTPS is required for the service worker, camera, and Web Share.

**Netlify / Vercel:** both can host the `frontend/` folder as static files, but the backend needs a persistent Node process (or a rewrite of `backend/` into serverless functions plus a datastore). The simplest production setup is the single Node service above; if you prefer Netlify/Vercel for the frontend, deploy `frontend/` there and the backend elsewhere, then route `/api/*` to the backend with a redirect/proxy rule.

### Roll-out to field staff

Send the deployed URL to the team with this one-liner:

> *Open in browser → tap Install (or Share → Add to Home Screen) → set a 4-digit staff PIN from the ⋮ menu.*

After the first load, everything except email sending, assignment-code lookup, and the admin dashboard works with no internet at all.

## Admin workflow

1. Log in at `/admin.html` with `ADMIN_PASSWORD`.
2. *(Optional)* **Client forms** tab → upload a client's own consent form PDF.
3. **Assignment PINs** tab → generate a code for the project (attach the client form if the client's paperwork must be used). Share the code with field staff.
4. Field staff enter the code in the app → project details prefill; if a client form is attached, the participant signs against it and the app appends a signature page to the client's PDF.
5. **Submissions** tab → every received form, its email status, PDF download, resend, and delete (with confirmation). Delete once archived — don't keep personal data longer than necessary.

## Testing steps

**Offline mode**
1. Load the app once online, then enable airplane mode (or DevTools → Network → Offline).
2. Reload — the app must load fully from the service worker; the navy offline banner appears.
3. Fill and submit a form — status shows *Submitted — waiting for internet*.
4. Close and reopen the browser — the form is still in **⋮ → Saved forms**.
5. Go back online — within ~60 s (or immediately on the `online` event) the status flips to *Synced — emailed to Narretrieve*.

**PDF generation**
1. Fill a form (with photo + signature), submit, then **Saved forms → Download PDF**.
2. Verify: one page, wordmark + coral rule, project/participant details, bio photo, ticked consent grid, legal text, signature image, signing date & time, footer with company info.
3. Repeat with an assignment code that has a client form attached — output must be the client's PDF plus a final branded signature page, with page numbers.

**Camera capture**
1. Tap *Take photo* → grant permission → capture; the compressed preview appears and lands in the PDF.
2. Deny camera permission → a clear message appears pointing to *Upload photo*.
3. Test *Upload photo* with a large image (>5 MB) — it is compressed to ≤640 px JPEG.

**Signature capture**
1. Draw with finger (phone), stylus, and mouse; verify Clear and Undo.
2. Submit without a signature → validation error; the signature must appear in the PDF with the timestamp.

**Email sending**
1. Set `RESEND_API_KEY` (or `SENDGRID_API_KEY`) and `SENDER_EMAIL`; restart.
2. Submit a form online → check hello@narretrieve.com for subject `Narretrieve Consent Form - [Participant] - [Project] - [Date]` with the PDF attached and metadata in the body.
3. Stop the provider (remove the key) and submit → the admin Submissions tab shows *email failed* with a **Resend email** button; restore the key and resend.

**Staff PIN**
1. ⋮ menu → *Set staff PIN* → set a 4-digit PIN.
2. Reload — the lock screen appears; a wrong PIN is rejected; the right PIN unlocks. The app also re-locks after 5 minutes idle.

## Security & privacy

- HTTPS-only in production (required by the browser APIs anyway).
- API keys and the admin password live only in server-side env vars.
- All inputs are sanitized server-side (control characters stripped, lengths capped, PDF header validated); no data travels in URLs.
- Photos and signatures never leave the device until the form is submitted.
- Admin sessions are signed, expiring tokens; login is rate-limited.
- Local forms can be deleted after sync — always behind a confirmation dialog. The staff PIN protects casual access on shared devices (it is an on-device deterrent, not encryption).
- See `docs/PRIVACY-NOTICE.md` for the participant-facing notice and `docs/CONSENT-LEGAL-TEXT.md` for the legal text in all three languages.

## Docs

- `docs/PRIVACY-NOTICE.md` — participant privacy notice (EN/SW/FR)
- `docs/CONSENT-LEGAL-TEXT.md` — consent form legal text (EN/SW/FR)
- `docs/PDF-LAYOUT.md` — annotated layout of the generated PDF
- `docs/FUTURE-IMPROVEMENTS.md` — suggested roadmap
