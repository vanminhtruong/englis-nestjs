// Date-only fields use plain local calendar days. Noon keeps conversion clear
// of DST transitions at midnight without introducing a UTC date shift.
export function createCalendarDate(year: number, month: number, day: number) {
  const date = new Date(0)
  date.setFullYear(year, month, day)
  date.setHours(12, 0, 0, 0)
  return date
}

export function formatIsoCalendarDay(date: Date) {
  const pad = (n: number, length = 2) => String(n).padStart(length, '0')
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function parseIsoCalendarDay(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) return null
  const date = createCalendarDate(year, month - 1, day)
  return formatIsoCalendarDay(date) === value ? date : null
}

export function addCalendarDays(date: Date, days: number) {
  return createCalendarDate(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

export function addCalendarMonths(date: Date, months: number) {
  const year = date.getFullYear()
  const month = date.getMonth() + months
  const lastDay = createCalendarDate(year, month + 1, 0).getDate()
  return createCalendarDate(year, month, Math.min(lastDay, date.getDate()))
}

export function calendarWeekOffset(date: Date, firstWeekDay: number) {
  return (date.getDay() + 7 - firstWeekDay) % 7
}

export function calendarDaysForMonth(date: Date, firstWeekDay: number) {
  const first = createCalendarDate(date.getFullYear(), date.getMonth(), 1)
  const offset = calendarWeekOffset(first, firstWeekDay)
  return Array.from({ length: 42 }, (_, index) => addCalendarDays(first, index - offset))
}

export function calendarPopupPosition(
  anchor: { left: number; right: number; top: number; bottom: number; width: number },
  viewport: { width: number; height: number; left?: number; top?: number },
  panelHeight = 304,
) {
  const margin = 8
  const gap = 6
  const viewportLeft = viewport.left ?? 0
  const viewportTop = viewport.top ?? 0
  const width = Math.min(280, Math.max(0, viewport.width - margin * 2))
  const left = Math.max(viewportLeft + margin, Math.min(anchor.left, viewportLeft + viewport.width - width - margin))
  const below = viewportTop + viewport.height - anchor.bottom - gap - margin
  const above = anchor.top - viewportTop - gap - margin
  const opensAbove = below < panelHeight && above > below
  const room = opensAbove ? above : below
  const viewportRoom = Math.max(0, viewport.height - margin * 2)
  const centered = room < Math.min(145, viewportRoom)
  const maxHeight = Math.max(0, Math.min(panelHeight, viewportRoom, centered ? viewportRoom : room))
  const top = centered
    ? viewportTop + (viewport.height - maxHeight) / 2
    : opensAbove ? anchor.top - gap - maxHeight : anchor.bottom + gap
  return { width, left, top, maxHeight }
}
