const show = (value, options) => new Date(value).toLocaleString('en-GB', { timeZone: 'Asia/Dhaka', ...options })

const clock = { hour: 'numeric', minute: '2-digit', hour12: true }

export const formatTime = (value) => show(value, clock)

export const formatDateTime = (value) => show(value, { weekday: 'short', day: 'numeric', month: 'short', ...clock })

// Changes "2026-12-28" to "Mon 28 Dec".
export const formatDate = (value) =>
  new Date(`${value}T00:00:00+06:00`).toLocaleDateString('en-GB', {
    timeZone: 'Asia/Dhaka',
    weekday: 'short',
    day: 'numeric',
    month: 'short'
  })