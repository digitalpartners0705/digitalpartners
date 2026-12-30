/** Formats a player's length the same way the API does, or returns '' when unknown. */
export const formatPlayerDuration = (value) => {
  if (!Number.isFinite(value) || value <= 0) return ''
  const total = Math.max(1, Math.round(value))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = String(total % 60).padStart(2, '0')
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`
}
