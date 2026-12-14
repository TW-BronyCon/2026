<p align="center">
  <img src="public/img/text-logo-clear.avif" alt="TWBC Logo" align="center" width="256">
</p>

<h1 align="center">TWBC - Taiwan BronyCon</h1>

<p align="center">
  A modern, high-performance website for Taiwan BronyCon.
</p>

<p align="center">
  <a href="https://nuxt.com"><img
    alt="Made with Nuxt"
    src="https://img.shields.io/badge/made_with-nuxt-00DC82?logo=nuxt.js"
  ></a>
  <img
    alt="Works on my machine"
    src="https://img.shields.io/badge/works_on-my_machine-dark_green"
  >
</p>

## What is this?

This is the official website for **Taiwan BronyCon (TWBC)**, a fan-organized convention for _My Little Pony: Friendship is Magic_ fans in Taiwan.

The site features:

- Event information and countdown
- Ticket information and purchase links
- Multi-language support (Traditional Chinese and English)
- Interactive inline-SVG venue map

## Tech Stack

- **Framework:** [Nuxt 4](https://nuxt.com/)
- **UI:** [Vue 3](https://vuejs.org/) (Composition API)
- **Styling:** Vanilla CSS
- **i18n:** [@nuxtjs/i18n](https://i18n.nuxtjs.org/)
- **Venue map:** Inline SVG with Vue-managed zoom, pan, and selection

## Getting Started

### Prerequisites

- Node.js 24 (see `.node-version`)
- `npm` or `pnpm`

### Installation

```bash
# Install dependencies
npm ci
```

### Development

```bash
# Start development server
npm run dev
```

### Production

```bash
# Build for production
npm run build

# Preview production build
npm run preview
```

### Static deployments and Discord staff

- **Cloudflare development:** Workers Builds uses `npm run generate:workers`
  with `NUXT_APP_BASE_URL` unset, then `npx wrangler deploy` on the primary
  branch or `npx wrangler preview` on other branches. Static output is in
  `.output/public`.
- **GitHub Pages production archive (`main`):** The workflow runs
  `npm run generate` with base path `/2026/`. Set `DISCORD_BOT_TOKEN` and
  `DISCORD_GUILD_ID` as repository Actions secrets.
  Nuxt Sitemap prerenders `/sitemap.xml` for this production base path only.

Set `NUXT_PUBLIC_SITE_ORIGIN` at build time to opt in to share URLs on another
host. Use an origin without a path, such as `https://preview.example.com`; Nuxt
adds `NUXT_APP_BASE_URL` (`/` by default). If the origin is unset or empty, Open
Graph page URLs and local Open Graph and Twitter images use
`https://twbronycon.org/2026/` regardless of the app base path. Cloudflare preview
builds can leave the variable unset to share the production archive. Canonical
links, language alternates and the sitemap are configured separately.

The default share card is `public/img/og-2026.png` (1200 × 630). Pages with
their own share images, such as news and event posters, still use those images.

The primary Cloudflare Worker uses TWBC Secrets Store to refresh the public
crew snapshot in KV every 15 minutes. The build reads `/_build/crew.json` from
that Worker, downloads its avatars, and prerenders the crew pages. Branch
previews do not get Discord bindings. Use a bot that's in the guild and has
Server Members Intent enabled. Roster changes appear in the next build after
the snapshot refreshes.

For the initial Cloudflare deployment, build once with `npm run generate`
instead of `npm run generate:workers`. Wait for
`https://twbc-2026-preview.twbc.workers.dev/_build/crew.json` to return a roster,
then build and deploy with the snapshot-driven command. Verify `/crew/` and
`/en/crew/` before disabling the old Pages builds.

## Shared page code

- `HomePage.vue` renders the two locale homepages. Their URLs do not change based
  on browser language; the footer links switch languages. The old `/home/` and
  `/en/home/` URLs redirect to their respective homepages and are not in the sitemap.
- `usePageSeo` shares reactive page metadata and resolves share URLs through `app/utils/site.ts`; call it last in page setup. Global defaults remain in `app.vue`.
- `app/utils/markdown.ts` shares frontmatter parsing and ordered image attachments. News strips matching metadata quotes; events preserve them. Repository Markdown is trusted content.
- `ContentAttachments` emits image selection; `ImageLightbox` owns overlay rendering and its Escape listener. Pages retain gallery state and choose Escape behavior.
- Ticket components render typed data from `ticketData.ts`; the ticket page retains timing, pricing, modes, and hover state.
- `useVenueViewport` owns gestures and viewport listeners; `VenueInfoSidebar` renders page-owned selection. `venueMapData.ts` supplies shared physical booth geometry.
- `useScheduleModel` derives timetable views; keyboard navigation and modal lifecycle remain in the schedule page.
- `PageLayout.vue` and `app/assets/css/variables.css` remain the page-wrapper and design-token authorities.
- Lenis smooths document wheel scrolling only when reduced motion is off. Touch,
  keyboard, anchors, and route scroll restoration stay native. Use
  `data-lenis-prevent-wheel` on nested scrollers that must keep their own wheel behavior.

### Verification without Discord synchronization

The `dev`, `build`, and `typecheck` npm scripts synchronize crew avatars. To work with the existing generated crew fixture without contacting Discord, use the direct Nuxt commands:

```bash
./node_modules/.bin/nuxt dev --host 127.0.0.1 --port 3000
npm test
npm run i18n:check
./node_modules/.bin/nuxi typecheck
./node_modules/.bin/nuxt build
```

`npm test` uses Node's built-in test runner and Node 24 TypeScript stripping for the shared content utilities.

## Dependency updates

Renovate checks for updates monthly. Stable (`>=1.0.0`) minor and patch updates
use GitHub PR auto-merge; major and pre-1.0 updates require manual merging.
The TypeScript `<7.0.0` cap remains in place.

GitHub's **Allow auto-merge** setting must remain enabled. The `main` ruleset
requires **Typecheck, Format, and Build**, **Workers Builds: twbc-site**, and one
approving review before merging. Eligible PRs still need that approval; this
configuration does not bypass reviews. Merge commits are used to match the
ruleset's allowed merge method.

See [Renovate's automerge guide](https://docs.renovatebot.com/key-concepts/automerge/).

## Contributors

See [CONTRIBUTING.md](CONTRIBUTING.md) for commit and branch guidelines.

## License

Copyright (C) 2026 TWBC

**Code:** This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version.

**Assets:** All visual assets (including logos, images, and mascots in `public/img/`) are **not** covered by the GPL license. These assets remain the exclusive property and copyright of the TWBC team. Unauthorized use, redistribution, or modification of these assets is prohibited.

See [LICENSE](LICENSE) for details.
