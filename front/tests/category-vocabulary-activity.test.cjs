const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')

function load(file, mocks = {}) {
  const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8')
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', outputText)(
    name => Object.hasOwn(mocks, name) ? mocks[name] : require(name), module, module.exports,
  )
  return module.exports
}

test('Categories requests recent vocabulary activity by default, reloads it, and keeps explicit sorts', async () => {
  const calls = []
  let first = { id: 'pinned', name: 'Pinned' }
  const { useCategoriesQuery } = load('src/views/Categories/composable/manager-state/useCategoriesQuery.ts', {
    vue: { ...require('vue'), onBeforeUnmount() {} },
    '../../interface/category.interface': load('src/views/Categories/interface/category.interface.ts'),
    '../../service/categories.service': { categoriesService: { async loadPage(query) {
      calls.push(query)
      return { success: true, data: { data: [first], page: 1, pageCount: 2, total: 9, totalCategories: 9 } }
    } } },
  })
  const query = useCategoriesQuery()
  await query.load()
  assert.equal(calls[0].defaultOrder, 'vocabularyActivity')
  assert.equal(calls[0].sort, 'default')
  assert.equal(query.categories.value[0].id, 'pinned')
  first = { id: 'edited', name: 'Edited vocabulary category' }
  await query.load()
  assert.equal(query.categories.value[0].id, 'edited')
  query.updateFilters({ sort: 'nameAsc' })
  await query.load()
  assert.equal(calls.at(-1).sort, 'nameAsc')
  assert.equal(calls.at(-1).defaultOrder, 'vocabularyActivity')
})
