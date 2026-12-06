import { onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useToast } from './useToast'

type ValidatableField = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

// Keep native constraints and submission blocking; replace only the native UI.
// Capture invalid events on document because many app dialogs use Teleport.
export function useFormValidationToast() {
  const { t } = useI18n()
  const { showError } = useToast()
  let pending: ReturnType<typeof setTimeout> | undefined

  function fieldLabel(field: ValidatableField) {
    const label = field.labels?.[0]
    return (field.getAttribute('aria-label') || label?.querySelector('span')?.textContent || label?.textContent || '').trim().replace(/\s+/g, ' ').replace(/\s*\*$/, '')
  }

  function onInvalid(event: Event) {
    const field = event.target
    if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement) || !field.form) return
    event.preventDefault()
    // One toast per validation pass, even when several fields are invalid.
    if (pending !== undefined) return
    pending = setTimeout(() => { pending = undefined }, 0)
    const v = field.validity
    const input = field instanceof HTMLInputElement ? field : undefined
    let key = 'invalid'
    if (v.valueMissing) key = 'required'
    else if (v.typeMismatch) key = input?.type === 'email' ? 'email' : input?.type === 'url' ? 'url' : 'format'
    else if (v.tooShort) key = 'tooShort'
    else if (v.tooLong) key = 'tooLong'
    else if (v.rangeUnderflow) key = 'min'
    else if (v.rangeOverflow) key = 'max'
    else if (v.stepMismatch) key = 'step'
    else if (v.badInput) key = 'number'
    else if (v.patternMismatch) key = 'format'
    const message = t('validationToast.' + key)
    const label = fieldLabel(field)
    showError(label ? t('validationToast.field', { field: label, message }) : message)
    field.focus()
  }

  onMounted(() => document.addEventListener('invalid', onInvalid, true))
  onUnmounted(() => {
    document.removeEventListener('invalid', onInvalid, true)
    if (pending !== undefined) clearTimeout(pending)
  })
}
