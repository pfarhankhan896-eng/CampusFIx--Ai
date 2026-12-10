import { useState } from 'react'
import StatusBadge from '../common/StatusBadge'

/**
 * Illustrative demo incidents for the interactive campus map preview.
 * Real student/admin complaints load from Firestore on /report and /admin.
 */
const DEMO_INCIDENTS = [
  {
    id: 'CF-204',
    zone: 'Engineering Block B — Lab 204',
    shortLabel: 'Engineering B',
    title: 'Ceiling water leak near overhead LED panel',
    category: 'Electrical',
    priority: 'High',
    status: 'critical',
    assignedCrew: 'Electrical Maintenance',
    eta: '15 mins',
    summary:
      'Moisture reported near 240V lighting fixture. Recommended isolating circuit breaker before pipe repair.',
    coords: { x: 24, y: 34 },
    time: '2m ago',
  },
  {
    id: 'CF-189',
    zone: 'Central Library — Level 3 West',
    shortLabel: 'Library',
    title: 'Wi-Fi access point offline in study wing',
    category: 'IT & Wi-Fi',
    priority: 'Medium',
    status: 'in_progress',
    assignedCrew: 'Campus IT & Networking',
    eta: '30 mins',
    summary:
      'Connectivity drop reported in Level 3 West Wing. Ticket routed to networking team for AP reset.',
    coords: { x: 63, y: 28 },
    time: '9m ago',
  },
  {
    id: 'CF-176',
    zone: 'North Hostel — Corridor 1C',
    shortLabel: 'North Hostel',
    title: 'Stairwell emergency light flickering',
    category: 'Safety & Security',
    priority: 'Medium',
    status: 'open',
    assignedCrew: 'Evening Facilities Crew',
    eta: '45 mins',
    summary:
      'Ballast replacement needed in stairwell 1C to maintain safe nighttime visibility.',
    coords: { x: 46, y: 71 },
    time: '24m ago',
  },
  {
    id: 'CF-162',
    zone: 'Science Quad — Auditorium',
    shortLabel: 'Science Quad',
    title: 'HVAC chiller rattling & warm airflow',
    category: 'Other',
    priority: 'Low',
    status: 'resolved',
    assignedCrew: 'Mechanical Team A',
    eta: 'Completed',
    summary:
      'Damper actuator recalibrated and verified operational by facilities technician.',
    coords: { x: 76, y: 65 },
    time: '1h ago',
  },
]

export default function CampusMapTelemetry() {
  const [activeId, setActiveId] = useState(DEMO_INCIDENTS[0].id)
  const activeIncident =
    DEMO_INCIDENTS.find((item) => item.id === activeId) || DEMO_INCIDENTS[0]

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 transition-colors duration-200 sm:p-5">
      {/* Header */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-divider)] pb-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
          <span className="text-sm font-semibold text-[var(--text-primary)]">
            Campus Issue Map Overview
          </span>
        </div>
        <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
          Illustrative Demo Data
        </span>
      </div>

      {/* Campus Map + Selected Inspection Card */}
      <div className="overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
        <div className="relative aspect-[16/9] w-full">
          <svg
            viewBox="0 0 800 450"
            className="h-full w-full select-none"
            role="img"
            aria-label="Interactive Campus Maintenance Map"
          >
            <rect width="800" height="450" fill="var(--bg-app)" />

            {/* Campus Perimeter & Walkways */}
            <rect
              x="56"
              y="52"
              width="688"
              height="352"
              rx="10"
              fill="var(--bg-card)"
              stroke="var(--border-subtle)"
              strokeWidth="1.5"
            />
            <path
              d="M 88 228 L 712 228 M 395 70 L 395 386 M 200 154 L 520 315"
              fill="none"
              stroke="var(--map-road)"
              strokeWidth="3.5"
              strokeLinecap="round"
            />

            {/* Building 1: Engineering Block */}
            <g>
              <rect
                x="105"
                y="92"
                width="175"
                height="100"
                rx="6"
                fill="var(--bg-subtle)"
                stroke="var(--border-input)"
                strokeWidth="1.5"
              />
              <text
                x="120"
                y="176"
                fill="var(--text-secondary)"
                fontSize="12"
                fontWeight="600"
              >
                Engineering Block B
              </text>
            </g>

            {/* Building 2: Central Library */}
            <g>
              <rect
                x="430"
                y="82"
                width="195"
                height="105"
                rx="6"
                fill="var(--bg-subtle)"
                stroke="var(--border-input)"
                strokeWidth="1.5"
              />
              <text
                x="448"
                y="170"
                fill="var(--text-secondary)"
                fontSize="12"
                fontWeight="600"
              >
                Central Library
              </text>
            </g>

            {/* Building 3: North Hostel */}
            <g>
              <rect
                x="235"
                y="266"
                width="205"
                height="98"
                rx="6"
                fill="var(--bg-subtle)"
                stroke="var(--border-input)"
                strokeWidth="1.5"
              />
              <text
                x="252"
                y="348"
                fill="var(--text-secondary)"
                fontSize="12"
                fontWeight="600"
              >
                North Hostel
              </text>
            </g>

            {/* Building 4: Science Quad */}
            <g>
              <rect
                x="525"
                y="256"
                width="175"
                height="104"
                rx="6"
                fill="var(--bg-subtle)"
                stroke="var(--border-input)"
                strokeWidth="1.5"
              />
              <text
                x="542"
                y="344"
                fill="var(--text-secondary)"
                fontSize="12"
                fontWeight="600"
              >
                Science Quad
              </text>
            </g>

            <text
              x="64"
              y="36"
              fill="var(--text-muted)"
              fontSize="11"
              fontWeight="500"
            >
              Select a building pin to inspect sample AI triage details
            </text>
          </svg>

          {/* Clickable Building Issue Markers */}
          {DEMO_INCIDENTS.map((incident) => {
            const isSelected = incident.id === activeIncident.id
            const dotColor =
              incident.status === 'critical'
                ? 'bg-rose-600 dark:bg-rose-500'
                : incident.status === 'resolved'
                  ? 'bg-emerald-600 dark:bg-emerald-500'
                  : 'bg-[var(--accent)]'

            return (
              <button
                key={incident.id}
                type="button"
                onClick={() => setActiveId(incident.id)}
                style={{
                  left: `${incident.coords.x}%`,
                  top: `${incident.coords.y}%`,
                }}
                className="group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer focus:outline-none"
                aria-label={`Inspect ${incident.id} ${incident.title}`}
              >
                <span
                  className={`mx-auto flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-[var(--bg-card)] transition-transform ${dotColor} ${
                    isSelected
                      ? 'scale-125 ring-2 ring-[var(--accent)]/40'
                      : 'group-hover:scale-110'
                  }`}
                />
                <span
                  className={`mt-1 block rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors duration-200 ${
                    isSelected
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                      : 'border-[var(--border-input)] bg-[var(--bg-card)] text-[var(--text-secondary)] group-hover:border-[var(--accent)]'
                  }`}
                >
                  {incident.shortLabel}
                </span>
              </button>
            )
          })}
        </div>

        {/* Selected Incident Summary Panel */}
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 transition-colors duration-200">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[var(--accent)] dark:text-[#8BB8DE]">
                AI Triage Preview • {activeIncident.id}
              </span>
              <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                Priority: {activeIncident.priority}
              </span>
            </div>
            <StatusBadge status={activeIncident.status} />
          </div>

          <p className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
            {activeIncident.title}
          </p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            {activeIncident.zone}
          </p>

          <p className="mt-2.5 rounded-lg border border-[var(--border-divider)] bg-[var(--bg-subtle)] p-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            {activeIncident.summary}
          </p>

          <div className="mt-3 grid grid-cols-3 gap-3 border-t border-[var(--border-divider)] pt-2.5 text-xs">
            <div>
              <span className="block text-[11px] text-[var(--text-muted)]">
                Category
              </span>
              <span className="font-medium text-[var(--text-primary)]">
                {activeIncident.category}
              </span>
            </div>
            <div>
              <span className="block text-[11px] text-[var(--text-muted)]">
                Department
              </span>
              <span className="font-medium text-[var(--text-primary)]">
                {activeIncident.assignedCrew}
              </span>
            </div>
            <div>
              <span className="block text-[11px] text-[var(--text-muted)]">
                Target ETA
              </span>
              <span className="font-medium text-[var(--text-primary)]">
                {activeIncident.eta}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Compact Recent Maintenance Activity Feed */}
      <div className="mt-3.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 transition-colors duration-200">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold text-[var(--text-secondary)]">
            Recent Campus Activity (Demo)
          </span>
          <span className="text-xs text-[var(--text-muted)]">
            4 sample tickets
          </span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {DEMO_INCIDENTS.map((item) => {
            const selected = item.id === activeIncident.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveId(item.id)}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors duration-200 ${
                  selected
                    ? 'border-[var(--accent)] bg-[var(--accent-tint)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--border-input)]'
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                    <span className="mr-1.5 font-semibold text-[var(--accent)] dark:text-[#8BB8DE]">
                      {item.id}
                    </span>
                    {item.title}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                    {item.assignedCrew} • {item.time}
                  </p>
                </div>
                <StatusBadge status={item.status} />
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
