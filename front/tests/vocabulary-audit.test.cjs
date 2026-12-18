const assert = require('node:assert/strict')
const test = require('node:test')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const source = path.join(__dirname, '../src/views/History/utils/vocabularyAudit.ts')
const code = ts.transpileModule(fs.readFileSync(source, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText
const result = { exports: {} }
Function('module', 'exports', code)(result, result.exports)
const { buildAuditParams, emptyAuditFilters, groupAuditEntries, printableAuditValue } = result.exports

test('one request carries scope, search, date bounds, page, and positive east-of-UTC offset', () => {
  const filter = { action: 'vocabulary_updated', search: '  Xin chào  ', from: '2026-12-01', to: '2026-12-18' }
  assert.deepEqual(buildAuditParams(3, filter, { getTimezoneOffset: () => -420 }), {
    page: 3, limit: 20, action: 'vocabulary_updated', search: 'Xin chào', from: '2026-12-01', to: '2026-12-18', tzOffsetMinutes: 420,
  })
  assert.equal(buildAuditParams(1, emptyAuditFilters(), { getTimezoneOffset: () => 0 }).search, undefined)
})

test('timeline groups by local calendar date without reordering newest-first records', () => {
  const savedZone = process.env.TZ
  process.env.TZ = 'Asia/Ho_Chi_Minh'
  try {
    const rows = [
      { id: 'a', createdAt: '2026-12-17T18:00:01.123Z' },
      { id: 'b', createdAt: '2026-12-17T17:00:00.001Z' },
      { id: 'c', createdAt: '2026-12-17T16:59:59.999Z' },
      { id: 'd', createdAt: '' },
    ]
    assert.deepEqual(groupAuditEntries(rows).map(([day, entries]) => [day, entries.map(entry => entry.id)]), [
      ['2026-12-18', ['a', 'b']], ['2026-12-17', ['c']], [null, ['d']],
    ])
  } finally {
    if (savedZone == null) delete process.env.TZ
    else process.env.TZ = savedZone
  }
})

test('changes preserve actual values, null remains distinct and synonyms stay readable', () => {
  assert.equal(printableAuditValue(null, '—'), '—')
  assert.equal(printableAuditValue(0, '—'), '0')
  assert.equal(printableAuditValue(['hello', 'world'], '—'), 'hello · world')
  assert.equal(printableAuditValue({ word: 'hello', meaning: 'xin chào' }, '—'), 'hello – xin chào')
})

test('the audit is a valid slot-2 pin but never an automatic suggestion', () => {
  const source = path.join(__dirname, '../src/components/layout/app-header/accountShortcuts.ts')
  const js = ts.transpileModule(fs.readFileSync(source, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText
  const result = { exports: {} }
  Function('module', 'exports', js)(result, result.exports)
  const { vocabularyAuditPinId: id, decodeShortcuts, pickShortcuts, toggleShortcutPin, serializePins } = result.exports
  const state = decodeShortcuts(JSON.stringify({ recent: [{ from: 'activity', to: id }, { from: 'activity', to: id }] }))
  const tiles = () => pickShortcuts(state, '/history').map(link => link.label)
  assert.equal(tiles().includes(id), false)
  state.pinned = toggleShortcutPin(state.pinned, id, 1)
  assert.deepEqual(serializePins(state.pinned), [null, 'vocabulary-audit'])
  assert.equal(tiles()[1], id)
  state.pinned = toggleShortcutPin(state.pinned, 'profile', 0)
  assert.deepEqual(tiles(), ['profile', id])
  state.pinned = toggleShortcutPin(state.pinned, id, 1)
  assert.equal(tiles().includes(id), false)
})

test('audit previews authorize the exact local row and side, or a plain HTTPS image', () => {
  const mediaSource = path.join(__dirname, '../src/views/History/utils/vocabularyAuditMedia.ts')
  const js = ts.transpileModule(fs.readFileSync(mediaSource, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText
  const result = { exports: {} }
  Function('module', 'exports', js)(result, result.exports)
  const { auditImageSource } = result.exports
  const before = '/history/vocabulary-audit/history-test/image/before'
  assert.deepEqual(auditImageSource({ kind: 'local', url: before }, 'history-test', 'before'), { kind: 'local', url: before })
  assert.equal(auditImageSource({ kind: 'local', url: before }, 'history-other', 'before'), null)
  assert.equal(auditImageSource({ kind: 'local', url: before }, 'history-test', 'after'), null)
  assert.equal(auditImageSource({ kind: 'local', url: 'https://example.invalid' + before }, 'history-test', 'before'), null)
  const remote = 'https://example.invalid/word.png'
  assert.deepEqual(auditImageSource({ kind: 'remote', url: remote }, 'history-test', 'before'), { kind: 'remote', url: remote })
  for (const url of ['http://example.invalid/word.png', remote + '?token=private', remote + '#private',
    'https://user:password@example.invalid/image.png', 'javascript:alert(1)', 'data:image/png,test']) {
    assert.equal(auditImageSource({ kind: 'remote', url }, 'history-test', 'before'), null)
  }
  assert.equal(auditImageSource({ kind: 'unknown' }, 'history-test', 'before'), null)
})
