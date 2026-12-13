import { COMPLAINT_CATEGORIES } from '../utilities/constants.js'

/**
 * AI service client for CampusFix AI.
 * Calls our secure Vercel serverless endpoint (/api/analyze-complaint) so
 * the Gemini API key stays strictly on the server and is never exposed in the browser.
 */

const ALLOWED_PRIORITIES = new Set(['Low', 'Medium', 'High'])
const ALLOWED_CATEGORIES = new Set(COMPLAINT_CATEGORIES)
const CLIENT_TIMEOUT_MS = 15000

export function validateAiAnalysisResult(raw) {
  if (!raw || typeof raw !== 'object') return null

  const category =
    typeof raw.category === 'string' ? raw.category.trim() : ''
  const priority =
    typeof raw.priority === 'string' ? raw.priority.trim() : ''
  const department =
    typeof raw.department === 'string' ? raw.department.trim() : ''
  const suggestedAction =
    typeof raw.suggestedAction === 'string' ? raw.suggestedAction.trim() : ''
  const summary = typeof raw.summary === 'string' ? raw.summary.trim() : ''

  if (!ALLOWED_CATEGORIES.has(category)) return null
  if (!ALLOWED_PRIORITIES.has(priority)) return null
  if (department.length < 2 || department.length > 120) return null
  if (suggestedAction.length < 5 || suggestedAction.length > 400) return null
  if (summary.length < 5 || summary.length > 400) return null

  return {
    category,
    priority,
    department,
    suggestedAction,
    summary,
  }
}

/**
 * Request AI analysis from /api/analyze-complaint.
 * Never throws: returns `{ available: true, analysis, error: null }` on valid output,
 * or `{ available: false, analysis: null, error }` when AI is unavailable or invalid.
 */
export async function analyzeComplaint({
  title,
  description,
  building,
  locationDetails,
  category,
}, {
  currentUser = null,
  fetchImpl = globalThis.fetch,
  timerApi = globalThis,
} = {}) {
  const location = [building, locationDetails].filter(Boolean).join(' — ')

  if (!currentUser || typeof currentUser.getIdToken !== 'function') {
    return {
      available: false,
      analysis: null,
      error: 'Sign in to request AI analysis. You can still submit your complaint.',
    }
  }

  let idToken
  try {
    idToken = await currentUser.getIdToken()
  } catch {
    return {
      available: false,
      analysis: null,
      error: 'Could not verify your session for AI analysis.',
    }
  }

  if (!idToken) {
    return {
      available: false,
      analysis: null,
      error: 'Could not verify your session for AI analysis.',
    }
  }

  const controller = new AbortController()
  const timeoutId = timerApi.setTimeout(
    () => controller.abort(),
    CLIENT_TIMEOUT_MS
  )

  try {
    const response = await fetchImpl('/api/analyze-complaint', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
      body: JSON.stringify({
        title,
        description,
        location,
        category,
      }),
    })

    const contentType = response.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) {
      return {
        available: false,
        analysis: null,
        error:
          'AI backend endpoint (/api/analyze-complaint) is unavailable in this local server. Use `vercel dev` or deploy to Vercel with GEMINI_API_KEY.',
      }
    }

    const payload = await response.json().catch(() => null)
    if (!response.ok) {
      return {
        available: false,
        analysis: null,
        error:
          payload?.error ||
          'AI analysis service is currently unavailable.',
      }
    }

    const validated = validateAiAnalysisResult(payload)
    if (!validated) {
      return {
        available: false,
        analysis: null,
        error: 'AI analysis returned invalid or incomplete data.',
      }
    }

    return {
      available: true,
      analysis: validated,
      error: null,
    }
  } catch (error) {
    return {
      available: false,
      analysis: null,
      error:
        error?.name === 'AbortError'
          ? 'AI analysis timed out.'
          : 'Unable to reach the AI analysis service.',
    }
  } finally {
    timerApi.clearTimeout(timeoutId)
  }
}
