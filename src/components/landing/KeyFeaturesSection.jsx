const FEATURES = [
  {
    tag: 'COMPUTER VISION + NLP',
    title: 'Instant Hazard & Trade Classification',
    description:
      'Gemini automatically distinguishes cosmetic wear from urgent electrical, plumbing, or safety risks—before a coordinator even opens the queue.',
    highlight: true,
  },
  {
    tag: 'SPATIAL AWARENESS',
    title: 'Building & Floor Pinpointing',
    description:
      'Tag exact campus zones—Engineering labs, hostels, libraries, or quads—so technicians arrive with the right tools on the first trip.',
    highlight: false,
  },
  {
    tag: 'DUPLICATE CLUSTERING',
    title: 'Smart Signal Consolidation',
    description:
      'Multiple students reporting the same Wi-Fi outage or AC failure collapse into a single high-priority incident instead of flooding staff.',
    highlight: false,
  },
  {
    tag: 'VERCEL EDGE SECURITY',
    title: 'Zero-Exposure AI Backend',
    description:
      'All Gemini prompts execute inside Vercel serverless functions under /api—your API keys never touch the browser bundle.',
    highlight: false,
  },
  {
    tag: 'FIREBASE STORAGE',
    title: 'Before & After Visual Evidence',
    description:
      'Attach incident photos at report time and technician completion snapshots before marking a ticket resolved.',
    highlight: false,
  },
  {
    tag: 'ROLE-BASED ACCESS',
    title: 'Student & Crew Workspaces',
    description:
      'Clean reporter views for students and prioritized SLA queues for campus maintenance administrators, backed by Firebase Auth.',
    highlight: true,
  },
]

export default function KeyFeaturesSection() {
  return (
    <section id="features" className="border-t border-white/10 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold tracking-widest text-[#b8ff29] uppercase">
            02 // Core Capabilities
          </p>
          <h2 className="mt-3 text-3xl font-black tracking-tight text-white uppercase sm:text-5xl">
            Engineered for Real Campus Operations.
          </h2>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className={`rounded-2xl border p-6 transition duration-300 ${
                feature.highlight
                  ? 'border-[#b8ff29]/30 bg-gradient-to-b from-[#b8ff29]/[0.07] to-[#0d0f14] hover:border-[#b8ff29]/60'
                  : 'border-white/10 bg-[#0d0f14] hover:border-white/25'
              }`}
            >
              <span className="font-mono text-[10px] font-bold tracking-widest text-[#b8ff29] uppercase">
                {feature.tag}
              </span>
              <h3 className="mt-3 text-lg font-bold tracking-tight text-white">
                {feature.title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
