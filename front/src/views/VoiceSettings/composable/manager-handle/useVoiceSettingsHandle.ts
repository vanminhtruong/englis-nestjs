import { useI18n } from 'vue-i18n'
import { useToast } from '../../../../composables/useToast'
import type { VoiceViewModel } from '../../interface/voice-settings.interface'
import { voiceSettingsService } from '../../service/voice-settings.service'
import { speakPreferred } from '../../../../composables/usePreferredVoice'
import { useAuthStore } from '../../../../stores/auth.store'

let saveQueue: Promise<void> = Promise.resolve()
let saveVersion = 0

export function useVoiceSettingsHandle() {
  const { t } = useI18n()
  const { showSuccess, showError } = useToast()
  const auth = useAuthStore()

  function handlePreviewVoice(voice: VoiceViewModel, onDone?: () => void) {
    void speakPreferred(voice.previewText || 'Take a moment to listen. The morning train is just around the corner.', { voiceKey: voice.key, lang: voice.languageCode, rate: 1, onDone })
  }

  function handleSavePreferredVoice(voiceKey: string) {
    const version = ++saveVersion
    const token = auth.token
    const task = saveQueue.then(async () => {
      if (version !== saveVersion || auth.token !== token) return false
      try {
        await voiceSettingsService.savePreferredVoice(voiceKey)
        if (auth.token !== token) return false
        auth.updateUser({ preferredVoiceKey: voiceKey })
        if (version === saveVersion) showSuccess(t('voiceSettings.saveSuccess'))
        return true
      } catch {
        if (version === saveVersion && auth.token === token) showError(t('voiceSettings.saveError'))
        return false
      }
    })
    saveQueue = task.then(() => undefined)
    return task
  }

  return { handlePreviewVoice, handleSavePreferredVoice }
}
