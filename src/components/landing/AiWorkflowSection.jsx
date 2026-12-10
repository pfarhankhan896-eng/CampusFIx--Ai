const PIPELINE_STAGES = [
  {
    step: 'Step 1',
    label: 'Student Report Input',
    content:
      '"Water is dripping from the ceiling near the overhead light fixture in Engineering Block B, Room 204."',
  },
  {
    step: 'Step 2',
    label: 'Server-Side Triage (/api/analyze-complaint)',
    content:
      'Validates description and campus location, then calls Gemini securely on the server using GEMINI_API_KEY.',
  },
  {
    step: 'Step 3',
    label: 'Structured Output (Sample)',
    content:
      'Category: Electrical • Priority: High • Department: Electrical Maintenance • Action: Isolate circuit breaker and inspect ceiling pipe.',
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
            <p className="text-xs font-semibold text-[var(--accent)] dark:text-[#8BB8DE]">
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
                <p className="text-lg font-bold text-[var(--accent)] dark:text-[#8BB8DE]">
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
                Sample Triage Workflow
              </span>
              <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                Illustrative Example
              </span>
            </div>

            {PIPELINE_STAGES.map((stage) => (
              <div
                key={stage.step}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 transition-colors duration-200"
              >
                <span className="text-xs font-semibold text-[var(--accent)] dark:text-[#8BB8DE]">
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
