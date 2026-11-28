/* Safe peer identity adapter shared in behavior with the native app. */
(() => {
'use strict';
// Peer identities come only from the authenticated, block-aware public-card
// projection. Never fall back to the private profiles table after an RPC error.
const fields = ['id', 'username', 'display_name', 'bio', 'avatar_url', 'city', 'country',
  'tier_level', 'level', 'followers_count', 'following_count', 'activities_count',
  'ghost_mode', 'private_profile', 'is_private', 'created_at']
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

async function readProfileCards(client, userIds) {
  const ids = [...new Set((Array.isArray(userIds) ? userIds : [])
    .filter(id => typeof id === 'string' && uuid.test(id)).map(id => id.toLowerCase()))]
  if (!ids.length) return { data: [], error: null }
  const cards = new Map()
  try {
    for (let offset = 0; offset < ids.length; offset += 200) {
      const batch = ids.slice(offset, offset + 200)
      const { data, error } = await client.rpc('get_profile_cards', { p_user_ids: batch })
      if (error) return { data: null, error }
      if (!Array.isArray(data)) return { data: null, error: new Error('Profile cards are unavailable') }
      const requested = new Set(batch)
      for (const row of data) {
        if (!row || !requested.has(row.id)) continue
        cards.set(row.id, Object.fromEntries(fields.filter(key => Object.hasOwn(row, key)).map(key => [key, row[key]])))
      }
    }
    return { data: ids.map(id => cards.get(id)).filter(Boolean), error: null }
  } catch (error) {
    return { data: null, error }
  }
}

async function attachProfileCards(client, result, { idKey = 'user_id', field = 'profiles', omitUnavailable = false } = {}) {
  if (result.error || result.data == null) return result
  const single = !Array.isArray(result.data)
  const rows = single ? [result.data] : result.data
  const { data: cards, error } = await readProfileCards(client, rows.map(row => row[idKey]))
  if (error) return { ...result, data: null, error }
  const byId = new Map(cards.map(card => [card.id, card]))
  const hydrated = rows.map(row => ({ ...row, [field]: byId.get(row[idKey]) || null }))
    .filter(row => !omitUnavailable || row[field])
  return { ...result, data: single ? hydrated[0] || null : hydrated }
}

window.CadraProfileCards = Object.freeze({ read: readProfileCards, attach: attachProfileCards });
})();
