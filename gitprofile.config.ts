const CONFIG = {
  base: '/',
  seo: {
    title: 'Elia Gatti | GPU, HPC & Distributed Systems Engineer',
    description:
      'M.S. Computer Science, University of Trento (Mar 2027). GPU/HPC and distributed systems: CUDA, MPI, C++17, performance engineering. Thesis: GLADIUS distributed GPU hypergraph partitioning.',
    imageURL: 'https://maidormo.github.io/og.png',
  },
  googleAnalytics: { id: '' },
  enablePWA: true,

  headline: 'Elia Gatti',
  tagline:
    'GPU, HPC and distributed systems engineer. M.S. Computer Science, University of Trento.',
  social: {
    linkedin: 'elia-gatti',
    github: 'MaiDormo',
    email: 'elia.gatti01@gmail.com',
    instagram: 'elia_gatti_',
    strava: '34560653',
  },
  resume: {
    fileUrl: '/Elia_Gatti_CV.pdf',
  },

  projects: [
    {
      title: 'GLADIUS: distributed GPU hypergraph partitioning',
      date: '2026–27',
      techStack: ['C++17', 'CUDA', 'NCCL', 'MPI'],
      context:
        'The question is whether a partitioning pipeline can keep billion-scale irregular graphs resident on GPUs without losing quality or determinism.',
      highlights: [
        'M.S. thesis (in progress): a GPU-resident distributed multilevel hypergraph partitioner that fits **multi-billion-pin graphs** without running out of GPU memory.',
        'Uses contiguous vertex blocks, owned small hyperedges and sharded hubs; implements parallel GPU coarsening, a GPU coarsest solver and k-way refinement.',
        'Profiled with **Nsight Systems/Compute** and cuobjdump. Coarsening is bitwise-deterministic, with unit/determinism coverage.',
        'On 4× H200 NVL: cuts average 17.7% smaller than Zoltan PHG; a billion-pin graph ran 68.5× faster than Mt-KaHyPar Quality on 32 CPU threads.',
      ],
      codeUrl: 'https://github.com/MaiDormo/gladius',
    },
    {
      title: 'Sparse matrix-vector multiplication (SpMV)',
      date: '2025',
      techStack: ['CUDA', 'C', 'OpenMP'],
      context:
        'A kernel can win on ordinary sparse matrices and still lose badly when row-degree distribution changes. The useful result is finding that boundary.',
      highlights: [
        'Hybrid thread-per-row and warp-per-row CSR kernels on an NVIDIA A30; **649 GB/s**, 70% of peak, and 122 GFLOPS on a 2.4M-row matrix, 1.10× cuSPARSE.',
        'Diagnosed a measured trade-off on a 226M-row matrix: the adaptive schedule dropped from 60.0 to 22.4 GB/s after >800k-block launch overscheduling.',
      ],
      codeUrl: 'https://github.com/MaiDormo/cuda-SpMV',
    },
    {
      title: 'Parallel minimum spanning tree',
      date: '2025',
      techStack: ['MPI', 'OpenMP', 'C'],
      context:
        'Parallelism only helps when data movement is predictable. This project tests that idea on a dense graph rather than a sparse benchmark that hides the cost.',
      highlights: [
        'Hybrid MPI + OpenMP Borůvka MST in C with a flat, cache-aligned symmetric adjacency matrix, **memory-mapped I/O (mmap)** and bulk collectives.',
        'Scaled from 2 to 32 MPI ranks on one 64-thread node; best **12.9× speedup** on 40k vertices (32 ranks × 2 threads, computation only).',
      ],
      codeUrl: 'https://github.com/MaiDormo/parallel-mst',
    },
    {
      title: 'Fault-tolerant distributed key-value store',
      date: '2025',
      techStack: ['Java 21', 'Akka'],
      context:
        'The interesting failure is not “the node stopped”; it is preserving quorum semantics and client continuity while membership changes underneath it.',
      highlights: [
        'Consistent hashing, **N/W/R quorums**, versioned values and dynamic membership.',
        'Node-failure recovery without client disruption.',
      ],
      codeUrl: 'https://github.com/MaiDormo/distributed-storage-system',
    },
    {
      title: 'MPEG-DASH performance analysis',
      date: '2024',
      techStack: ['Node.js', 'Mininet', 'AWS'],
      context:
        'Adaptive streaming is a control problem: network conditions change, so the thesis compared how a player behaves under both controlled and real network variability.',
      highlights: [
        'B.S. thesis: measured **adaptive streaming** under simulated (Mininet SDN) and real (AWS) networks.',
      ],
      codeUrl: 'https://github.com/MaiDormo/mpeg-dash-analysis',
      thesisUrl: '/thesis.pdf',
    },
  ],

  hackathons: [
    {
      event: 'EuroTech-Hong Kong Hackathon',
      organizer: 'EuroTech Universities Alliance',
      organizerLink: 'https://eurotech-universities.eu',
      organizerLogo: '/logos/eurotech.png',
      date: 'June 2026',
      location: 'Munich, Germany',
      team: [
        'Tanmay Narang',
        'Sun Eléonore Hyeyoung',
        'Mar Minguez',
        'Elia Gatti',
      ],
      title: 'Guardian: privacy-first eldercare',
      description:
        'Elderly monitoring for families split across the Hong Kong–Shenzhen border, built to work without cameras, wearables, or cloud.',
      techStack: ['mmWave radar', 'Gemma 4 (on-device LLM)', 'Agentic AI'],
      highlights: [
        'Zero-config monitoring with **mmWave radar and an on-device Gemma 4 LLM**.',
        'Behavioural drift tracking with real-time crisis alerting.',
      ],
      codeUrl: 'https://github.com/MaiDormo/Guardian',
    },
    {
      event: 'CTM Challenge',
      organizer: 'University of Trento',
      organizerLink: 'https://www.unitn.it',
      organizerLogo: '/logos/unitn.png',
      date: '2025',
      location: 'Trento, Italy',
      team: [],
      title: 'DWT-SVD watermarking',
      description:
        'Image watermarking that embeds singular values in high-entropy DWT blocks.',
      techStack: ['Python', 'Signal processing'],
      highlights: [
        '**Robust to compression, noise, and geometric transforms.**',
        'Automated attack suite with ROC validation.',
      ],
      result: '1st of 11 teams',
      codeUrl: 'https://github.com/MaiDormo/DWT-SVD-watermarking',
    },
  ],

  experiences: [
    {
      company: 'Bitmovin',
      position: 'Software Engineer Intern',
      from: 'June 2026',
      to: 'Sept 2026',
      location: 'Klagenfurt, Austria',
      context:
        'The hard part was making sport-understanding and media-processing systems survive a public launch, not assembling an impressive demo.',
      companyLink: 'https://bitmovin.com',
      companyLogo: '/logos/bitmovin.png',
      highlights: [
        'Co-built **KAIROS** in a 2-intern team with Next.js/React, Supabase/RLS, Go/Python workers, a public MCP API and Terraform-managed GCP. Owned sport understanding, live pipeline orchestration and API/DB integration.',
        'Cut sport transcription latency **>10×**, fixed a 12-thread contention bottleneck, tuned shot-detection batching and reduced frame windowing from quadratic to linear. Shipped to production with about 130 signups in the first two weeks.',
      ],
      technologies: [
        'Supabase',
        'Go',
        'Python',
        'Google Cloud',
        'Terraform',
        'MCP',
        'Next.js',
      ],
      product: {
        name: 'kairosapp.tech',
        url: 'https://kairosapp.tech',
        mark: '/kairos-mark.png',
      },
      figure: 'kairos-football' as const,
    },
    {
      company: 'Dedagroup',
      position: 'Software Developer Intern',
      from: 'May 2024',
      to: 'Sept 2024',
      location: 'Trento, Italy',
      context:
        'The platform problem was operational: modernize a treasury application and ship product work while reducing the infrastructure it needed.',
      companyLink: 'https://www.deda.com',
      companyLogo: '/logos/dedagroup.png',
      highlights: [
        "Migrated the 'TEN' treasury application from Windows to Linux, cutting VM resource requirements by **50%** measured with internal tooling.",
        'Shipped HTMX features on a Java/Spring backend.',
      ],
      technologies: ['Java', 'Spring', 'HTMX', 'Linux'],
    },
  ],

  educations: [
    {
      institution: 'University of Trento',
      degree: 'M.S. in Computer Science',
      from: '2024',
      to: 'Mar 2027',
      institutionLink: 'https://www.unitn.it',
      institutionLogo: '/logos/unitn.png',
      score:
        'Thesis (in progress): distributed GPU hypergraph partitioning (C++20, CUDA, MPI)',
      description:
        'GPU programming and high-performance computing. EU citizen; available March 2027.',
    },
    {
      institution: 'University of Trento',
      degree: 'B.S. in Computer Science',
      from: '2020',
      to: '2024',
      institutionLink: 'https://www.unitn.it',
      institutionLogo: '/logos/unitn.png',
      description: 'Thesis: adaptive MPEG-DASH under Mininet and AWS.',
    },
  ],

  skills: {
    languages: ['C', 'C++17/20', 'CUDA', 'Go', 'Python', 'Java'],
    tools: [
      'MPI',
      'OpenMP',
      'Slurm',
      'CMake',
      'Docker',
      'Git',
      'Linux',
      'PostgreSQL',
      'Terraform',
      'GCP',
      'FastAPI',
      'Akka',
    ],
    concepts: [
      'GPU kernels and memory hierarchy',
      'Distributed systems and MPI',
      'Performance measurement: GB/s, GFLOPS, scaling',
      'Video streaming (MPEG-DASH)',
    ],
  },
};

export default CONFIG;
