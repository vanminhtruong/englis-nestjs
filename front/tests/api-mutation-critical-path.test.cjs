const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')

const sourceRoot = path.resolve(__dirname, '../src')
function load(file, modules, globals = {}) {
  const js = ts.transpileModule(readFileSync(path.join(sourceRoot, file), 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText
  const module = { exports: {} }
  vm.runInNewContext(js, {
    module, exports: module.exports, console: { error() {} }, ...globals,
    require(name) {
      assert(Object.hasOwn(modules, name), 'Unexpected dependency: ' + name)
      return modules[name]
    },
  }, { filename: file })
  return module.exports
}
const deferred = () => {
  let resolve, reject
  const promise = new Promise((r, j) => { resolve = r; reject = j })
  return { promise, resolve, reject }
}
const flush = () => new Promise(resolve => setImmediate(resolve))
const ids = store => Array.from(store.vocabularies, word => word.id)
const makeRow = (id, data = {}) => ({ id, word: id, ...data })

function fixture(seed = [makeRow('pinned', { isPinned: true }), makeRow('regular')]) {
  let seq = 0
  const timers = new Map(), listeners = new Map(), emitted = [], list = [], writes = []
  const auth = { token: 'mock-auth' }
  const store = {
    vocabularies: seed, page: 1, limit: 6, total: seed.length, pageCount: 1, loading: false,
    setVocabularies(rows) { this.vocabularies = rows },
    setLoading(value) { this.loading = value },
    setMeta(meta) { Object.assign(this, meta) },
    updateVocabulary(id, data) { this.vocabularies = this.vocabularies.map(row => row.id === id ? { ...row, ...data } : row) },
  }
  let tabAdd = async () => {}
  const api = {
    vocabulary: {
      getAll(query) {
        const response = deferred()
        list.push({ query, response })
        return response.promise
      },
      async create() { writes.push('create'); return { data: makeRow('new') } },
      async update(id, data) { writes.push('update:' + id); return { data: makeRow(id, data) } },
      async delete(id) {
        writes.push('delete:' + id)
        if (id === 'failed') throw { response: { data: { message: 'failed' } } }
      },
    },
    tab: { addVocabulary(tab, id) { writes.push('assign:' + tab + ':' + id); return tabAdd(tab, id) } },
  }
  const ws = {
    on(e, fn) { if (!listeners.has(e)) listeners.set(e, new Set()); listeners.get(e).add(fn) },
    off(e, fn) { listeners.get(e)?.delete(fn) },
    emit(e, value) { emitted.push([e, value]) },
  }
  const { vocabularyService } = load('views/Vocabulary/service/vocabulary.service.ts', {
    '../../../services/api.service': { default: api },
    '../../../stores/auth.store': { useAuthStore: () => auth },
    '../../../stores/vocabulary.store': { useVocabularyStore: () => store },
    '../../../services/websocket.service': { websocketService: ws },
  }, {
    setTimeout(fn) { const id = ++seq; timers.set(id, fn); return id },
    clearTimeout(id) { timers.delete(id) },
  })
  function runTimers() {
    const tasks = [...timers.values()]
    timers.clear()
    tasks.forEach(fn => fn())
  }
  function remote(e) { listeners.get(e)?.forEach(fn => fn({})) }
  function resolveList(index, rows, meta = null) { list[index].response.resolve({ data: { data: rows, meta } }) }
  return { vocabularyService, store, auth, list, writes, emitted, listeners, api, timers, runTimers, remote, resolveList,
    assign: fn => { tabAdd = fn } }
}

test('confirmed create, edit and delete update visible cards without waiting for list GET', async () => {
  const h = fixture()
  const s = h.vocabularyService
  const created = await s.createVocabulary({ word: 'new' })
  assert(created.success)
  assert.deepEqual(ids(h.store), ['pinned', 'new', 'regular'])
  assert.equal(h.store.total, 3)
  assert.equal(h.list.length, 0)
  assert.equal(h.store.loading, false)
  assert((await s.updateVocabulary('regular', { word: 'changed' })).success)
  assert.equal(h.store.vocabularies.find(w => w.id === 'regular').word, 'changed')
  assert((await s.deleteVocabulary('new')).success)
  assert.deepEqual(ids(h.store), ['pinned', 'regular'])
  assert.equal(h.store.total, 2)
  assert.equal(h.list.length, 0)
  assert.equal(h.timers.size, 1)
  h.runTimers()
  assert.equal(h.list.length, 1)
  assert.equal(h.store.loading, false)
  h.resolveList(0, [makeRow('server')], { page: 1, limit: 6, total: 1, pageCount: 1 })
  await flush()
  assert.deepEqual(ids(h.store), ['server'])
})

test('bulk delete deduplicates payload, keeps failed rows, and reconciles the list once', async () => {
  const h = fixture([makeRow('a'), makeRow('failed'), makeRow('b')])
  const result = await h.vocabularyService.deleteSelectedVocabularies(['a', 'a', 'failed', 'b'])
  assert.deepEqual(Array.from(result.deletedIds), ['a', 'b'])
  assert.deepEqual(Array.from(result.failedIds), ['failed'])
  assert.deepEqual(h.writes, ['delete:a', 'delete:failed', 'delete:b'])
  assert.deepEqual(ids(h.store), ['failed'])
  assert.equal(h.store.total, 1)
  assert.equal(h.list.length, 0)
  h.runTimers()
  assert.equal(h.list.length, 1)
  h.resolveList(0, [makeRow('failed')])
})

test('duplicate active queries share the GET; a pre-mutation GET cannot restore a deleted row', async () => {
  const h = fixture([makeRow('old'), makeRow('keep')])
  const s = h.vocabularyService
  const oldQuery = s.loadVocabularies({ page: 1, search: 'x' })
  assert.equal(s.loadVocabularies({ page: 1, search: 'x' }), oldQuery)
  assert.equal(h.list.length, 1)
  await s.deleteVocabulary('old')
  h.resolveList(0, [makeRow('old'), makeRow('keep')])
  await oldQuery
  assert.deepEqual(ids(h.store), ['keep'])
  h.runTimers()
  assert.equal(h.list.length, 2)
  assert.equal(h.list[1].query.search, 'x')
  h.resolveList(1, [makeRow('keep')])
  await flush()
  assert.equal(h.store.loading, false)
})

test('deleting the last row of a later page returns immediately and fills the previous page', async () => {
  const h = fixture([makeRow('last')])
  Object.assign(h.store, { page: 3, limit: 6, total: 13, pageCount: 3 })
  assert((await h.vocabularyService.deleteVocabulary('last')).success)
  assert.equal(h.list.length, 0)
  assert.equal(h.store.page, 2)
  assert.equal(h.store.pageCount, 2)
  assert.equal(h.store.total, 12)
  assert.equal(h.store.loading, true)
  h.runTimers()
  assert.equal(h.list[0].query.page, 2)
  h.resolveList(0, [makeRow('earlier')], { page: 2, limit: 6, total: 12, pageCount: 2 })
  await flush()
  assert.deepEqual(ids(h.store), ['earlier'])
  assert.equal(h.store.loading, false)
})

test('a deletion on a different page uses canonical total to recover an out-of-range page', async () => {
  const h = fixture([makeRow('last')])
  Object.assign(h.store, { page: 3, limit: 6, total: 13, pageCount: 3 })
  const result = await h.vocabularyService.deleteSelectedVocabularies(['first-page-item'])
  assert.deepEqual(Array.from(result.deletedIds), ['first-page-item'])
  h.runTimers()
  assert.equal(h.list[0].query.page, 3)
  h.resolveList(0, [], { page: 3, limit: 6, total: 12, pageCount: 2 })
  await flush()
  assert.deepEqual(ids(h.store), ['last'], 'out-of-range result does not flash an empty list')
  assert.equal(h.list[1].query.page, 2)
  h.resolveList(1, [makeRow('earlier')], { page: 2, limit: 6, total: 12, pageCount: 2 })
  await flush()
  assert.deepEqual(ids(h.store), ['earlier'])
  assert.equal(h.store.page, 2)
})

test('custom-tab creation preserves ordering/assignment and never shows an unassigned word in that tab', async () => {
  const h = fixture([makeRow('keep')])
  const s = h.vocabularyService
  const starting = s.loadVocabularies({ tabId: 'tab-a' })
  h.resolveList(0, [makeRow('keep')])
  await starting
  const membership = deferred()
  h.assign(() => membership.promise)
  const creating = s.createVocabulary({ word: 'new' }, 'tab-a')
  await flush()
  assert.deepEqual(h.writes, ['create', 'assign:tab-a:new'])
  assert.deepEqual(ids(h.store), ['keep'])
  membership.reject(new Error('assignment failed'))
  const result = await creating
  assert(result.success && result.tabAssignmentFailed)
  assert.deepEqual(ids(h.store), ['keep'])
  h.runTimers()
  assert.equal(h.list[1].query.tabId, 'tab-a')
  h.resolveList(1, [makeRow('keep')])
})

test('realtime bursts coalesce and unmount removes the same callbacks and late results', async () => {
  const h = fixture()
  const s = h.vocabularyService
  s.setupWebSocketListeners()
  s.setupWebSocketListeners()
  assert([...h.listeners.values()].every(group => group.size === 1))
  h.remote('vocabulary:created')
  h.remote('vocabulary:updated')
  assert.equal(h.timers.size, 1)
  h.runTimers()
  assert.equal(h.list.length, 1)
  s.cleanupWebSocketListeners()
  assert([...h.listeners.values()].every(group => group.size === 0))
  h.resolveList(0, [makeRow('stale')])
  await flush()
  assert.deepEqual(ids(h.store), ['pinned', 'regular'])
  h.remote('vocabulary:updated')
  assert.equal(h.timers.size, 0)
})

function authFixture(view, response, navigate, vault = deferred()) {
  const registering = view === 'Register'
  const method = registering ? 'register' : 'login'
  const events = [], store = new Map(), browser = deferred()
  const makeModules = {
    'vue-router': {
      useRouter: () => ({ resolve: route => route.name, push: route => { events.push('navigate:' + route); return navigate.promise } }),
      loadRouteLocation: name => { events.push('preload:' + name); return Promise.resolve() },
    },
    '../../../../composables/useAuthValidation': { useAuthValidation: () => ({ validateLogin: () => true, validateRegister: () => true }) },
    '../../../../composables/useToast': { useToast: () => ({ showSuccess: () => events.push('success'), showError: () => events.push('error') }) },
    '../../../../utils/credentialVault': {
      saveRememberedLogin() { events.push('vault-save'); return vault.promise },
      clearRememberedLogin() { events.push('vault-clear'); return vault.promise },
    },
    ['../../service/' + method + '.service']: {
      [method + 'Service']: { [method]: () => { events.push('request'); return response.promise } },
    },
  }
  const exports = load('views/' + view + '/composable/manager-handle/use' + view + 'Handle.ts', makeModules, {
    localStorage: { setItem: (key, value) => store.set(key, value), removeItem: key => store.delete(key) },
    window: { PasswordCredential: class {} },
    navigator: { credentials: { store() { events.push('browser'); return browser.promise } } },
  })
  const use = exports['use' + view + 'Handle']
  const form = { email: 'synthetic@example.test', password: 'synthetic-test-only', rememberMe: true }
  const handle = use(form, value => events.push('busy:' + value), () => {})['handle' + view]
  return { handle, events, browser, store, vault, form }
}

test('login starts the next route download while authenticating, but never navigates before success or waits on vault', async () => {
  const response = deferred(), navigate = deferred()
  const h = authFixture('Login', response, navigate)
  const pending = h.handle()
  await h.handle()
  assert.deepEqual(h.events, ['busy:true', 'request', 'preload:vocabulary'])
  response.resolve({ success: true })
  await flush()
  assert(h.events.includes('navigate:/vocabulary'))
  assert(h.events.includes('vault-save') && h.events.includes('browser'))
  navigate.resolve()
  await pending
  assert.equal(h.events.at(-1), 'busy:false')
  assert.deepEqual([...h.store.keys()], ['rememberedEmail'])
  h.vault.resolve()
  h.browser.resolve()
})

test('registration keeps one request in flight and only navigates after a confirmed response', async () => {
  const response = deferred(), navigate = deferred()
  const h = authFixture('Register', response, navigate)
  const checking = h.handle()
  await h.handle()
  assert.deepEqual(h.events, ['busy:true', 'request', 'preload:login'])
  response.resolve({ success: true })
  await flush()
  assert.deepEqual(h.events.slice(-2), ['success', 'navigate:/login'])
  navigate.resolve()
  await checking
  assert.equal(h.events.at(-1), 'busy:false')
})

test('failed login does not set browser credentials or report successful navigation', async () => {
  const response = deferred(), navigate = deferred()
  const h = authFixture('Login', response, navigate)
  const checking = h.handle()
  response.resolve({ success: false, error: 'synthetic rejection' })
  await checking
  assert.deepEqual(h.events, ['busy:true', 'request', 'preload:vocabulary', 'error', 'busy:false'])
  assert.equal(h.store.size, 0)
})
