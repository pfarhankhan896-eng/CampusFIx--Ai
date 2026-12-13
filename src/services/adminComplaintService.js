export async function updateComplaintStatus(
  { user, complaintId, status, resolutionRemarks },
  { fetchImpl = globalThis.fetch } = {}
) {
  if (!user || typeof user.getIdToken !== 'function') {
    throw new Error('Sign in before updating a complaint.')
  }
  if (typeof fetchImpl !== 'function') {
    throw new Error('Complaint updates are unavailable in this browser.')
  }

  const token = await user.getIdToken()
  if (!token) {
    throw new Error('A Firebase ID token is required to update a complaint.')
  }

  const body = { complaintId, status }
  if (typeof resolutionRemarks === 'string' && resolutionRemarks.trim()) {
    body.resolutionRemarks = resolutionRemarks
  }

  let response
  try {
    response = await fetchImpl('/api/update-complaint-status', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error('Unable to reach the complaint update service.')
  }

  let result
  try {
    result = await response.json()
  } catch {
    throw new Error('The complaint update service returned an invalid response.')
  }

  if (!response.ok) {
    throw new Error(
      typeof result?.error === 'string'
        ? result.error
        : 'Unable to update the complaint right now.'
    )
  }

  if (
    !result ||
    typeof result !== 'object' ||
    result.complaintId !== complaintId ||
    result.status !== status ||
    typeof result.changed !== 'boolean'
  ) {
    throw new Error('The complaint update service returned an invalid response.')
  }

  return result
}
