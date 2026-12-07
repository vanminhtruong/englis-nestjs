<template>
  <footer
    class="bg-white dark:bg-black text-gray-600 dark:text-gray-200 mt-auto border-t border-gray-100 dark:border-none"
  >
    <!-- Main Footer Content -->
    <div
      class="footer-layout mx-auto grid w-full max-w-[1400px] min-w-0 grid-cols-1 gap-8 px-4 py-9 sm:px-6 md:grid-cols-2 lg:grid-cols-5 lg:gap-10 lg:px-8 lg:py-12"
      :class="{ 'footer-layout--seasonal': $slots['seasonal-decoration'] }"
    >
      <!-- Brand Section -->
      <div v-scroll-reveal.footer.paint.surface
        class="footer-feature min-w-0 lg:col-span-2"
        :class="{ 'footer-feature--seasonal': $slots['seasonal-decoration'] }"
      >
        <div v-scroll-reveal.footer class="footer-brand">
          <AppHeaderLogo footer />
          <p class="max-w-sm text-sm leading-relaxed text-gray-600 dark:text-gray-300">
            {{ t("footer.brandDescription") }}
          </p>
          <div class="footer-socials">
            <a href="#" class="footer-social" aria-label="Facebook" title="Facebook">
              <SeasonalActionIcon kind="facebook" :size="28">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path
                    d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"
                  ></path>
                </svg>
              </SeasonalActionIcon>
            </a>
            <a href="#" class="footer-social" aria-label="X" title="X">
              <SeasonalActionIcon kind="x" :size="28">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path
                    d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"
                  ></path>
                </svg>
              </SeasonalActionIcon>
            </a>
            <a href="#" class="footer-social" aria-label="Instagram" title="Instagram">
              <SeasonalActionIcon kind="instagram" :size="28">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                </svg>
              </SeasonalActionIcon>
            </a>
            <a href="#" class="footer-social" aria-label="Discord" title="Discord">
              <SeasonalActionIcon kind="discord" :size="28">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path
                    d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515a.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0a12.64 12.64 0 0 0-.617-1.25a.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057a19.9 19.9 0 0 0 5.993 3.03a.078.078 0 0 0 .084-.028a14.09 14.09 0 0 0 1.226-1.994a.076.076 0 0 0-.041-.106a13.107 13.107 0 0 1-1.872-.892a.077.077 0 0 1-.008-.128a10.2 10.2 0 0 0 .372-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127a12.299 12.299 0 0 1-1.873.892a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028a19.839 19.839 0 0 0 6.002-3.03a.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.956-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.955-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.946 2.418-2.157 2.418z"
                  />
                </svg>
              </SeasonalActionIcon>
            </a>
            <a href="#" class="footer-social" aria-label="YouTube" title="YouTube">
              <SeasonalActionIcon kind="youtube" :size="28">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path
                    d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2a29 29 0 0 0 .46-5.25a29 29 0 0 0-.46-5.33z"
                  ></path>
                  <polygon
                    points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"
                  ></polygon>
                </svg>
              </SeasonalActionIcon>
            </a>
          </div>
        </div>
        <slot name="seasonal-decoration" />
      </div>

      <!-- Quick Links -->
      <div v-scroll-reveal.footer.paint>
        <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4" :class="{ 'footer-menu-photo-heading': footerMenu }">
          {{ t("footer.quickLinks") }}
          <img v-if="footerMenu" :src="footerMenu" alt="" class="footer-menu-photo-icon" />
        </h3>
        <ul class="space-y-3">
          <li>
            <RouterLink
              to="/"
              class="text-gray-600 dark:text-gray-500 hover:text-primary-500 dark:hover:text-primary-400 transition-colors"
              >{{ t("footer.linkHome") }}</RouterLink
            >
          </li>
          <li>
            <RouterLink
              to="/vocabulary"
              class="text-gray-600 dark:text-gray-500 hover:text-primary-500 dark:hover:text-primary-400 transition-colors"
              >{{ t("footer.linkVocabulary") }}</RouterLink
            >
          </li>
          <li>
            <RouterLink
              to="/practice"
              class="text-gray-600 dark:text-gray-500 hover:text-primary-500 dark:hover:text-primary-400 transition-colors"
              >{{ t("footer.linkPractice") }}</RouterLink
            >
          </li>
          <li>
            <RouterLink
              to="/categories"
              class="text-gray-600 dark:text-gray-500 hover:text-primary-500 dark:hover:text-primary-400 transition-colors"
              >{{ t("footer.linkCategories") }}</RouterLink
            >
          </li>
          <li>
            <RouterLink
              to="/history"
              class="text-gray-600 dark:text-gray-500 hover:text-primary-500 dark:hover:text-primary-400 transition-colors"
              >{{ t("footer.linkHistory") }}</RouterLink
            >
          </li>
        </ul>
      </div>

      <!-- Support -->
      <div v-scroll-reveal.footer.paint>
        <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4" :class="{ 'footer-menu-photo-heading': footerMenu }">
          {{ t("footer.support") }}
          <img v-if="footerMenu" :src="footerMenu" alt="" class="footer-menu-photo-icon" />
        </h3>
        <ul class="space-y-3">
          <li>
            <a
              href="#"
              class="text-gray-600 dark:text-gray-500 hover:text-primary-500 dark:hover:text-primary-400 transition-colors"
              >{{ t("footer.supportHelpCenter") }}</a
            >
          </li>
          <li>
            <a
              href="#"
              class="text-gray-600 dark:text-gray-500 hover:text-primary-500 dark:hover:text-primary-400 transition-colors"
              >{{ t("footer.supportContactUs") }}</a
            >
          </li>
          <li>
            <a
              href="#"
              class="text-gray-600 dark:text-gray-500 hover:text-primary-500 dark:hover:text-primary-400 transition-colors"
              >{{ t("footer.supportReportBug") }}</a
            >
          </li>
          <li>
            <a
              href="#"
              class="text-gray-600 dark:text-gray-500 hover:text-primary-500 dark:hover:text-primary-400 transition-colors"
              >{{ t("footer.supportFaq") }}</a
            >
          </li>
          <li>
            <a
              href="#"
              class="text-gray-600 dark:text-gray-500 hover:text-primary-500 dark:hover:text-primary-400 transition-colors"
              >{{ t("footer.supportCommunityGuidelines") }}</a
            >
          </li>
        </ul>
      </div>

      <!-- Legal -->
      <div v-scroll-reveal.footer.paint>
        <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4" :class="{ 'footer-menu-photo-heading': footerMenu }">
          {{ t("footer.legal") }}
          <img v-if="footerMenu" :src="footerMenu" alt="" class="footer-menu-photo-icon" />
        </h3>
        <ul class="space-y-3">
          <li>
            <a
              href="#"
              class="text-gray-600 dark:text-gray-500 hover:text-primary-500 dark:hover:text-primary-400 transition-colors"
              >{{ t("footer.legalTerms") }}</a
            >
          </li>
          <li>
            <a
              href="#"
              class="text-gray-600 dark:text-gray-500 hover:text-primary-500 dark:hover:text-primary-400 transition-colors"
              >{{ t("footer.legalPrivacy") }}</a
            >
          </li>
          <li>
            <a
              href="#"
              class="text-gray-600 dark:text-gray-500 hover:text-primary-500 dark:hover:text-primary-400 transition-colors"
              >{{ t("footer.legalCookie") }}</a
            >
          </li>
          <li>
            <a
              href="#"
              class="text-gray-600 dark:text-gray-500 hover:text-primary-500 dark:hover:text-primary-400 transition-colors"
              >{{ t("footer.legalDmca") }}</a
            >
          </li>
          <li>
            <a
              href="#"
              class="text-gray-600 dark:text-gray-500 hover:text-primary-500 dark:hover:text-primary-400 transition-colors"
              >{{ t("footer.legalLicenses") }}</a
            >
          </li>
        </ul>
      </div>
    </div>

    <!-- Newsletter Section -->
    <div v-scroll-reveal.footer.paint class="max-w-[1400px] mx-auto px-4 pb-8 sm:px-6 sm:pb-10 lg:px-8 lg:pb-12">
      <div
        class="footer-newsletter-surface bg-gray-50 dark:bg-white/5 rounded-2xl p-4 sm:p-6 lg:p-8 backdrop-blur-sm border border-gray-100 dark:border-none"
      >
        <div class="text-center mb-4 sm:mb-6">
          <h3 class="text-lg sm:text-2xl font-bold text-gray-900 dark:text-white mb-2" :class="{ 'footer-menu-photo-heading': footerMenu }">
            {{ t("footer.stayUpdatedTitle") }}
            <img v-if="footerMenu" :src="footerMenu" alt="" class="footer-menu-photo-icon" />
          </h3>
          <p class="text-gray-500 dark:text-gray-500">
            {{ t("footer.stayUpdatedSubtitle") }}
          </p>
        </div>
        <form
          @submit.prevent="handleSubscribe"
          class="max-w-md mx-auto flex flex-col gap-3 xs:flex-row"
        >
          <div data-christmas-snow-bar="field" class="relative flex-1 min-w-0">
            <img v-if="newsletter" :src="newsletter.email" alt="" class="newsletter-email-art" />
            <svg v-else
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500"
            >
              <rect x="2" y="4" width="20" height="16" rx="2"></rect>
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path>
            </svg>
            <input
              type="email"
              v-model="email"
              :placeholder="t('footer.subscribePlaceholder')"
              :class="{ 'newsletter-email-input': newsletter }"
              :aria-label="t('footer.subscribePlaceholder')"
              class="w-full pl-10 pr-4 py-3 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              required
            />
          </div>
          <button
            type="submit"
            :class="{ 'newsletter-photo-submit': newsletter }"
            class="px-6 py-3 bg-gradient-to-r from-primary-500 to-secondary-500 text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-primary-500/25 transition-all flex items-center justify-center gap-2"
          >
            <span>{{ t("footer.subscribeCta") }}</span>
            <img v-if="newsletter" :src="newsletter.arrow" alt="" class="newsletter-arrow-art" />
            <img v-if="newsletter" :src="newsletter.badge" alt="" class="newsletter-badge-art" />
            <svg v-else
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </button>
        </form>
      </div>
    </div>

    <!-- Bottom Bar -->
    <div v-scroll-reveal.footer.paint class="seasonal-footer-bottom border-t border-gray-100 dark:border-white/5">
      <div
        class="max-w-[1400px] mx-auto px-4 py-5 sm:px-6 sm:py-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-3 sm:gap-4 text-center md:text-left"
      >
        <p class="text-gray-500 dark:text-gray-500 text-xs sm:text-sm">
          {{ t("footer.copyright", { year: currentYear }) }}
        </p>
        <div class="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 sm:gap-4 text-xs sm:text-sm">
          <a
            href="#"
            class="text-gray-500 dark:text-gray-500 hover:text-primary-500 dark:hover:text-primary-400 transition-colors"
            >{{ t("footer.sitemap") }}</a
          >
          <span class="text-gray-300 dark:text-gray-600">•</span>
          <a
            href="#"
            class="text-gray-500 dark:text-gray-500 hover:text-primary-500 dark:hover:text-primary-400 transition-colors"
            >{{ t("footer.accessibility") }}</a
          >
          <span class="text-gray-300 dark:text-gray-600">•</span>
          <a
            href="#"
            class="text-gray-500 dark:text-gray-500 hover:text-primary-500 dark:hover:text-primary-400 transition-colors"
            >{{ t("footer.status") }}</a
          >
        </div>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { ref, computed, inject } from "vue";
import { seasonalUiArtworkKey } from "../../utils/seasonalDecor";
import { useI18n } from "vue-i18n";
import { RouterLink } from "vue-router";
import AppHeaderLogo from "./app-header/AppHeaderLogo.vue";
import SeasonalActionIcon from "../common/SeasonalActionIcon.vue";

const seasonalArtwork = inject(seasonalUiArtworkKey);
const newsletter = computed(() => seasonalArtwork?.value?.newsletter);
const footerMenu = computed(() => seasonalArtwork?.value?.footerMenu);
const email = ref("");
const currentYear = computed(() => new Date().getFullYear());
const { t } = useI18n();

const handleSubscribe = () => {
  if (email.value) {
    console.log("Subscribing email:", email.value);
    email.value = "";
  }
};
</script>

<script lang="ts">
export default {
  name: "AppFooter",
};
</script>

<style scoped>
.footer-menu-photo-heading::after { content: none !important; display: none !important; }
.footer-menu-photo-icon { display: inline-block; width: 30px; height: 30px; object-fit: contain; vertical-align: middle; margin-inline-start: 5px; pointer-events: none; }

.newsletter-email-art { position:absolute; left:10px; top:50%; transform:translateY(-50%); width:30px; height:30px; object-fit:contain; pointer-events:none; }
.newsletter-email-input { padding-left:48px; }
.newsletter-photo-submit { position:relative; overflow:visible; }
.newsletter-photo-submit::before { content:none !important; display:none !important; }
.newsletter-arrow-art { width:36px; height:28px; object-fit:contain; flex:none; pointer-events:none; }
.newsletter-badge-art { position:absolute; top:-14px; right:-6px; width:38px; height:32px; object-fit:contain; pointer-events:none; }
/* Wrap the brim over the rounded top-right corner so the hat opening
   rests on the button surface, with only the pom-pom hanging outside. */
:global([data-seasonal-event='christmas'] .newsletter-badge-art) {
  top: -13px;
  right: -4px;
  width: 40px;
  height: 34px;
  transform: rotate(20deg);
  transform-origin: 50% 85%;
  z-index: 2;
}

.footer-brand {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: .9rem;
}

.footer-socials {
  display: flex;
  flex-wrap: wrap;
  gap: .55rem;
}

.footer-social {
  display: grid;
  width: 2.45rem;
  height: 2.45rem;
  place-items: center;
  border: 1px solid theme('colors.gray.200');
  border-radius: .68rem;
  color: theme('colors.gray.600');
  background: theme('colors.gray.50');
  transition: transform .16s ease, color .16s ease, border-color .16s ease, background-color .16s ease;
}

.dark .footer-social {
  border-color: theme('colors.gray.800');
  color: theme('colors.gray.300');
  background: theme('colors.gray.950');
}

.footer-social svg {
  width: 1.04rem;
  height: 1.04rem;
}

.footer-social:is(:hover, :focus-visible) {
  color: var(--seasonal-ink, theme('colors.primary.600'));
  border-color: var(--event-line, theme('colors.primary.400'));
  background-color: var(--event-hover, theme('colors.primary.50'));
  transform: translateY(-2px);
}

.dark .footer-social:is(:hover, :focus-visible) {
  color: var(--seasonal-ink, theme('colors.primary.300'));
  background-color: var(--event-hover, theme('colors.gray.900'));
}

.footer-social:focus-visible {
  outline: 2px solid var(--seasonal-accent, theme('colors.primary.500'));
  outline-offset: 2px;
}

.footer-feature--seasonal {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: center;
  gap: clamp(1rem, 2vw, 1.8rem);
  padding: clamp(1rem, 2.4vw, 2rem);
  border-radius: 1.25rem;
  border: 1px solid var(--event-line);
  background-image: linear-gradient(125deg,
    color-mix(in srgb, var(--seasonal-accent) var(--seasonal-wash), transparent),
    color-mix(in srgb, var(--seasonal-highlight) 8%, transparent));
}

@media (min-width: 640px) {
  .footer-layout--seasonal {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.footer-feature--seasonal .footer-brand {
  gap: .8rem;
}
.footer-feature--seasonal .footer-brand p {
  max-width: 32ch;
}
.footer-feature--seasonal .footer-social {
  border-color: var(--event-line);
  background: var(--event-hover);
}
.footer-feature--seasonal .footer-brand :deep(.app-brand-footer) {
  gap: .65rem;
}
.footer-feature--seasonal .footer-brand :deep(.seasonal-brand-name) {
  font-size: clamp(1.1rem, 1.65vw, 1.45rem);
  white-space: nowrap;
}
.footer-feature--seasonal .footer-brand :deep(.seasonal-brand-mark--footer-art) {
  width: 2.75rem;
  height: 2.75rem;
}
@media (max-width: 899px) {
  .footer-feature--seasonal .footer-brand {
    align-items: center;
    text-align: center;
    padding-bottom: 1rem;
    border-bottom: 1px solid var(--event-line);
  }
  .footer-feature--seasonal .footer-socials {
    justify-content: center;
  }
}
@media (min-width: 900px) {
  .footer-feature--seasonal {
    grid-template-columns: minmax(14rem, .85fr) minmax(0, 2.4fr);
  }
  .footer-feature--seasonal .footer-brand {
    align-self: stretch;
    padding-inline-end: clamp(.75rem, 1.5vw, 1.25rem);
    border-inline-end: 1px solid var(--event-line);
  }
}
@media (max-width: 379px) {
  .footer-feature--seasonal .footer-socials { gap: .35rem; }
  .footer-feature--seasonal .footer-social { width: 2.2rem; height: 2.2rem; }
}

@media (prefers-reduced-motion: reduce) {
  .footer-social {
    transition: none;
  }
}
</style>
