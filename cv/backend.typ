// Full-stack/backend CV variant (Typst port of backend.tex).
// Keep content 1:1 with backend.tex.
// Build: typst compile backend.typ ../public/elia_gatti_cv_backend_typst.pdf
// ATS-first: no icon fonts, single-column flow, standard headings.

#set document(
  title: "Elia Gatti - Software Engineer (Full-Stack, Backend & Cloud)",
  author: "Elia Gatti",
)

// --- Page + text setup (mirrors preamble.tex) ---
// geometry scale=0.9 on A4 -> 10.5mm sides; top=1.1cm, bottom=1.0cm.
#set page(paper: "a4", margin: (left: 10.5mm, right: 10.5mm, top: 11mm, bottom: 10mm))
#set text(font: ("Montserrat", "Liberation Sans"), size: 10pt, fill: rgb("#191919"), hyphenate: true)
#set par(leading: 3.1pt, spacing: 6pt, justify: true)
#set list(marker: text(fill: rgb("#323232"))[•], indent: 1.5em, body-indent: 0.6em, tight: false, spacing: 9pt)
#show list: it => [#it #v(3.6pt)]
#show link: set text(fill: rgb("#323232"))

#let accent = rgb("#323232")
#let sectionrule = rgb("#b4b4b4")
#let dividergrey = rgb("#d2d2d2")

// \section: large bold accent heading + full-width grey rule.
#let cvsection(name) = {
  v(4pt)
  text(size: 14.4pt, weight: "bold", fill: accent)[#name]
  v(2pt)
  line(length: 100%, stroke: 0.4pt + sectionrule)
  v(4pt)
}

// joblong: bold title left, date right, bullet body below.
#let job(title, date, body) = {
  grid(columns: (1fr, auto), gutter: 0pt, strong[#title], emph[#date])
  v(2pt)
  body
}

// projecthead / projectheadcode: title (and code link) left, date right.
#let projecthead(title, date) = {
  grid(columns: (1fr, auto), gutter: 0pt, strong[#title], emph[#date])
}
#let projectheadcode(title, url, date) = {
  grid(
    columns: (1fr, auto),
    gutter: 0pt,
    [#strong[#title] #text(size: 8pt)[#link(url)[\[code\]]]],
    emph[#date],
  )
}

// projectdivider: dashed grey rule.
#let divider() = {
  v(1pt)
  line(length: 100%, stroke: (paint: dividergrey, thickness: 0.4pt, dash: (2pt, 2pt)))
  v(1pt)
}

// --- Header ---
#align(center)[
  #text(size: 25pt, weight: "bold")[Elia Gatti]
  #v(6pt)
  #text(size: 12pt)[Software Engineer (Full-Stack, Backend & Cloud)]
  #v(4pt)
  #text(size: 9pt)[
    #link("mailto:elia.gatti01@gmail.com")[elia.gatti01\@gmail.com] |
    #link("https://www.linkedin.com/in/elia-gatti/")[linkedin.com/in/elia-gatti] |
    #link("https://github.com/MaiDormo")[github.com/MaiDormo] |
    #link("https://maidormo.github.io/")[maidormo.github.io]
  ]
  #v(2pt)
  #text(size: 9pt)[EU citizen (no sponsorship required) | Available March 2027 (M.Sc. completion)]
]

#cvsection("Work Experience")

#job("Bitmovin, Software Engineer Intern", "Klagenfurt, Austria | Jun–Sep 2026")[
  - Co-built *KAIROS* #text(size: 8pt)[#link("https://kairosapp.tech")[\[app\]]] in a 2-intern team (Next.js/React, Supabase/PostgreSQL with RLS, Go/Python workers, public MCP API, Terraform on GCP); owned sport understanding (segment/moment ontology, deterministic consistency oracle, SoccerNet-v2 evaluation bench), live pipeline orchestration, and API/DB integration; shipped to production (about 130 signups in the first two weeks).
  - Cut sport transcription latency by *>10×* (whisper.cpp → parakeet), fixed a 12-thread contention bottleneck (*20%* slower than 8 threads), tuned TransNet batch size to speed shot detection by roughly *4×* (after fixing a large-batch deadlock), and reduced frame windowing from quadratic to linear; shortening control-plane polling removed *about 1 min* of dead time per clip.
]

#job("Dedagroup, Software Developer Intern", "Trento, Italy | May–Sep 2024")[
  - Migrated the ‘TEN’ treasury app from Windows to Linux servers, cutting VM resource requirements by *50%* (measured with internal tooling), and shipped HTMX features on a *Java/Spring* backend.
]

#cvsection("Education")

#grid(columns: (1fr, auto), gutter: 0pt, strong[M.Sc. in Computer Science, University of Trento], emph[Expected Mar 2027])
#text(size: 9pt)[Thesis (in progress): GPU-accelerated hypergraph partitioning.]
#v(4pt)
#grid(columns: (1fr, auto), gutter: 0pt, strong[B.Sc. in Computer Science, University of Trento], emph[Graduated 2024])
#text(size: 9pt)[Thesis: Adaptive MPEG-DASH video streaming performance under Mininet and AWS networks.]

#cvsection("Research & Projects")

#projectheadcode("GLADIUS: Distributed GPU Hypergraph Partitioning", "https://github.com/MaiDormo/gladius", "M.Sc. Thesis (In Progress), 2026–2027")
- Developing a GPU-resident distributed multilevel hypergraph partitioner in *C++17, CUDA, NCCL, and MPI* that fits multi-billion-pin hypergraphs without running out of GPU memory — a scale where 32-core Zoltan already runs out of memory and Mt-KaHyPar crashes. Profiled with Nsight Systems/Compute and cuobjdump; bitwise-deterministic coarsening covered by unit/determinism tests.
- On 4× NVIDIA H200 NVL, cuts average *17.7%* smaller than Zoltan PHG, and a billion-pin hypergraph runs *68.5×* faster than Mt-KaHyPar Quality on 32 CPU threads with a lower cut.

#divider()
#projectheadcode("Hybrid Adaptive SpMV, CUDA", "https://github.com/MaiDormo/cuda-SpMV", "GPU Computing, 2025")
- Hybrid thread-per-row and warp-per-row CSR kernel in CUDA on an NVIDIA A30 (read-only `__ldg` loads, warp-shuffle reductions); *649 GB/s* (*70%* of peak) and *122 GFLOPS* on a 2.4M-row matrix, *1.10×* cuSPARSE.
- On a 226M-row matrix the adaptive schedule dropped from 60.0 to 22.4 GB/s (*63%* loss), traced to launching *>800k blocks* (overscheduling): a measured trade-off on very large sparse rows.

#divider()
#projectheadcode("Parallel Minimum Spanning Tree, MPI + OpenMP", "https://github.com/MaiDormo/parallel-mst", "HPC, 2025")
- Hybrid MPI + OpenMP Borůvka MST in C on dense graphs (flat, cache-aligned symmetric adjacency matrix, mmap I/O, bulk collectives); scales from *2 to 32 MPI ranks* on one 64-thread node, with a best *12.9×* speedup over serial on 40k vertices (32 ranks × 2 threads, computation only).

#divider()
#projectheadcode("Distributed Key-Value Store, Akka/Java 21", "https://github.com/MaiDormo/distributed-storage-system", "Distributed Systems, 2025")
- Built a fault-tolerant Dynamo-style key-value store: consistent hashing, N/W/R quorum replication, versioned values, dynamic membership, and automatic node-failure recovery without client disruption.

#cvsection("Achievements")
#projectheadcode("Capture the Mark Challenge, 1st of 11 teams", "https://github.com/MaiDormo/DWT-SVD-watermarking", "Trento, 2025")
- Built a DWT-SVD watermarking scheme + automated attack/ROC suite; 1st robustness/activity/quality.

#cvsection("Skills")
#text(size: 9pt)[
  #set par(leading: 4pt)
  *Languages:* C, C++17/20, CUDA, Go, Python, Java, TypeScript, SQL \
  *Backend & Cloud:* Next.js/React, HTMX, REST & MCP APIs, Spring, Akka, GCP, Terraform, GitHub~Actions~CI/CD, Vitest \
  *Databases & Infra:* PostgreSQL/Supabase (RLS), Linux, Docker, Git \
  *HPC & GPU (Secondary):* MPI, NCCL, OpenMP, Slurm, CMake, cuSPARSE \
  *Spoken:* Italian (native), English (fluent)
]
