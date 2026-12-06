const STEPS = [
  {
    number: '01',
    phase: 'REPORT',
    title: 'Snap & Submit in 15 Seconds',
    description:
      'Students or faculty log an issue with building location, brief notes, and an optional photo—straight from mobile or desktop.',
    meta: 'Firebase Auth + Storage',
  },
  {
    number: '02',
    phase: 'AI ANALYSIS',
    title: 'Gemini Triages & Routes Safely',
    description:
      'Our secure Vercel serverless endpoint analyzes severity, identifies trade category (Electrical, Plumbing, IT), and flags hazards.',
    meta: 'POST /api/analyze-complaint',
  },
  {
    number: '03',
    phase: 'RESOLUTION',
    title: 'Live Dispatch & Verified Closure',
    description:
      'Maintenance teams receive prioritized work orders, update status in real time, and close tickets with resolution proof.',
    meta: 'Firestore Real-Time Sync',
  },
]

export default function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="border-t border-white/10 py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-xs font-semibold tracking-widest text-[#b8ff29] uppercase">
              01 // Operational Loop
            </p>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-white uppercase sm:text-5xl">
              Report. Analyze. Resolve.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-zinc-400">
            Zero paper slips or lost emails. Every complaint moves through a
            deterministic, AI-assisted dispatch pipeline.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {STEPS.map((step, index) => (
            <div
              key={step.number}
              className="group relative flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0d0f14] p-7 transition duration-300 hover:border-[#b8ff29]/45 hover:bg-[#10131a]"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-3xl font-black text-white/15 transition group-hover:text-[#b8ff29]">
                    {step.number}
                  </span>
                  <span className="rounded border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[10px] font-bold tracking-widest text-[#b8ff29] uppercase">
                    {step.phase}
                  </span>
                </div>

                <h3 className="mt-6 text-xl font-bold tracking-tight text-white">
                  {step.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                  {step.description}
                </p>
              </div>

              <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-4 font-mono text-[11px] text-zinc-500">
                <span>{step.meta}</span>
                {index < STEPS.length - 1 ? (
                  <span className="text-[#b8ff29]">NEXT →</span>
                ) : (
                  <span className="text-emerald-400">CLOSED LOOP ✓</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
