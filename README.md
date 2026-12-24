# maidormo.github.io

Personal site for Elia Gatti at [maidormo.github.io](https://maidormo.github.io).

The site opens into an interactive 2D pixel-art village (**Explore** mode) with a **Read / CV** toggle (also reachable via `#read` or `#cv`) for the plain editorial layout and print view.

## What's inside

- **Explore mode (`src/world/`)**: 44x30 tile map built with Kenney _Tiny Town_ (CC0) sprites, 8-way A\* click-to-walk with string-pulling, corner-sliding, local-time day/night lighting, calendar-synced seasons with dedicated spring/summer/autumn/winter tilesets, a kickable football pitch, and a lap timer on the North Park running track.
- **Interactive demos (`src/demos/`)**:
  - **HPC & GPU Lab**: tabbed modal for `dist-patoh` (4-GPU hypergraph partitioning), `cuda-SpMV` (CSR thread/warp/hybrid schedule and launch-cliff simulator), and `parallel-mst` (steppable Boruvka MST rounds).
  - **Quorum Tower**: 5-node Akka KV consistent-hash ring with per-node versions, node kill/revive, and `N/W/R` dials.
  - **Broadcast Booth**: adaptive bitrate stream simulator paired with the KAIROS football segment timeline and B.S. thesis.
- **Read / CV mode (`src/components/sections/`)**: editorial view in paper (`#f6f3ec`), ink (`#171512`), and orange (`#c2470b`) using Instrument Serif, Plus Jakarta Sans, and JetBrains Mono. Press `/` or `⌘K` to open the command palette and switch modes or jump to sections.

## Stack

- React 19, TypeScript, Vite 7, Tailwind CSS 4
- `vite-plugin-pwa` (Workbox)
- Bun (package manager), GitHub Pages (deploy via Actions)

## Commands

```bash
bun install
bun run dev        # local dev server
bun run build      # type-check + production build
bun run preview    # serve dist/
bun run lint       # ESLint (--max-warnings 0)
bun run prettier   # formatting check
```

To regenerate the processed tilesets (`public/world/kenney_town_{spring,summer,autumn,winter}.png` and `characters.png`), place `kenney_tiny-town.zip` in `asset-raw/` (gitignored) and run:

```bash
python3 scripts/build_kenney_world.py
```

## Content

Roles, projects, hackathons, education, skills, social links, and SEO metadata live in `gitprofile.config.ts`. The downloadable CV PDF is `public/Elia_Gatti_CV.pdf`.

## Credits

- Overworld tiles: [Kenney Tiny Town](https://kenney.nl/assets/tiny-town) (CC0 1.0).
- Third-party marks in `public/logos/` (Bitmovin, Dedagroup, EuroTech Universities Alliance, University of Trento) and `public/kairos-mark.png` are used for identification only.

## Deployment

Push to `main`. GitHub Actions builds and deploys to GitHub Pages.
