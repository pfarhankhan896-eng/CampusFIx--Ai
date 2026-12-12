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
    <div className="bg-[var(--bg-app)] transition-colors duration-200">
      {/* Hero Section */}
      <section className="py-10 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left Column */}
            <div className="lg:col-span-5">
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-border)] bg-[var(--accent-tint)] px-3 py-1 text-xs font-medium text-[var(--accent)] dark:text-[var(--accent)]">
                Campus Maintenance Management
              </span>

              <h1 className="mt-4 text-3xl leading-tight font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl lg:text-[42px]">
                Your campus.{' '}
                <span className="text-[var(--accent)] dark:text-[var(--accent)]">
                  We keep it running.
                </span>
              </h1>

              <p className="mt-3.5 max-w-lg text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                Report lab faults, electrical hazards, plumbing leaks, or Wi-Fi
                outages in seconds. AI triage classifies urgency and routes
                requests directly to the responsible maintenance unit.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  to="/report"
                  className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-[var(--accent-hover)]"
                >
                  Report an Issue
                </Link>
                <button
                  type="button"
                  onClick={() => onActionClick?.('track')}
                  className="cursor-pointer rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors duration-200 hover:bg-[var(--bg-subtle)]"
                >
                  Track Complaint
                </button>
              </div>

              <div className="mt-7 grid grid-cols-3 gap-4 border-t border-[var(--border-subtle)] pt-5">
                <div>
                  <span className="block text-xs text-[var(--text-muted)]">
                    AI Triage
                  </span>
                  <span className="mt-0.5 block text-sm font-semibold text-[var(--text-primary)]">
                    Server /api
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-[var(--text-muted)]">
                    Database
                  </span>
                  <span className="mt-0.5 block text-sm font-semibold text-[var(--text-primary)]">
                    {isConfigured ? 'Firestore Live' : 'Firebase Ready'}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-[var(--text-muted)]">
                    Access
                  </span>
                  <span className="mt-0.5 block text-sm font-semibold text-[var(--accent)] dark:text-[var(--accent)]">
                    Student & Admin
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Platform Workflow Overview */}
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

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-card)] py-6 transition-colors duration-200">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-[var(--text-muted)] sm:flex-row sm:px-6 lg:px-8">
          <span className="font-medium text-[var(--text-secondary)]">
            CampusFix AI — Campus Complaint & Maintenance Management
          </span>
          <span>Powered by React, Firebase & Gemini API</span>
        </div>
      </footer>
    </div>
  )
}
