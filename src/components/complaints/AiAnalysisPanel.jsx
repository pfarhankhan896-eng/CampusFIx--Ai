const PRIORITY_STYLES = {
  High: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  Medium: 'border-amber-400/40 bg-amber-400/15 text-amber-300',
  Low: 'border-emerald-400/35 bg-emerald-400/10 text-emerald-300',
}

export function PriorityBadge({ priority }) {
  if (!priority) return null
  const style =
    PRIORITY_STYLES[priority] ||
    'border-white/15 bg-white/[0.05] text-zinc-300'

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${style}`}
    >
      Priority: {priority}
    </span>
  )
}

export default function AiAnalysisPanel({
  aiAnalysis,
  aiAnalysisStatus,
  aiError,
  compact = false,
}) {
  if (aiAnalysisStatus === 'completed' && aiAnalysis) {
    return (
      <div
        className={`rounded-xl border border-[#b8ff29]/30 bg-[#b8ff29]/[0.04] ${
          compact ? 'p-3' : 'p-4'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-bold tracking-widest text-[#b8ff29] uppercase">
            Gemini AI Triage
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <PriorityBadge priority={aiAnalysis.priority} />
            <span className="rounded border border-white/10 bg-black/40 px-2 py-0.5 font-mono text-[10px] text-zinc-200">
              {aiAnalysis.category}
            </span>
          </div>
        </div>

        <p
          className={`mt-2 leading-relaxed text-zinc-200 ${
            compact ? 'text-xs' : 'text-sm'
          }`}
        >
          {aiAnalysis.summary}
        </p>

        <div
          className={`mt-2.5 grid gap-2 border-t border-white/10 pt-2.5 font-mono text-[11px] ${
            compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2'
          }`}
        >
          <div>
            <span className="block text-[10px] text-zinc-500 uppercase">
              Department
            </span>
            <span className="text-zinc-200">{aiAnalysis.department}</span>
          </div>
          <div>
            <span className="block text-[10px] text-zinc-500 uppercase">
              Suggested Action
            </span>
            <span className="text-zinc-300">{aiAnalysis.suggestedAction}</span>
          </div>
        </div>
      </div>
    )
  }

  if (aiAnalysisStatus === 'unavailable' || aiError) {
    return (
      <div
        className={`rounded-xl border border-amber-400/25 bg-amber-400/[0.05] ${
          compact ? 'px-3 py-2.5' : 'px-4 py-3'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-bold tracking-widest text-amber-300 uppercase">
            AI Analysis Unavailable
          </span>
          <span className="font-mono text-[10px] text-zinc-400 uppercase">
            Manual Triage Pending
          </span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-zinc-400">
          {aiError ||
            'Gemini AI triage was unavailable when this complaint was submitted. The complaint was saved without AI metadata.'}
        </p>
      </div>
    )
  }

  return null
}
