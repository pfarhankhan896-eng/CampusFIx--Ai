const PIPELINE_STAGES = [
  {
    step: 'Step 1',
    label: 'Report Issue',
    content:
      'Students provide a title, campus building, room details, category, and plain-text description on /report.',
  },
  {
    step: 'Step 2',
    label: 'Gemini AI Analysis (/api/analyze-complaint)',
    content:
      'The server endpoint validates the input and calls Gemini using GEMINI_API_KEY on the server to classify category, urgency, department, and suggested action.',
  },
  {
    step: 'Step 3',
    label: 'Maintenance Resolution',
    content:
      'Validated triage data is saved alongside the Firestore complaint record so admins can prioritize repairs and update status through resolution.',
  },
]

export default function AiWorkflowSection() {
  return (
    <section
      id="ai-workflow"
      className="border-t border-[var(--border-subtle)] bg-[var(--bg-card)] py-10 transition-colors duration-200 sm:py-12"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold text-[var(--accent)] dark:text-[var(--accent)]">
              AI Intelligence Workflow
            </p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Clear triage from plain-text reports
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              Students describe what they see in everyday language. CampusFix AI
              turns those notes into consistent priority levels, department
              routing, and actionable first steps for technicians.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[var(--border-divider)] pt-5">
              <div>
                <p className="text-lg font-bold text-[var(--text-primary)]">
                  Low / Med / High
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  Validated priority levels
                </p>
              </div>
              <div>
                <p className="text-lg font-bold text-[var(--accent)] dark:text-[var(--accent)]">
                  Server-Only
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  API key isolated in /api
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3 lg:col-span-7">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                Report Issue → Gemini AI Analysis → Maintenance Resolution
              </span>
              <span className="rounded-full border border-[var(--accent-border)] bg-[var(--accent-tint)] px-2.5 py-0.5 text-xs font-medium text-[var(--accent)] dark:text-[var(--accent)]">
                Serverless Pipeline
              </span>
            </div>

            {PIPELINE_STAGES.map((stage) => (
              <div
                key={stage.step}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 transition-colors duration-200"
              >
                <span className="text-xs font-semibold text-[var(--accent)] dark:text-[var(--accent)]">
                  {stage.step} — {stage.label}
                </span>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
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
