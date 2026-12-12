<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import { useFormValidationToast } from './composables/useFormValidationToast'

useFormValidationToast()

const DefaultLayout = defineAsyncComponent(() => import('./layouts/DefaultLayout.vue'))
</script>

<template>
  <DefaultLayout />
</template>


