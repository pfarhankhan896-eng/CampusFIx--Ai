const PIPELINE_STAGES = [
  {
    label: 'INPUT // STUDENT REPORT',
    content:
      '"Water is dripping from the ceiling right next to the tube light in Engineering Block B, Room 204."',
    accent: 'text-zinc-200',
  },
  {
    label: 'SECURE SERVER // VERCEL /api/analyze-complaint',
    content:
      'Sanitizes input → Applies campus safety rubric → Calls Gemini API server-side with GEMINI_API_KEY.',
    accent: 'text-[#b8ff29]',
  },
  {
    label: 'STRUCTURED DISPATCH OUTPUT (DEMO)',
    content:
      '{ category: "Electrical + Plumbing", urgency: "CRITICAL", hazardFlag: true, crew: "Rapid Facilities B", slaMinutes: 15 }',
    accent: 'text-emerald-300',
  },
]

export default function AiWorkflowSection() {
  return (
    <section
      id="ai-workflow"
      className="border-t border-white/10 bg-[#0b0d12] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="font-mono text-xs font-semibold tracking-widest text-[#b8ff29] uppercase">
              03 // AI Intelligence Workflow
            </p>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-white uppercase sm:text-4xl">
              Raw Noise In. Actionable Dispatch Out.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-zinc-400 sm:text-base">
              Unstructured student messages rarely tell maintenance crews what
              tools to carry or how dangerous an issue is. CampusFix AI converts
              plain text and photos into deterministic routing metadata—through a
              locked server-side API boundary.
            </p>

            <div className="mt-8 grid grid-cols-2 gap-4 border-t border-white/10 pt-6">
              <div>
                <p className="font-mono text-2xl font-black text-[#b8ff29]">
                  &lt; 2s
                </p>
                <p className="mt-1 font-mono text-[11px] text-zinc-400 uppercase">
                  Target AI Triage Latency
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl font-black text-white">100%</p>
                <p className="mt-1 font-mono text-[11px] text-zinc-400 uppercase">
                  Server-Side Key Isolation
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-7">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] tracking-widest text-zinc-500 uppercase">
                Triage Execution Trace
              </span>
              <span className="rounded border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-zinc-400 uppercase">
                Illustrative Demo Payload
              </span>
            </div>

            {PIPELINE_STAGES.map((stage, idx) => (
              <div
                key={stage.label}
                className="relative rounded-xl border border-white/10 bg-[#08090c] p-5 shadow-inner"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold tracking-widest text-zinc-500 uppercase">
                    STEP 0{idx + 1} // {stage.label}
                  </span>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#b8ff29]" />
                </div>
                <p
                  className={`mt-2.5 font-mono text-xs leading-relaxed sm:text-sm ${stage.accent}`}
                >
                  {stage.content}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
