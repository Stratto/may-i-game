# May I?

A score keeper, rulebook and card counter for May I?, the rummy game played over seven rounds, and for Rummy to a target score. A table can also keep a record of money put in; the app never holds or moves any. It runs in the browser and works offline, so a table can use it in place of pencil and paper.

Live at https://stratto.github.io/may-i-game/

## Work on it

```bash
npm install
npm run dev       # http://localhost:8743
npm test          # rules, scoring and stats, against the real app code
npm run e2e       # real taps in Safari's engine at iPhone size (needs the dev server)
npm run build     # writes dist/
```

Pushing to `main` tests, builds and publishes to GitHub Pages (`.github/workflows/pages.yml`).

## Where things are

- `DESIGN.md`: the design as built. `docs/ui-kit.html`: the UI kit and screens.
- `docs/refine-plan.md`: what's done, what's next and the open backlog. Older plans are in git history.
- `index.html`: styles and sprite. `src/ClaudeApp.jsx`: the app. `art/`: all images. `public/`: icons, manifest, service worker.
