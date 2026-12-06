const STATUS_STYLES = {
  open: 'bg-amber-400/10 text-amber-300 ring-amber-400/30',
  in_progress: 'bg-[#b8ff29]/10 text-[#b8ff29] ring-[#b8ff29]/30',
  resolved: 'bg-emerald-400/10 text-emerald-300 ring-emerald-400/30',
  critical: 'bg-rose-500/15 text-rose-300 ring-rose-500/35',
  neutral: 'bg-white/5 text-zinc-300 ring-white/15',
}

export default function StatusBadge({ status = 'open', label }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.open
  const displayLabel = label || status.replace('_', ' ')

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider ring-1 ring-inset ${style}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {displayLabel}
    </span>
  )
}
