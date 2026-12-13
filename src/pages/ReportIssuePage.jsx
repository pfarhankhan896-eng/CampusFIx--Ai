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
import { createIdempotencyKey } from '../services/complaintSubmissionClient'
import {
  clearPendingComplaintSubmission,
  readPendingComplaintSubmission,
  savePendingComplaintSubmission,
} from '../services/complaintSubmissionStorage'
import { isFirebaseConfigured } from '../services/firebase'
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
  const [pendingState] = useState(() => {
    if (!isFirebaseConfigured || !user?.uid) {
      return { attempt: null, error: '' }
    }
    try {
      return {
        attempt: readPendingComplaintSubmission(user.uid),
        error: '',
      }
    } catch (error) {
      return {
        attempt: null,
        error: error?.message || 'Unable to recover the pending complaint.',
      }
    }
  })
  const initialAttempt = pendingState.attempt
  const [form, setForm] = useState(() =>
    initialAttempt?.complaintData
      ? { ...initialAttempt.complaintData }
      : {
          ...INITIAL_FORM,
          studentName: user?.displayName || '',
          contactInfo: user?.email || '',
        }
  )
  const [errors, setErrors] = useState({})
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [submitError, setSubmitError] = useState(() =>
    initialAttempt
      ? 'A previous cloud submission is awaiting confirmation.'
      : pendingState.error
  )
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [retryPending, setRetryPending] = useState(Boolean(initialAttempt))
  const [submittedComplaint, setSubmittedComplaint] = useState(null)
  const [savedComplaints, setSavedComplaints] = useState([])
  const [cloudLoadError, setCloudLoadError] = useState('')
  const [pendingStorageError, setPendingStorageError] = useState(
    pendingState.error
  )
  const [pendingAttempt, setPendingAttempt] = useState(initialAttempt)

  const fileInputRef = useRef(null)
  const isSubmittingRef = useRef(false)
  const pendingAttemptRef = useRef(initialAttempt)
  const pendingUidRef = useRef(initialAttempt ? user?.uid : null)
  const idempotencyKeyRef = useRef(initialAttempt?.idempotencyKey || null)
  const aiResultRef = useRef(initialAttempt?.aiResult || null)
  const hasAiResultRef = useRef(initialAttempt?.aiResult != null)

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

    if (pendingStorageError) {
      setSubmitError(pendingStorageError)
      return
    }

    const validationErrors = validateComplaintForm(form)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    const cloudSubmission = isFirebaseConfigured && Boolean(user?.uid)
    if (
      pendingAttemptRef.current &&
      pendingUidRef.current !== user?.uid
    ) {
      setSubmitError(
        'Sign in with the account used for the pending cloud submission before retrying it.'
      )
      setRetryPending(true)
      return
    }
    if (pendingAttemptRef.current && !cloudSubmission) {
      setSubmitError(
        'Sign in with the account used for the pending cloud submission before retrying it.'
      )
      setRetryPending(true)
      return
    }

    isSubmittingRef.current = true
    setIsSubmitting(true)
    try {
      if (cloudSubmission && !pendingAttemptRef.current) {
        const attempt = {
          idempotencyKey: createIdempotencyKey(),
          complaintData: { ...form },
          hasPhotoAttachment: Boolean(photoFile),
          photoName: photoFile?.name || null,
          aiResult: null,
        }
        pendingAttemptRef.current = savePendingComplaintSubmission(
          user.uid,
          attempt
        )
        pendingUidRef.current = user.uid
        setPendingAttempt(pendingAttemptRef.current)
        idempotencyKeyRef.current = attempt.idempotencyKey
      }

      if (!pendingAttemptRef.current && !idempotencyKeyRef.current) {
        idempotencyKeyRef.current = cloudSubmission
          ? createIdempotencyKey()
          : null
      }

      if (!hasAiResultRef.current) {
        aiResultRef.current = await analyzeComplaint({
          title: form.title,
          description: form.description,
          building: form.building,
          locationDetails: form.locationDetails,
          category: form.category,
        }, { currentUser: user })
        hasAiResultRef.current = true
      }

      if (cloudSubmission && pendingAttemptRef.current) {
        const attempt = {
          ...pendingAttemptRef.current,
          aiResult: aiResultRef.current,
        }
        pendingAttemptRef.current = savePendingComplaintSubmission(
          user.uid,
          attempt
        )
        setPendingAttempt(pendingAttemptRef.current)
      }

      const savedComplaint = await createComplaint(
        form,
        photoFile,
        user,
        aiResultRef.current,
        {
          idempotencyKey: idempotencyKeyRef.current,
          hasPhotoAttachment:
            pendingAttemptRef.current?.hasPhotoAttachment ||
            Boolean(photoFile),
          photoName:
            photoFile?.name || pendingAttemptRef.current?.photoName || null,
        }
      )
      const { complaints, cloudError } = await loadComplaintsWithStatus({
        uid: user?.uid,
      })
      setSavedComplaints(complaints)
      setCloudLoadError(cloudError || '')
      setSubmittedComplaint(savedComplaint)
      pendingAttemptRef.current = null
      pendingUidRef.current = null
      setPendingAttempt(null)
      idempotencyKeyRef.current = null
      aiResultRef.current = null
      hasAiResultRef.current = false
      setRetryPending(false)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (error) {
      setSubmitError(
        error?.message || 'Unable to submit your complaint. Please try again.'
      )
      const { complaints, cloudError } = await loadComplaintsWithStatus({
        uid: user?.uid,
      })
      setSavedComplaints(complaints)
      setCloudLoadError(cloudError || '')

      const pendingAttempt = pendingAttemptRef.current
      const retainAttempt =
        Boolean(pendingAttempt) &&
        (error?.retryable || error?.status === 409 || error?.status == null)
      if (retainAttempt) {
        setRetryPending(true)
      } else {
        if (pendingAttempt && user?.uid) {
          try {
            clearPendingComplaintSubmission(
              user.uid,
              pendingAttempt.idempotencyKey
            )
            pendingAttemptRef.current = null
            pendingUidRef.current = null
            setPendingAttempt(null)
            idempotencyKeyRef.current = null
          } catch (storageError) {
            setPendingStorageError(storageError.message)
            setSubmitError(storageError.message)
            setRetryPending(true)
            return
          }
        }
        aiResultRef.current = null
        hasAiResultRef.current = false
        setRetryPending(false)
      }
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
    setRetryPending(false)
    pendingAttemptRef.current = null
    pendingUidRef.current = null
    setPendingAttempt(null)
    idempotencyKeyRef.current = null
    aiResultRef.current = null
    hasAiResultRef.current = false
  }

  return (
    <div className="min-h-[calc(100vh-64px)] bg-[var(--bg-app)] py-8 transition-colors duration-200 sm:py-10">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {submittedComplaint ? (
          <SubmissionSuccessCard
            complaint={submittedComplaint}
            onReset={handleReset}
          />
        ) : (
          <>
            {/* Header */}
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <Link
                  to="/"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:text-[var(--accent)] dark:hover:text-[var(--accent)]"
                >
                  ← Back to Home
                </Link>
                <h1 className="mt-2 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                  Report a Campus Issue
                </h1>
                <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
                  Log maintenance faults, safety hazards, or IT outages. You
                  will receive a unique tracking ID immediately upon submission.
                </p>
              </div>

              <span className="rounded-full border border-[var(--accent-border)] bg-[var(--accent-tint)] px-3 py-1 text-xs font-medium text-[var(--accent)] dark:text-[var(--accent)]">
                Cloud submission • local-only records kept separate
              </span>
            </div>

            {/* Complaint Form */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="space-y-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 transition-colors duration-200 sm:p-7"
            >
              <fieldset
                disabled={retryPending || isSubmitting}
                className="m-0 w-full min-w-0 border-0 p-0 space-y-6 disabled:opacity-80"
              >
                {/* Section 1: Reporter Details */}
                <div>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  1. Reporter Details
                </h2>
                <div className="mt-3.5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="studentName"
                      className="block text-xs font-semibold text-[var(--text-secondary)]"
                    >
                      Student Name{' '}
                      <span className="text-[var(--accent)] dark:text-[var(--accent)]">
                        *
                      </span>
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
                      className="mt-1.5 w-full rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 focus:outline-none"
                    />
                    {errors.studentName && (
                      <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                        {errors.studentName}
                      </p>
                    )}
                    <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                      The server uses your Firebase profile name when available;
                      otherwise, this entry is stored as self-reported.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="contactInfo"
                      className="block text-xs font-semibold text-[var(--text-secondary)]"
                    >
                      Contact Details{' '}
                      <span className="font-normal text-[var(--text-muted)]">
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
                      className="mt-1.5 w-full rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 focus:outline-none"
                    />
                    {errors.contactInfo && (
                      <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                        {errors.contactInfo}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 2: Location & Category */}
              <div className="border-t border-[var(--border-divider)] pt-6">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  2. Location & Category
                </h2>

                <div className="mt-3.5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="building"
                      className="block text-xs font-semibold text-[var(--text-secondary)]"
                    >
                      Campus Building{' '}
                      <span className="text-[var(--accent)] dark:text-[var(--accent)]">
                        *
                      </span>
                    </label>
                    <select
                      id="building"
                      value={form.building}
                      onChange={(e) =>
                        handleFieldChange('building', e.target.value)
                      }
                      aria-invalid={Boolean(errors.building)}
                      className="mt-1.5 w-full rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 focus:outline-none"
                    >
                      <option value="">Select building or zone...</option>
                      {CAMPUS_BUILDINGS.map((building) => (
                        <option key={building} value={building}>
                          {building}
                        </option>
                      ))}
                    </select>
                    {errors.building && (
                      <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                        {errors.building}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="locationDetails"
                      className="block text-xs font-semibold text-[var(--text-secondary)]"
                    >
                      Exact Location / Room{' '}
                      <span className="text-[var(--accent)] dark:text-[var(--accent)]">
                        *
                      </span>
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
                      className="mt-1.5 w-full rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 focus:outline-none"
                    />
                    {errors.locationDetails && (
                      <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                        {errors.locationDetails}
                      </p>
                    )}
                  </div>
                </div>

                {/* Category Pill Selector */}
                <div className="mt-4">
                  <span className="block text-xs font-semibold text-[var(--text-secondary)]">
                    Issue Category{' '}
                    <span className="text-[var(--accent)] dark:text-[var(--accent)]">
                      *
                    </span>
                  </span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {COMPLAINT_CATEGORIES.map((category) => {
                      const active = form.category === category
                      return (
                        <button
                          key={category}
                          type="button"
                          onClick={() => handleFieldChange('category', category)}
                          aria-pressed={active}
                          className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                            active
                              ? 'border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent)] dark:text-[var(--accent)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-input)] hover:bg-[var(--bg-subtle)]'
                          }`}
                        >
                          {category}
                        </button>
                      )
                    })}
                  </div>
                  {errors.category && (
                    <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                      {errors.category}
                    </p>
                  )}
                </div>
              </div>

              {/* Section 3: Issue Description & Photo */}
              <div className="border-t border-[var(--border-divider)] pt-6">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  3. Issue Details & Photo
                </h2>

                <div className="mt-3.5 space-y-4">
                  <div>
                    <label
                      htmlFor="title"
                      className="block text-xs font-semibold text-[var(--text-secondary)]"
                    >
                      Complaint Title{' '}
                      <span className="text-[var(--accent)] dark:text-[var(--accent)]">
                        *
                      </span>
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
                      className="mt-1.5 w-full rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 focus:outline-none"
                    />
                    {errors.title && (
                      <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                        {errors.title}
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="description"
                        className="block text-xs font-semibold text-[var(--text-secondary)]"
                      >
                        Detailed Description{' '}
                        <span className="text-[var(--accent)] dark:text-[var(--accent)]">
                          *
                        </span>
                      </label>
                      <span className="text-xs text-[var(--text-muted)]">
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
                      className="mt-1.5 w-full rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder-[var(--text-muted)] transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 focus:outline-none"
                    />
                    {errors.description && (
                      <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                        {errors.description}
                      </p>
                    )}
                  </div>

                  {/* Photo Upload with Preview */}
                  <div>
                    <span className="block text-xs font-semibold text-[var(--text-secondary)]">
                      Attach Photo{' '}
                      <span className="font-normal text-[var(--text-muted)]">
                        (Optional — JPG, PNG, WebP up to 5 MB)
                      </span>
                    </span>

                    {!photoPreviewUrl &&
                    retryPending &&
                    pendingAttempt?.hasPhotoAttachment ? (
                      <div className="mt-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-xs text-[var(--text-secondary)]">
                        Photo attached: {pendingAttempt.photoName}
                        <span className="mt-1 block text-[var(--text-muted)]">
                          The original attachment details will be reused on retry.
                        </span>
                      </div>
                    ) : !photoPreviewUrl ? (
                      <label
                        htmlFor="issuePhoto"
                        className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[var(--border-input)] bg-[var(--bg-subtle)] px-6 py-6 text-center transition hover:border-[var(--accent)] hover:bg-[var(--accent-tint)]/50"
                      >
                        <span className="rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--accent)] dark:text-[var(--accent)]">
                          + Select Photo
                        </span>
                        <span className="mt-2 text-xs text-[var(--text-muted)]">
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
                      <div className="mt-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                          <img
                            src={photoPreviewUrl}
                            alt="Complaint upload preview"
                            className="h-28 w-full rounded-lg border border-[var(--border-subtle)] object-cover sm:w-40"
                          />
                          <div className="flex-1">
                            <p className="text-xs font-semibold text-[var(--text-primary)]">
                              {photoFile?.name}
                            </p>
                            <p className="mt-1 text-xs text-[var(--text-muted)]">
                              {photoFile
                                ? `${(photoFile.size / 1024).toFixed(1)} KB`
                                : ''}
                            </p>
                            <button
                              type="button"
                              onClick={handleRemovePhoto}
                              className="mt-3 cursor-pointer rounded-lg border border-rose-200 bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-50 dark:border-rose-700/60 dark:text-rose-300 dark:hover:bg-rose-950/60"
                            >
                              Remove Photo
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {photoError && (
                      <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                        {photoError}
                      </p>
                    )}
                  </div>
                </div>
              </div>
              </fieldset>

              {submitError && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-700/60 dark:bg-rose-950/50 dark:text-rose-200"
                >
                  {submitError}
                  {retryPending && (
                    <p className="mt-1 font-normal">
                      A local-only backup is preserved in this browser; it has
                      not been confirmed in Firebase. Retrying reuses the same
                      request key to avoid creating a duplicate complaint.
                    </p>
                  )}
                </div>
              )}

              {/* Footer / Submit */}
              <div className="flex flex-col-reverse items-stretch justify-between gap-4 border-t border-[var(--border-divider)] pt-5 sm:flex-row sm:items-center">
                <p className="text-xs text-[var(--text-muted)]">
                  {retryPending
                    ? 'Local backup only • Cloud save not confirmed'
                    : isFirebaseConfigured && user?.uid
                      ? 'AI preview is unverified • Submission will be saved under your account'
                      : 'AI preview is unverified • Stored only in this browser, not Firebase'}
                </p>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="cursor-pointer rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting
                    ? retryPending
                      ? 'Retrying Submission...'
                      : 'Analyzing & Submitting...'
                    : retryPending
                      ? 'Retry Cloud Submission'
                      : 'Submit Complaint'}
                </button>
              </div>
            </form>
          </>
        )}

        {/* Student Complaints List (Firestore + preserved localStorage items) */}
        <section
          aria-labelledby="saved-complaints-heading"
          className="mt-8 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 transition-colors duration-200 sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-divider)] pb-4">
            <div>
              <h2
                id="saved-complaints-heading"
                className="text-base font-semibold text-[var(--text-primary)]"
              >
                Your Submitted Complaints ({savedComplaints.length})
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Loaded from Cloud Firestore for your signed-in account,
                alongside any existing browser-saved tickets.
              </p>
            </div>
            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]">
              Firestore + Local History
            </span>
          </div>

          {cloudLoadError && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-700/60 dark:bg-rose-950/50 dark:text-rose-200"
            >
              <span className="font-semibold">Firestore Error:</span>{' '}
              {cloudLoadError}
            </div>
          )}

          {savedComplaints.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--text-muted)]">
              No complaints found yet. Submit the form above to create your
              first ticket.
            </p>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {savedComplaints.map((item) => (
                <article
                  key={item.trackingId || item.id}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[var(--accent)] dark:text-[var(--accent)]">
                        {item.trackingId}
                      </span>
                      <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                        {item.storageMode === 'firestore'
                          ? 'Cloud'
                          : item.cloudSaved === false
                            ? 'Local only · not in Firebase'
                            : 'Local'}
                      </span>
                      <PriorityBadge priority={item.priority} />
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                  <h3 className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {item.building} — {item.locationDetails}
                  </p>
                  {item.photoName && (
                    <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                      Photo attached: {item.photoName}
                    </p>
                  )}
                  {(item.aiAnalysis ||
                    item.aiAnalysisStatus === 'unavailable') && (
                    <div className="mt-3">
                      <AiAnalysisPanel
                        aiAnalysis={item.aiAnalysis}
                        aiAnalysisStatus={item.aiAnalysisStatus}
                        aiError={item.aiError}
                        compact
                      />
                    </div>
                  )}
                  <div className="mt-3 flex items-center justify-between border-t border-[var(--border-divider)] pt-2.5 text-[11px] text-[var(--text-muted)]">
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
