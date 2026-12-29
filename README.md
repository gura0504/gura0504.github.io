# KELVIN.OS (`gura0504.github.io`)

Interactive **Midnight Pixel OS × Japanese Indie Zine** portfolio and project launchpad for **Kelvin Wong (`gura0504`)**, built with **Astro + React 19 Islands + TypeScript + Modern CSS** and deployed automatically to **GitHub Pages**.

## Highlights

- **Project Hub Entry Point**: Root landing page linking directly to live sub-projects (`japan-bridge-coach`, `daily-news-bot`) via Astro Content Collections (`src/content/projects/*.json`).
- **Midnight Pixel OS ↔ Zine Paper Themes**: Toggle between deep nocturnal pixel-art dark mode and warm archival zine paper mode, plus an optional retro CRT phosphor scanlines mode.
- **Draggable Retro-OS Hero Desktop**: Full-bleed animated pixel desk canvas with an obsidian left command rail, live HKT clock, rotating pixel play disc, and draggable/dismissible project windows.
- **Interactive Replacement for Legacy Chatbot (`MARU-OS`)**:
  - Pettable corner pixel cat companion modeled after Maru (American Shorthair) with stepped RPG speech bubble
  - Draggable `KELVIN.OS` interactive terminal (`⌘K` / `Ctrl+K`) with real commands (`ls`, `open bridge`, `open news`, `neofetch`, `exp`, `skills`, `synth`, `theme`, `crt`, `maru`, `resume`)
  - Pure Web Audio API midnight lo-fi chiptune synth (`KELVIN SOUNDS`) with 3 procedural tracks, live Canvas CRT spectrum visualizer, and 8 playable pentatonic synth keys (`A–K`)
- **Privacy-Safe Printable Resume (`/resume`)**: Sanitized public engineering resume with `@media print` styling (email + Hong Kong + GitHub only).

## Adding a New Project

Drop a new `.json` file into `src/content/projects/` matching the Zod schema in `src/content.config.ts` (and place its cover artwork in `public/assets/projects/`):

```json
{
  "order": 3,
  "slug": "my-new-app",
  "codename": "NEW_APP.EXE",
  "cliAlias": "newapp",
  "title": "My New App",
  "subtitle": "Short Tagline",
  "releaseDate": "2027.01",
  "category": "Tool",
  "status": "LIVE",
  "summary": "Concise pitch of what it does.",
  "highlights": ["Key capability 1", "Key capability 2"],
  "stack": ["TypeScript", "Astro"],
  "liveUrl": "https://gura0504.github.io/my-new-app/",
  "repoUrl": "https://github.com/gura0504/my-new-app",
  "coverImage": "/assets/projects/my-new-app.jpg",
  "coverAlt": "Cover description",
  "featuredOnDesktop": false,
  "badgeLabel": "WEB TOOL"
}
```

Push to `main` and GitHub Actions will automatically build and publish to `https://gura0504.github.io/`.

## Local Development

```bash
npm install
npm run dev      # Local dev server at http://localhost:4321
npm run build    # Static production build into ./dist
npm run preview  # Preview production build locally
```
