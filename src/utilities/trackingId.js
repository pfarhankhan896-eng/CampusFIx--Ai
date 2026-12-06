const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

/**
 * Generate a readable, unique complaint tracking ID (e.g. CF-26-8K4M2P).
 * Checks against existing IDs to guarantee uniqueness in localStorage.
 * @param {string[]} existingIds
 * @returns {string}
 */
export function generateTrackingId(existingIds = []) {
  const yearSuffix = String(new Date().getFullYear()).slice(-2)
  const used = new Set(existingIds)

  for (let attempt = 0; attempt < 10; attempt += 1) {
    let token = ''
    for (let i = 0; i < 6; i += 1) {
      const idx = Math.floor(Math.random() * ID_ALPHABET.length)
      token += ID_ALPHABET[idx]
    }
    const candidate = `CF-${yearSuffix}-${token}`
    if (!used.has(candidate)) {
      return candidate
    }
  }

  return `CF-${yearSuffix}-${Date.now().toString(36).toUpperCase()}`
}
