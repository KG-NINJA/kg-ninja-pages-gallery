# KG-NINJA Pages Gallery

A static GitHub Pages gallery that arranges 128 screenshots captured from the recorded walkthrough videos of KG-NINJA's GitHub Pages sites. Each card links to the live Pages deployment and its source repository. Two additional Pages entries that returned 404 during recording are included as unavailable entries.

## Local preview

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

## Contents

- `index.html`, `styles.css`, `app.js` — the static gallery
- `data.js` — site metadata and concise Japanese/English descriptions in recording order
- `assets/screenshots/` — optimized WebP screenshots extracted from the recordings
- `assets/previews/` — short muted MP4 loops played while hovering or focusing a card thumbnail

## Deployment

This repository is designed to be served directly from the repository root by GitHub Pages. No build step is required.
