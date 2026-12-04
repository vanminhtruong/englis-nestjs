import { watch, type Ref } from "vue";
import { useModalScrollLock } from "./useModalScrollLock";

export function useDesktopModalScrollLock(open: Ref<boolean>) {
  const { lockScroll, unlockScroll } = useModalScrollLock();
  watch(open, (isOpen, _previous, onCleanup) => {
    if (!isOpen || typeof window === "undefined") return;
    // Subscribe only while open; vocabulary lists can render many pickers.
    const desktop = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => desktop.matches ? lockScroll() : unlockScroll();
    sync();
    desktop.addEventListener("change", sync);
    onCleanup(() => {
      desktop.removeEventListener("change", sync);
      unlockScroll();
    });
  }, { immediate: true, flush: "sync" });
}
