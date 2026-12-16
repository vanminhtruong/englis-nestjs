<template>
  <div
    class="app-shell min-h-screen bg-white dark:bg-black flex flex-col"
    :data-seasonal-event="activeEvent?.id"
    :data-seasonal-tone="activeEvent?.tone"
    :style="eventStyles"
    :data-seasonal-preview="previewing ? 'true' : undefined"
  >
    <SeasonalFrame v-if="activeEvent" :event-id="activeEvent.id" />
    <NormalThemeBackdrop v-else-if="normalPatternEnabled" />
    <AppHeader ref="header" class="seasonal-header" :seasonal-event-id="activeEvent?.id" :data-desktop-fixed="headerHeight > 0 || undefined" />
    <div v-if="headerHeight > 0" class="seasonal-header-spacer" aria-hidden="true" :style="{ height: headerHeight + 'px' }"></div>
    <div v-if="activeEvent" class="seasonal-garland" aria-hidden="true"><SeasonalMotifStrip :event-id="activeEvent.id" /></div>
    <SeasonalParticles v-if="activeEvent" :event-id="activeEvent.id" />
    <div id="app-floating-actions" class="app-floating-actions app-visible-viewport"></div>
    <main ref="mainContent" class="seasonal-content flex-1">
      <SeasonalEventBanner
        v-if="activeEvent && !isAuthPage"
        :event="activeEvent"
        :previewing="previewing"
        @stop-preview="calendar.stopPreview"
      />
      <RouterView />

    </main>
    <BackToTop />
    <AppToastContainer />
    <DataShareIncomingModal />
    <AppFooter class="seasonal-footer">
      <template v-if="activeEvent" #seasonal-decoration>
        <div class="seasonal-footer-scene" aria-hidden="true">
          <img v-scroll-reveal.footer v-if="eventArt" :src="eventArt" class="seasonal-footer-art" alt="" loading="lazy" decoding="async" width="900" height="375" />
          <SeasonalFooterAnimation v-scroll-reveal.footer :key="activeEvent.id" :event-id="activeEvent.id" />
        </div>
      </template>
    </AppFooter>
  </div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, provide, ref, watchEffect, watchPostEffect, type ComponentPublicInstance } from "vue";
import { RouterView, useRoute } from "vue-router";
import SeasonalFrame from "../components/layout/SeasonalFrame.vue";
import NormalThemeBackdrop from "../components/layout/NormalThemeBackdrop.vue";
import SeasonalMotifStrip from "../components/layout/SeasonalMotifStrip.vue";
import SeasonalEventBanner from "../components/layout/SeasonalEventBanner.vue";
import SeasonalFooterAnimation from "../components/layout/SeasonalFooterAnimation.vue";
import {
  seasonalDecor,
  seasonalIllustration,
  seasonalScene,
  seasonalFrame,
  seasonalBottomFrame,
  seasonalVerticalFrame,
  seasonalUiArtwork,
  seasonalUiArtworkKey,
} from "../utils/seasonalDecor";
import {
  seasonalActiveEventKey,
  seasonalCalendarKey,
  seasonalLoadingPendingKey,
  useSeasonalCalendar,
} from "../composables/useSeasonalCalendar";
import { useAuthStore } from "../stores/auth.store";
import "../styles/seasonal-theme.css";
import "../styles/seasonal-details.css";
import "../styles/seasonal-heading-art.css";
import "../styles/seasonal-typography.css";
import "../styles/christmas-bar-snow.css";
import "../styles/normal-theme.css";
import { mountSeasonalHeadingArt } from "../utils/seasonalHeadingArt";

const authStore = useAuthStore();
const calendar = useSeasonalCalendar();
provide(seasonalCalendarKey, calendar);

// Browser-local previews intentionally survive account hydration and sign-in/out.

const route = useRoute();
const isAuthPage = computed(() => ['login', 'register', 'forgot-password', 'login-callback'].includes(String(route.name)));
const previewing = computed(() => !!calendar.previewEvent.value);
// A stored false is never replaced by a browser-global setting. Wait for the
// authenticated profile to avoid flashing another account's background.
const normalPatternEnabled = computed(() => !previewing.value && (
  !authStore.isAuthenticated ||
  (!authStore.profileHydrationPending && authStore.user?.seasonalThemesEnabled !== true &&
    authStore.user?.normalPatternEnabled !== false)
));

const activeEvent = computed(() => {
  return calendar.previewEvent.value
    ?? ((authStore.isAuthenticated && authStore.user?.seasonalThemesEnabled) || (!authStore.isAuthenticated && ['login', 'register', 'forgot-password'].includes(String(route.name))) ? calendar.realEvent.value : undefined);
});

provide(seasonalActiveEventKey, activeEvent);
watchPostEffect(onCleanup => {
  const event = activeEvent.value;
  if (event) onCleanup(mountSeasonalHeadingArt(event.id));
});
provide(seasonalLoadingPendingKey, computed(() => {
  if (calendar.previewEvent.value || !authStore.isAuthenticated) return false;
  const enabled = authStore.user?.seasonalThemesEnabled;
  return typeof enabled === "boolean"
    ? enabled && calendar.initialSyncPending.value
    : authStore.profileHydrationPending;
}));
provide(
  seasonalUiArtworkKey,
  computed(() => activeEvent.value ? seasonalUiArtwork(activeEvent.value.id) : undefined)
);

const mainContent = ref<HTMLElement | null>(null)
const opaqueListRoutes = new Set(['vocabulary', 'vocabulary-by-date', 'favorites', 'category-detail', 'tag-detail', 'categories', 'tags', 'history', 'forgotten-words', 'srs', 'learning-progress', 'voice-settings', 'profile'])

// These routes have an opaque page below the banner. Once the banner is well
// above the viewport the main backdrop is completely covered by that page.
watchPostEffect(onCleanup => {
  const main = mainContent.value
  if (!main || activeEvent.value?.id !== 'christmas' || !opaqueListRoutes.has(String(route.name)) ||
      typeof IntersectionObserver === 'undefined') return
  const banner = main.querySelector(':scope > [aria-labelledby="seasonal-event-title"]')
  if (!banner) return
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry) return
    const above = !entry.isIntersecting && entry.boundingClientRect.bottom < (entry.rootBounds?.top ?? 0)
    main.toggleAttribute('data-wall-covered', above && !!main.querySelector(':scope > .bg-white'))
  }, { rootMargin: '320px 0px' })
  observer.observe(banner)
  onCleanup(() => {
    observer.disconnect()
    main.removeAttribute('data-wall-covered')
  })
})

const header = ref<ComponentPublicInstance | null>(null)
const headerHeight = ref(0)

// A sticky header on a tall scrolling surface changes Chrome's paint bounds
// on every scroll. Reserve its actual border box before fixing it on desktop.
watchPostEffect(onCleanup => {
  const el = header.value?.$el
  if (activeEvent.value?.id !== 'christmas' || !(el instanceof HTMLElement) ||
      typeof ResizeObserver === 'undefined') return
  const size = new ResizeObserver(([entry]) => {
    if (entry) headerHeight.value = entry.borderBoxSize?.[0]?.blockSize ?? el.offsetHeight
  })
  size.observe(el, { box: 'border-box' })
  onCleanup(() => {
    size.disconnect()
    headerHeight.value = 0
  })
})

const eventArt = computed(() => activeEvent.value ? seasonalScene(activeEvent.value.id) ?? seasonalIllustration(activeEvent.value.id) : undefined);
const eventStyles = computed(() => {
  if (!activeEvent.value) return undefined;
  const id = activeEvent.value.id;
  const decor = seasonalDecor[id];
  const illustration = seasonalScene(id) ?? seasonalIllustration(id);
  return {
    "--seasonal-action-mark": JSON.stringify(decor.action),
    "--seasonal-ornament-mark": JSON.stringify(decor.ornament),
    "--seasonal-detail-mark": JSON.stringify(decor.motifs[2]),
    "--seasonal-extra-mark": JSON.stringify(decor.motifs[3]),
    "--seasonal-artwork": illustration ? `url("${illustration}")` : undefined,
    "--seasonal-frame-art": `url("${seasonalFrame(id)}")`,
    "--seasonal-frame-bottom-art": `url("${seasonalBottomFrame(id)}")`,
    "--seasonal-frame-left-art": `url("${seasonalVerticalFrame(id, "left")}")`,
    "--seasonal-frame-right-art": `url("${seasonalVerticalFrame(id, "right")}")`,
  };
});

// Teleported menus and dialogs live under body, outside the route layout.
const seasonalBodyKeys = ["--seasonal-action-mark", "--seasonal-ornament-mark", "--seasonal-detail-mark", "--seasonal-extra-mark", "--seasonal-artwork", "--seasonal-frame-art", "--seasonal-frame-bottom-art", "--seasonal-frame-left-art", "--seasonal-frame-right-art"] as const;
function clearSeasonalTheme() {
  delete document.documentElement.dataset.seasonalTone;
  delete document.body.dataset.seasonalEvent;
  delete document.body.dataset.seasonalTone;
  seasonalBodyKeys.forEach(key => document.body.style.removeProperty(key));
}
watchEffect(() => {
  const event = activeEvent.value;
  const styles = eventStyles.value;
  clearSeasonalTheme();
  // The viewport scrollbar belongs to html, while teleported menus live under body.
  document.documentElement.toggleAttribute("data-normal-theme", !event);
  document.body.toggleAttribute("data-normal-theme", !event);
  if (!event || !styles) return;
  document.documentElement.dataset.seasonalTone = event.tone;
  document.body.dataset.seasonalEvent = event.id;
  document.body.dataset.seasonalTone = event.tone;
  for (const key of seasonalBodyKeys) {
    if (styles[key]) document.body.style.setProperty(key, styles[key]!);
  }
});
onBeforeUnmount(() => {
  clearSeasonalTheme();
  document.documentElement.removeAttribute("data-normal-theme");
  document.body.removeAttribute("data-normal-theme");
});

const SeasonalParticles = defineAsyncComponent(
  () => import("../components/layout/SeasonalParticles.vue")
);

const AppHeader = defineAsyncComponent(
  () => import("../components/layout/AppHeader.vue") as any
);
const AppFooter = defineAsyncComponent(
  () => import("../components/layout/AppFooter.vue") as any
);
const BackToTop = defineAsyncComponent(
  () => import("../components/common/BackToTop.vue") as any
);
const DataShareIncomingModal = defineAsyncComponent(
  () => import("../components/data-share/DataShareIncomingModal.vue") as any
);
const AppToastContainer = defineAsyncComponent(
  () => import("../components/common/AppToastContainer.vue") as any
);
</script>
