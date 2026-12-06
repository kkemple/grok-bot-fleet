# Fleet

Public site for how Kurt Kemple runs his Grok Bots.

Static Astro. The roster, rules, and stories are content collections. Pages render from that data.

## Commands

- `npm run dev`
- `npm run check`
- `npx tsc --noEmit`
- `npm run build`
- `npm test`

`npm test` reads `dist/`. Build first.

## Dependencies

- `astro` — site framework. Static HTML, no client JavaScript.
- `@fontsource/barlow-condensed` — self-hosted condensed sans for board labels. No third-party font request.
- `@fontsource/familjen-grotesk` — self-hosted text sans.
- `typescript` — strict `tsc --noEmit`. Version 6 because `@astrojs/check` does not accept TypeScript 7.
- `@astrojs/check` — `astro check` in CI.
