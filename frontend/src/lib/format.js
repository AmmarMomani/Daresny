const options = {
  day: { weekday: 'short', day: 'numeric', month: 'short' },
  long: { weekday: 'long', day: 'numeric', month: 'long' },
  time: { hour: 'numeric', minute: '2-digit' },
}
const format = (name) => (value) => new Date(value).toLocaleString('en-GB', options[name])

export const formatDay = format('day')
export const formatLongDay = format('long')
export const formatTime = format('time')
export const formatDate = (value) => new Date(value).toLocaleDateString('en-GB', { dateStyle: 'medium' })
export const formatPrice = (value) => `${Number(value || 0).toLocaleString('en-GB', { maximumFractionDigits: 2 })} JOD`
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

const TINTS = ['blue', 'yellow', 'mint', 'coral', 'lilac']

/** Every subject keeps the same colour everywhere, as in a school timetable. */
export const subjectTint = (name = '') => {
  let hash = 33
  for (const char of name) hash = ((hash * 33) ^ char.charCodeAt(0)) >>> 0
  return `tint-${TINTS[hash % TINTS.length]}`
}
