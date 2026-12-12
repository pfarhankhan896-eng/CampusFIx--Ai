import { useState } from 'react'

const WORKFLOW_STAGES = [
  {
    id: 'report',
    step: '01',
    title: 'Report Issue',
    subtitle: 'Authenticated Student Submission',
    description:
      'Students sign in via Firebase Authentication and submit building, exact room details, category, description, and an optional photo preview on /report.',
    highlights: [
      { label: 'Ticket Generation', value: 'Unique tracking ID assigned on submit' },
      { label: 'Storage', value: 'Cloud Firestore under student UID' },
      { label: 'Resilience', value: 'Local backup preserved if cloud fails' },
    ],
  },
  {
    id: 'analyze',
    step: '02',
    title: 'Gemini AI Analysis',
    subtitle: 'Server-Side Triage (/api/analyze-complaint)',
    description:
      'A Vercel serverless endpoint inspects the complaint description and location using GEMINI_API_KEY strictly on the server—never exposed to the browser.',
    highlights: [
      { label: 'Structured Output', value: 'Category, urgency, department & action' },
      { label: 'Validation', value: 'Schema-checked before saving' },
      { label: 'Fallback', value: 'Submission still completes if AI is unavailable' },
    ],
  },
  {
    id: 'resolve',
    step: '03',
    title: 'Maintenance Resolution',
    subtitle: 'Admin Queue & Live Status Tracking',
    description:
      'Authorized campus administrators review real Firestore complaints in /admin, filter by building or status, and update progress through to completion.',
    highlights: [
      { label: 'Role Security', value: 'Firestore rules enforce admin-only updates' },
      { label: 'Lifecycle', value: 'Open → In Progress → Resolved' },
      { label: 'Visibility', value: 'Updates reflect in student tracking' },
    ],
  },
]

export default function CampusMapTelemetry() {
  const [activeId, setActiveId] = useState(WORKFLOW_STAGES[0].id)
  const activeStage =
    WORKFLOW_STAGES.find((stage) => stage.id === activeId) || WORKFLOW_STAGES[0]

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 transition-colors duration-200 sm:p-5">
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-divider)] pb-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
          <span className="text-sm font-semibold text-[var(--text-primary)]">
            Report Issue → Gemini AI Analysis → Maintenance Resolution
          </span>
        </div>
        <span className="rounded-full border border-[var(--accent-border)] bg-[var(--accent-tint)] px-2.5 py-0.5 text-xs font-medium text-[var(--accent)] dark:text-[var(--accent)]">
          End-to-End Workflow
        </span>
      </div>

      {/* Interactive 3-Stage Flow Selector */}
      <div className="grid gap-3 sm:grid-cols-3">
        {WORKFLOW_STAGES.map((stage) => {
          const isSelected = stage.id === activeStage.id
          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => setActiveId(stage.id)}
              aria-pressed={isSelected}
              className={`cursor-pointer rounded-lg border p-3.5 text-left transition-colors duration-200 ${
                isSelected
                  ? 'border-[var(--accent)] bg-[var(--accent-tint)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-[var(--border-input)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded text-xs font-bold ${
                    isSelected
                      ? 'bg-[var(--accent)] text-white'
                      : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
                  }`}
                >
                  {stage.step}
                </span>
                <span className="text-[11px] font-medium text-[var(--text-muted)]">
                  Step {stage.step}
                </span>
              </div>
              <p className="mt-2.5 text-sm font-semibold text-[var(--text-primary)]">
                {stage.title}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {stage.subtitle}
              </p>
            </button>
          )
        })}
      </div>

      {/* Selected Stage Details */}
      <div className="mt-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 transition-colors duration-200">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--accent)] dark:text-[var(--accent)]">
            Stage {activeStage.step} • {activeStage.title}
          </span>
          <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
            {activeStage.subtitle}
          </span>
        </div>

        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          {activeStage.description}
        </p>

        <div className="mt-4 grid gap-3 border-t border-[var(--border-divider)] pt-3 sm:grid-cols-3">
          {activeStage.highlights.map((item) => (
            <div
              key={item.label}
              className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2.5"
            >
              <span className="block text-[11px] font-medium text-[var(--text-muted)]">
                {item.label}
              </span>
              <span className="mt-0.5 block text-xs font-medium text-[var(--text-primary)]">
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Architecture Footer Bar */}
      <div className="mt-3.5 grid gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-xs sm:grid-cols-3">
        <div>
          <span className="block text-[11px] text-[var(--text-muted)]">
            Authentication
          </span>
          <span className="font-medium text-[var(--text-primary)]">
            Firebase Email & Password
          </span>
        </div>
        <div>
          <span className="block text-[11px] text-[var(--text-muted)]">
            AI Processing
          </span>
          <span className="font-medium text-[var(--text-primary)]">
            Serverless Gemini Endpoint
          </span>
        </div>
        <div>
          <span className="block text-[11px] text-[var(--text-muted)]">
            Dashboard Data
          </span>
          <span className="font-medium text-[var(--text-primary)]">
            Live Cloud Firestore Records
          </span>
        </div>
      </div>
    </div>
  )
}
