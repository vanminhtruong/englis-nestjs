const assert = require('node:assert/strict')
const test = require('node:test')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')

test('both bulk deletes stay on the dedicated audit endpoints and preserve cancellation', async () => {
  const file = path.join(__dirname, '../src/views/History/service/vocabularyAudit.service.ts')
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText
  const result = { exports: {} }
  const calls = []
  const apiClient = {
    post: async (...args) => { calls.push(['POST', ...args]); return { data: { count: 2 } } },
    delete: async (...args) => { calls.push(['DELETE', ...args]); return { data: { count: 7 } } },
  }
  Function('module', 'exports', 'require', code)(result, result.exports, (id) => {
    assert.equal(id, '../../../services/api.service')
    return { apiClient }
  })
  const { deleteVocabularyAuditRows, deleteAllVocabularyAuditRows } = result.exports
  const { signal } = new AbortController()
  assert.deepEqual(await deleteVocabularyAuditRows(['first', 'second'], signal), { count: 2 })
  assert.deepEqual(await deleteAllVocabularyAuditRows(signal), { count: 7 })
  assert.deepEqual(calls, [
    ['POST', '/history/vocabulary-audit/delete-many', { ids: ['first', 'second'] }, { signal }],
    ['DELETE', '/history/vocabulary-audit/all', { signal }],
  ])
})
