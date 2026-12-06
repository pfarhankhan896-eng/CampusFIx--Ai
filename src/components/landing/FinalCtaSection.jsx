import { Link } from 'react-router-dom'

export default function FinalCtaSection({ onActionClick }) {
  return (
    <section className="border-t border-white/10 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-[#b8ff29]/30 bg-[#0d1016] px-6 py-14 text-center shadow-[0_0_90px_rgba(184,255,41,0.08)] sm:px-12 sm:py-20">
          <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[520px] -translate-x-1/2 rounded-full bg-[#b8ff29]/15 blur-3xl" />

          <p className="relative font-mono text-xs font-bold tracking-widest text-[#b8ff29] uppercase">
            Ready For Campus Deployment
          </p>
          <h2 className="relative mx-auto mt-4 max-w-3xl text-3xl font-black tracking-tight text-white uppercase sm:text-5xl">
            Turn Broken Campus Infrastructure Into Fast Fixes.
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
            Built with React, Tailwind CSS v4, Firebase, and Gemini on Vercel.
            Start logging or tracking maintenance requests in seconds.
          </p>

          <div className="relative mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/report"
              className="rounded-xl bg-[#b8ff29] px-7 py-3.5 text-sm font-extrabold tracking-wide text-black uppercase shadow-[0_0_30px_rgba(184,255,41,0.35)] transition hover:bg-[#c9ff59] hover:shadow-[0_0_40px_rgba(184,255,41,0.55)]"
            >
              Report an Issue
            </Link>
            <button
              type="button"
              onClick={() => onActionClick?.('track')}
              className="cursor-pointer rounded-xl border border-white/20 bg-white/[0.04] px-7 py-3.5 text-sm font-bold tracking-wide text-white uppercase transition hover:border-[#b8ff29]/50 hover:text-[#b8ff29]"
            >
              Track Complaint
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
