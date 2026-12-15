/**
 * Vercel Serverless Function: POST /api/analyze-complaint
 *
 * Security:
 * - Reads GEMINI_API_KEY strictly from server-side process.env.
 * - Never exposes API keys to the browser or VITE_ env variables.
 * - Validates both incoming complaint data and outgoing Gemini JSON structure.
 */

const ALLOWED_CATEGORIES = [
  'Electrical',
  'Plumbing',
  'IT & Wi-Fi',
  'Classroom & Furniture',
  'Cleanliness & Sanitation',
  'Safety & Security',

  'Other',
]

const ALLOWED_PRIORITIES = ['Low', 'Medium', 'High']

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite'
const GEMINI_TIMEOUT_MS = 12000

function parseBody(req) {
  if (!req.body) return {}
  if (typeof req.body === 'string') {
    return JSON.parse(req.body)
  }
  return req.body
}

function validateAiPayload(raw) {
  if (!raw || typeof raw !== 'object') {
    return null
  }

  const category =
    typeof raw.category === 'string' ? raw.category.trim() : ''
  const priority =
    typeof raw.priority === 'string' ? raw.priority.trim() : ''
  const department =
    typeof raw.department === 'string' ? raw.department.trim() : ''
  const suggestedAction =
    typeof raw.suggestedAction === 'string' ? raw.suggestedAction.trim() : ''
  const summary = typeof raw.summary === 'string' ? raw.summary.trim() : ''

  if (!ALLOWED_CATEGORIES.includes(category)) return null
  if (!ALLOWED_PRIORITIES.includes(priority)) return null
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

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' })
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim()

console.log('Gemini key status:', {
  exists: Boolean(apiKey),
  length: apiKey?.length || 0,
  isPlaceholder: apiKey?.toLowerCase().startsWith('your_') || false,
})

if (!apiKey || apiKey.toLowerCase().startsWith('your_')) {
  return res.status(503).json({
    error:
      'AI analysis is unavailable: GEMINI_API_KEY is not configured on the server.',
  })
}

  let body
  try {
    body = parseBody(req)
  } catch {
    return res.status(400).json({ error: 'Invalid JSON request body.' })
  }

  const title = typeof body.title === 'string' ? body.title.trim() : ''
  const description =
    typeof body.description === 'string' ? body.description.trim() : ''
  const location =
    typeof body.location === 'string' ? body.location.trim() : ''
  const selectedCategory =
    typeof body.category === 'string' ? body.category.trim() : ''

  if (description.length < 10) {
    return res.status(400).json({
      error: 'A complaint description of at least 10 characters is required.',
    })
  }

  if (!location) {
    return res.status(400).json({
      error: 'Campus location is required for AI complaint analysis.',
    })
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`

  const prompt = [
    'You are an operations triage assistant for a college campus maintenance platform (CampusFix AI).',
    'Analyze the following student complaint and return a concise, accurate triage JSON object.',
    '',
    `Complaint Title: ${title || 'Not provided'}`,
    `Student-Selected Category: ${selectedCategory || 'Not provided'}`,
    `Campus Location: ${location}`,
    `Description: ${description}`,
    '',
    'Rules:',
    `- category must be one of: ${ALLOWED_CATEGORIES.join(', ')}.`,
    '- priority must be strictly Low, Medium, or High based on safety risk, urgency, and campus impact (e.g., water near electrical wiring or security hazards = High).',
    '- department should name the appropriate campus maintenance team (e.g., Electrical Maintenance, Plumbing & Facilities, Campus IT & Networking, Civil & Furniture Maintenance, Housekeeping & Sanitation, Campus Safety & Security).',
    '- suggestedAction should be a practical first step for the maintenance crew (1 sentence).',
    '- summary should be a crisp 1-sentence operational summary.',
  ].join('\n')

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS)

  try {
    const geminiResponse = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              category: { type: 'STRING', enum: ALLOWED_CATEGORIES },
              priority: { type: 'STRING', enum: ALLOWED_PRIORITIES },
              department: { type: 'STRING' },
              suggestedAction: { type: 'STRING' },
              summary: { type: 'STRING' },
            },
            required: [
              'category',
              'priority',
              'department',
              'suggestedAction',
              'summary',
            ],
          },
        },
      }),
    })

    if (!geminiResponse.ok) {
      const errText = await geminiResponse.text().catch(() => '')
      console.error('[CampusFix AI] Gemini API error:', geminiResponse.status, errText)
      return res.status(502).json({
        error: 'Gemini AI service returned an error. Proceeding without AI analysis.',
      })
    }

    const geminiData = await geminiResponse.json()
    const rawText =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || ''

    let parsedJson
    try {
      parsedJson = JSON.parse(rawText)
    } catch {
      return res.status(502).json({
        error: 'AI returned malformed JSON output.',
      })
    }

    const validated = validateAiPayload(parsedJson)
    if (!validated) {
      return res.status(502).json({
        error: 'AI output failed schema validation.',
      })
    }

    return res.status(200).json(validated)
  } catch (error) {
    const isAbort = error?.name === 'AbortError'
    return res.status(504).json({
      error: isAbort
        ? 'AI analysis timed out. Complaint saved without AI triage.'
        : 'Unable to reach Gemini AI service.',
    })
  } finally {
    clearTimeout(timeoutId)
  }
}
