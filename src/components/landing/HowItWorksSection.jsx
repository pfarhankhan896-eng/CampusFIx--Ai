const STEPS = [
  {
    number: '1',
    phase: 'Report',
    title: 'Submit an Issue in Seconds',
    description:
      'Students or staff log maintenance requests with building details, a clear description, and an optional photo from any device.',
    meta: 'Firebase Auth & Storage Ready',
  },
  {
    number: '2',
    phase: 'AI Analysis',
    title: 'Automatic Priority & Routing',
    description:
      'Our server-side Gemini endpoint classifies category, urgency (Low, Medium, or High), and recommended campus department.',
    meta: 'Secure Server Endpoint',
  },
  {
    number: '3',
    phase: 'Resolution',
    title: 'Track Progress to Closure',
    description:
      'Campus maintenance teams review prioritized tickets in the Admin Dashboard and update statuses as repairs are completed.',
    meta: 'Real-Time Firestore Sync',
  },
]

export default function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="border-t border-[var(--border-subtle)] bg-[var(--bg-card)] py-10 transition-colors duration-200 sm:py-12"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold text-[var(--accent)] dark:text-[var(--accent)]">
              How It Works
            </p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Report, analyze, and resolve campus issues
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
            Replace scattered emails and paper slips with a single structured
            workflow from student report to verified repair.
          </p>
        </div>

        <div className="mt-7 grid gap-5 lg:grid-cols-3">
          {STEPS.map((step) => (
            <div
              key={step.number}
              className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-5 transition-colors duration-200"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--accent-tint)] text-xs font-bold text-[var(--accent)] dark:text-[var(--accent)]">
                    {step.number}
                  </span>
                  <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                    {step.phase}
                  </span>
                </div>

                <h3 className="mt-4 text-base font-semibold text-[var(--text-primary)]">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {step.description}
                </p>
              </div>

              <div className="mt-5 border-t border-[var(--border-divider)] pt-3 text-xs font-medium text-[var(--text-muted)]">
                {step.meta}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
