# CV sources

The master CV is the one-page HPC/GPU variant. It is mirrored here so the site
can rebuild it without leaving the repo.

- `preamble.tex`: shared packages, colors, `joblong` / `projectdivider` macros.
  No icon fonts: plain-text links keep ATS extraction clean. ATS hygiene
  (`cmap`, `glyphtounicode`, `\pdfgentounicode`) is applied on pdfTeX only;
  XeTeX emits Unicode natively so it is skipped there.
- `hpc.tex`: **default and master**. Headline `Software Engineer (HPC & GPU)`;
  project order: `GLADIUS` thesis (`github.com/MaiDormo/gladius`), SpMV, parallel MST, distributed KV;
  CTM achievement; no Guardian, no Hybrid V2.
- `backend.tex`: full-stack/backend variant for Full-Stack/Backend roles. Headline
  `Software Engineer (Full-Stack, Backend & Cloud)`; bounded KAIROS ownership,
  backend/cloud project framing, and role-aligned skills. Not the default; build
  on demand with `make backend`.
- `backend.typ`: Typst port of the backend variant, kept 1:1 with `backend.tex`.

Build locally with the user-local Tectonic binary (no sudo needed):

```
cd cv && make
```

Outputs in `public/`: `Elia_Gatti_CV.pdf` (master, the download name),
`elia_gatti_cv.pdf` (legacy URL), `elia_gatti_cv_hpc.pdf` (legacy name), and
`elia_gatti_cv_backend.pdf` (full-stack/backend variant, built by `make backend`).

Numbers policy: no invented metrics, no forward-looking claims, no technique
that is not in the code. The evidence map for every bullet is in
`~/projects/cv/CLAIMS.md`. The benchmark runbook is `docs/benchmarks.md`.
