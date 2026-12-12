const FEATURES = [
  {
    tag: 'AI Triage',
    title: 'Smart Category & Priority Detection',
    description:
      'Gemini evaluates issue descriptions and locations to recommend Low, Medium, or High priority and suggest the right campus department.',
  },
  {
    tag: 'Campus Mapping',
    title: 'Building & Room Precision',
    description:
      'Capture exact building names, floors, and room numbers so maintenance teams arrive prepared on the first visit.',
  },
  {
    tag: 'Tracking IDs',
    title: 'Instant Ticket Receipts',
    description:
      'Every submission receives a unique tracking ID so students can monitor Open, In Progress, and Resolved status updates.',
  },
  {
    tag: 'Server-Side Security',
    title: 'Protected API Boundaries',
    description:
      'AI requests run strictly inside Vercel serverless functions under /api so API credentials never reach the browser.',
  },
  {
    tag: 'Reliability',
    title: 'Resilient Complaint Saving',
    description:
      'Complaints still submit reliably even if AI triage is unavailable, with clear status indicators and local fallback protection.',
  },
  {
    tag: 'Role Separation',
    title: 'Student & Admin Workspaces',
    description:
      'Students view only their own complaints while authorized campus administrators manage the full maintenance queue.',
  },
]

export default function KeyFeaturesSection() {
  return (
    <section
      id="features"
      className="border-t border-[var(--border-subtle)] bg-[var(--bg-app)] py-10 transition-colors duration-200 sm:py-12"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-[var(--accent)] dark:text-[var(--accent)]">
            Key Features
          </p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Built for everyday campus operations
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            Designed around university maintenance workflows—clear
            accountability for staff and transparent status updates for
            students.
          </p>
        </div>

        <div className="mt-7 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 transition-colors duration-200 hover:border-[var(--accent)]/50"
            >
              <span className="inline-block rounded-md border border-[var(--accent-border)] bg-[var(--accent-tint)] px-2.5 py-0.5 text-xs font-medium text-[var(--accent)] dark:text-[var(--accent)]">
                {feature.tag}
              </span>
              <h3 className="mt-3 text-base font-semibold text-[var(--text-primary)]">
                {feature.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
