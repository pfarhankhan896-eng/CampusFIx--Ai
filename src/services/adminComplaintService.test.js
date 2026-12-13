import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { updateComplaintStatus } from './adminComplaintService.js'

describe('admin complaint status client service', () => {
  it('sends a Bearer token and only the permitted status update fields', async () => {
    let capturedRequest
    const result = {
      complaintId: 'complaint-1',
      status: 'resolved',
      changed: true,
    }

    const response = await updateComplaintStatus(
      {
        user: { getIdToken: async () => 'firebase-id-token' },
        complaintId: 'complaint-1',
        status: 'resolved',
        resolutionRemarks: 'Repairs are complete.',
      },
      {
        fetchImpl: async (url, options) => {
          capturedRequest = { url, options }
          return {
            ok: true,
            json: async () => result,
          }
        },
      }
    )

    assert.equal(capturedRequest.url, '/api/update-complaint-status')
    assert.equal(capturedRequest.options.method, 'POST')
    assert.equal(
      capturedRequest.options.headers.Authorization,
      'Bearer firebase-id-token'
    )
    assert.deepEqual(JSON.parse(capturedRequest.options.body), {
      complaintId: 'complaint-1',
      status: 'resolved',
      resolutionRemarks: 'Repairs are complete.',
    })
    assert.deepEqual(response, result)
  })

  it('omits empty optional remarks and surfaces safe API error messages', async () => {
    let sentBody
    await assert.rejects(
      updateComplaintStatus(
        {
          user: { getIdToken: async () => 'firebase-id-token' },
          complaintId: 'complaint-1',
          status: 'in_progress',
          resolutionRemarks: '   ',
        },
        {
          fetchImpl: async (_url, options) => {
            sentBody = JSON.parse(options.body)
            return {
              ok: false,
              json: async () => ({ error: 'Admin authorization is required.' }),
            }
          },
        }
      ),
      /Admin authorization is required/
    )

    assert.deepEqual(sentBody, {
      complaintId: 'complaint-1',
      status: 'in_progress',
    })
  })
})
