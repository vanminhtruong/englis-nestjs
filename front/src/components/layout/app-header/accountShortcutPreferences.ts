import { effectScope, shallowReactive, watch } from 'vue'
import type { useAuthStore } from '@/stores/auth.store'
import apiService from '@/services/api.service'
import { normalizePins, serializePins, type PinSlots } from './accountShortcuts'

type AuthStore = ReturnType<typeof useAuthStore>
type Pending = { pins: PinSlots; token: string; onError: () => void }

// Shared by both header menus and survives closing/reopening the dropdown.
export const pendingAccountPins = shallowReactive(new Map<string, Pending>())
const running = new Set<string>()

export function saveAccountPins(auth: AuthStore, pins: PinSlots, onError: () => void) {
  const id = auth.user?.id
  const token = auth.token
  if (!id || !token) return
  pendingAccountPins.set(id, { pins: normalizePins(pins), token, onError })
  if (running.has(id)) return
  running.add(id)
  void drain(auth, id)
}

async function drain(auth: AuthStore, id: string) {
  try {
    while (pendingAccountPins.has(id)) {
      const desired = pendingAccountPins.get(id)!
      const isCurrent = () => auth.user?.id === id && auth.token === desired.token
      if (!isCurrent()) {
        pendingAccountPins.delete(id)
        break
      }

      const controller = new AbortController()
      const scope = effectScope(true)
      scope.run(() => watch(() => [auth.user?.id, auth.token], () => {
        if (!isCurrent()) controller.abort()
      }, { flush: 'sync' }))
      try {
        const payload = serializePins(desired.pins)
        const { data } = await apiService.auth.updateAccountMenuPins(payload, controller.signal)
        if (!isCurrent()) continue
        if (data.id !== id || !Array.isArray(data.accountMenuPins) ||
          JSON.stringify(data.accountMenuPins) !== JSON.stringify(payload)) {
          throw new Error('Account shortcut preference was not saved')
        }
        // Merge only pins; keep other concurrent profile changes intact.
        auth.updateUser({ accountMenuPins: data.accountMenuPins })
      } catch {
        // A newer click is already queued; only report failure of the latest intent.
        if (isCurrent() && pendingAccountPins.get(id) === desired) desired.onError()
      } finally {
        scope.stop()
        if (pendingAccountPins.get(id) === desired) pendingAccountPins.delete(id)
      }
    }
  } finally {
    running.delete(id)
  }
}
