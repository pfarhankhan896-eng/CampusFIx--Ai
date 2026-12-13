import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { analyzeComplaint } from './aiService.js'

const complaint = {
  title: 'Broken classroom lighting',
  description: 'Several overhead lights are flickering and two are out.',
  building: 'Engineering Block A',
  locationDetails: 'Room 212',
  category: 'Electrical',
}

const analysis = {
  category: 'Electrical',
  priority: 'High',
  department: 'Electrical Maintenance',
  suggestedAction: 'Inspect the overhead light fixtures.',
  summary: 'Several classroom lights are malfunctioning.',
}

function createTimers() {
  return {
    setTimeout() {
      return 1
    },
    clearTimeout() {},
  }
}

function createResponse(payload, { ok = true, status = 200 } = {}) {
  return {
    ok,
    status,
    headers: {
      get: () => 'application/json',
    },
    async json() {
      return payload
    },
  }
}

describe('authenticated AI analysis client', () => {
  it('sends a current Firebase ID token and keeps the existing response contract', async () => {
    let requestOptions
    const result = await analyzeComplaint(complaint, {
      currentUser: {
        async getIdToken() {
          return 'fresh-firebase-token'
        },
      },
      fetchImpl: async (url, options) => {
        assert.equal(url, '/api/analyze-complaint')
        requestOptions = options
        return createResponse(analysis)
      },
      timerApi: createTimers(),
    })

    assert.equal(
      requestOptions.headers.Authorization,
      'Bearer fresh-firebase-token'
    )
    assert.deepEqual(result, {
      available: true,
      analysis,
      error: null,
    })
  })

  it('treats a missing authenticated user as a non-blocking AI fallback', async () => {
    let requested = false
    const result = await analyzeComplaint(complaint, {
      currentUser: null,
      fetchImpl: async () => {
        requested = true
      },
      timerApi: createTimers(),
    })

    assert.equal(result.available, false)
    assert.equal(result.analysis, null)
    assert.equal(requested, false)
  })

  it('treats token refresh failures as a non-blocking AI fallback', async () => {
    let requested = false
    const result = await analyzeComplaint(complaint, {
      currentUser: {
        async getIdToken() {
          throw new Error('private token detail')
        },
      },
      fetchImpl: async () => {
        requested = true
      },
      timerApi: createTimers(),
    })

    assert.equal(result.available, false)
    assert.equal(result.analysis, null)
    assert.equal(result.error.includes('private token detail'), false)
    assert.equal(requested, false)
  })
})
