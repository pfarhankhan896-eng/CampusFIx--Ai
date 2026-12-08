import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import StatusBadge from '../components/common/StatusBadge'
import AiAnalysisPanel, {
  PriorityBadge,
} from '../components/complaints/AiAnalysisPanel'
import SubmissionSuccessCard from '../components/complaints/SubmissionSuccessCard'
import { useAuth } from '../hooks/useAuth'
import { analyzeComplaint } from '../services/aiService'
import {
  createComplaint,
  loadComplaintsWithStatus,
} from '../services/complaintService'
import {
  CAMPUS_BUILDINGS,
  COMPLAINT_CATEGORIES,
} from '../utilities/constants'
import { formatDate } from '../utilities/formatDate'

const INITIAL_FORM = {
  studentName: '',
  contactInfo: '',
  title: '',
  category: '',
  building: '',
  locationDetails: '',
  description: '',
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

function validateComplaintForm(values) {
  const errors = {}

  if (!values.studentName.trim() || values.studentName.trim().length < 2) {
    errors.studentName = 'Please enter your full name (at least 2 characters).'
  }

  if (values.contactInfo.trim()) {
    const contact = values.contactInfo.trim()
    const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)
    const looksLikePhone = /^[+\d\s()-]{7,20}$/.test(contact)
    if (!looksLikeEmail && !looksLikePhone) {
      errors.contactInfo =
        'Enter a valid email or phone number, or leave this field blank.'
    }
  }

  if (!values.title.trim() || values.title.trim().length < 5) {
    errors.title = 'Enter a short issue title (at least 5 characters).'
  }

  if (!values.category) {
    errors.category = 'Select the category that best describes this issue.'
  }

  if (!values.building) {
    errors.building = 'Select the campus building or zone.'
  }

  if (
    !values.locationDetails.trim() ||
    values.locationDetails.trim().length < 3
  ) {
    errors.locationDetails =
      'Provide a room number, floor, or nearby landmark.'
  }

  if (!values.description.trim() || values.description.trim().length < 15) {
    errors.description =
      'Please describe the issue in at least 15 characters so crews know what to expect.'
  }

  return errors
}

export default function ReportIssuePage() {
  const { user } = useAuth()
  const [form, setForm] = useState(() => ({
    ...INITIAL_FORM,
    studentName: user?.displayName || '',
    contactInfo: user?.email || '',
  }))
  const [errors, setErrors] = useState({})
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submittedComplaint, setSubmittedComplaint] = useState(null)
  const [savedComplaints, setSavedComplaints] = useState([])
  const [cloudLoadError, setCloudLoadError] = useState('')

  const fileInputRef = useRef(null)
  const isSubmittingRef = useRef(false)

  // Hydrate student complaints from Firestore (+ preserved localStorage items)
  useEffect(() => {
    let active = true
    loadComplaintsWithStatus({ uid: user?.uid }).then(
      ({ complaints, cloudError }) => {
        if (!active) return
        setSavedComplaints(complaints)
        setCloudLoadError(cloudError || '')
      }
    )
    return () => {
      active = false
    }
  }, [user?.uid])

  // Clean up preview Object URLs to prevent browser memory leaks
  useEffect(() => {
    return () => {
      if (photoPreviewUrl) {
        URL.revokeObjectURL(photoPreviewUrl)
      }
    }
  }, [photoPreviewUrl])

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
    if (submitError) setSubmitError('')
  }

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0]
    setPhotoError('')

    if (!file) return

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setPhotoError('Please upload a JPG, PNG, or WebP image.')
      event.target.value = ''
      return
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setPhotoError('Image must be 5 MB or smaller.')
      event.target.value = ''
      return
    }

    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl)
    }

    setPhotoFile(file)
    setPhotoPreviewUrl(URL.createObjectURL(file))
  }

  const handleRemovePhoto = () => {
    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl)
    }
    setPhotoFile(null)
    setPhotoPreviewUrl('')
    setPhotoError('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmittingRef.current) return
    setSubmitError('')

    const validationErrors = validateComplaintForm(form)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    isSubmittingRef.current = true
    setIsSubmitting(true)
    try {
      const aiResult = await analyzeComplaint({
        title: form.title,
        description: form.description,
        building: form.building,
        locationDetails: form.locationDetails,
        category: form.category,
      })

      const savedComplaint = await createComplaint(
        form,
        photoFile,
        {
          uid: user?.uid,
          email: user?.email || '',
        },
        aiResult
      )
      const { complaints, cloudError } = await loadComplaintsWithStatus({
        uid: user?.uid,
      })
      setSavedComplaints(complaints)
      setCloudLoadError(cloudError || '')
      setSubmittedComplaint(savedComplaint)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (error) {
      setSubmitError(
        error?.message || 'Unable to submit your complaint. Please try again.'
      )
    } finally {
      isSubmittingRef.current = false
      setIsSubmitting(false)
    }
  }

  const handleReset = () => {
    setForm({
      ...INITIAL_FORM,
      studentName: user?.displayName || '',
      contactInfo: user?.email || '',
    })
    setErrors({})
    handleRemovePhoto()
    setSubmitError('')
    setSubmittedComplaint(null)
  }

  return (
    <div className="relative min-h-[calc(100vh-70px)] bg-[#08090c] bg-tech-grid py-12 sm:py-16">
      <div className="pointer-events-none absolute -top-32 left-1/2 h-80 w-[620px] -translate-x-1/2 rounded-full bg-[#b8ff29]/10 blur-[120px]" />

      <div className="relative mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {submittedComplaint ? (
          <SubmissionSuccessCard
            complaint={submittedComplaint}
            onReset={handleReset}
          />
        ) : (
          <>
            {/* Header */}
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <Link
                  to="/"
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tracking-wider text-zinc-400 uppercase transition hover:text-[#b8ff29]"
                >
                  ← Back to Command Home
                </Link>
                <h1 className="mt-3 text-3xl font-black tracking-tight text-white uppercase sm:text-5xl">
                  Report a Campus Issue
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400 sm:text-base">
                  Log maintenance faults, safety hazards, or IT outages. You
                  will receive a unique tracking ID immediately upon submission.
                </p>
              </div>

              <span className="rounded-full border border-[#b8ff29]/30 bg-[#b8ff29]/10 px-3 py-1.5 font-mono text-[11px] font-medium tracking-wider text-[#b8ff29] uppercase">
                Cloud Firestore + Local Backup
              </span>
            </div>

            {/* Complaint Form */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="space-y-8 rounded-2xl border border-white/10 bg-[#0d0f14] p-6 shadow-[0_0_70px_rgba(0,0,0,0.65)] sm:p-8"
            >
              {/* Section 1: Reporter Details */}
              <div>
                <h2 className="font-mono text-xs font-bold tracking-widest text-[#b8ff29] uppercase">
                  01 // Reporter Details
                </h2>
                <div className="mt-4 grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="studentName"
                      className="block text-xs font-semibold tracking-wide text-zinc-200 uppercase"
                    >
                      Student Name <span className="text-[#b8ff29]">*</span>
                    </label>
                    <input
                      id="studentName"
                      type="text"
                      value={form.studentName}
                      onChange={(e) =>
                        handleFieldChange('studentName', e.target.value)
                      }
                      placeholder="e.g. Aarav Sharma"
                      aria-invalid={Boolean(errors.studentName)}
                      className="mt-2 w-full rounded-xl border border-white/15 bg-[#08090c] px-4 py-3 text-sm text-white placeholder-zinc-600 transition focus:border-[#b8ff29] focus:outline-none"
                    />
                    {errors.studentName && (
                      <p className="mt-1.5 font-mono text-xs text-rose-400">
                        {errors.studentName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contactInfo"
                      className="block text-xs font-semibold tracking-wide text-zinc-200 uppercase"
                    >
                      Contact Details{' '}
                      <span className="font-normal text-zinc-500">
                        (Optional)
                      </span>
                    </label>
                    <input
                      id="contactInfo"
                      type="text"
                      value={form.contactInfo}
                      onChange={(e) =>
                        handleFieldChange('contactInfo', e.target.value)
                      }
                      placeholder="College email or phone number"
                      aria-invalid={Boolean(errors.contactInfo)}
                      className="mt-2 w-full rounded-xl border border-white/15 bg-[#08090c] px-4 py-3 text-sm text-white placeholder-zinc-600 transition focus:border-[#b8ff29] focus:outline-none"
                    />
                    {errors.contactInfo && (
                      <p className="mt-1.5 font-mono text-xs text-rose-400">
                        {errors.contactInfo}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 2: Location & Category */}
              <div className="border-t border-white/10 pt-7">
                <h2 className="font-mono text-xs font-bold tracking-widest text-[#b8ff29] uppercase">
                  02 // Location & Category
                </h2>

                <div className="mt-4 grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="building"
                      className="block text-xs font-semibold tracking-wide text-zinc-200 uppercase"
                    >
                      Campus Building <span className="text-[#b8ff29]">*</span>
                    </label>
                    <select
                      id="building"
                      value={form.building}
                      onChange={(e) =>
                        handleFieldChange('building', e.target.value)
                      }
                      aria-invalid={Boolean(errors.building)}
                      className="mt-2 w-full rounded-xl border border-white/15 bg-[#08090c] px-4 py-3 text-sm text-white transition focus:border-[#b8ff29] focus:outline-none"
                    >
                      <option value="">Select building or zone...</option>
                      {CAMPUS_BUILDINGS.map((building) => (
                        <option key={building} value={building}>
                          {building}
                        </option>
                      ))}
                    </select>
                    {errors.building && (
                      <p className="mt-1.5 font-mono text-xs text-rose-400">
                        {errors.building}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="locationDetails"
                      className="block text-xs font-semibold tracking-wide text-zinc-200 uppercase"
                    >
                      Exact Location / Room{' '}
                      <span className="text-[#b8ff29]">*</span>
                    </label>
                    <input
                      id="locationDetails"
                      type="text"
                      value={form.locationDetails}
                      onChange={(e) =>
                        handleFieldChange('locationDetails', e.target.value)
                      }
                      placeholder="e.g. Lab 204, 2nd Floor West Wing"
                      aria-invalid={Boolean(errors.locationDetails)}
                      className="mt-2 w-full rounded-xl border border-white/15 bg-[#08090c] px-4 py-3 text-sm text-white placeholder-zinc-600 transition focus:border-[#b8ff29] focus:outline-none"
                    />
                    {errors.locationDetails && (
                      <p className="mt-1.5 font-mono text-xs text-rose-400">
                        {errors.locationDetails}
                      </p>
                    )}
                  </div>
                </div>

                {/* Category Pill Selector */}
                <div className="mt-5">
                  <span className="block text-xs font-semibold tracking-wide text-zinc-200 uppercase">
                    Issue Category <span className="text-[#b8ff29]">*</span>
                  </span>
                  <div className="mt-2.5 flex flex-wrap gap-2.5">
                    {COMPLAINT_CATEGORIES.map((category) => {
                      const active = form.category === category
                      return (
                        <button
                          key={category}
                          type="button"
                          onClick={() => handleFieldChange('category', category)}
                          aria-pressed={active}
                          className={`cursor-pointer rounded-lg border px-3.5 py-2 font-mono text-xs font-semibold transition ${
                            active
                              ? 'border-[#b8ff29] bg-[#b8ff29]/15 text-[#b8ff29] shadow-[0_0_16px_rgba(184,255,41,0.2)]'
                              : 'border-white/10 bg-[#08090c] text-zinc-300 hover:border-white/30 hover:text-white'
                          }`}
                        >
                          {category}
                        </button>
                      )
                    })}
                  </div>
                  {errors.category && (
                    <p className="mt-1.5 font-mono text-xs text-rose-400">
                      {errors.category}
                    </p>
                  )}
                </div>
              </div>

              {/* Section 3: Issue Description & Photo */}
              <div className="border-t border-white/10 pt-7">
                <h2 className="font-mono text-xs font-bold tracking-widest text-[#b8ff29] uppercase">
                  03 // Issue Details & Photo Evidence
                </h2>

                <div className="mt-4 space-y-5">
                  <div>
                    <label
                      htmlFor="title"
                      className="block text-xs font-semibold tracking-wide text-zinc-200 uppercase"
                    >
                      Complaint Title <span className="text-[#b8ff29]">*</span>
                    </label>
                    <input
                      id="title"
                      type="text"
                      value={form.title}
                      onChange={(e) =>
                        handleFieldChange('title', e.target.value)
                      }
                      placeholder="e.g. Ceiling water leak above overhead projector"
                      aria-invalid={Boolean(errors.title)}
                      className="mt-2 w-full rounded-xl border border-white/15 bg-[#08090c] px-4 py-3 text-sm text-white placeholder-zinc-600 transition focus:border-[#b8ff29] focus:outline-none"
                    />
                    {errors.title && (
                      <p className="mt-1.5 font-mono text-xs text-rose-400">
                        {errors.title}
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="description"
                        className="block text-xs font-semibold tracking-wide text-zinc-200 uppercase"
                      >
                        Detailed Description{' '}
                        <span className="text-[#b8ff29]">*</span>
                      </label>
                      <span className="font-mono text-[11px] text-zinc-500">
                        {form.description.trim().length} chars (min 15)
                      </span>
                    </div>
                    <textarea
                      id="description"
                      rows={4}
                      value={form.description}
                      onChange={(e) =>
                        handleFieldChange('description', e.target.value)
                      }
                      placeholder="Describe what happened, whether anyone is at risk, and when you first noticed it..."
                      aria-invalid={Boolean(errors.description)}
                      className="mt-2 w-full rounded-xl border border-white/15 bg-[#08090c] px-4 py-3 text-sm leading-relaxed text-white placeholder-zinc-600 transition focus:border-[#b8ff29] focus:outline-none"
                    />
                    {errors.description && (
                      <p className="mt-1.5 font-mono text-xs text-rose-400">
                        {errors.description}
                      </p>
                    )}
                  </div>

                  {/* Photo Upload with Preview */}
                  <div>
                    <span className="block text-xs font-semibold tracking-wide text-zinc-200 uppercase">
                      Attach Photo{' '}
                      <span className="font-normal text-zinc-500">
                        (Optional — JPG, PNG, WebP up to 5 MB)
                      </span>
                    </span>

                    {!photoPreviewUrl ? (
                      <label
                        htmlFor="issuePhoto"
                        className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/20 bg-[#08090c] px-6 py-8 text-center transition hover:border-[#b8ff29]/50 hover:bg-[#0b0e14]"
                      >
                        <span className="rounded-lg border border-[#b8ff29]/30 bg-[#b8ff29]/10 px-3 py-1 font-mono text-xs font-bold text-[#b8ff29] uppercase">
                          + Select Photo
                        </span>
                        <span className="mt-2 text-xs text-zinc-400">
                          Adding a clear photo helps campus technicians prepare
                          tools before arrival.
                        </span>
                        <input
                          ref={fileInputRef}
                          id="issuePhoto"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handlePhotoChange}
                          className="sr-only"
                        />
                      </label>
                    ) : (
                      <div className="mt-2 rounded-xl border border-white/15 bg-[#08090c] p-4">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                          <img
                            src={photoPreviewUrl}
                            alt="Complaint upload preview"
                            className="h-32 w-full rounded-lg border border-white/10 object-cover sm:w-44"
                          />
                          <div className="flex-1">
                            <p className="font-mono text-xs font-semibold text-white">
                              {photoFile?.name}
                            </p>
                            <p className="mt-1 font-mono text-[11px] text-zinc-400">
                              {photoFile
                                ? `${(photoFile.size / 1024).toFixed(1)} KB`
                                : ''}
                            </p>
                            <button
                              type="button"
                              onClick={handleRemovePhoto}
                              className="mt-3 cursor-pointer rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 font-mono text-[11px] font-bold text-rose-300 uppercase transition hover:bg-rose-500/20"
                            >
                              Remove Photo
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {photoError && (
                      <p className="mt-1.5 font-mono text-xs text-rose-400">
                        {photoError}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {submitError && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 font-mono text-xs text-rose-300">
                  {submitError}
                </div>
              )}

              {/* Footer / Submit */}
              <div className="flex flex-col-reverse items-stretch justify-between gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center">
                <p className="font-mono text-[11px] text-zinc-500">
                  Gemini AI triages urgency on submit • Saved to Cloud Firestore
                  under your UID
                </p>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="cursor-pointer rounded-xl bg-[#b8ff29] px-7 py-3.5 text-sm font-extrabold tracking-wide text-black uppercase shadow-[0_0_28px_rgba(184,255,41,0.35)] transition hover:bg-[#c8ff57] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting
                    ? 'Analyzing & Submitting...'
                    : 'Submit Complaint →'}
                </button>
              </div>
            </form>
          </>
        )}

        {/* Student Complaints List (Firestore + preserved localStorage items) */}
        <section
          aria-labelledby="saved-complaints-heading"
          className="mt-10 rounded-2xl border border-white/10 bg-[#0d0f14] p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
            <div>
              <h2
                id="saved-complaints-heading"
                className="font-mono text-xs font-bold tracking-widest text-[#b8ff29] uppercase"
              >
                Your Submitted Complaints ({savedComplaints.length})
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                Loaded from Cloud Firestore for your signed-in account, alongside
                any existing browser-saved tickets.
              </p>
            </div>
            <span className="rounded border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[10px] text-zinc-400 uppercase">
              Firestore + Local History
            </span>
          </div>

          {cloudLoadError && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 font-mono text-xs text-rose-200"
            >
              <span className="font-bold text-rose-300">FIRESTORE ERROR:</span>{' '}
              {cloudLoadError}
            </div>
          )}

          {savedComplaints.length === 0 ? (
            <p className="mt-4 text-sm text-zinc-500">
              No complaints found yet. Submit the form above to create your
              first ticket.
            </p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {savedComplaints.map((item) => (
                <article
                  key={item.trackingId || item.id}
                  className="rounded-xl border border-white/10 bg-[#08090c] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#b8ff29]">
                        {item.trackingId}
                      </span>
                      <span className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9px] text-zinc-400 uppercase">
                        {item.storageMode === 'firestore'
                          ? 'Cloud'
                          : 'Local'}
                      </span>
                      <PriorityBadge priority={item.priority} />
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                  <h3 className="mt-2 text-sm font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1 font-mono text-[11px] text-zinc-400">
                    {item.building} — {item.locationDetails}
                  </p>
                  {item.photoName && (
                    <p className="mt-1.5 font-mono text-[10px] text-zinc-500">
                      Photo attached: {item.photoName}
                    </p>
                  )}
                  {(item.aiAnalysis || item.aiAnalysisStatus === 'unavailable') && (
                    <div className="mt-3">
                      <AiAnalysisPanel
                        aiAnalysis={item.aiAnalysis}
                        aiAnalysisStatus={item.aiAnalysisStatus}
                        aiError={item.aiError}
                        compact
                      />
                    </div>
                  )}
                  <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 font-mono text-[10px] text-zinc-500">
                    <span>
                      {item.category} • {item.studentName}
                    </span>
                    <span>{formatDate(item.createdAt)}</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
