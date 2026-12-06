import { useState } from 'react'
import StatusBadge from '../common/StatusBadge'

/**
 * Illustrative demo incidents for the interactive campus telemetry preview.
 * Real live incidents will load from Firestore in Stage 3.
 */
const DEMO_INCIDENTS = [
  {
    id: 'CF-204',
    zone: 'ENGINEERING BLOCK B // LAB 204',
    shortLabel: 'ENG-B',
    title: 'Ceiling water leak near overhead LED panel',
    category: 'Electrical + Plumbing',
    severity: 'CRITICAL',
    status: 'critical',
    confidence: '97.4%',
    assignedCrew: 'Facilities Rapid Unit 02',
    eta: '12 mins',
    summary:
      'Moisture detected adjacent to 240V lighting conduit. Auto-flagged for breaker isolation before pipe inspection.',
    coords: { x: 24, y: 34 },
    time: '2m ago',
  },
  {
    id: 'CF-189',
    zone: 'CENTRAL LIBRARY // LEVEL 3 WEST',
    shortLabel: 'LIB-03',
    title: 'Mesh access point offline in quiet study wing',
    category: 'IT & Wi-Fi',
    severity: 'HIGH',
    status: 'in_progress',
    confidence: '94.1%',
    assignedCrew: 'Campus NetOps Team',
    eta: '25 mins',
    summary:
      'Packet loss reported by 6 students within 10m radius. Clustered into single AP hardware fault ticket.',
    coords: { x: 63, y: 28 },
    time: '9m ago',
  },
  {
    id: 'CF-176',
    zone: 'NORTH HOSTEL // CORRIDOR 1C',
    shortLabel: 'DORM-N',
    title: 'Main stairwell emergency light flickering',
    category: 'Safety & Security',
    severity: 'MEDIUM',
    status: 'open',
    confidence: '91.8%',
    assignedCrew: 'Night Maintenance Shift',
    eta: '45 mins',
    summary:
      'Ballast degradation inferred from photo & text report. Scheduled for same-day fixture replacement.',
    coords: { x: 46, y: 71 },
    time: '24m ago',
  },
  {
    id: 'CF-162',
    zone: 'SCIENCE QUAD // AUDITORIUM',
    shortLabel: 'SCI-Q',
    title: 'HVAC chiller rattling & warm airflow',
    category: 'HVAC & Climate',
    severity: 'RESOLVED',
    status: 'resolved',
    confidence: '96.0%',
    assignedCrew: 'Mechanical Team A',
    eta: 'Closed',
    summary:
      'Damper actuator recalibrated and verified by technician photo upload.',
    coords: { x: 76, y: 65 },
    time: '1h ago',
  },
]

export default function CampusMapTelemetry() {
  const [activeId, setActiveId] = useState(DEMO_INCIDENTS[0].id)
  const activeIncident =
    DEMO_INCIDENTS.find((item) => item.id === activeId) || DEMO_INCIDENTS[0]

  return (
    <div className="relative rounded-2xl border border-white/10 bg-[#0d0f14] p-4 shadow-[0_0_80px_rgba(0,0,0,0.75)] sm:p-5">
      {/* Top Telemetry Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#b8ff29] shadow-[0_0_10px_#b8ff29]" />
          <span className="font-mono text-xs font-semibold tracking-wider text-zinc-200 uppercase">
            Campus Sector Grid // Live Telemetry
          </span>
        </div>
        <span className="rounded border border-[#b8ff29]/30 bg-[#b8ff29]/10 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-widest text-[#b8ff29] uppercase">
          Illustrative Demo Data
        </span>
      </div>

      {/* Main Tactical Map + Floating AI Panel */}
      <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#07080b]">
        {/* Subtle vertical scan sweep */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#b8ff29]/10 via-[#b8ff29]/[0.02] to-transparent animate-scan-sweep" />

        {/* Custom Architectural SVG Campus Map */}
        <div className="relative aspect-[16/11] w-full sm:aspect-[16/10]">
          <svg
            viewBox="0 0 800 500"
            className="h-full w-full select-none"
            role="img"
            aria-label="Interactive Campus Maintenance Telemetry Map"
          >
            <defs>
              <pattern
                id="campusGrid"
                width="40"
                height="40"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 40 0 L 0 0 0 40"
                  fill="none"
                  stroke="rgba(255,255,255,0.045)"
                  strokeWidth="1"
                />
              </pattern>
              <radialGradient id="limeGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#b8ff29" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#b8ff29" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Grid Background */}
            <rect width="800" height="500" fill="url(#campusGrid)" />
            <circle cx="200" cy="180" r="180" fill="url(#limeGlow)" />

            {/* Campus Perimeter & Walkways */}
            <path
              d="M 60 80 L 740 80 L 740 430 L 60 430 Z"
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeDasharray="6 6"
              strokeWidth="1.5"
            />
            {/* Main Arterial Paths */}
            <path
              d="M 90 250 L 710 250 M 395 85 L 395 420 M 190 165 L 510 345"
              fill="none"
              stroke="rgba(184,255,41,0.14)"
              strokeWidth="2"
            />

            {/* Building 1: Engineering Block */}
            <g>
              <rect
                x="105"
                y="110"
                width="175"
                height="110"
                rx="6"
                fill="#11151d"
                stroke="rgba(255,255,255,0.18)"
                strokeWidth="1.5"
              />
              <rect
                x="118"
                y="122"
                width="65"
                height="35"
                rx="2"
                fill="rgba(184,255,41,0.06)"
                stroke="rgba(184,255,41,0.22)"
              />
              <text
                x="118"
                y="206"
                fill="#71717a"
                fontSize="10"
                fontFamily="monospace"
                letterSpacing="1.5"
              >
                01 // ENGINEERING B
              </text>
            </g>

            {/* Building 2: Central Library */}
            <g>
              <rect
                x="430"
                y="95"
                width="195"
                height="115"
                rx="6"
                fill="#11151d"
                stroke="rgba(255,255,255,0.18)"
                strokeWidth="1.5"
              />
              <line
                x1="450"
                y1="130"
                x2="605"
                y2="130"
                stroke="rgba(255,255,255,0.08)"
              />
              <line
                x1="450"
                y1="152"
                x2="605"
                y2="152"
                stroke="rgba(255,255,255,0.08)"
              />
              <text
                x="445"
                y="196"
                fill="#71717a"
                fontSize="10"
                fontFamily="monospace"
                letterSpacing="1.5"
              >
                02 // CENTRAL LIBRARY
              </text>
            </g>

            {/* Building 3: North Hostel */}
            <g>
              <rect
                x="235"
                y="295"
                width="205"
                height="105"
                rx="6"
                fill="#11151d"
                stroke="rgba(255,255,255,0.18)"
                strokeWidth="1.5"
              />
              <text
                x="250"
                y="386"
                fill="#71717a"
                fontSize="10"
                fontFamily="monospace"
                letterSpacing="1.5"
              >
                03 // NORTH HOSTEL
              </text>
            </g>

            {/* Building 4: Science Quad */}
            <g>
              <rect
                x="525"
                y="280"
                width="175"
                height="115"
                rx="6"
                fill="#11151d"
                stroke="rgba(255,255,255,0.18)"
                strokeWidth="1.5"
              />
              <circle
                cx="612"
                cy="325"
                r="24"
                fill="none"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth="1.5"
              />
              <text
                x="540"
                y="382"
                fill="#71717a"
                fontSize="10"
                fontFamily="monospace"
                letterSpacing="1.5"
              >
                04 // SCIENCE QUAD
              </text>
            </g>

            {/* Coordinate HUD markers */}
            <text
              x="24"
              y="32"
              fill="#52525b"
              fontSize="10"
              fontFamily="monospace"
            >
              GRID 04 // 12.97°N 77.59°E
            </text>
            <text
              x="640"
              y="475"
              fill="#52525b"
              fontSize="10"
              fontFamily="monospace"
            >
              CLICK NODES TO INSPECT
            </text>
          </svg>

          {/* Interactive Glowing Issue Markers */}
          {DEMO_INCIDENTS.map((incident) => {
            const isSelected = incident.id === activeIncident.id
            const dotColor =
              incident.status === 'critical'
                ? 'bg-rose-400 shadow-[0_0_16px_#fb7185]'
                : incident.status === 'resolved'
                  ? 'bg-emerald-400 shadow-[0_0_14px_#34d399]'
                  : 'bg-[#b8ff29] shadow-[0_0_16px_#b8ff29]'

            const ringColor =
              incident.status === 'critical'
                ? 'border-rose-400'
                : incident.status === 'resolved'
                  ? 'border-emerald-400'
                  : 'border-[#b8ff29]'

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
                  className={`absolute inset-0 -m-2.5 rounded-full border ${ringColor} animate-pulse-ring`}
                />
                <span
                  className={`relative flex h-4 w-4 items-center justify-center rounded-full border border-black/60 transition-transform ${dotColor} ${
                    isSelected ? 'scale-125 ring-2 ring-white' : 'group-hover:scale-110'
                  }`}
                />
                <span
                  className={`mt-1.5 block rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider whitespace-nowrap transition ${
                    isSelected
                      ? 'border-[#b8ff29]/60 bg-black/90 text-[#b8ff29]'
                      : 'border-white/15 bg-black/80 text-zinc-300 group-hover:border-white/35'
                  }`}
                >
                  {incident.shortLabel}
                </span>
              </button>
            )
          })}
        </div>

        {/* Floating AI Complaint Analysis Panel */}
        <div className="animate-float-slow border-t border-white/10 bg-[#10131a]/95 p-4 backdrop-blur-xl lg:absolute lg:right-3 lg:bottom-3 lg:w-[340px] lg:rounded-xl lg:border lg:border-[#b8ff29]/30 lg:shadow-[0_12px_40px_rgba(0,0,0,0.85)]">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold tracking-widest text-[#b8ff29] uppercase">
              AI Triage Engine // {activeIncident.id}
            </span>
            <StatusBadge
              status={activeIncident.status}
              label={activeIncident.severity}
            />
          </div>

          <p className="mt-2 text-sm font-semibold text-white">
            {activeIncident.title}
          </p>
          <p className="mt-0.5 font-mono text-[11px] text-zinc-400">
            {activeIncident.zone}
          </p>

          <p className="mt-2.5 rounded-lg border border-white/10 bg-black/40 p-2.5 text-xs leading-relaxed text-zinc-300">
            {activeIncident.summary}
          </p>

          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/10 pt-2.5 font-mono text-[10px]">
            <div>
              <span className="block text-zinc-500 uppercase">Category</span>
              <span className="font-semibold text-zinc-200">
                {activeIncident.category}
              </span>
            </div>
            <div>
              <span className="block text-zinc-500 uppercase">Confidence</span>
              <span className="font-semibold text-[#b8ff29]">
                {activeIncident.confidence}
              </span>
            </div>
            <div>
              <span className="block text-zinc-500 uppercase">Dispatch</span>
              <span className="font-semibold text-zinc-200">
                {activeIncident.eta}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Compact Maintenance Activity Feed */}
      <div className="mt-4 rounded-xl border border-white/10 bg-[#090b0f] p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="font-mono text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
            Maintenance Activity Feed (Demo)
          </span>
          <span className="font-mono text-[11px] text-zinc-500">
            4 Active Signals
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
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition ${
                  selected
                    ? 'border-[#b8ff29]/45 bg-[#b8ff29]/[0.07]'
                    : 'border-white/5 bg-white/[0.02] hover:border-white/15'
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-zinc-100">
                    <span className="mr-1.5 font-mono text-[#b8ff29]">
                      {item.id}
                    </span>
                    {item.title}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-[10px] text-zinc-500">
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
