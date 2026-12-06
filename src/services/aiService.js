/**
 * AI service client for CampusFix AI.
 * Calls our secure Vercel serverless endpoint (/api/analyze-complaint) so
 * the Gemini API key stays strictly on the server and is never exposed in the browser.
 */

export async function analyzeComplaint({ title, description, location }) {
  const response = await fetch('/api/analyze-complaint', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, description, location }),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    throw new Error(errorData.error || 'Failed to analyze complaint with AI.')
  }

  return response.json()
}
