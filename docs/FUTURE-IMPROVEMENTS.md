# Suggested future improvements

Roughly in order of value to field operations:

1. **Encrypted at-rest storage on device.** IndexedDB is origin-sandboxed but not encrypted; wrap stored forms with WebCrypto (AES-GCM keyed from the staff PIN) so a lost device leaks nothing readable.
2. **Background Sync API.** Register a `sync` event so queued forms send even when the tab is closed (currently sync happens when the app is open). Supported on Android Chrome; falls back gracefully elsewhere.
3. **Verbal-consent mode.** Record a short audio clip of spoken consent for participants who cannot read or sign, attached to the PDF as an addendum note + secure link.
4. **Per-assignment consent presets.** Let admin toggle which of the 10 consent items apply per assignment PIN (e.g. a radio project needs no photo consent), so field staff see only what matters.
5. **QR handoff.** Show the assignment PIN as a QR code in admin; field staff scan instead of typing.
6. **Withdrawal register.** A small admin table recording consent withdrawals against submission IDs, so revoked material is traceable in the archive.
7. **More languages.** The i18n dictionary is flat and additive — Somali, Arabic (needs an RTL pass + embedded font in the PDF), Amharic, and Luo are natural next steps for the region.
8. **CSV export.** Admin-side export of submission metadata for grant reporting (no personal images, just the register).
9. **Cloud storage integration.** Optionally push signed PDFs to Google Drive/S3 in addition to email, giving an automatic off-site archive.
10. **Automated tests in CI.** The Playwright flows used during development (fill → sign → offline submit → resync; PIN lock; admin PIN/client-form lifecycle) can be committed as a regression suite once the repo gets CI.
11. **DocuSign/eSign bridge.** For client organizations that require their own e-signature chain of custody, forward the appended-signature PDFs into their envelope workflow.
