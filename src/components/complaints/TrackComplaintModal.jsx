import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import {
  findComplaintByTrackingId,
  loadComplaintsWithStatus,
} from '../../services/complaintService'
import { formatDate } from '../../utilities/formatDate'
import StatusBadge from '../common/StatusBadge'
import AiAnalysisPanel, { PriorityBadge } from './AiAnalysisPanel'

export default function TrackComplaintModal({ isOpen, onClose }) {
  const { user } = useAuth()
  const [trackingQuery, setTrackingQuery] = useState('')
  const [recentComplaints, setRecentComplaints] = useState([])
  const [selectedComplaint, setSelectedComplaint] = useState(null)
  const [notFoundMessage, setNotFoundMessage] = useState('')
  const [cloudError, setCloudError] = useState('')

  useEffect(() => {
    if (!isOpen) return undefined

    let active = true
    loadComplaintsWithStatus({ uid: user?.uid }).then(
      ({ complaints, cloudError: loadError }) => {
        if (!active) return
        setRecentComplaints(complaints)
        setCloudError(loadError || '')
        setSelectedComplaint((prev) => {
          if (!prev) return null
          return (
            complaints.find(
              (item) =>
                item.trackingId?.toUpperCase() ===
                prev.trackingId?.toUpperCase()
            ) || prev
          )
        })
      }
    )

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)

    return () => {
      active = false
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen, onClose, user?.uid])

  if (!isOpen) return null

  const handleLookup = async (event) => {
    event.preventDefault()
    setNotFoundMessage('')

    const cleaned = trackingQuery.trim().toUpperCase()
    if (!cleaned) {
      setSelectedComplaint(null)
      setNotFoundMessage('Enter a tracking ID such as CF-26-XXXXXX.')
      return
    }

    const { complaint, cloudError: lookupError } =
      await findComplaintByTrackingId(cleaned, { uid: user?.uid })
    if (lookupError) {
      setCloudError(lookupError)
    }

    if (!complaint) {
      setSelectedComplaint(null)
      setNotFoundMessage(`No complaint found for "${cleaned}".`)
      return
    }

    setSelectedComplaint(complaint)
  }

  const handleSelectRecent = (complaint) => {
    setTrackingQuery(complaint.trackingId)
    setSelectedComplaint(complaint)
    setNotFoundMessage('')
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="track-modal-title"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#b8ff29]/40 bg-[#0d1016] p-6 shadow-[0_0_60px_rgba(184,255,41,0.16)]"
      >
        <div className="flex items-center justify-between">
          <span className="font-mono text-[11px] font-bold tracking-widest text-[#b8ff29] uppercase">
            {user
              ? 'Firestore + Local Lookup'
              : 'Local Lookup // Sign In For Cloud'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md border border-white/10 px-2 py-0.5 font-mono text-xs text-zinc-400 hover:border-white/30 hover:text-white"
          >
            ESC
          </button>
        </div>

        <h3
          id="track-modal-title"
          className="mt-3 text-xl font-black tracking-tight text-white uppercase"
        >
          Track Your Complaint
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
          {user
            ? 'Search your Cloud Firestore tickets and locally saved browser submissions by Tracking ID.'
            : 'Searching complaints saved on this browser. Sign in to view your Cloud Firestore tickets.'}
        </p>

        <form onSubmit={handleLookup} className="mt-4 flex gap-2.5">
          <input
            type="text"
            value={trackingQuery}
            onChange={(e) => setTrackingQuery(e.target.value)}
            placeholder="Enter Tracking ID (e.g. CF-26-...)"
            className="flex-1 rounded-xl border border-white/15 bg-[#08090c] px-3.5 py-2.5 font-mono text-xs text-white uppercase placeholder:normal-case placeholder-zinc-600 focus:border-[#b8ff29] focus:outline-none"
          />
          <button
            type="submit"
            className="cursor-pointer rounded-xl bg-[#b8ff29] px-4 py-2.5 font-mono text-xs font-extrabold tracking-wider text-black uppercase hover:bg-[#c8ff57]"
          >
            Find
          </button>
        </form>

        {cloudError && (
          <p className="mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 font-mono text-xs text-rose-200">
            {cloudError}
          </p>
        )}

        {notFoundMessage && (
          <p className="mt-3 rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 font-mono text-xs text-amber-300">
            {notFoundMessage}
          </p>
        )}

        {selectedComplaint && (
          <div className="mt-4 rounded-xl border border-[#b8ff29]/30 bg-[#08090c] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold text-[#b8ff29]">
                  {selectedComplaint.trackingId}
                </span>
                <span className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9px] text-zinc-400 uppercase">
                  {selectedComplaint.storageMode === 'firestore'
                    ? 'Cloud'
                    : 'Local'}
                </span>
                <PriorityBadge priority={selectedComplaint.priority} />
              </div>
              <StatusBadge status={selectedComplaint.status} />
            </div>
            <p className="mt-2 text-sm font-semibold text-white">
              {selectedComplaint.title}
            </p>
            <p className="mt-1 font-mono text-[11px] text-zinc-400">
              {selectedComplaint.building} — {selectedComplaint.locationDetails}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-zinc-300">
              {selectedComplaint.description}
            </p>
            {(selectedComplaint.aiAnalysis ||
              selectedComplaint.aiAnalysisStatus === 'unavailable') && (
              <div className="mt-3">
                <AiAnalysisPanel
                  aiAnalysis={selectedComplaint.aiAnalysis}
                  aiAnalysisStatus={selectedComplaint.aiAnalysisStatus}
                  aiError={selectedComplaint.aiError}
                  compact
                />
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 font-mono text-[10px] text-zinc-500">
              <span>
                {selectedComplaint.category} • {selectedComplaint.studentName}
              </span>
              <span>{formatDate(selectedComplaint.createdAt)}</span>
            </div>
            {selectedComplaint.photoDataUrl && (
              <img
                src={selectedComplaint.photoDataUrl}
                alt="Complaint evidence"
                className="mt-3 max-h-40 rounded-lg border border-white/10 object-cover"
              />
            )}
          </div>
        )}

        {/* Recent Complaints */}
        <div className="mt-5 border-t border-white/10 pt-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
              Your Complaints ({recentComplaints.length})
            </span>
            <Link
              to="/report"
              onClick={onClose}
              className="font-mono text-[11px] font-semibold text-[#b8ff29] hover:underline"
            >
              + New Report
            </Link>
          </div>

          {recentComplaints.length === 0 ? (
            <p className="mt-2 text-xs text-zinc-500">
              No submitted complaints found yet.
            </p>
          ) : (
            <div className="mt-2.5 max-h-44 space-y-2 overflow-y-auto pr-1">
              {recentComplaints.map((item) => (
                <button
                  key={item.trackingId}
                  type="button"
                  onClick={() => handleSelectRecent(item)}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#08090c] px-3 py-2 text-left transition hover:border-[#b8ff29]/45"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-white">
                      <span className="mr-1.5 font-mono text-[#b8ff29]">
                        {item.trackingId}
                      </span>
                      {item.title}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[10px] text-zinc-500">
                      {item.storageMode === 'firestore' ? 'Cloud' : 'Local'} •{' '}
                      {item.building} • {formatDate(item.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={item.status} />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
