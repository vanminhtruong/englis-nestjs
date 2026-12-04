<template>
  <Transition
    :css="false"
    @enter="enter"
    @leave="leave"
    @enter-cancelled="interrupt"
    @leave-cancelled="interrupt"
  >
    <div v-show="open" class="date-group-disclosure" :data-date-group-content="!nested || undefined" :inert="!open">
      <div class="date-group-disclosure__clip">
        <slot v-if="visited" />
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from "vue";
import { settleDisclosureReveals } from "@/directives/scrollReveal";

const props = defineProps<{ open: boolean; nested?: boolean }>();
// Hidden previously visited groups stay available on the current page.
const visited = ref(props.open);
watch(() => props.open, (open) => {
  if (open) visited.value = true;
});

let running: Animation | undefined;
let interruptedOpacity: number | undefined;
let range: { from: number; to: number } | undefined;

function clear(element: HTMLElement) {
  if (running) {
    running.onfinish = null;
    running.cancel();
    running = undefined;
  }
  element.removeAttribute("data-date-disclosure-motion");
}

function interrupt(node: Element) {
  const element = node as HTMLElement;
  if (running && range) {
    const progress = running.effect?.getComputedTiming().progress ?? 0;
    interruptedOpacity = range.from + (range.to - range.from) * progress;
  }
  clear(element);
}

function move(node: Element, done: () => void, opening: boolean) {
  const element = node as HTMLElement;
  const from = interruptedOpacity ?? (opening ? 0 : 1);
  interruptedOpacity = undefined;
  const to = opening ? 1 : 0;

  const content = element.firstElementChild;
  if (!content || Math.abs(from - to) < 0.01 || typeof content.animate !== "function" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    done();
    return;
  }
  element.setAttribute("data-date-disclosure-motion", "");
  settleDisclosureReveals(element);

  // The panel takes its natural size once. Do not resize the date card and
  // rescale its cover background on every frame, especially for long groups.
  const state = (opacity: number): Keyframe => ({
    opacity,
    translate: "0 " + ((opacity - 1) * 8) + "px",
  });
  const animation = content.animate([state(from), state(to)], {
    duration: opening ? 150 : 110,
    easing: "cubic-bezier(.22,.61,.36,1)",
    fill: "both",
  });
  range = { from, to };
  running = animation;
  animation.onfinish = () => {
    if (running !== animation) return;
    clear(element);
    done();
  };
}

const enter = (node: Element, done: () => void) => move(node, done, true);
const leave = (node: Element, done: () => void) => move(node, done, false);

onBeforeUnmount(() => {
  if (running) {
    running.onfinish = null;
    running.cancel();
    running = undefined;
  }
});
</script>

<style scoped>
.date-group-disclosure[data-date-disclosure-motion] {
  overflow: clip;
  overflow-anchor: none;
}

.date-group-disclosure[data-date-disclosure-motion] :deep([data-reveal-paint-list] :is([class*="transition-all"], [class*="transition-colors"])) {
  transition-property: opacity, transform, translate, rotate, scale;
}

.date-group-disclosure__clip {
  display: flow-root;
  contain: layout;
}
</style>
