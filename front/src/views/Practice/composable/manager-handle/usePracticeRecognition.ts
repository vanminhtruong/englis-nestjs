import { onBeforeUnmount, ref } from "vue";

type SpeechResult = ArrayLike<{ transcript: string }> & { isFinal: boolean };
interface Recognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
}
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};
type SpeechError = "permission" | "microphone" | "network" | "noSpeech" | "language" | "failed";
type Phase = "idle" | "starting" | "listening" | "processing";

export function usePracticeRecognition(onTranscript: (text: string) => void) {
  const speechWindow = typeof window !== "undefined" ? (window as SpeechWindow) : undefined;
  const RecognitionClass = speechWindow?.SpeechRecognition ?? speechWindow?.webkitSpeechRecognition;
  const supported = !!RecognitionClass && !!speechWindow?.isSecureContext;
  const phase = ref<Phase>("idle");
  const error = ref<SpeechError | null>(null);
  let active: Recognition | undefined;
  let timeout: ReturnType<typeof setTimeout> | undefined;

  function reset() {
    clearTimeout(timeout);
    const previous = active;
    active = undefined;
    phase.value = "idle";
    previous?.abort();
  }

  function stop() {
    if (!active || phase.value !== "listening") return;
    try {
      active.stop();
      phase.value = "processing";
      clearTimeout(timeout);
      timeout = setTimeout(() => fail("noSpeech"), 6000);
    } catch {
      fail("failed");
    }
  }

  function fail(reason: SpeechError) {
    reset();
    error.value = reason;
  }

  function start(language: string) {
    if (!RecognitionClass || !supported || active) return;
    error.value = null;
    phase.value = "starting";

    try {
      const recognition = new RecognitionClass();
      active = recognition;
      recognition.lang = language;
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.addEventListener("start", () => {
        if (active !== recognition) return;
        phase.value = "listening";
        clearTimeout(timeout);
        timeout = setTimeout(stop, 12000);
      });
      recognition.addEventListener("result", (event) => {
        if (active !== recognition) return;
        const { results, resultIndex } = event as Event & {
          results: ArrayLike<SpeechResult>;
          resultIndex: number;
        };
        const result = results[resultIndex];
        const transcript = result?.isFinal && result[0]?.transcript.trim();
        if (!transcript) return;
        reset();
        onTranscript(transcript);
      });
      recognition.addEventListener("error", (event) => {
        if (active !== recognition) return;
        const code = (event as Event & { error: string }).error;
        switch (code) {
          case "not-allowed":
          case "service-not-allowed": fail("permission"); break;
          case "audio-capture": fail("microphone"); break;
          case "network": fail("network"); break;
          case "no-speech": fail("noSpeech"); break;
          case "language-not-supported": fail("language"); break;
          default: fail("failed");
        }
      });
      recognition.addEventListener("end", () => {
        if (active === recognition) fail("noSpeech");
      });

      recognition.start();
      if (phase.value === "starting") timeout = setTimeout(() => fail("permission"), 15000);
    } catch (exception) {
      fail(exception instanceof DOMException && exception.name === "NotAllowedError"
        ? "permission" : "failed");
    }
  }

  function clear() {
    reset();
    error.value = null;
  }

  onBeforeUnmount(reset);
  return { supported, phase, error, start, stop, clear };
}

function comparableSpeech(text: string) {
  return text.normalize("NFKC").toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
}

export function speechMatchesWord(word: string, transcript: string) {
  const target = comparableSpeech(word);
  return target.length > 0 && target === comparableSpeech(transcript);
}
