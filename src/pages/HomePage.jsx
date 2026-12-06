import { Link } from 'react-router-dom'
import AiWorkflowSection from '../components/landing/AiWorkflowSection'
import CampusMapTelemetry from '../components/landing/CampusMapTelemetry'
import FinalCtaSection from '../components/landing/FinalCtaSection'
import HowItWorksSection from '../components/landing/HowItWorksSection'
import KeyFeaturesSection from '../components/landing/KeyFeaturesSection'
import { useAuth } from '../hooks/useAuth'

export default function HomePage({ onActionClick }) {
  const { isConfigured } = useAuth()

  return (
    <div className="relative overflow-hidden bg-[#08090c]">
      {/* Ambient Radial Lime Glow */}
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[780px] -translate-x-1/2 rounded-full bg-[#b8ff29]/10 blur-[140px]" />

      {/* Hero Section */}
      <section className="relative bg-tech-grid pt-14 pb-20 sm:pt-20 sm:pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left Column: Bold Oversized Copy + CTAs */}
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#b8ff29]/30 bg-[#b8ff29]/10 px-3.5 py-1 font-mono text-[11px] font-semibold tracking-widest text-[#b8ff29] uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-[#b8ff29]" />
                AI-Powered Campus Maintenance
              </div>

              <h1 className="mt-6 text-5xl leading-[0.95] font-black tracking-tighter text-white uppercase sm:text-6xl xl:text-7xl">
                YOUR CAMPUS.{' '}
                <span className="text-[#b8ff29] drop-shadow-[0_0_24px_rgba(184,255,41,0.28)]">
                  WE KEEP IT RUNNING.
                </span>
              </h1>

              <p className="mt-6 max-w-lg text-base leading-relaxed text-zinc-400 sm:text-lg">
                Report broken labs, electrical faults, Wi-Fi dead zones, or
                facility hazards in seconds. Gemini AI classifies urgency and
                routes campus crews automatically.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/report"
                  className="rounded-xl bg-[#b8ff29] px-6 py-3.5 text-sm font-extrabold tracking-wide text-black uppercase shadow-[0_0_28px_rgba(184,255,41,0.35)] transition hover:bg-[#c8ff57] hover:shadow-[0_0_40px_rgba(184,255,41,0.55)]"
                >
                  Report an Issue →
                </Link>
                <button
                  type="button"
                  onClick={() => onActionClick?.('track')}
                  className="cursor-pointer rounded-xl border border-white/20 bg-white/[0.04] px-6 py-3.5 text-sm font-bold tracking-wide text-white uppercase transition hover:border-[#b8ff29]/50 hover:text-[#b8ff29]"
                >
                  Track Complaint
                </button>
              </div>

              {/* Compact Tech Stack / Readiness Telemetry */}
              <div className="mt-10 grid grid-cols-3 gap-4 border-t border-white/10 pt-6 font-mono">
                <div>
                  <span className="block text-[10px] tracking-widest text-zinc-500 uppercase">
                    Triage Engine
                  </span>
                  <span className="mt-1 block text-xs font-bold text-zinc-200">
                    Gemini /api
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] tracking-widest text-zinc-500 uppercase">
                    Data Layer
                  </span>
                  <span className="mt-1 block text-xs font-bold text-zinc-200">
                    {isConfigured ? 'Firebase Live' : 'Firebase Ready'}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] tracking-widest text-zinc-500 uppercase">
                    Preview Mode
                  </span>
                  <span className="mt-1 block text-xs font-bold text-[#b8ff29]">
                    Demo Active
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Interactive Campus Map + Floating AI Panel + Feed */}
            <div id="live-telemetry" className="lg:col-span-7">
              <CampusMapTelemetry />
            </div>
          </div>
        </div>
      </section>

      <HowItWorksSection />
      <KeyFeaturesSection />
      <AiWorkflowSection />
      <FinalCtaSection onActionClick={onActionClick} />

      <footer className="border-t border-white/10 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 font-mono text-xs text-zinc-500 sm:flex-row sm:px-6 lg:px-8">
          <span>CAMPUSFIX.AI // INDUSTRIAL CAMPUS MAINTENANCE PLATFORM</span>
          <span>LANDING UI PREVIEW • ILLUSTRATIVE DEMO TELEMETRY</span>
        </div>
      </footer>
    </div>
  )
}
