<template>
  <div class="relative w-full sm:w-auto sm:flex-1 max-w-md">
    <HudSearchShell>
      <input :value="modelValue" @input="handleInput" type="text" :placeholder="placeholder" :aria-label="placeholder" class="hud-search-input" />
    </HudSearchShell>
  </div>
</template>

<script setup lang="ts">
import HudSearchShell from '../../../components/common/HudSearchShell.vue'
defineProps<{
  modelValue: string
  placeholder: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

function handleInput(event: Event) {
  const target = event.target as HTMLInputElement
  emit('update:modelValue', target.value)
}
</script>
