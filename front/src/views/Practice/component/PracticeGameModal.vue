<template>
  <Teleport to="body">
    <dialog
      ref="dialog"
      class="practice-game-modal scrollbar-custom"
      :class="{ 'snake-fit': fitSnake }"
      :aria-label="title"
      @cancel.prevent="emit('close')"
    >
      <div class="practice-game-modal-header">
        <h2>{{ title }}</h2>
        <button type="button" class="practice-game-close" :aria-label="closeLabel" @click="emit('close')">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
        </button>
      </div>
      <div v-if="ready" class="practice-game-content"><slot /></div>
      <dialog ref="exitDialog" class="practice-game-exit-dialog" :aria-label="exitTitle" @cancel.prevent.stop="emit('cancel-exit')">
        <ExitConfirmationModal :show="confirming" embedded @cancel="emit('cancel-exit')" @confirm="emit('confirm-exit')" />
      </dialog>
    </dialog>
  </Teleport>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import ExitConfirmationModal from './ExitConfirmationModal.vue'
import './seasonal-game.css'
const props = defineProps<{ title: string; closeLabel: string; exitTitle: string; confirming: boolean; fitSnake?: boolean }>()
const emit = defineEmits<{ close: []; 'cancel-exit': []; 'confirm-exit': [] }>()
const exitDialog = ref<HTMLDialogElement | null>(null)
watch(() => props.confirming, (value) => {
  const el = exitDialog.value
  if (!el) return
  if (value && !el.open) el.showModal()
  else if (!value && el.open) el.close()
}, { flush: 'post' })
const dialog = ref<HTMLDialogElement | null>(null)
const ready = ref(false)
let oldOverflow: string | undefined
onMounted(() => {
  if (!dialog.value) return
  // Native modal top layer makes the entire rest of the document inert.
  // Mount the game only after opening, so canvas measurements are nonzero.
  dialog.value.showModal()
  oldOverflow = document.documentElement.style.overflow
  document.documentElement.style.overflow = 'hidden'
  ready.value = true
})
onBeforeUnmount(() => {
  exitDialog.value?.close()
  dialog.value?.close()
  if (oldOverflow !== undefined) document.documentElement.style.overflow = oldOverflow
})
</script>

<style scoped>
.practice-game-modal {
  --modal-surface: #fff;
  --modal-ink: #18181b;
  --modal-line: #e4e4e7;
  --practice-game-height: min(800px, calc(100svh - 76px));
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(1200px, calc(100% - 32px));
  max-width: none;
  max-height: calc(100svh - 32px);
  padding: 0;
  overflow: auto;
  overscroll-behavior: contain;
  border: 1px solid var(--modal-line);
  border-radius: 18px;
  color: var(--modal-ink);
  background: var(--modal-surface);
  box-shadow: 0 24px 80px rgb(0 0 0 / .30);
}
.practice-game-modal::backdrop {
  background: rgb(0 0 0 / .48);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}
:global(html.dark .practice-game-modal) {
  --modal-surface: #18181b;
  --modal-ink: #fafafa;
  --modal-line: #3f3f46;
}
:global(body[data-seasonal-event] .practice-game-modal) {
  --modal-line: color-mix(in srgb, var(--practice-one, var(--seasonal-accent)) 25%, var(--modal-surface));
}
.practice-game-modal-header {
  position: sticky;
  top: 0;
  z-index: 40;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 5px 10px 5px 14px;
  min-height: 44px;
  border-bottom: 1px solid var(--modal-line);
  background: var(--modal-surface);
}
.practice-game-modal-header h2 { font-size: 14px; font-weight: 750; margin: 0; }
.practice-game-close {
  display: grid; place-items: center; flex: none; width: 34px; height: 34px;
  border-radius: 10px; color: inherit;
  background: color-mix(in srgb, var(--modal-ink) 7%, var(--modal-surface));
}
.practice-game-close:hover { background: color-mix(in srgb, var(--modal-ink) 14%, var(--modal-surface)); }
.practice-game-close:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
:global(body[data-seasonal-event] .practice-game-modal-header) {
  background: linear-gradient(110deg,
    color-mix(in srgb,var(--practice-one,var(--seasonal-accent)) 9%,var(--modal-surface)),
    color-mix(in srgb,var(--practice-three,var(--seasonal-highlight)) 8%,var(--modal-surface)),
    color-mix(in srgb,var(--practice-two,var(--seasonal-accent)) 10%,var(--modal-surface)),
    color-mix(in srgb,var(--practice-four,var(--seasonal-highlight)) 8%,var(--modal-surface)));
}
.practice-game-exit-dialog {
  position: fixed; inset: 0; margin: auto; padding: 0;
  max-width: calc(100% - 24px); width: 448px; max-height: calc(100svh - 24px);
  overflow: auto; border: 0; border-radius: 24px;
  background: var(--modal-surface); color: var(--modal-ink);
  box-shadow: 0 20px 60px rgb(0 0 0 / .35);
}
.practice-game-exit-dialog::backdrop { background: rgb(0 0 0 / .5); backdrop-filter: blur(5px); }
/* Keep the shared app/holiday gradient; only refine the game dialog's
   scrollbar geometry. No global scrollbar or palette overrides. */
.practice-game-modal,
.practice-game-exit-dialog,
.practice-game-content :deep(.start-overlay),
.practice-game-content :deep(.game-over-overlay) {
  --app-scroll-size: 6px;
  --app-scroll-inset: 1px;
  --app-scroll-track: transparent;
}
.practice-game-modal::-webkit-scrollbar-track,
.practice-game-exit-dialog::-webkit-scrollbar-track {
  margin-block: 9px;
}
.practice-game-modal::-webkit-scrollbar-thumb,
.practice-game-exit-dialog::-webkit-scrollbar-thumb {
  min-height: 30px;
  border-radius: 9999px;
}
.practice-game-modal::-webkit-scrollbar-button,
.practice-game-exit-dialog::-webkit-scrollbar-button {
  display: none;
  width: 0;
  height: 0;
}
.practice-game-content { min-width: 0; isolation: isolate; }
.practice-game-content :deep(.ball-shooting-container) {
  height: var(--practice-game-height); min-height: 340px;
  border-radius: 0; box-shadow: none;
}
.practice-game-content :deep(.snake-container) { border-radius: 0; box-shadow: none; }
.practice-game-content :deep(.canvas-container) { min-height: 0; }
@media (max-width: 767px) {
  .practice-game-modal {
    --practice-game-height: calc(100svh - 60px);
    width: calc(100% - 12px); max-height: calc(100svh - 12px); border-radius: 12px;
  }
  /* Keep the complete play surface pinned beneath the modal title.
     Fit the stable small viewport; allow scrolling outside the canvas
     when extra content is present, without moving the word or controls. */
  .practice-game-modal.snake-fit[open] {
    --snake-modal-header-height: 45px;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    height: calc(100svh - 12px);
    overflow-x: hidden;
    overflow-y: auto;
    touch-action: pan-y;
  }
  .snake-fit .practice-game-modal-header {
    flex: none;
    position: sticky;
    top: 0;
    box-sizing: border-box;
    height: var(--snake-modal-header-height);
  }
  .snake-fit .practice-game-content {
    position: sticky;
    top: var(--snake-modal-header-height);
    z-index: 1;
    flex: none;
    height: calc(100% - var(--snake-modal-header-height));
    min-height: 0;
    overflow: hidden;
    overflow: clip;
    background: var(--modal-surface);
  }
  .snake-fit .practice-game-content :deep(.snake-container) {
    height: 100%;
    box-sizing: border-box;
    overflow: hidden;
    overflow: clip;
  }
  .snake-fit .practice-game-exit-dialog { touch-action: pan-y; }
}
</style>
