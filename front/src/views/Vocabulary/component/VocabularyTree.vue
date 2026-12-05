<template>
  <section ref="root" v-scroll-reveal.list="'immediate-if-visible'" data-vocabulary-tree class="word-tree"
    :data-split="wide && !!active" :aria-label="t('vocabulary.tree.title')">
    <header v-scroll-reveal.list.surface="'immediate-if-visible'" class="tree-toolbar">
      <div class="tree-title">
        <span class="tree-emblem"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4v13a2 2 0 0 0 2 2h5M5 8h7"/><rect x="12" y="5" width="8" height="6" rx="2"/><rect x="12" y="16" width="8" height="6" rx="2"/></svg></span>
        <div><h2>{{ t('vocabulary.tree.title') }}</h2><p>{{ t('vocabulary.tree.pageSummary', { words: vocabularies.length, branches: branches.length }) }}</p></div>

        <ModalSelect v-if="rootPageCount > 1" class="tree-root-finder" compact-trigger icon-trigger searchable
          :model-value="activeBranch?.key ?? ''" :label="t('vocabulary.tree.findGroup')" :title="t('vocabulary.tree.findGroup')"
          :search-placeholder="t('vocabulary.tree.findGroupHint')" :no-matches-label="t('vocabulary.tree.findGroupEmpty')"
          :options="rootOptions" @update:model-value="jumpToGroup">
          <template #trigger-content>
            <span class="tree-find-surface">
              <svg class="tree-find-icon" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="4.5"/><path d="m12 12 4 4"/></svg>
            </span>
          </template>
          <template #option-content="{ option }">
            <span class="tree-find-result"><span>{{ option.label }}</span><small>{{ option.hint }}</small></span>
          </template>
        </ModalSelect>
      </div>
      <div class="tree-controls">
        <ModalSelect class="tree-picker" compact-trigger :label="t('vocabulary.tree.groupBy')"
          :model-value="grouping" :options="groupingOptions" @update:model-value="setGrouping">
          <template #trigger-content>
            <span class="tree-picker-label">{{ groupingOptions.find(option => option.value === grouping)?.label }}</span>
          </template>
          <template #option-content="{ option }">
            <span class="tree-option-dot" :data-mode="option.value" aria-hidden="true"></span>
            <span class="min-w-0 flex-1 [overflow-wrap:anywhere]">{{ option.label }}</span>
          </template>
        </ModalSelect>
        <button type="button" class="tree-tool" data-tree-toggle-all @click="toggleAll">{{ t(allOpen ? 'vocabulary.tree.collapseAll' : 'vocabulary.tree.expandAll') }}</button>
      </div>
    </header>
    <div class="tree-workspace">
      <nav class="tree-outline" :aria-label="t('vocabulary.tree.title')" @keydown.up="stepFocus($event, -1)" @keydown.down="stepFocus($event, 1)">

        <ul class="tree-roots">
          <li v-for="(branch, index) in visibleBranches" :key="tree.dimension + ':' + branch.key"
            v-scroll-reveal.list="'immediate-if-visible'" class="tree-branch" :data-open="isOpen(branch.key)">
            <div class="tree-node">
              <button type="button" class="tree-disclosure" :id="groupElementId(branch.key)" :aria-expanded="isOpen(branch.key)" :aria-controls="prefix + '-children-' + index"
                @pointerenter="warmBranch(branch.key)" @focus="warmBranch(branch.key)"
                @click="setOpen(branch.key, !isOpen(branch.key))" @keydown.left.prevent="setOpen(branch.key, false)" @keydown.right.prevent="setOpen(branch.key, true)">
                <span class="tree-twisty" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <path d="M6 6.5v11"/>
                    <circle cx="6" cy="4.5" r="2"/>
                    <circle cx="6" cy="19.5" r="2"/>
                    <g class="tree-twisty-fork">
                      <path d="M6 14h3a7 7 0 0 0 7-7V6.5"/>
                      <circle class="tree-twisty-tip" cx="16" cy="4.5" r="2"/>
                    </g>
                  </svg>
                </span>
                <svg class="tree-folder" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 7V6a2 2 0 0 1 2-2H10l2.5 3H19a2 2 0 0 1 2 2v1M4 9.5h16.3a1 1 0 0 1 1 1.2l-1.8 7.7a2 2 0 0 1-2 1.6H6a2 2 0 0 1-2-1.8z"/></svg>
                <span class="branch-name">{{ branch.label }}</span>
                <span class="tree-count" :aria-label="t('vocabulary.tabWordCount', { count: branch.words.length })">{{ branch.words.length }}</span>
              </button>
              <ModalSelect v-if="isOpen(branch.key) && branchPageCount(branch) > 1"
                class="tree-branch-finder" compact-trigger icon-trigger searchable
                :model-value="activeBranch?.key === branch.key ? active?.id ?? '' : ''"
                :label="t('vocabulary.tree.findInBranch')" :search-placeholder="t('vocabulary.tree.findHint')"
                :no-matches-label="t('vocabulary.tree.findEmpty')" :options="jumpOptions.get(branch.key) ?? []"
                @update:model-value="jumpToWord(branch, $event)">
                <template #trigger-content>
                  <span class="tree-find-surface">
                    <svg class="tree-find-icon" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="4.5"/><path d="m12 12 4 4"/></svg>
                  </span>
                </template>
                <template #option-content="{ option }">
                  <span class="tree-find-result">
                    <span>{{ option.label }}</span><small v-if="option.hint">{{ option.hint }}</small>
                  </span>
                </template>
              </ModalSelect>
              <label class="tree-tick" :title="t('vocabulary.tree.selectBranch', {name: branch.label})">
                <input type="checkbox" class="tree-check" :aria-label="t('vocabulary.tree.selectBranch', {name: branch.label})"
                  :checked="branch.words.every(w => selected.has(w.id))"
                  :indeterminate="branch.words.some(w => selected.has(w.id)) && !branch.words.every(w => selected.has(w.id))"
                  @change="emit('selectBranch', branch.words.map(w => w.id))" />
                <span class="tree-tick-box" aria-hidden="true">
                  <svg viewBox="0 0 16 16"><path class="tree-tick-mark" d="m3.5 8 3 3 6-6"/><path class="tree-tick-dash" d="M4.5 8h7"/></svg>
                </span>
              </label>
            </div>
            <Transition :css="false"
              @enter="(node, done) => animateBranch(branch.key, node, done, true)"
              @leave="(node, done) => animateBranch(branch.key, node, done, false)"
              @enter-cancelled="cancelBranchMotion(branch.key, $event)"
              @leave-cancelled="cancelBranchMotion(branch.key, $event)"
              @after-leave="closingBranches.delete(branch.key)">
              <div v-show="isOpen(branch.key)" :id="prefix + '-children-' + index" class="tree-children"
                :class="{ 'tree-children--floating': closingBranches.has(branch.key) }"
                :style="closingBodyStyle(branch.key)" :inert="!isOpen(branch.key)"
                :data-tree-warm="preparedBranch === branch.key && !isOpen(branch.key) || undefined">
                <div class="tree-children__clip">
              <ul class="tree-leaves" :hidden="!hasBranchBody(branch.key)">
              <li v-for="word in canRenderBranch(branch.key) ? visibleWords(branch) : []" :key="word.id" class="tree-item">
                <div v-scroll-reveal.list.disclosure="'immediate-if-visible'" class="leaf-row" :data-active="shownActiveId(branch.key) === word.id">
                  <button type="button" class="tree-leaf" :aria-expanded="wide ? undefined : active?.id === word.id"
                    :aria-current="active?.id === word.id ? 'true' : undefined"  :id="wordElementId(word.id)" @click="pick(branch, word.id)">
                    <span class="leaf-copy">
                      <span class="leaf-word">{{ word.word }}</span>
                      <span v-if="word.meaning" class="leaf-meaning">{{ displayedMeaning(word) }}</span>
                    </span>
                    <svg v-if="word.isPinned" aria-hidden="true" viewBox="0 0 24 24" class="leaf-pin"><path d="m14 3 7 7-3 1-3 3v3l-2 2-8-8 2-2h3l3-3zM9 15l-6 6"/></svg>
                    <svg v-if="!wide" class="leaf-more" viewBox="0 0 16 16" aria-hidden="true"><path d="m6 4 4 4-4 4"/></svg>
                  </button>
                  <label class="tree-tick">
                    <input type="checkbox" :checked="selected.has(word.id)" :aria-label="t('vocabulary.tree.selectWord', {word: word.word})" @change="emit('selectBranch', [word.id])" />
                    <span class="tree-tick-box" aria-hidden="true">
                      <svg viewBox="0 0 16 16"><path class="tree-tick-mark" d="m3.5 8 3 3 6-6"/><path class="tree-tick-dash" d="M4.5 8h7"/></svg>
                    </span>
                  </label>
                </div>
                <div v-if="!wide && shownActiveId(branch.key) === word.id" class="tree-inline" data-tree-detail>
                  <slot :words="[word]" />
                </div>
              </li>
              </ul>
              <div v-if="canRenderBranch(branch.key) && branchPageCount(branch) > 1" class="tree-branch-pagination">
                <p class="tree-branch-range" aria-live="polite">{{ t('vocabulary.tree.branchRange', {
                  start: branchOffset(branch) + 1,
                  end: Math.min(branchOffset(branch) + BRANCH_LIMIT, branch.words.length),
                  total: branch.words.length,
                }) }}</p>
                <Pagination class="tree-inline-pager" compact simple :page="branchPage(branch)" :page-count="branchPageCount(branch)"
                  :label="branch.label" :previous-label="t('vocabulary.tree.previousBranchPage')" :next-label="t('vocabulary.tree.nextBranchPage')"
                  @update:page="changeBranchPage(branch, $event)" />
              </div>
                </div>
              </div>
            </Transition>
          </li>
        </ul>
        <div v-if="rootPageCount > 1" class="tree-root-pagination">
          <span class="sr-only" aria-live="polite">{{ t('vocabulary.tree.groupRange', {
            start: rootOffset + 1, end: Math.min(rootOffset + ROOT_LIMIT, branches.length), total: branches.length,
          }) }}</span>
          <Pagination class="tree-root-pager" compact hide-edges :page="rootPage" :page-count="rootPageCount"
            :label="t('vocabulary.tree.findGroup')" :previous-label="t('vocabulary.tree.previousGroupPage')"
            :next-label="t('vocabulary.tree.nextGroupPage')" @update:page="changeRootPage" />
        </div>
      </nav>
      <div v-if="wide && active" class="tree-reader" data-tree-detail>
        <div class="reader-head">
          <div class="reader-location"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 3v7a2 2 0 0 0 2 2h9m-4-4 4 4-4 4"/></svg><span>{{ activeBranch?.label }}</span></div>
          <div class="reader-pager">
            <button type="button" :aria-label="t('vocabulary.tree.previous')" :disabled="position <= 0" @click="moveWord(-1)"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m10 3-5 5 5 5"/></svg></button>
            <span>{{ position + 1 }} / {{ ordered.length }}</span>
            <button type="button" :aria-label="t('vocabulary.tree.next')" :disabled="position + 1 >= ordered.length" @click="moveWord(1)"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg></button>
          </div>
        </div>
        <slot v-if="!deferredReaderBranch || activeId === active.id" :words="[active]" />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import ModalSelect from '@/components/common/ModalSelect.vue'
import Pagination from '@/components/Pagination.vue'
import { settleDisclosureReveals } from '@/directives/scrollReveal'
import type { Vocabulary } from '@/stores/vocabulary.store'
import { displayedMeaning, synonymEntries } from '../utils/synonyms'
import { groupVocabulary, treeModes, type TreeMode } from '../utils/vocabularyTree'

const props = defineProps<{ vocabularies: Vocabulary[]; selectedIds: string[]; categoryIds: string[]; resultScope: string }>()
const grouping = defineModel<TreeMode>('grouping', { required: true })
const emit = defineEmits<{ selectBranch: [ids: string[]] }>()
defineSlots<{ default(props: { words: Vocabulary[] }): unknown }>()
const { t, locale } = useI18n()
const prefix = useId()
const root = ref<HTMLElement>()
const wide = ref(false)
let observer: ResizeObserver | undefined
onMounted(() => {
  const el = root.value
  if (!el) return
  const resize = (width: number) => { if (width > 0) wide.value = width >= 864 }
  resize(el.clientWidth)
  observer = new ResizeObserver(([entry]) => { if (entry) resize(entry.contentRect.width) })
  observer.observe(el)
})
onBeforeUnmount(() => observer?.disconnect())

const tree = computed(() => groupVocabulary(props.vocabularies, grouping.value, props.categoryIds, locale.value, t))
const branches = computed(() => tree.value.branches)
const selected = computed(() => new Set(props.selectedIds))
const overrides = ref(new Map<string, boolean>())
const closingBranches = ref(new Map<string, { activeId: string | null; top: number; width: number }>())
const deferredReaderBranch = ref<string | null>(null)
const preparedBranch = ref<string | null>(null)
let cancelWarmup: (() => void) | undefined
const foldPlans = new Map<string, number>()
const branchAnimations = new Map<string, { animation: Animation; from: number; to: number }>()
const neighborAnimations = new Map<HTMLElement, Animation>()
let neighborPositions: Map<HTMLElement, number> | undefined
const foldTiming = (open: boolean): KeyframeAnimationOptions => ({
  duration: open ? 185 : 170,
  easing: 'cubic-bezier(.28,.6,.42,1)',
  fill: 'both',
})
const activeId = ref<string | null>(null)
const branchPages = ref(new Map<string, number>())
const lastRead = ref(new Map<string, string>())
const BRANCH_LIMIT = 8
const ROOT_LIMIT = 4
const storedRootPage = ref(1)
const rootPageCount = computed(() => Math.max(1, Math.ceil(branches.value.length / ROOT_LIMIT)))
const rootPage = computed(() => Math.min(storedRootPage.value, rootPageCount.value))
const rootOffset = computed(() => (rootPage.value - 1) * ROOT_LIMIT)
const visibleBranches = computed(() => branches.value.slice(rootOffset.value, rootOffset.value + ROOT_LIMIT))
const rootOptions = computed(() => branches.value.map(branch => ({
  value: branch.key,
  label: branch.label,
  hint: t('vocabulary.tree.groupWordCount', { count: branch.words.length }),
  searchText: branch.words.map(word => word.word).join(' '),
})))
const groupElementId = (key: string) => prefix + '-group-' + key
function showGroupPage(key: string) {
  const index = branches.value.findIndex(branch => branch.key === key)
  if (index >= 0) storedRootPage.value = Math.floor(index / ROOT_LIMIT) + 1
}
function changeRootPage(page: number) {
  storedRootPage.value = page
  activeId.value = null
}
function jumpToGroup(value: string | string[]) {
  if (typeof value !== 'string' || !branches.value.some(branch => branch.key === value)) return
  showGroupPage(value)
  setOpen(value, true)
  activeId.value = null
  const branch = branches.value.find(item => item.key === value)
  if (wide.value && branch) activeId.value = visibleWords(branch)[0]?.id ?? null
  void nextTick(() => {
    const heading = document.getElementById(groupElementId(value))
    heading?.focus({ preventScroll:true })
    heading?.scrollIntoView({ block:'nearest', inline:'nearest' })
  })
}
type Branch = (typeof branches.value)[number]
const jumpOptions = computed(() => new Map(branches.value.filter(branch => branch.words.length > BRANCH_LIMIT).map(branch => {
  const resumeId = lastRead.value.get(branch.key)
  const options = branch.words.map((word, index) => ({
    value: word.id,
    label: word.id === resumeId ? t('vocabulary.tree.resumeBranch', { word: word.word }) : word.word,
    hint: displayedMeaning(word),
    searchText: [word.word, word.meaning, displayedMeaning(word), word.pronunciation, String(index + 1),
      ...synonymEntries(word).flatMap(entry => [entry.word, entry.meaning, entry.pronunciation])].filter(Boolean).join(' '),
  }))
  const resumeIndex = options.findIndex(option => option.value === resumeId)
  if (resumeIndex > 0) options.unshift(...options.splice(resumeIndex, 1))
  return [branch.key, options]
})))
const modeName = (mode: Exclude<TreeMode, 'auto'>) => t('vocabulary.tree.' + mode)
const groupingOptions = computed(() => treeModes.map(value => ({
  value, label: value === 'auto' ? t('vocabulary.tree.automatic', { by: modeName(tree.value.dimension) }) : modeName(value),
})))
function setGrouping(value: string | string[]) {
  const mode = treeModes.find(mode => mode === value)
  if (mode) grouping.value = mode
}
function isOpen(key: string) { return overrides.value.get(key) === true }
function hasBranchBody(key: string) { return isOpen(key) || closingBranches.value.has(key) }
function canRenderBranch(key: string) { return hasBranchBody(key) || preparedBranch.value === key }
function warmBranch(key: string) {
  if (preparedBranch.value === key || isOpen(key)) return
  cancelWarmup?.()
  const prepare = () => {
    cancelWarmup = undefined
    if (visibleBranches.value.some(branch => branch.key === key) && !isOpen(key)) preparedBranch.value = key
  }
  if (typeof window.requestIdleCallback === 'function') {
    const task = window.requestIdleCallback(prepare, { timeout: 450 })
    cancelWarmup = () => window.cancelIdleCallback(task)
  } else {
    const task = globalThis.setTimeout(prepare, 110)
    cancelWarmup = () => globalThis.clearTimeout(task)
  }
}
function shownActiveId(key: string) {
  return isOpen(key) ? active.value?.id : closingBranches.value.get(key)?.activeId
}
function closingBodyStyle(key: string) {
  const body = closingBranches.value.get(key)
  return body ? { top: body.top + 'px', width: body.width + 'px' } : undefined
}
function cancelBranchMotion(key: string, element?: Element) {
  const motion = branchAnimations.get(key)
  if (motion) {
    motion.animation.onfinish = null
    motion.animation.cancel()
    branchAnimations.delete(key)
  }
  element?.removeAttribute('data-tree-disclosure-motion')
}
function animateBranch(key: string, element: Element, done: () => void, open: boolean) {
  const from = foldPlans.get(key)
  foldPlans.delete(key)
  const panel = element as HTMLElement
  const to = open ? 1 : 0
  if (from === undefined || Math.abs(to - from) < .01) {
    if (deferredReaderBranch.value === key) deferredReaderBranch.value = null
    done()
    return
  }

  panel.setAttribute('data-tree-disclosure-motion', '')
  settleDisclosureReveals(panel)
  const frame = (amount: number): Keyframe => ({
    clipPath: 'inset(0px 0px ' + ((1 - amount) * 100) + '% 0px)',
    opacity: Math.min(1, amount * 1.4),
    transform: 'translateY(' + ((amount - 1) * 7) + 'px)',
  })
  const animation = panel.animate([frame(from), frame(to)], foldTiming(open))
  branchAnimations.set(key, { animation, from, to })
  animation.onfinish = () => {
    if (branchAnimations.get(key)?.animation !== animation) return
    cancelBranchMotion(key, panel)
    if (deferredReaderBranch.value === key) deferredReaderBranch.value = null
    done()
  }
}
function shiftNeighbors(open: boolean) {
  const start = neighborPositions
  neighborPositions = undefined
  if (!start) return
  for (const animation of neighborAnimations.values()) animation.cancel()
  neighborAnimations.clear()
  const positions = [...start].filter(([node]) => node.isConnected)
    .map(([node, top]) => [node, top - node.getBoundingClientRect().top] as const)
  for (const [node, delta] of positions) {
    if (Math.abs(delta) < .5) continue
    const animation = node.animate([{ transform: 'translateY(' + delta + 'px)' }, { transform: 'translateY(0)' }], foldTiming(open))
    neighborAnimations.set(node, animation)
    animation.onfinish = () => {
      if (neighborAnimations.get(node) !== animation) return
      animation.cancel()
      neighborAnimations.delete(node)
    }
  }
}
function setOpen(key: string, open: boolean) {
  if (isOpen(key) === open) return
  const panel = document.getElementById(groupElementId(key))?.closest('.tree-branch')?.querySelector<HTMLElement>('.tree-children')
  const animated = panel && typeof panel.animate === 'function' &&
    window.matchMedia('(prefers-reduced-motion: no-preference)').matches
  if (open && animated && wide.value && !active.value) {
    // Establish the split layout now, but don't mount the full automatic
    // preview while the first branch is animating. An explicit pick bypasses it.
    deferredReaderBranch.value = key
  } else if (!open && deferredReaderBranch.value === key) {
    deferredReaderBranch.value = null
  }
  if (animated && panel) {
    // Use final flow immediately. Clip the body and move the following groups
    // as visual layers instead of resizing their layout on every frame.
    neighborPositions ??= new Map(
      [...(root.value?.querySelectorAll<HTMLElement>('.tree-roots > .tree-branch, .tree-root-pagination') ?? [])]
        .map(node => [node, node.getBoundingClientRect().top] as const)
    )
    const previous = branchAnimations.get(key)
    const progress = previous?.animation.effect?.getComputedTiming().progress
    const from = previous && typeof progress === 'number'
      ? previous.from + (previous.to - previous.from) * progress
      : open ? 0 : 1
    foldPlans.set(key, from)
    if (!open) {
      closingBranches.value.set(key, {
        activeId: active.value?.id ?? null,
        top: panel.offsetTop,
        width: panel.offsetWidth,
      })
    }
  }
  if (open) closingBranches.value.delete(key)
  overrides.value.set(key, open)
  if (animated) void nextTick(() => shiftNeighbors(open))
}
onBeforeUnmount(() => {
  cancelWarmup?.()
  for (const key of branchAnimations.keys()) cancelBranchMotion(key)
  for (const animation of neighborAnimations.values()) animation.cancel()
  neighborAnimations.clear()
  neighborPositions = undefined
  foldPlans.clear()
})
const allOpen = computed(() => visibleBranches.value.length > 0 && visibleBranches.value.every(b => isOpen(b.key)))
function toggleAll() {
  const open = !allOpen.value
  for (const branch of visibleBranches.value) setOpen(branch.key, open)
}
function branchPageCount(branch: Branch) {
  return Math.max(1, Math.ceil(branch.words.length / BRANCH_LIMIT))
}
function branchPage(branch: Branch) {
  return Math.min(branchPages.value.get(branch.key) ?? 1, branchPageCount(branch))
}
function branchOffset(branch: Branch) {
  return (branchPage(branch) - 1) * BRANCH_LIMIT
}
function visibleWords(branch: Branch) {
  const start = branchOffset(branch)
  return branch.words.slice(start, start + BRANCH_LIMIT)
}
function changeBranchPage(branch: Branch, page: number) {
  branchPages.value.set(branch.key, page)
  if (wide.value) activeId.value = visibleWords(branch)[0]?.id ?? null
  else if (branch.words.some(word => word.id === activeId.value)) activeId.value = null
}
const ordered = computed(() => branches.value.flatMap(b => b.words))
const active = computed(() => {
  const visible = visibleBranches.value.filter(b => isOpen(b.key)).flatMap(visibleWords)
  return visible.find(w => w.id === activeId.value) ?? (wide.value ? visible[0] : undefined)
})
const activeBranch = computed(() => branches.value.find(b => b.words.some(w => w.id === active.value?.id)))
const position = computed(() => ordered.value.findIndex(w => w.id === active.value?.id))
const wordElementId = (id: string) => prefix + '-word-' + id
function openWord(branch: Branch, id: string) {
  const index = branch.words.findIndex(word => word.id === id)
  if (index < 0) return false
  showGroupPage(branch.key)
  setOpen(branch.key, true)
  branchPages.value.set(branch.key, Math.floor(index / BRANCH_LIMIT) + 1)
  lastRead.value.set(branch.key, id)
  activeId.value = id
  return true
}
function pick(branch: Branch, id: string) {
  deferredReaderBranch.value = null
  if (!wide.value && activeId.value === id) activeId.value = null
  else openWord(branch, id)
}
function jumpToWord(branch: Branch, id: string | string[] | undefined) {
  if (typeof id !== 'string' || !openWord(branch, id)) return
  void nextTick(() => {
    const leaf = document.getElementById(wordElementId(id))
    leaf?.focus({ preventScroll:true })
    leaf?.scrollIntoView({ block:'nearest', inline:'nearest' })
  })
}
function moveWord(step: number) {
  const next = ordered.value[position.value + step]
  const branch = next && branches.value.find(b => b.words.includes(next))
  if (next && branch) openWord(branch, next.id)
}
function stepFocus(event: KeyboardEvent, step: number) {
  const target = event.target
  if (!(target instanceof HTMLButtonElement) || !target.matches('.tree-disclosure,.tree-leaf')) return
  const buttons = [...root.value!.querySelectorAll<HTMLButtonElement>('.tree-disclosure,.tree-leaf')].filter(b => !b.closest('[hidden]'))
  const next = buttons[buttons.indexOf(target) + step]
  if (next) { event.preventDefault(); next.focus() }
}
watch([grouping, () => tree.value.dimension, () => props.resultScope], () => {
  overrides.value.clear()
  closingBranches.value.clear()
  cancelWarmup?.()
  preparedBranch.value = null
  deferredReaderBranch.value = null
  foldPlans.clear()
  branchPages.value.clear()
  lastRead.value.clear()
  storedRootPage.value = 1
  activeId.value = null
})
watch(visibleBranches, visible => {
  if (deferredReaderBranch.value && !visible.some(branch => branch.key === deferredReaderBranch.value)) {
    deferredReaderBranch.value = null
  }
  for (const key of closingBranches.value.keys()) {
    if (!visible.some(branch => branch.key === key)) closingBranches.value.delete(key)
  }
  if (!visible.some(branch => branch.key === preparedBranch.value)) {
    preparedBranch.value = null
    const next = visible.find(branch => !isOpen(branch.key))
    if (next) warmBranch(next.key)
  }
}, { immediate: true, flush: 'post' })

// Follow the current word across the branch's pages when pinning changes its
// position. Do not open collapsed groups or reset the outer pagination.
const activePin = computed(() => !!props.vocabularies.find(word => word.id === activeId.value)?.isPinned)
watch([activeId, activePin], ([id, pinned], [previousId, previousPin]) => {
  if (!id || id !== previousId || pinned === previousPin) return
  const branch = branches.value.find(item => isOpen(item.key) && item.words.some(word => word.id === id))
  if (!branch) return
  const index = branch.words.findIndex(word => word.id === id)
  branchPages.value.set(branch.key, Math.floor(index / BRANCH_LIMIT) + 1)
})
</script>

<style scoped>
.word-tree {
  --tree-ink: var(--seasonal-ink, theme('colors.primary.700'));
  --tree-line: var(--event-line, theme('colors.gray.200'));
  --tree-wash: var(--event-hover, theme('colors.primary.50'));
  --tree-surface: theme('colors.white');
  --tree-text: theme('colors.gray.900');
  --tree-muted: theme('colors.gray.600');
  --tree-panel: color-mix(in srgb, var(--tree-ink) 3%, var(--tree-surface));
  color: var(--tree-text);
  background: var(--tree-surface);
  border: 1px solid var(--tree-line);
  border-radius: 1.25rem;
  box-shadow: 0 4px 18px -14px var(--tree-muted);
  min-width: 0;
  container: wordtree / inline-size;
}
.dark .word-tree {
  --tree-ink: var(--seasonal-ink, theme('colors.primary.300'));
  --tree-line: var(--event-line, theme('colors.gray.700'));
  --tree-wash: var(--event-hover, theme('colors.gray.800'));
  --tree-surface: theme('colors.black');
  --tree-text: theme('colors.gray.100');
  --tree-muted: theme('colors.gray.400');
}
.tree-toolbar, .tree-title, .tree-controls, .tree-node, .tree-disclosure, .leaf-row, .tree-leaf, .reader-head, .reader-location, .reader-pager { display:flex; align-items:center; min-width:0; }
.tree-toolbar { justify-content:space-between; flex-wrap:wrap; gap:.875rem 1.25rem; padding:1.1rem 1.3rem; border-bottom:1px solid var(--tree-line); }
.tree-title { gap:.8rem; }
.tree-title h2 { font-size:1.16rem; line-height:1.35; letter-spacing:-.025em; font-weight:750; overflow-wrap:anywhere; }
.tree-title p { color:var(--tree-muted); font-size:.8rem; margin-top:.12rem; }
.tree-emblem { flex:none; display:grid; place-items:center; width:2.65rem; height:2.65rem; border-radius:.8rem; color:var(--tree-ink); background:var(--tree-wash); }
.tree-emblem svg { width:1.45rem; height:1.45rem; }
.tree-toolbar svg, .tree-node svg, .tree-leaf svg, .reader-head svg { fill:none; stroke:currentColor; stroke-width:1.65; stroke-linecap:round; stroke-linejoin:round; }
.tree-controls { gap:.5rem; }
.tree-tool { min-height:2.5rem; font-size:.8rem; font-weight:600; border-radius:.65rem; }
.tree-tool { padding:.4rem .75rem; color:var(--tree-ink); }
.tree-tool:hover, .reader-pager button:enabled:hover { background:var(--tree-wash); }
.tree-workspace { display:grid; min-width:0; }
.word-tree[data-split="true"] .tree-workspace { grid-template-columns:clamp(16rem,32%,22rem) minmax(0,1fr); }
.tree-outline { min-width:0; padding:16px 20px; border-radius:0 0 1.25rem 1.25rem; }
.word-tree[data-split="true"] .tree-outline { background:var(--tree-panel); border-right:1px solid var(--tree-line); border-bottom-right-radius:0; align-self:stretch; max-height:clamp(24rem,66vh,43rem); overflow:auto; scrollbar-width:thin; scrollbar-color:var(--tree-line) transparent; }
.tree-roots,.tree-leaves { list-style:none; padding:0; margin:0; }
.tree-node { padding:.2rem 0; }
.tree-disclosure { flex:1; gap:.55rem; padding:.44rem 0 .44rem .25rem; min-height:2.75rem; text-align:start; border-radius:.5rem; font-weight:650; font-size:.9rem; }
.tree-disclosure:hover,.leaf-row:hover { background:var(--tree-panel); }
.tree-twisty { display:grid; place-items:center; width:1.125rem; height:1.125rem; flex:none; border-radius:.3rem; color:var(--tree-branch-ink); }
.tree-node .tree-twisty svg { width:1.125rem; height:1.125rem; stroke-width:1.9; }
/* Keep the fork hinged where it joins the trunk at (6,14). */
.tree-twisty-fork { transform-box:view-box; transform-origin:25% 58.333%; transform:rotate(-26deg) scaleY(.82); }
.tree-twisty-tip { color:var(--tree-meta-ink); stroke:currentColor; fill:currentColor; fill-opacity:0; }
.tree-disclosure[aria-expanded="true"] .tree-twisty { background:var(--tree-branch-wash); }
.tree-disclosure[aria-expanded="true"] .tree-twisty-fork { transform:rotate(0deg) scaleY(1); }
.tree-disclosure[aria-expanded="true"] .tree-twisty-tip { fill-opacity:1; }
@media (prefers-reduced-motion:no-preference) {
  .tree-twisty { transition:background-color 160ms ease-out; }
  .tree-twisty-fork { transition:transform 200ms cubic-bezier(.42,0,.68,1); }
  .tree-disclosure[aria-expanded="true"] .tree-twisty-fork {
    transition-duration:280ms;
    transition-timing-function:cubic-bezier(.24,.54,.35,1.13);
  }
  .tree-twisty-tip { transition:fill-opacity 110ms ease-out; }
  .tree-disclosure[aria-expanded="true"] .tree-twisty-tip { transition-delay:65ms; }
}
.tree-folder { width:1.12rem; flex:none; color:var(--tree-ink); }
.branch-name { flex:1; min-width:0; overflow-wrap:anywhere; }
.tree-count { font-size:.74rem; font-weight:600; font-variant-numeric:tabular-nums; color:var(--tree-muted); }
.tree-tick { --tree-check-ink:var(--tree-meta-ink); --tree-check-wash:var(--tree-meta-wash); position:relative; display:grid; place-items:center; width:2.5rem; min-height:2.75rem; align-self:stretch; flex:none; cursor:pointer; }
.tree-node .tree-tick { --tree-check-ink:var(--tree-branch-ink); --tree-check-wash:var(--tree-branch-wash); }
.tree-tick input { position:absolute; inset:0; width:100%; height:100%; margin:0; opacity:0; cursor:pointer; }
.tree-tick-box {
  display:grid; place-items:center; box-sizing:border-box; width:1.125rem; height:1.125rem; border-radius:.35rem;
  border:1px solid color-mix(in srgb,var(--tree-muted) 70%,var(--tree-surface));
  background:var(--tree-surface); color:var(--tree-check-ink); pointer-events:none;
}
.tree-node .tree-tick-box { width:1.25rem; height:1.25rem; }
.tree-tick .tree-tick-box svg { width:.875rem; height:.875rem; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }
.tree-tick-mark,.tree-tick-dash { display:none; }
.tree-tick input:checked + .tree-tick-box { background:var(--tree-check-ink); border-color:var(--tree-check-ink); color:var(--tree-surface); }
.tree-tick input:indeterminate + .tree-tick-box { background:var(--tree-check-wash); border-color:var(--tree-check-ink); color:var(--tree-check-ink); }
.tree-tick input:checked:not(:indeterminate) + .tree-tick-box .tree-tick-mark,
.tree-tick input:indeterminate + .tree-tick-box .tree-tick-dash { display:inline; }
.tree-tick input:focus-visible + .tree-tick-box { outline:2px solid var(--tree-check-ink); outline-offset:2px; }
@media (hover:hover) {
  .tree-tick:hover input:not(:checked):not(:indeterminate) + .tree-tick-box { border-color:var(--tree-check-ink); background:var(--tree-check-wash); }
}
@media (forced-colors:active) {
  .tree-tick input:checked + .tree-tick-box,.tree-tick input:indeterminate + .tree-tick-box { forced-color-adjust:none; background:Highlight; color:HighlightText; border-color:Highlight; }
}
.tree-leaves { margin:0 0 .55rem .65rem; }
.tree-children,.tree-children__clip { display:flow-root; }
.tree-children[data-tree-disclosure-motion] { overflow-anchor:none; }
.tree-children--floating {
  position:absolute;
  inset-inline-start:0;
  z-index:1;
  background:var(--tree-surface);
  border-radius:0 0 .85rem .85rem;
  pointer-events:none;
}
.tree-leaves[hidden] { display:none; }
@media (prefers-reduced-motion:no-preference) {
  .tree-reader { animation:tree-reader-enter 170ms ease-out; }
}
@keyframes tree-reader-enter { from { opacity:.74; translate:0 4px; } to { opacity:1; translate:0 0; } }
.tree-branch-pagination {
  display:flex; align-items:center; justify-content:space-between; gap:.35rem;
  margin:0 .55rem .16rem; padding:.12rem .18rem .12rem .4rem;
  border-top:1px solid var(--tree-line); min-width:0;
}
.tree-branch-range { color:var(--tree-muted); font-size:.75rem; font-variant-numeric:tabular-nums; }
.tree-branch-pagination :deep(.tree-inline-pager) { width:auto; margin:0; }
.tree-item { padding:.12rem 0 .12rem .95rem; position:relative; min-width:0; }
.tree-item::before,.tree-item::after { content:''; position:absolute; left:0; width:.7rem; pointer-events:none; border-color:var(--tree-line); }
.tree-item::before { top:0; bottom:0; border-left:1px solid var(--tree-line); }
.tree-item:last-child::before { bottom:auto; height:1.65rem; }
.tree-item::after { top:1.65rem; border-top:1px solid var(--tree-line); }
.leaf-row { border-radius:.63rem; border:1px solid transparent; }
.leaf-row[data-active="true"] { border-color:var(--tree-line); background:var(--tree-wash); }
.tree-leaf { flex:1; gap:.4rem; text-align:start; padding:.42rem .3rem .42rem .65rem; min-height:3rem; }
.leaf-copy { display:grid; min-width:0; flex:1; }
.leaf-word,.leaf-meaning { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.leaf-word { font-weight:650; font-size:.9rem; }
.leaf-meaning { font-size:.765rem; color:var(--tree-muted); line-height:1.4; }
.leaf-row[data-active="true"] .leaf-word,.leaf-pin { color:var(--tree-ink); }
.leaf-pin, .leaf-more { width:.8rem; flex:none; }
.leaf-more { color:var(--tree-muted); }
.leaf-row[data-active="true"] .leaf-more { transform:rotate(90deg); color:var(--tree-ink); }
.tree-inline,.tree-reader { min-width:0; container:wordreader / inline-size; }
.tree-inline { margin:.38rem 0 .65rem; }
.tree-reader { padding:1rem clamp(1rem,2vw,1.75rem) 1.3rem; }
.reader-head { justify-content:space-between; gap:.75rem; margin:0 0 .95rem; }
.reader-location { gap:.4rem; color:var(--tree-muted); font-size:.8rem; font-weight:600; }
.reader-location span { overflow-wrap:anywhere; }
.reader-location svg { width:1rem; color:var(--tree-ink); flex:none; }
.reader-pager { gap:.35rem; flex:none; font-size:.77rem; font-variant-numeric:tabular-nums; color:var(--tree-muted); }
.reader-pager button { display:grid; place-items:center; width:2.15rem; height:2.15rem; border-radius:.55rem; color:var(--tree-ink); border:1px solid var(--tree-line); }
.reader-pager button:disabled { opacity:.38; }
.reader-pager svg { width:.9rem; }
.tree-toolbar :focus-visible,.tree-node :focus-visible,.leaf-row :focus-visible,.reader-pager :focus-visible { outline:2px solid var(--tree-ink); outline-offset:1px; }
@container wordtree (max-width:38rem) {
  .tree-toolbar { flex-direction:column; align-items:stretch; padding:.9rem; gap:.75rem; }
  .tree-controls { justify-content:space-between; }
  .tree-picker { flex:1; }
  .tree-tool { flex:none; }
  .tree-outline { padding:14px 16px; }
  .tree-leaves { margin-left:.45rem; }
  .tree-item { padding-left:.65rem; }
  .tree-item::after { width:.5rem; }
  .tree-tick { width:2.75rem; }
}

/* One accent palette for the outline, controls and reader. */
.tree-toolbar { background:linear-gradient(115deg,var(--tree-wash),transparent 68%); border-radius:1.2rem 1.2rem 0 0; }
.tree-emblem { border:1px solid var(--tree-line); }
.tree-tool { min-height:2.75rem; }
.tree-tool { border:1px solid var(--tree-line); background:var(--tree-surface); }
.tree-roots { display:grid; gap:.5rem; }
.tree-branch { position:relative; border:1px solid var(--tree-line); border-radius:.85rem; background:var(--tree-surface); min-width:0; }
.tree-node { border-radius:.72rem; margin:.16rem; }
.tree-branch[data-open="true"] > .tree-node { background:var(--tree-panel); }
.tree-disclosure { padding-inline-start:.55rem; }
.tree-count { display:grid; place-items:center; min-width:1.55rem; height:1.55rem; padding:0 .35rem; border-radius:999px; background:var(--tree-wash); color:var(--tree-ink); }
.tree-leaves { margin-inline:.65rem .4rem; }
.tree-item { --tree-indent:.9rem; padding-inline:var(--tree-indent) 0; }
.tree-item::before,.tree-item::after { left:auto; inset-inline-start:0; }
.tree-item::before { border-left:0; border-inline-start:1px solid var(--tree-line); }
.leaf-row[data-active="true"] { box-shadow:inset 2px 0 0 var(--tree-ink); }
.tree-inline { margin-inline-start:calc(-1 * var(--tree-indent)); }
.tree-reader { background:var(--tree-panel); border-radius:0 0 1.2rem 0; }
.reader-head { border-bottom:1px solid var(--tree-line); padding-bottom:.7rem; }
.reader-pager button { width:2.5rem; height:2.5rem; background:var(--tree-surface); }
@container wordtree (max-width:38rem) {
  .tree-controls { display:grid; grid-template-columns:minmax(0,1fr) auto; }
  .tree-leaves { margin-inline:.45rem .3rem; }
  .tree-item { --tree-indent:.6rem; }
  .leaf-word { overflow-wrap:anywhere; white-space:normal; }
  .tree-disclosure { gap:.35rem; }
}
@container wordtree (max-width:18rem) {
  .tree-toolbar { padding:.7rem; }
  .tree-controls { grid-template-columns:minmax(0,1fr); }
  .tree-tool { justify-self:start; }
  .tree-disclosure { padding-inline-start:.25rem; }
  .tree-leaf { padding-inline-start:.35rem; }
}

/* Four accents from the existing event palette. Dark Christmas has its own inks. */
.word-tree {
  --tree-branch-ink:var(--tree-ink);
  --tree-count-ink:var(--tree-ink);
  --tree-meta-ink:var(--tree-ink);
  --tree-branch-wash:color-mix(in srgb,var(--tree-branch-ink) 8%,transparent);
  --tree-count-wash:color-mix(in srgb,var(--tree-count-ink) 12%,transparent);
  --tree-meta-wash:color-mix(in srgb,var(--tree-meta-ink) 11%,transparent);
}
[data-seasonal-event] .word-tree {
  --tree-branch-ink:var(--seasonal-fir,var(--practice-two,var(--tree-ink)));
  --tree-count-ink:var(--seasonal-gold,var(--practice-three,var(--tree-ink)));
  --tree-meta-ink:var(--seasonal-teal,var(--practice-four,var(--tree-ink)));
}
.dark [data-seasonal-event] .word-tree {
  --tree-branch-ink:var(--seasonal-fir,color-mix(in srgb,var(--practice-two,var(--tree-ink)) 46%,var(--tree-text)));
  --tree-count-ink:var(--seasonal-gold,color-mix(in srgb,var(--practice-three,var(--tree-ink)) 46%,var(--tree-text)));
  --tree-meta-ink:var(--seasonal-teal,color-mix(in srgb,var(--practice-four,var(--tree-ink)) 46%,var(--tree-text)));
}
.tree-toolbar { background:linear-gradient(115deg,var(--tree-wash),var(--tree-branch-wash) 55%,var(--tree-count-wash)); }
.tree-branch[data-open="true"] > .tree-node { background:var(--tree-branch-wash); }
.tree-node { padding-inline:.22rem .625rem; }
.tree-disclosure { padding-inline-end:.35rem; }
.tree-count { flex:none; color:var(--tree-count-ink); background:var(--tree-count-wash); }
.tree-folder { color:var(--tree-branch-ink); }
.reader-location svg { color:var(--tree-meta-ink); }
.tree-controls { max-width:100%; flex-wrap:wrap; }
.tree-picker { flex:0 1 14rem; width:14rem; max-width:100%; min-width:0; display:block; }
.tree-picker :deep(button[aria-haspopup="listbox"]) { min-height:2.75rem; padding-inline:.75rem; border-color:var(--tree-line); background:var(--tree-surface); color:var(--tree-text); }
.tree-picker :deep(button[aria-expanded="true"]) { background:var(--tree-meta-wash); }
.tree-picker :deep(button > svg) { color:var(--tree-meta-ink); }
.tree-picker-label { display:block; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:.8rem; font-weight:600; }
.tree-option-dot { flex:none; width:.55rem; height:.55rem; border-radius:50%; background:var(--seasonal-accent,theme('colors.primary.500')); }
.tree-option-dot[data-mode="category"] { background:var(--seasonal-fir,var(--practice-two,theme('colors.primary.500'))); }
.tree-option-dot[data-mode="partOfSpeech"] { background:var(--seasonal-teal,var(--practice-four,theme('colors.primary.500'))); }
.tree-option-dot[data-mode="difficulty"] { background:var(--seasonal-gold,var(--practice-three,theme('colors.primary.500'))); }
@container wordtree (max-width:38rem) { .tree-picker { width:100%; } }

.tree-branch-finder { flex:none; }
.tree-branch-finder :deep(button[aria-haspopup="listbox"]) {
  color:var(--tree-meta-ink);
  /* Keep the shared hit target but paint only its inset surface. */
  background-color:transparent !important;
}
.tree-branch-finder :deep(button:focus-visible) { outline:none; box-shadow:none; }
.tree-find-surface {
  display:grid; place-items:center; flex:none;
  inline-size:1.875rem; block-size:1.875rem; border-radius:.5rem;
}
.tree-branch-finder:hover .tree-find-surface,
.tree-branch-finder:has(button[aria-expanded="true"]) .tree-find-surface { background-color:var(--tree-meta-wash); }
.tree-branch-finder:has(button:focus-visible) .tree-find-surface {
  outline:2px solid var(--tree-meta-ink); outline-offset:0;
}
.tree-find-icon {
  width:1.1rem; height:1.1rem; flex:none;
  fill:none; stroke:currentColor; stroke-width:1.6; stroke-linejoin:round; stroke-linecap:round;
}
.tree-find-result { overflow-wrap:anywhere; min-width:0; display:grid; flex:1; line-height:1.35; gap:.12rem; }
.tree-find-result > span { font-weight:650; }
.tree-find-result small { font-size:.75rem; opacity:.8; }
.tree-branch-pagination :deep(.vocab-pager__counter) { display:none; }
.tree-branch-pagination :deep(.vocab-pager--simple .vocab-pager__button) { inline-size:2rem; }

.tree-root-finder { flex:none; margin-inline-start:auto; }
.tree-root-finder :deep(button[aria-haspopup="listbox"]) { color:var(--tree-meta-ink); background-color:transparent !important; }
.tree-root-finder:hover .tree-find-surface,
.tree-root-finder:has(button[aria-expanded="true"]) .tree-find-surface { background-color:var(--tree-meta-wash); }
.tree-root-pagination {
  display:flex; justify-content:center; position:relative;
  margin-top:.45rem; padding-top:.25rem; border-top:1px solid var(--tree-line);
}
.tree-root-pagination :deep(.tree-root-pager) { width:auto; margin:0; }

</style>
