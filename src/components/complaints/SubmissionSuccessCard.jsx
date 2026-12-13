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
    <section className="mx-auto max-w-3xl rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 transition-colors duration-200 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {isCloudSaved ? (
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 dark:border-emerald-700/60 dark:bg-emerald-950/50 dark:text-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
            Saved to Cloud Firestore
          </span>
        ) : (
          <span className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700 dark:border-rose-700/60 dark:bg-rose-950/50 dark:text-rose-200">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-600 dark:bg-rose-400" />
            Local Only • Not Submitted to Firebase
          </span>
        )}
        <StatusBadge status={complaint.status} label="Open" />
      </div>

      <h1 className="mt-4 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
        {isCloudSaved
          ? 'Report submitted successfully'
          : 'Saved locally only (not submitted to Firebase)'}
      </h1>
      <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
        {isCloudSaved
          ? 'Your complaint has been saved to Cloud Firestore under your student account. Keep your tracking ID below for reference.'
          : 'Your complaint is preserved in this browser only. It has not been submitted to Cloud Firestore.'}
      </p>

      {/* Explicit Cloud Failure Error Banner */}
      {!isCloudSaved && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-relaxed text-rose-800 dark:border-rose-700/60 dark:bg-rose-950/50 dark:text-rose-200"
        >
          <span className="font-semibold">Local-only status:</span>{' '}
          {complaint.cloudError ||
            'Unable to reach the cloud submission API. Complaint preserved in localStorage.'}
        </div>
      )}

      {/* Tracking ID Highlight Box */}
      <div className="mt-5 flex flex-col items-start justify-between gap-4 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-tint)] p-4 sm:flex-row sm:items-center sm:p-5">
        <div>
          <span className="block text-xs font-medium text-[var(--text-secondary)]">
            Unique Tracking ID
          </span>
          <p className="mt-1 font-mono text-2xl font-bold tracking-wide text-[var(--accent)] dark:text-[var(--accent)]">
            {complaint.trackingId}
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyId}
          className="cursor-pointer rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-[var(--accent-hover)]"
        >
          {copied ? 'Copied to Clipboard ✓' : 'Copy Tracking ID'}
        </button>
      </div>

      {/* Storage Mode & Photo Status Notice */}
      <div className="mt-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-3 text-xs text-[var(--text-secondary)]">
        {isCloudSaved ? (
          <>
            <span className="font-semibold text-[var(--text-primary)]">
              Cloud Firestore:
            </span>{' '}
            Stored under your authenticated UID.
            {complaint.hasPhotoAttachment
              ? ' Photo preview is shown locally below; cloud image upload activates once Firebase Storage is configured.'
              : ''}
          </>
        ) : (
          <>
            <span className="font-semibold text-[var(--text-primary)]">
              Local Fallback:
            </span>{' '}
            Preserved in browser{' '}
            <code className="rounded bg-[var(--bg-app)] px-1 py-0.5 text-[var(--text-primary)]">
              localStorage
            </code>
            . It has not been written to Cloud Firestore.
          </>
        )}
      </div>

      {/* Gemini AI Triage Result */}
      <div className="mt-4">
        <AiAnalysisPanel
          aiAnalysis={complaint.aiAnalysis}
          aiAnalysisStatus={complaint.aiAnalysisStatus}
          aiError={complaint.aiError}
        />
      </div>

      {/* Submitted Ticket Summary */}
      <div className="mt-5 grid gap-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 sm:grid-cols-2 sm:p-5">
        <div>
          <span className="block text-xs font-medium text-[var(--text-muted)]">
            Reported By
          </span>
          <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
            {complaint.studentName}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            {complaint.studentNameSource === 'firebase_profile'
              ? 'Firebase profile name'
              : 'Self-reported name'}
          </p>
          {complaint.contactInfo && (
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {complaint.contactInfo}
            </p>
          )}
        </div>

        <div>
          <span className="block text-xs font-medium text-[var(--text-muted)]">
            Category & Date
          </span>
          <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
            {complaint.category}
          </p>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {formatDate(complaint.createdAt)}
          </p>
        </div>

        <div className="sm:col-span-2">
          <span className="block text-xs font-medium text-[var(--text-muted)]">
            Campus Location
          </span>
          <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
            {complaint.building} — {complaint.locationDetails}
          </p>
        </div>

        <div className="sm:col-span-2">
          <span className="block text-xs font-medium text-[var(--text-muted)]">
            Issue Summary
          </span>
          <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
            {complaint.title}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            {complaint.description}
          </p>
        </div>

        {complaint.photoDataUrl && (
          <div className="sm:col-span-2">
            <span className="block text-xs font-medium text-[var(--text-muted)]">
              Attached Photo ({complaint.photoName})
            </span>
            <img
              src={complaint.photoDataUrl}
              alt="Submitted issue preview"
              className="mt-2 max-h-52 rounded-lg border border-[var(--border-subtle)] object-cover"
            />
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors duration-200 hover:bg-[var(--bg-subtle)]"
        >
          ← Back to Home
        </Link>
        <button
          type="button"
          onClick={onReset}
          className="cursor-pointer rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-[var(--accent-hover)]"
        >
          Report Another Issue
        </button>
      </div>
    </section>
  )
}
