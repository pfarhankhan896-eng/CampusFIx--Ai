/**
 * Vercel Serverless Function: POST /api/analyze-complaint
 *
 * Why this file lives in /api instead of /src:
 * Any code inside /src runs in the user's browser, where anyone can inspect
 * network requests and bundled environment variables. Placing Gemini API calls
 * inside /api keeps process.env.GEMINI_API_KEY strictly on the server.
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' })
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(501).json({
      error:
        'GEMINI_API_KEY is not configured yet on the server. Add it in .env.local or Vercel Project Settings.',
    })
  }

  return res.status(200).json({
    message: 'Secure Gemini backend endpoint scaffold is ready.',
  })
}
