<template>
  <section data-christmas-snow-bar="surface" class="count-picker rounded-2xl border p-4" data-practice-count-picker>
    <div class="flex items-center justify-between gap-2 flex-wrap">
      <h3 class="font-bold text-gray-900 dark:text-white">{{ labels.title }}</h3>
      <span class="text-xs text-gray-600 dark:text-gray-300" aria-live="polite">{{ busy ? labels.loading : failed ? labels.error : total + ' ' + labels.available }}</span>
    </div>
    <button v-if="failed" type="button" class="mt-3 underline text-sm" @click="load">{{ labels.retry }}</button>
    <div v-else-if="!busy && total > 0" class="mt-3 grid grid-cols-3 sm:grid-cols-6 gap-2">
      <button v-for="n in visibleChoices" :key="n" type="button" :data-count="n" :disabled="!isAvailable(n)" :aria-pressed="modelValue === n && isAvailable(n)" class="count-option" :class="{ selected: modelValue === n && isAvailable(n) }" @click="emit('update:modelValue',n)">
        <strong>{{ n === 'all' ? labels.all : n }}</strong><small>{{ n === 'all' ? total + ' ' + labels.words : labels.words }}</small>
      </button>
    </div>
    <p v-if="!busy && !failed && total === 0" class="mt-2 text-sm">{{ labels.empty }}</p>
  </section>
</template>
<script setup lang="ts">
import { computed, ref, watch, onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'
import api from '../../../services/api.service'
import type { PracticeMode } from '../interface/practice.interface'
const props = defineProps<{ modelValue: number | 'all'; tabId: string | null; mode: PracticeMode; date?: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: number | 'all']; ready: [value: boolean] }>()
const { locale } = useI18n()
const translations = {
 vi: ['Số lượng từ cần luyện','Đang đếm từ…','Không tải được số lượng','Thử lại','từ đủ điều kiện','Tất cả','từ','Không có từ đủ điều kiện'],
 en: ['Practice quantity','Counting words…','Could not load count','Retry','eligible words','All','words','No eligible words'],
 ko: ['학습 단어 수','단어 계산 중…','단어 수를 불러올 수 없음','다시 시도','학습 가능 단어','전체','단어','학습 가능 단어 없음'],
 zh: ['练习词汇数量','正在统计…','无法加载数量','重试','个可练习词汇','全部','词','没有符合条件的词汇']
}
const labels = computed(() => { const a=translations[locale.value.split('-')[0] as keyof typeof translations] || translations.en; return {title:a[0],loading:a[1],error:a[2],retry:a[3],available:a[4],all:a[5],words:a[6],empty:a[7]} })
const total=ref(0), busy=ref(true), failed=ref(false)
const choices = [5, 10, 20, 30, 50, 'all'] as const
function isAvailable(n: number | 'all') { return total.value > 0 && (n === 'all' || n <= total.value) }
const visibleChoices = computed(() => choices.filter(isAvailable))
let request=0
async function load(){
 const id=++request; busy.value=true;failed.value=false;emit('ready',false)
 try{
  const response=await api.vocabulary.getPracticeCount(props.tabId,props.mode,props.date)
  if(id!==request)return
  total.value=response.data.count
  if(!Number.isSafeInteger(total.value)||total.value<0)throw Error('Invalid count')
  if (!isAvailable(props.modelValue) || !choices.some(n => n === props.modelValue)) emit('update:modelValue','all')
  emit('ready',total.value>0)
 }catch{if(id===request){failed.value=true;emit('ready',false)}}finally{if(id===request)busy.value=false}
}
watch(()=>[props.tabId,props.mode,props.date],load,{immediate:true,flush:'sync'})
onBeforeUnmount(()=>{request++})
</script>
<style scoped>
.count-picker{border-color:color-mix(in srgb,var(--practice-one,#888) 20%,transparent);background:color-mix(in srgb,var(--practice-two,#888) 5%,transparent)}
.count-option{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:56px;gap:2px;border:1px solid color-mix(in srgb,var(--practice-one,#888) 25%,transparent);border-radius:12px;background:color-mix(in srgb,var(--practice-three,#888) 5%,transparent);transition:background .15s,border-color .15s}
.count-option strong{font-size:1rem}.count-option small{font-size:.7rem;opacity:.8}
.count-option.selected{border-color:var(--practice-one,currentColor);background:linear-gradient(135deg,color-mix(in srgb,var(--practice-one,#888) 20%,transparent),color-mix(in srgb,var(--practice-two,#888) 16%,transparent));box-shadow:inset 0 0 0 1px var(--practice-one,currentColor)}
.count-option:disabled{opacity:.45;cursor:not-allowed;box-shadow:none}
.count-option:focus-visible{outline:2px solid currentColor;outline-offset:2px}
</style>
