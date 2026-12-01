const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const source = fs.readFileSync(path.join(__dirname, '../src/components/common/vocabularyLearningStatusLabels.ts'), 'utf8');
const moduleExports = { exports: {} };
vm.runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText,
  { module: moduleExports, exports: moduleExports.exports });
const { vocabularyLearningGrade: grade, vocabularyLearningStatusLabels: labels } = moduleExports.exports;
test('five grading bands, including exact boundary values', () => {
  for (const [score, level] of [[0,1],[39,1],[40,2],[59,2],[60,3],[79,3],[80,4],[89,4],[90,5],[100,5]]) {
    assert.equal(grade(score, true).level, level);
  }
});
test('no practice is distinct from a low score', () => {
  assert.equal(grade(0, false).level, 0);
  assert.equal(grade(0, false).key, 'untrained');
  assert.equal(grade(0, true).key, 'gradeWeak');
});
test('the five evaluation grades have complete labels in all four locales', () => {
  for (const locale of ['vi','en','ko','zh-CN']) {
    const values = [0,40,60,80,90].map(score => labels(locale)[grade(score, true).key]);
    assert.equal(new Set(values).size, 5);
    assert.ok(values.every(v => typeof v === 'string' && v.length));
  }
  assert.deepEqual([0,40,60,80,90].map(score => labels('vi')[grade(score,true).key]), ['Yếu','Trung bình','Tốt','Rất tốt','Cực tốt']);
});
