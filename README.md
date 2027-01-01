# Aalamara Selvan Marunthagam

A future-inspired, responsive HTML/CSS/JavaScript front-end for a global living-world health and care knowledge platform.

## Current status
- Responsive futuristic interface with animated visual identity and interactive domain selection.
- Separate contexts for human, animal, plant and microorganism enquiries.
- Photo, video and audio file selection, drag-and-drop, previews and removal (client-side only; max 8 files and 40 MB total).
- Reduced external render-blocking requests and lighter mobile rendering; reduced-motion support and keyboard focus visibility.
- Preview object URLs are released when files are removed or the page is left.
- Tamil browser speech recognition where supported.
- Tamil-first assistant interface and safety messaging.
- Front-end placeholder until a secure AI backend is connected.

## Important
This is currently a front-end prototype. It does **not** diagnose, analyse media with AI, prescribe medicines, or upload files. Live analysis requires a secure backend, multimodal model integration, vetted retrieval sources, privacy controls, and safety review before real-world use.

## Run
Open `index.html` in a modern browser, or enable GitHub Pages for the repository root on the `main` branch.

## Planned backend requirements
1. Secure upload handling and explicit consent.
2. Human/animal/plant/microbiology routing.
3. Evidence-based retrieval with citations and source dates.
4. Tamil response generation and optional text-to-speech.
5. Emergency escalation and professional referral.
6. No autonomous diagnosis or medication dosing.

 
## OpenRouter backend setup
- Backend source: `backend/`; deploy with the included `render.yaml` Blueprint.
- Set `OPENROUTER_API_KEY` as a secret in Render. Never place it in frontend files or GitHub.
- Optional: change `OPENROUTER_MODEL` in Render to a model available on your OpenRouter account.
- After deployment, copy the Render service URL into `window.AALAMARA_API_BASE` in `assets/js/config.js` and commit the change.
- Current API starter supports Tamil text chat and single-image analysis. Audio/video analysis, book ingestion, trusted-source retrieval, authentication, persistent chat history, and production-grade privacy controls are not implemented yet.
- AI output is educational only and must not be treated as diagnosis or prescription.
