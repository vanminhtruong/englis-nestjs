const assert = require('node:assert/strict')
const test = require('node:test')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const source = path.join(__dirname, '../src/utils/calendarDate.ts')
const code = ts.transpileModule(fs.readFileSync(source, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 },
}).outputText
const result = { exports: {} }
Function('module', 'exports', code)(result, result.exports)
const { parseIsoCalendarDay: parse, formatIsoCalendarDay: iso, addCalendarDays, addCalendarMonths, calendarDaysForMonth, calendarPopupPosition } = result.exports

test('calendar day values round trip locally, reject invalid dates, and handle year boundaries', () => {
  assert.equal(iso(parse('2026-12-18')), '2026-12-18')
  assert.equal(iso(parse('2024-02-29')), '2024-02-29')
  assert.equal(parse('2025-02-29'), null)
  assert.equal(parse('2026-2-09'), null)
  assert.equal(iso(addCalendarDays(parse('2026-12-31'), 1)), '2027-01-01')
  assert.equal(iso(addCalendarMonths(parse('2026-12-31'), 1)), '2027-01-31')
  assert.equal(iso(addCalendarMonths(parse('2024-01-31'), 1)), '2024-02-29')
  assert.equal(iso(addCalendarMonths(parse('2024-02-29'), 12)), '2025-02-28')
})

test('month grid spans six full weeks starting on the configured weekday', () => {
  const monday = calendarDaysForMonth(parse('2026-12-08'), 1)
  const sunday = calendarDaysForMonth(parse('2026-12-08'), 0)
  assert.equal(monday.length, 42)
  assert.equal(iso(monday[0]), '2026-11-30')
  assert.equal(iso(sunday[0]), '2026-11-29')
  assert.equal(monday[0].getDay(), 1)
  assert.equal(iso(monday[41]), '2027-01-10')
})

test('right-side narrow trigger repositions calendar within viewport, above if needed', () => {
  const rect = { left: 230, right: 378, top: 650, bottom: 698, width: 148 }
  const pos = calendarPopupPosition(rect, { width: 390, height: 844 })
  assert.equal(pos.width, 280)
  assert(pos.left >= 8 && pos.left + pos.width <= 382)
  assert(pos.top >= 8 && pos.top + pos.maxHeight < 650)
  const short = calendarPopupPosition({ left: 20, right: 205, top: 35, bottom: 83, width: 185 }, { width: 290, height: 320 })
  assert.equal(short.width, 274)
  assert(short.top + short.maxHeight <= 312)
  const cramped = calendarPopupPosition(
    { left: 20, right: 160, top: 70, bottom: 118, width: 140 },
    { width: 280, height: 180 },
  )
  assert.equal(cramped.width, 264)
  assert.equal(cramped.top, 8)
  assert.equal(cramped.maxHeight, 164)
})
