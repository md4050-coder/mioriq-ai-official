MIORIQ AI Website 7.5.0

Cloudflare Pages Direct Upload:
1. Extract this ZIP on a computer or upload using a platform that accepts ZIP deployment bundles.
2. Upload the CONTENTS of this folder as the Pages assets directory.
3. The entry page is index.html.

Added: animated welcome dashboard, responsive sidebar, outside-tap menu closing, Escape/Back overlay handling, per-chat AI context, copy/share controls and browser text-to-speech for AI replies.

Notes: Image generation and Live Talk are not connected in this web build. PDF text extraction is not implemented. Browser speech features depend on device/browser support. Existing appToken remains client-visible in config.js; for production security, move authentication to a server-side Worker and rotate any exposed token.


Version 7.5.1:
- Live Talk uses browser SpeechRecognition + SpeechSynthesis. Requires supported browser and microphone permission. Android Chrome support varies by device.
- PDF reading uses PDF.js from cdnjs and extracts selectable text from PDFs up to 8 MB and 40 pages. Scanned/image-only PDFs require OCR and are not supported.
- Internet is required to load PDF.js.
