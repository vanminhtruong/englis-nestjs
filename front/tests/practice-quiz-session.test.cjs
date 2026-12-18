const assert = require('node:assert/strict')
const { test } = require('node:test')
const ts = require('typescript')
const vm = require('node:vm')
const fs = require('node:fs')
const path = require('node:path')
const source = path.join(__dirname, '../src/views/Practice/composable/manager-handle/usePracticeQuiz.ts')
const code = ts.transpileModule(fs.readFileSync(source, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText
const em = { exports: {} }
vm.runInNewContext(code, { exports: em.exports, module: em, require: (id) => id === 'vue' ? require('vue') : { answerQuiz: () => {} } })
const { usePracticeQuiz, quizError } = em.exports
const session = { sessionId: 'session', questions: [
  { vocabularyId: 'one', prompt: 'first', options: [{ id: 'a' }, { id: 'b' }] },
  { vocabularyId: 'two', prompt: 'second', options: [{ id: 'c' }, { id: 'd' }] },
] }

test('quiz awaits server and submits once; reveals actual answer before advancing', async () => {
  let resolve
  let calls = 0
  const quiz = usePracticeQuiz(session, (...args) => {
    assert.deepEqual(args, ['session', 'one', 'a'])
    calls++
    return new Promise((r) => { resolve = r })
  })
  assert.equal(await quiz.submit('invalid'), false)
  const submitted = quiz.submit('a')
  assert.equal(quiz.result.value, null)
  assert.equal(quiz.next(), false)
  assert.equal(await quiz.submit('a'), false)
  assert.equal(await quiz.submit('b'), false)
  resolve({ correct: false, correctOptionId: 'b' })
  assert.equal(await submitted, true)
  assert.equal(quiz.result.value.correctOptionId, 'b')
  assert.equal(quiz.correctCount.value, 0)
  assert.equal(calls, 1)
  assert.equal(quiz.next(), true)
  assert.equal(quiz.question.value.vocabularyId, 'two')
})

test('transient failure can retry only the same selection without skipping or double scoring', async () => {
  let calls = 0
  const quiz = usePracticeQuiz(session, async () => {
    if (++calls === 1) throw new Error('connection lost')
    return { correct: true, correctOptionId: 'a' }
  })
  assert.equal(await quiz.submit('a'), false)
  assert.equal(quiz.errorKey.value, 'practice.quizRetry')
  assert.equal(quiz.next(), false)
  assert.equal(await quiz.submit('b'), false)
  assert.equal(await quiz.submit('a'), true)
  assert.equal(await quiz.submit('a'), false)
  assert.equal(quiz.correctCount.value, 1)
})

test('expired or conflicting session is terminal; setup errors have localizable keys', async () => {
  const quiz = usePracticeQuiz(session, async () => { throw { response: { status: 404 } } })
  assert.equal(await quiz.submit('a'), false)
  assert.equal(quiz.expired.value, true)
  assert.equal(quiz.errorKey.value, 'practice.quizExpired')
  assert.equal(await quiz.submit('a'), false)
  assert.equal(quizError({ response: { data: { code: 'QUIZ_NOT_ENOUGH_OPTIONS' } } }, 'start'), 'practice.quizNotEnough')
  assert.equal(quizError({ response: { data: { code: 'QUIZ_NO_ELIGIBLE_QUESTIONS' } } }, 'start'), 'practice.quizNoEligible')
})
