const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const { ref, createSSRApp } = require("vue");
const { renderToString } = require("vue/server-renderer");
const { parse, compileScript } = require("@vue/compiler-sfc");

function loadTypeScript(relativeFile, mocks) {
  const file = path.join(__dirname, "..", relativeFile);
  return evaluateTypeScript(fs.readFileSync(file, "utf8"), file, mocks);
}

function evaluateTypeScript(source, file, mocks) {
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS },
  });
  const module = { exports: {} };
  vm.runInNewContext(outputText, {
    require: (name) => Object.hasOwn(mocks, name) ? mocks[name] : require(name),
    module,
    exports: module.exports,
    console: { log() {}, error() {} },
  }, { filename: file });
  return module.exports;
}

function setup(vocabularyApi = {}) {
  const calls = [];
  const api = {
    vocabulary: {
      getForPractice: async (...args) => {
        calls.push(["practice", ...args]);
        return vocabularyApi.getForPractice ? vocabularyApi.getForPractice(...args) : { data: [] };
      },
      getByLearningDate: async (...args) => {
        calls.push(["date", ...args]);
        return vocabularyApi.getByLearningDate ? vocabularyApi.getByLearningDate(...args) : { data: [] };
      },
    },
  };
  const serviceModule = loadTypeScript("src/views/Practice/service/practice.service.ts", {
    "../../../services/api.service": { default: api },
    "../../../services/websocket.service": { websocketService: { emit() {} } },
    "../../../composables/useVocabularyLearningStatus": { refreshVocabularyLearningStatus() {} },
  });
  const { usePracticeHandle } = loadTypeScript(
    "src/views/Practice/composable/manager-handle/usePracticeHandle.ts",
    {
      "../../service/practice.service": serviceModule,
      "vue-i18n": { useI18n: () => ({ locale: ref("en"), t: (key) => key }) },
    },
  );
  const starts = [];
  const loading = ref(false);
  const selectedDate = ref("2026-11-30");
  const availableDates = ref([]);
  const loadingDates = ref(false);
  const noop = () => {};
  const session = { answers: new Map(), questions: [], mode: "image_guess" };
  const timerStarts = ref(0);
  const showPractice = ref(false);
  const handle = usePracticeHandle(
    (mode, questions) => {
      session.mode = mode;
      session.questions = questions;
      starts.push({ mode, questions });
    },
    session,
    ref(null), ref(""), ref(false), ref(0), noop, ref(false),
    () => timerStarts.value++, noop, ref(false), ref(false), noop,
    showPractice, ref(false), availableDates, selectedDate, loadingDates,
    ref([]), ref(false), ref(true), loading,
  );
  return {
    handle, service: serviceModule.practiceService, starts, calls, loading, selectedDate,
    session, timerStarts, showPractice, availableDates, loadingDates,
  };
}

function word(id, image) {
  return { id, word: id, pronunciation: "", meaning: id, image };
}

function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}

test("a tab without images cannot start Image Guess", async () => {
  const words = [
    word("missing", undefined), word("null", null), word("empty", ""),
    word("spaces", " \t\n"), word("unicode-space", "\u00a0\u2003"),
    word("invalid-type", 17),
  ];
  const { handle, starts, calls, loading } = setup({
    getForPractice: async () => ({ data: words }),
  });
  assert.equal(await handle.handleStartPractice("image_guess", "no-images"), false);
  assert.equal(starts.length, 0);
  assert.equal(handle.practiceError.value, "practice.setupNoImages");
  assert.deepEqual(calls, [["practice", 10, "no-images", "image_guess", undefined, undefined]]);
  assert.equal(loading.value, false);
});

test("All Vocabulary also refuses to start when no image words exist", async () => {
  const { handle, starts, calls } = setup({
    getForPractice: async () => ({ data: [word("without-image", null)] }),
  });
  assert.equal(await handle.handleStartPractice("image_guess", null), false);
  assert.equal(starts.length, 0);
  assert.deepEqual(calls, [["practice", 10, null, "image_guess", undefined, undefined]]);
});

test("mixed tabs start Image Guess with image-bearing words only", async () => {
  const { handle, starts } = setup({
    getForPractice: async () => ({
      data: [word("plain", ""), word("picture", "/uploads/picture.png"), word("blank", " ")],
    }),
  });
  assert.equal(await handle.handleStartPractice("image_guess", "mixed"), true);
  assert.equal(starts.length, 1);
  assert.deepEqual(Array.from(starts[0].questions, (q) => q.vocabularyId), ["picture"]);
  assert.equal(handle.practiceError.value, "");
});

test("other practice modes keep words without images", async () => {
  for (const mode of ["flashcard", "typing", "pronunciation", "snake", "ball_shooting"]) {
    const { handle, starts } = setup({
      getForPractice: async () => ({ data: [word("plain", null)] }),
    });
    assert.equal(await handle.handleStartPractice(mode, "plain-tab"), true, mode);
    assert.equal(starts[0].questions.length, 1, mode);
  }
});

test("pronunciation replay starts a fresh round with the same tab or date and its previous first word", async () => {
  for (const date of [undefined, "2026-11-30"]) {
    const { handle, starts, selectedDate, calls } = setup({
      getForPractice: async (_limit, _tab, _mode, _date, previousFirstId) => ({
        data: (previousFirstId === "alpha" ? ["beta", "alpha"] : ["alpha", "beta"])
          .map((id) => word(id, null)),
      }),
    });
    const tab = "original-tab";
    const first = date
      ? await handle.startPracticeByDate("pronunciation", tab)
      : await handle.handleStartPractice("pronunciation", tab);
    assert.equal(first, true);
    selectedDate.value = "2026-12-01";
    assert.equal(await handle.restartPronunciation(), true);
    assert.equal(await handle.restartPronunciation(), true);
    assert.deepEqual(starts.map((round) => round.questions[0].vocabularyId), ["alpha", "beta", "alpha"]);
    assert.deepEqual(calls, [
      ["practice", 10, tab, "pronunciation", date, undefined],
      ["practice", 10, tab, "pronunciation", date, "alpha"],
      ["practice", 10, tab, "pronunciation", date, "beta"],
    ]);
  }
});

test("a failed or canceled pronunciation replay does not replace the previous round", async () => {
  const pending = deferred();
  let requests = 0;
  const { handle, starts, loading } = setup({
    getForPractice: async () => {
      requests++;
      if (requests === 1) return { data: [word("alpha", null)] };
      if (requests === 2) throw new Error("Synthetic API failure");
      return pending.promise;
    },
  });
  assert.equal(await handle.handleStartPractice("pronunciation", null), true);
  assert.equal(await handle.restartPronunciation(), false);
  assert.equal(handle.practiceError.value, "practice.setupStartError");
  assert.equal(starts.length, 1);
  const replay = handle.restartPronunciation();
  assert.equal(loading.value, true);
  assert.equal(await handle.restartPronunciation(), false);
  handle.backToModeSelection();
  pending.resolve({ data: [word("beta", null)] });
  assert.equal(await replay, false);
  assert.equal(starts.length, 1);
});

test("date practice sends all filters to the server and retains client image checks", async () => {
  const date = "2026-11-30";
  const vocabularies = Array.from({ length: 20 }, (_, index) => word("plain-" + index, null));
  vocabularies.push(word("last-with-image", "/uploads/image.png"));
  const { service, calls } = setup({
    getForPractice: async () => ({ data: vocabularies }),
  });
  const result = await service.getVocabulariesByDate(date, 1, "mixed", "image_guess");
  assert.equal(result.success, true);
  assert.deepEqual(Array.from(result.data, (v) => v.id), ["last-with-image"]);
  assert.deepEqual(calls, [["practice", 1, "mixed", "image_guess", date, undefined]]);
});

test("a selected date without images cannot start Image Guess", async () => {
  const date = "2026-11-30";
  const { handle, starts, calls } = setup({
    getForPractice: async () => ({ data: [word("plain", "")] }),
  });
  assert.equal(await handle.handleStartPracticeByDate("image_guess", date, "plain-tab"), false);
  assert.equal(starts.length, 0);
  assert.equal(handle.practiceError.value, "practice.setupNoImagesDate");
  assert.deepEqual(calls, [["practice", 10, "plain-tab", "image_guess", date, undefined]]);
});

test("backend empty image-filtered date results show the no-image message", async () => {
  const { handle, starts } = setup();
  assert.equal(await handle.handleStartPracticeByDate("image_guess", "2026-11-30", null), false);
  assert.equal(starts.length, 0);
  assert.equal(handle.practiceError.value, "practice.setupNoImagesDate");
});

test("date practice still starts other modes for words without images", async () => {
  const date = "2026-11-30";
  for (const mode of ["flashcard", "typing", "pronunciation", "snake", "ball_shooting"]) {
    const { handle, starts, calls } = setup({
      getForPractice: async () => ({ data: [word("plain", null)] }),
    });
    assert.equal(await handle.handleStartPracticeByDate(mode, date, "plain-tab"), true, mode);
    assert.equal(starts[0].questions.length, 1, mode);
    assert.deepEqual(calls, [["practice", 10, "plain-tab", mode, date, undefined]]);
  }
});

test("request failures remain distinguishable from an image-free tab", async () => {
  const { handle, starts } = setup({
    getForPractice: async () => { throw new Error("Synthetic API failure"); },
  });
  assert.equal(await handle.handleStartPractice("image_guess", "tab"), false);
  assert.equal(starts.length, 0);
  assert.equal(handle.practiceError.value, "practice.setupStartError");
});

test("a response from a previous tab cannot start practice or unlock a newer request", async () => {
  const first = deferred();
  const second = deferred();
  const { handle, starts, loading } = setup({
    getForPractice: async (_limit, tabId) => tabId === "old" ? first.promise : second.promise,
  });
  const oldRequest = handle.handleStartPractice("image_guess", "old");
  handle.cancelPendingPractice();
  const currentRequest = handle.handleStartPractice("image_guess", "current");
  first.resolve({ data: [word("old-picture", "/uploads/old.png")] });
  assert.equal(await oldRequest, false);
  assert.equal(starts.length, 0);
  assert.equal(loading.value, true);
  second.resolve({ data: [word("current-picture", "/uploads/current.png")] });
  assert.equal(await currentRequest, true);
  assert.deepEqual(Array.from(starts[0].questions, (q) => q.vocabularyId), ["current-picture"]);
  assert.equal(loading.value, false);
});

test("changing the selected date cancels an in-flight image practice start", async () => {
  const pending = deferred();
  const { handle, starts, selectedDate } = setup({
    getForPractice: async () => pending.promise,
  });
  const request = handle.handleStartPracticeByDate("image_guess", "2026-11-30", "tab");
  handle.selectDate("2026-11-29");
  pending.resolve({
    data: [word("old-date-picture", "/uploads/picture.png")],
  });
  assert.equal(await request, false);
  assert.equal(selectedDate.value, "2026-11-29");
  assert.equal(starts.length, 0);
});

test("returning to mode selection prevents a pending response from starting a session", async () => {
  const pending = deferred();
  const { handle, starts, loading } = setup({
    getForPractice: async () => pending.promise,
  });
  const request = handle.handleStartPractice("image_guess", "tab");
  handle.backToModeSelection();
  pending.resolve({ data: [word("picture", "/uploads/picture.png")] });
  assert.equal(await request, false);
  assert.equal(starts.length, 0);
  assert.equal(loading.value, false);
});

function mainPracticeModes() {
  const { usePracticeState } = loadTypeScript(
    "src/views/Practice/composable/manager-state/usePracticeState.ts",
    {},
  );
  return usePracticeState().practiceModes.value;
}

test("date chooser displays every playable main mode and excludes the date container", async () => {
  const file = path.join(__dirname, "../src/views/Practice/component/DateSelection.vue");
  const { descriptor } = parse(fs.readFileSync(file, "utf8"), { filename: file });
  const compiled = compileScript(descriptor, { id: "date-practice-test", inlineTemplate: true });
  const component = evaluateTypeScript(compiled.content, file, {
    "vue-i18n": { useI18n: () => ({ t: (key) => key }) },
    "../../../components/common/SeasonalSpinner.vue": { default: { render: () => null } },
    "../../../components/common/TabIcon.vue": { default: { render: () => null } },
    "./PracticeCountPicker.vue": { default: { render: () => null } },
  }).default;
  const modes = mainPracticeModes();
  const app = createSSRApp(component, {
    practiceModes: modes,
    availableDates: [{ date: "2026-11-30", count: 2, formattedDate: "2026-11-30" }],
    selectedDate: "2026-11-30",
    loadingDates: false,
    loadingPracticeData: false,
  });
  app.directive("scroll-reveal", { getSSRProps: () => ({}) });
  const html = await renderToString(app);
  const shown = Array.from(html.matchAll(/data-practice-mode="([^"]+)"/g), (match) => match[1]);
  const expected = Array.from(modes, (mode) => mode.key).filter((key) => key !== "practice_by_date");
  assert.deepEqual(shown, expected);
  for (const key of ["ball_shooting", "snake", "pronunciation"]) assert.ok(shown.includes(key), key);
  for (const key of ["practice_by_date", "multiple_choice", "listening"]) {
    assert.equal(shown.includes(key), false, key);
  }
  assert.match(html, /practice\.pronunciationTraining/);
  assert.match(html, /practice\.snakeGame/);
});

test("every date mode starts with the correct mode, tab and date and uses its own timing", async () => {
  const modes = mainPracticeModes().filter((mode) => mode.isActive && mode.key !== "practice_by_date");
  for (const { key } of modes) {
    const { handle, starts, calls, timerStarts, showPractice } = setup({
      getForPractice: async () => ({ data: [word("picture", "/uploads/picture.png")] }),
    });
    assert.equal(await handle.startPracticeByDate(key, "selected-tab"), true, key);
    assert.equal(starts[0].mode, key);
    assert.deepEqual(calls, [["practice", 10, "selected-tab", key, "2026-11-30", undefined]]);
    handle.startPracticeSession();
    const genericSession = !["ball_shooting", "snake", "pronunciation"].includes(key);
    assert.equal(timerStarts.value, genericSession ? 1 : 0, key);
    assert.equal(showPractice.value, genericSession, key);
  }
});

test("an empty selected day prevents every mode from creating a session", async () => {
  const modes = mainPracticeModes().filter((mode) => mode.isActive && mode.key !== "practice_by_date");
  for (const { key } of modes) {
    const { handle, starts, timerStarts } = setup();
    assert.equal(await handle.startPracticeByDate(key, "empty-tab"), false, key);
    assert.equal(starts.length, 0, key);
    assert.equal(timerStarts.value, 0, key);
    assert.equal(
      handle.practiceError.value,
      key === "image_guess" ? "practice.setupNoImagesDate" : "practice.setupEmptyDate",
    );
  }
});

test("date discovery still loads grouped learning dates for the selected tab", async () => {
  const { service, calls } = setup({
    getByLearningDate: async () => ({ data: [{ date: "2026-11-30", count: 4 }] }),
  });
  const result = await service.getAvailableDates("selected-tab");
  assert.equal(result.success, true);
  assert.equal(result.data[0].date, "2026-11-30");
  assert.equal(result.data[0].count, 4);
  assert.deepEqual(calls, [["date", "selected-tab"]]);
});

test("a previous tab cannot replace newer available dates or clear their loading state", async () => {
  for (const oldFirst of [false, true]) {
    const old = deferred();
    const current = deferred();
    const { handle, availableDates, loadingDates } = setup({
      getByLearningDate: async (tabId) => tabId === "old" ? old.promise : current.promise,
    });
    availableDates.value = [{ date: "2026-11-28", count: 1 }];
    const oldRequest = handle.loadAvailableDates("old");
    assert.equal(availableDates.value.length, 0);
    handle.cancelPendingPractice();
    const currentRequest = handle.loadAvailableDates("current");
    if (oldFirst) {
      old.resolve({ data: [{ date: "2026-11-29", count: 1 }] });
      await oldRequest;
      assert.equal(loadingDates.value, true);
      assert.equal(availableDates.value.length, 0);
    }
    current.resolve({ data: [{ date: "2026-11-30", count: 2 }] });
    await currentRequest;
    assert.equal(loadingDates.value, false);
    assert.deepEqual(Array.from(availableDates.value, (item) => item.date), ["2026-11-30"]);
    if (!oldFirst) {
      old.resolve({ data: [{ date: "2026-11-29", count: 1 }] });
      await oldRequest;
    }
    assert.equal(loadingDates.value, false);
    assert.deepEqual(Array.from(availableDates.value, (item) => item.date), ["2026-11-30"]);
    handle.selectDate("2026-11-30");
    assert.deepEqual(Array.from(availableDates.value, (item) => item.date), ["2026-11-30"]);
  }
});
