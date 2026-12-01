const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const vue = require("vue");
const { parse, compileScript } = require("@vue/compiler-sfc");

const root = path.resolve(__dirname, "..");
const child = path.join(root, "src/views/Practice/component/PronunciationSession.vue");
const parent = path.join(root, "src/views/Practice/PracticeView.vue");
const recognitionFile = path.join(root, "src/views/Practice/composable/manager-handle/usePracticeRecognition.ts");
const noop = () => {};

function evaluate(source, filename, mocks, globals = {}) {
  const module = { exports: {} };
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  });
  vm.runInNewContext(outputText, {
    require: name => Object.hasOwn(mocks, name) ? mocks[name] : require(name),
    module, exports: module.exports, console, ...globals,
  }, { filename });
  return module.exports;
}

function setup(submitPractice = async data => ({ success: true, data: { isCorrect: data.isCorrect, score: data.isCorrect ? 10 : 0 } })) {
  const callbacks = [];
  const instances = [];
  const events = [];
  const vueMock = { ...vue, onMounted: noop, onBeforeUnmount: fn => callbacks.push(fn), watch: noop };
  class Recognition extends EventTarget {
    constructor() { super(); instances.push(this); }
    start() { this.dispatchEvent(new Event("start")); }
    stop() {}
    abort() {}
    result(text, isFinal = true) {
      const event = new Event("result");
      Object.assign(event, { resultIndex: 0, results: [Object.assign([{ transcript: text }], { isFinal })] });
      this.dispatchEvent(event);
    }
  }
  const recognition = evaluate(fs.readFileSync(recognitionFile, "utf8"), recognitionFile,
    { vue: vueMock }, { window: { SpeechRecognition: Recognition, isSecureContext: true }, setTimeout, clearTimeout });
  const source = compileScript(parse(fs.readFileSync(child, "utf8")).descriptor, { id: "pronunciation-test" }).content;
  const component = evaluate(source, child, {
    vue: vueMock,
    "vue-i18n": { useI18n: () => ({ t: key => key }) },
    "../../../composables/usePreferredVoice": { speakPreferred: noop, stopSpeech: noop, prepareSpeech: noop, speechLocaleForText: () => "en-US" },
    "../../../services/api.service": { default: {} },
    "../service/practice.service": { practiceService: { submitPractice } },
    "../composable/manager-handle/usePracticeRecognition": recognition,
  }, { document: { removeEventListener: noop }, crypto: { randomUUID: require("node:crypto").randomUUID } }).default;
  const props = vue.reactive({ paused: false, questions: [{ word: "Hello", vocabularyId: "test-1" }, { word: "World", vocabularyId: "test-2" }] });
  const state = component.setup(props, { expose: noop, emit: (...args) => events.push(args) });
  return {
    props, state, events,
    start() { state.toggleMicrophone(); return instances.at(-1); },
    cleanup() { callbacks.forEach(fn => fn()); },
  };
}

test("only a matching final recognition emits the existing success-effect event", t => {
  const s = setup();
  t.after(s.cleanup);
  let mic = s.start();
  mic.result("hello", false);
  assert.equal(s.events.length, 0);
  mic.result("goodbye");
  assert.equal(s.events.length, 0);
  assert.equal(s.state.correct.value, false);
  mic = s.start();
  mic.result("Hello!");
  assert.deepEqual(s.events, [["correct"]]);
  assert.equal(s.state.correct.value, true);
  mic.result("hello");
  assert.equal(s.events.length, 1, "duplicate event from completed recognition is ignored");
  mic = s.start();
  mic.result("hello");
  assert.deepEqual(s.events, [["correct"], ["correct"]]);
  s.state.advance();
  assert.equal(s.events.length, 2, "advancing does not replay celebration");
  mic = s.start();
  mic.result("world");
  assert.equal(s.events.length, 3);
});

test("paused pronunciation does not celebrate late recognition", t => {
  const s = setup();
  t.after(s.cleanup);
  const mic = s.start();
  s.props.paused = true;
  mic.result("hello");
  assert.equal(s.events.length, 0);
});

test("summary uses server results, excludes skipped questions and does not inflate score on retry", async t => {
  const calls = [];
  const s = setup(async data => {
    calls.push(data);
    if (calls.length === 1) return { success: false };
    return { success: true, data: { isCorrect: true, score: 10 } };
  });
  t.after(s.cleanup);
  s.start().result("hello");
  await s.state.saveAndAdvance();
  assert.equal(s.state.saveError.value, true);
  assert.equal(s.state.totalScore.value, 0);
  await s.state.saveAndAdvance();
  assert.equal(calls[0].attemptId, calls[1].attemptId);
  assert.equal(s.state.totalScore.value, 10);
  assert.equal(s.state.attempted.value, 1);
  s.state.advance();
  assert.equal(s.state.finished.value, true);
  assert.equal(s.state.accuracy.value, 100);
  assert.equal(s.state.totalScore.value, 10);
});

test("practice view connects the event to the shared AnswerEffect trigger", () => {
  const source = fs.readFileSync(parent, "utf8");
  assert.match(source, /@correct="handlePronunciationCorrect"/);
  assert.match(source, /function handlePronunciationCorrect\(\) \{[\s\S]*?answerEffectType\.value = "correct";\s*practiceState\.answerEffectKey\.value\+\+;/);
  assert.match(source, /:trigger-key="practiceState\.answerEffectKey\.value"/);
});
