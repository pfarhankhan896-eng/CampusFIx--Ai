import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { describe, it } from 'node:test'

const rules = await readFile(new URL('../firestore.rules', import.meta.url), 'utf8')

describe('Firestore complaint access rules', () => {
  it('allows history reads only to the complaint owner or an active admin', () => {
    const historyRule = rules.match(
      /match \/complaints\/\{complaintId\}\/statusHistory\/\{eventId\} \{([\s\S]*?)\n    \}/
    )?.[1]

    assert.ok(historyRule, 'statusHistory rules must be declared')
    assert.match(
      historyRule,
      /allow get, list: if isComplaintOwner\(complaintId\) \|\| isAdmin\(\);/
    )
  })

  it('denies all client writes to complaint documents and status history', () => {
    const complaintRule = rules.match(
      /match \/complaints\/\{complaintId\} \{([\s\S]*?)\n    \}/
    )?.[1]
    const historyRule = rules.match(
      /match \/complaints\/\{complaintId\}\/statusHistory\/\{eventId\} \{([\s\S]*?)\n    \}/
    )?.[1]

    assert.ok(complaintRule, 'complaint rules must be declared')
    assert.ok(historyRule, 'statusHistory rules must be declared')
    assert.match(complaintRule, /allow create, update: if false;/)
    assert.match(complaintRule, /allow delete: if false;/)
    assert.match(historyRule, /allow create, update, delete: if false;/)
  })

  it('keeps the signed-in user read permission for their admin allowlist document', () => {
    assert.match(
      rules,
      /match \/admins\/\{adminUid\} \{\s*allow get: if isAuthenticated\(\) && request\.auth\.uid == adminUid;/
    )
  })
})
