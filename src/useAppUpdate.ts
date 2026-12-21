import { useEffect, useState } from 'react'

export function useAppUpdate(canReload: boolean) {
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return

    const workers = navigator.serviceWorker
    let current = workers.controller
    let registration: ServiceWorkerRegistration | undefined
    let checking = false

    function changed() {
      // The first installation also claims the page. Only reload on replacement.
      if (current && workers.controller && current !== workers.controller) setPending(true)
      current = workers.controller
    }

    async function check() {
      if (checking || document.hidden || !navigator.onLine) return
      checking = true
      try {
        if (!registration) {
          const base = import.meta.env.BASE_URL
          registration = await workers.register(base + 'sw.js', { scope: base, updateViaCache: 'none' })
        } else if (!registration.installing) {
          await registration.update()
        }
      } catch {
        // Keep the offline version usable and retry on the next check.
      } finally {
        checking = false
      }
    }

    workers.addEventListener('controllerchange', changed)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('online', check)
    const timer = window.setInterval(check, 60_000)
    void check()
    return () => {
      workers.removeEventListener('controllerchange', changed)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('online', check)
      window.clearInterval(timer)
    }
  }, [])

  useEffect(() => {
    if (pending && canReload) window.location.reload()
  }, [pending, canReload])
}
