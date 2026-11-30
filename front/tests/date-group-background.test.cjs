const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const vue = require('vue');

test('saved, cleared and missing backgrounds load and filtered edits update the original group', async () => {
  const file = path.join(__dirname, '../src/views/VocabularyByDate/composable/manager-handle/useVocabularyByDateHandle.ts');
  const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS },
  });
  const date = '2026-11-30';
  const data = [
    { date, count: 1, vocabularies: [{ word: 'apple', meaning: 'fruit' }], backgroundUrl: '/uploads/old.webp' },
    { date: '2026-11-29', count: 0, vocabularies: [], backgroundUrl: null },
    { date: '2026-11-28', count: 0, vocabularies: [] },
  ];
  const dependencies = {
    vue,
    'vue-i18n': { useI18n: () => ({ locale: vue.ref('vi') }) },
    '../../service/vocabulary-by-date.service': { vocabularyByDateService: {
      loadVocabulariesByDate: async () => ({ success: true, data }),
    } },
    '../../../../composables/usePreferredVoice': { speakPreferred() {} },
  };
  const module = { exports: {} };
  vm.runInNewContext(outputText, {
    exports: module.exports, module, console, require: name => dependencies[name] ?? require(name),
  }, { filename: file });
  const groups = vue.ref([]), search = vue.ref('');
  const state = module.exports.useVocabularyByDateHandle(
    groups, vue.ref(false), search, vue.ref(new Set()), vue.ref(new Set()), vue.ref(false),
  );
  await state.loadData();
  assert.equal(groups.value[0].backgroundUrl, '/uploads/old.webp');
  assert.equal(groups.value[1].backgroundUrl, null);
  assert.equal(groups.value[2].backgroundUrl, undefined);
  search.value = 'apple';
  assert.notEqual(state.paginatedVocabularies.value[0], groups.value[0]);
  state.setGroupBackground(date, '/uploads/new.webp');
  assert.equal(state.paginatedVocabularies.value[0].backgroundUrl, '/uploads/new.webp');
  search.value = '';
  assert.equal(state.paginatedVocabularies.value[0].backgroundUrl, '/uploads/new.webp');
});
