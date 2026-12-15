import { onMounted, onUnmounted } from 'vue'
import { profileService } from '../../service/profile.service'
import { useReplicaRefresh } from '../../../../composables/useReplicaRefresh'
import type { UserProfile } from '../../interface/profile.interface'

export function useProfileMount(
  loadProfile: () => Promise<void>,
  handleProfileUpdatedFromWS: (profile: UserProfile) => void,
) {
  // Only refresh the profile from the API; no peer-provided content is trusted.
  useReplicaRefresh(async () => {
    const result = await profileService.loadProfile()
    if (result.success && result.data) handleProfileUpdatedFromWS(result.data)
  })
  onMounted(async () => {
    await loadProfile()
    profileService.setupWebSocketListeners(handleProfileUpdatedFromWS)
  })

  onUnmounted(() => {
    profileService.cleanupWebSocketListeners()
  })
}
