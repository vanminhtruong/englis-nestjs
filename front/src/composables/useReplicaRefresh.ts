import { onMounted, onUnmounted } from 'vue'
import { websocketService } from '../services/websocket.service'

// Replication invalidations contain no row data. Reload through the existing
// authenticated APIs and coalesce bursts without remounting the page or
// clearing filters, selections, or a user's in-progress form.
export function useReplicaRefresh(refresh: () => void | Promise<unknown>) {
  let active = false
  let running = false
  let again = false
  let timer: ReturnType<typeof setTimeout> | undefined
  const run = async () => {
    timer = undefined
    if (!active || running) return
    running = true
    try { await refresh() } catch { /* retain the current view on network failure */ }
    finally {
      running = false
      if (active && again) { again = false; schedule() }
    }
  }
  const schedule = () => {
    if (!active) return
    if (running) { again = true; return }
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => void run(), 250)
  }
  onMounted(() => { active = true; websocketService.on('replica:changed', schedule) })
  onUnmounted(() => {
    active = false
    if (timer) clearTimeout(timer)
    websocketService.off('replica:changed', schedule)
  })
}
