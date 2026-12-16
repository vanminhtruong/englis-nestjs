import { profileService } from '../../service/profile.service'
import { computed, inject, ref, type Ref } from 'vue'
import { seasonalCalendarKey } from '../../../../composables/useSeasonalCalendar'
import type { UserProfile } from '../../interface/profile.interface'
import { useToast } from '../../../../composables/useToast'
import { useAuthStore } from '../../../../stores/auth.store'
import { useI18n } from 'vue-i18n'
import { describeMergeExtras } from '../../../../components/data-share/dataShare.service'

export function useProfileHandle(
  profile: Ref<UserProfile | null>,
  form: { fullName: string; email: string; avatar: string; theme: string },
  setProfile: (data: UserProfile) => void,
  setLoading: (value: boolean) => void,
  setSaving: (value: boolean) => void,
) {
  const { showSuccess, showError } = useToast()
  const authStore = useAuthStore()
  const { t } = useI18n()
  const savingSeasonalThemes = ref(false)
  const savingNormalPattern = ref(false)
  const calendar = inject(seasonalCalendarKey)
  const normalPatternLocked = computed(() =>
    authStore.user?.seasonalThemesEnabled === true || profile.value?.seasonalThemesEnabled === true ||
    Boolean(calendar?.previewEvent.value),
  )

  const loadProfile = async () => {
    setLoading(true)
    const result = await profileService.loadProfile()
    if (result.success && result.data) {
      setProfile(result.data)
      authStore.updateUser(result.data)
    } else if (!result.success && result.error) {
      showError(result.error)
    }
    setLoading(false)
  }

  const handleSave = async () => {
    setSaving(true)
    const payload: Partial<UserProfile> = {
      fullName: form.fullName,
      avatar: form.avatar || undefined,
      theme: form.theme,
    }

    const result = await profileService.updateProfile(payload)
    let success = false

    if (result.success && result.data) {
      setProfile(result.data)
      authStore.updateUser(result.data)
      showSuccess(t('profile.messages.updateSuccess'))
      success = true
    } else if (!result.success && result.error) {
      showError(result.error || t('profile.messages.updateError'))
    }

    setSaving(false)
    return success
  }

  const handleSeasonalThemes = async (enabled: boolean) => {
    if (!profile.value || savingSeasonalThemes.value || savingNormalPattern.value) return
    savingSeasonalThemes.value = true
    try {
      const result = await profileService.updateProfile({ seasonalThemesEnabled: enabled })
      if (!result.success || result.data?.seasonalThemesEnabled !== enabled) {
        showError(t('seasonalThemes.saveError'))
        return
      }

      setProfile(result.data)
      authStore.updateUser(result.data)
      showSuccess(t('seasonalThemes.saved'))
    } finally {
      savingSeasonalThemes.value = false
    }
  }

  const handleNormalPattern = async (enabled: boolean) => {
    if (!profile.value || normalPatternLocked.value || savingNormalPattern.value || savingSeasonalThemes.value) return
    const userId = profile.value.id
    savingNormalPattern.value = true
    try {
      const result = await profileService.updateProfile({ normalPatternEnabled: enabled })
      // A late response must not overwrite a different signed-in account.
      if (authStore.user?.id !== userId || profile.value?.id !== userId) return
      if (!result.success || result.data?.id !== userId || result.data.normalPatternEnabled !== enabled) {
        showError(t('profile.normalPattern.saveError'))
        return
      }
      // Merge only this preference so unrelated profile/form edits are retained.
      profile.value = { ...profile.value, normalPatternEnabled: enabled }
      authStore.updateUser({ normalPatternEnabled: enabled })
      showSuccess(t('profile.normalPattern.saved'))
    } catch {
      if (authStore.user?.id === userId) showError(t('profile.normalPattern.saveError'))
    } finally {
      savingNormalPattern.value = false
    }
  }

  const handleProfileUpdatedFromWS = (updated: UserProfile) => {
    setProfile(updated)
    authStore.updateUser(updated)
  }

  const handleExport = async () => {
    const result = await profileService.exportData()
    if (result.success) {
      showSuccess(t('profile.messages.exportSuccess') || 'Data exported successfully')
    } else {
      showError(result.error || t('profile.messages.exportError') || 'Failed to export data')
    }
  }

  const handleImport = async (file: File) => {
    setLoading(true)
    const result = await profileService.importData(file)
    if (result.success) {
      if (result.noChanges) {
        showError(t('profile.messages.importNoChanges') || 'This data already exists')
      } else {
        const stats = result.stats
        if (stats) {
          const extras = describeMergeExtras(stats, t as any)
          const statsMessage = t(extras ? 'dataShare.import.statsMore' : 'dataShare.import.stats', {
            new: stats.newVocabularies,
            updated: stats.updatedVocabularies ?? 0,
            skipped: stats.skippedVocabularies,
            extras,
          })
          showSuccess(`${t('profile.messages.importSuccess')}. ${statsMessage}`, 8000)
        } else {
          showSuccess(t('profile.messages.importSuccess') || 'Data imported successfully')
        }
        await loadProfile()
      }
    } else {
      showError(result.error || t('profile.messages.importError') || 'Failed to import data')
    }
    setLoading(false)
  }

  return {
    loadProfile,
    handleSave,
    handleProfileUpdatedFromWS,
    handleExport,
    handleImport,
    savingSeasonalThemes,
    handleSeasonalThemes,
    savingNormalPattern,
    normalPatternLocked,
    handleNormalPattern,
  }
}
