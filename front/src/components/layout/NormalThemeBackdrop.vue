<template>
  <div class="normal-theme-backdrop" aria-hidden="true"></div>
</template>

<style scoped>
.normal-theme-backdrop {
  position: fixed;
  /* Android browser controls resize the visible area while scrolling.
     Keep the original cover artwork's painting area at the large viewport,
     anchored at the top: the browser clips it rather than re-scaling it. */
  inset: 0 0 auto;
  height: 100vh;
  height: 100lvh;
  z-index: -1;
  pointer-events: none;
  contain: strict;
  background: linear-gradient(rgba(249, 245, 250, .28), rgba(249, 245, 250, .28)), url('@/assets/normal/flow-light.svg') center / cover no-repeat;
  background-color: #f6f3f8;
  transform: translateZ(0);
}
:global(.dark .normal-theme-backdrop) {
  background: radial-gradient(ellipse at center, rgba(0, 0, 0, .58) 0%, rgba(0, 0, 0, .28) 63%, rgba(0, 0, 0, .12) 100%), url('@/assets/normal/flow-dark.svg') center / cover no-repeat;
  background-color: var(--normal-bg, #050505);
}
</style>
