import { nextTick, onScopeDispose, ref, shallowRef } from "vue";
import type { BackgroundPage } from "@/types/background-page";

export function useBackgroundPage<T>(fetchPage: (page: number, signal: AbortSignal) => Promise<BackgroundPage<T>>) {
  const items = shallowRef<T[]>([]);
  const page = ref(1);
  const pageCount = ref(1);
  const loading = ref(true);
  const failed = ref(false);
  const scroller = ref<HTMLElement | null>(null);
  let pending: AbortController | undefined;
  onScopeDispose(() => pending?.abort());

  async function loadPage(target = 1) {
    pending?.abort();
    const request = new AbortController();
    pending = request;
    page.value = target;
    loading.value = true;
    failed.value = false;
    if (scroller.value) scroller.value.scrollTop = 0;
    try {
      const result = await fetchPage(target, request.signal);
      if (request.signal.aborted) return;
      if (target > result.pageCount) {
        return await loadPage(result.pageCount);
      }
      items.value = result.items;
      pageCount.value = result.pageCount;
    } catch {
      if (!request.signal.aborted) failed.value = true;
    } finally {
      if (!request.signal.aborted) {
        loading.value = false;
        await nextTick();
        if (pending === request && scroller.value) scroller.value.scrollTop = 0;
      }
    }
  }

  return { items, page, pageCount, loading, failed, scroller, loadPage };
}
