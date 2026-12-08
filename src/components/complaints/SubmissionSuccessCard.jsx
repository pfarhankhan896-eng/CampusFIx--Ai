import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatDate } from '../../utilities/formatDate'
import StatusBadge from '../common/StatusBadge'
import AiAnalysisPanel from './AiAnalysisPanel'

export default function SubmissionSuccessCard({ complaint, onReset }) {
  const [copied, setCopied] = useState(false)
  const isCloudSaved = Boolean(complaint.cloudSaved)

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(complaint.trackingId)
      setCopied(true)
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = complaint.trackingId
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
      setCopied(true)
    }

    window.setTimeout(() => setCopied(false), 2500)
  }

  return (
    <section
      className={`mx-auto max-w-3xl rounded-2xl border bg-[#0d1016] p-6 sm:p-10 ${
        isCloudSaved
          ? 'border-[#b8ff29]/35 shadow-[0_0_80px_rgba(184,255,41,0.1)]'
          : 'border-amber-400/40 shadow-[0_0_80px_rgba(251,191,36,0.08)]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        {isCloudSaved ? (
          <span className="inline-flex items-center gap-2 rounded-full border border-[#b8ff29]/30 bg-[#b8ff29]/10 px-3 py-1 font-mono text-[11px] font-bold tracking-widest text-[#b8ff29] uppercase">
            <span className="h-2 w-2 rounded-full bg-[#b8ff29]" />
            Saved to Firestore
          </span>
        ) : (
          <span className="inline-flex items-center gap-2 rounded-full border border-rose-500/40 bg-rose-500/15 px-3 py-1 font-mono text-[11px] font-bold tracking-widest text-rose-300 uppercase">
            <span className="h-2 w-2 rounded-full bg-rose-400" />
            Cloud Save Failed • Preserved Locally
          </span>
        )}
        <StatusBadge status={complaint.status} label="Open // Queued" />
      </div>

      <h1 className="mt-5 text-3xl font-black tracking-tight text-white uppercase sm:text-4xl">
        {isCloudSaved
          ? 'Report Submitted Successfully'
          : 'Saved Locally (Cloud Sync Failed)'}
      </h1>
      <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">
        {isCloudSaved
          ? 'Your complaint has been saved to Cloud Firestore under your student account. Keep your tracking ID below.'
          : 'We could not reach or write to Cloud Firestore, so your complaint was preserved locally in this browser to prevent data loss.'}
      </p>

      {/* Explicit Cloud Failure Error Banner */}
      {!isCloudSaved && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 font-mono text-xs leading-relaxed text-rose-200"
        >
          <span className="font-bold text-rose-300">FIRESTORE ERROR:</span>{' '}
          {complaint.cloudError ||
            'Unable to save to Cloud Firestore. Complaint preserved in localStorage.'}
        </div>
      )}

      {/* Tracking ID Highlight Box */}
      <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-xl border border-[#b8ff29]/40 bg-[#08090c] p-5 sm:flex-row sm:items-center">
        <div>
          <span className="block font-mono text-[11px] tracking-widest text-zinc-500 uppercase">
            Unique Tracking ID
          </span>
          <p className="mt-1 font-mono text-2xl font-black tracking-wider text-[#b8ff29] sm:text-3xl">
            {complaint.trackingId}
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyId}
          className="cursor-pointer rounded-xl bg-[#b8ff29] px-5 py-2.5 font-mono text-xs font-extrabold tracking-wider text-black uppercase shadow-[0_0_20px_rgba(184,255,41,0.28)] transition hover:bg-[#c8ff57]"
        >
          {copied ? 'Copied to Clipboard ✓' : 'Copy Tracking ID'}
        </button>
      </div>

      {/* Storage Mode & Photo Status Notice */}
      <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 font-mono text-xs text-zinc-400">
        {isCloudSaved ? (
          <>
            <span className="font-bold text-zinc-200">CLOUD FIRESTORE:</span>{' '}
            Stored under your authenticated UID.
            {complaint.hasPhotoAttachment
              ? ' Photo preview is shown locally below; cloud image upload activates once Firebase Storage is configured.'
              : ''}
          </>
        ) : (
          <>
            <span className="font-bold text-zinc-200">LOCAL FALLBACK:</span>{' '}
            Preserved in browser <code>localStorage</code>. It has not been
            written to Cloud Firestore.
          </>
        )}
      </div>

      {/* Gemini AI Triage Result */}
      <div className="mt-5">
        <AiAnalysisPanel
          aiAnalysis={complaint.aiAnalysis}
          aiAnalysisStatus={complaint.aiAnalysisStatus}
          aiError={complaint.aiError}
        />
      </div>

      {/* Submitted Ticket Summary */}
      <div className="mt-6 grid gap-4 rounded-xl border border-white/10 bg-[#08090c] p-5 sm:grid-cols-2">
        <div>
          <span className="block font-mono text-[10px] tracking-widest text-zinc-500 uppercase">
            Reported By
          </span>
          <p className="mt-1 text-sm font-medium text-white">
            {complaint.studentName}
          </p>
          {complaint.contactInfo && (
            <p className="mt-0.5 text-xs text-zinc-400">
              {complaint.contactInfo}
            </p>
          )}
        </div>

        <div>
          <span className="block font-mono text-[10px] tracking-widest text-zinc-500 uppercase">
            Category & Date
          </span>
          <p className="mt-1 text-sm font-medium text-white">
            {complaint.category}
          </p>
          <p className="mt-0.5 font-mono text-xs text-zinc-400">
            {formatDate(complaint.createdAt)}
          </p>
        </div>

        <div className="sm:col-span-2">
          <span className="block font-mono text-[10px] tracking-widest text-zinc-500 uppercase">
            Campus Location
          </span>
          <p className="mt-1 text-sm font-medium text-white">
            {complaint.building} — {complaint.locationDetails}
          </p>
        </div>

        <div className="sm:col-span-2">
          <span className="block font-mono text-[10px] tracking-widest text-zinc-500 uppercase">
            Issue Summary
          </span>
          <p className="mt-1 text-sm font-semibold text-zinc-100">
            {complaint.title}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-zinc-400">
            {complaint.description}
          </p>
        </div>

        {complaint.photoDataUrl && (
          <div className="sm:col-span-2">
            <span className="block font-mono text-[10px] tracking-widest text-zinc-500 uppercase">
              Attached Evidence ({complaint.photoName})
            </span>
            <img
              src={complaint.photoDataUrl}
              alt="Submitted issue preview"
              className="mt-2 max-h-52 rounded-lg border border-white/10 object-cover"
            />
          </div>
        )}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/"
          className="rounded-xl border border-white/15 bg-white/[0.03] px-5 py-3 text-xs font-bold tracking-wider text-zinc-200 uppercase transition hover:border-white/30 hover:text-white"
        >
          ← Back to Home
        </Link>
        <button
          type="button"
          onClick={onReset}
          className="cursor-pointer rounded-xl bg-white px-5 py-3 text-xs font-extrabold tracking-wider text-black uppercase transition hover:bg-[#b8ff29]"
        >
          Report Another Issue
        </button>
      </div>
    </section>
  )
}
