export class ComplaintSubmissionRequestError extends Error {
  constructor(message, { retryable = false, status = null } = {}) {
    super(message)
    this.name = 'ComplaintSubmissionRequestError'
    this.retryable = retryable
    this.status = status
  }
}

export function createIdempotencyKey(cryptoProvider = globalThis.crypto) {
  if (typeof cryptoProvider?.randomUUID === 'function') {
    return cryptoProvider.randomUUID()
  }
  if (typeof cryptoProvider?.getRandomValues === 'function') {
    return Array.from(cryptoProvider.getRandomValues(new Uint8Array(24)))
      .map((value) => value.toString(16).padStart(2, '0'))
      .join('')
  }
  throw new ComplaintSubmissionRequestError(
    'Secure browser randomness is unavailable. Please reload and try again.'
  )
}

export async function submitComplaintRequest(
  { idToken, idempotencyKey, body },
  { fetchImpl = globalThis.fetch } = {}
) {
  if (!idToken) {
    throw new ComplaintSubmissionRequestError(
      'Please sign in again before submitting your complaint.'
    )
  }
  if (
    typeof idempotencyKey !== 'string' ||
    !/^[A-Za-z0-9_-]{16,128}$/.test(idempotencyKey)
  ) {
    throw new ComplaintSubmissionRequestError(
      'A valid submission retry key is required.'
    )
  }
  if (typeof fetchImpl !== 'function') {
    throw new ComplaintSubmissionRequestError(
      'The cloud submission service is unavailable.',
      { retryable: true }
    )
  }

  let response
  try {
    response = await fetchImpl('/api/submit-complaint', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify(body),
    })
  } catch {
    throw new ComplaintSubmissionRequestError(
      'The submission response was interrupted. Retry safely; the same request key will be reused.',
      { retryable: true }
    )
  }

  let payload
  try {
    payload = await response.json()
  } catch {
    if (!response.ok) {
      throw new ComplaintSubmissionRequestError(
        'The cloud submission service returned an unreadable error.',
        {
          retryable: response.status === 404 || response.status >= 500,
          status: response.status,
        }
      )
    }
    throw new ComplaintSubmissionRequestError(
      'The submission result could not be confirmed. Retry safely; the same request key will be reused.',
      { retryable: true, status: response.status }
    )
  }

  if (!response.ok) {
    throw new ComplaintSubmissionRequestError(
      typeof payload?.error === 'string'
        ? payload.error
        : 'The complaint submission was rejected.',
      {
        retryable: response.status === 404 || response.status >= 500,
        status: response.status,
      }
    )
  }

  if (
    typeof payload?.complaintId !== 'string' ||
    typeof payload?.trackingId !== 'string' ||
    typeof payload?.studentName !== 'string' ||
    !['firebase_profile', 'self_reported'].includes(
      payload?.studentNameSource
    ) ||
    typeof payload?.replayed !== 'boolean'
  ) {
    throw new ComplaintSubmissionRequestError(
      'The submission result could not be confirmed. Retry safely; the same request key will be reused.',
      { retryable: true, status: response.status }
    )
  }

  return payload
}
