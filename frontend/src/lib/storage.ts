import { useSyncExternalStore } from 'react'

// Also notify this window: the browser fires "storage" only in other windows.
export function localValue(key: string) {
  let memory = ''
  function get() {
    try { return localStorage.getItem(key) ?? memory }
    catch { return memory }
  }
  function set(value: string) {
    memory = value
    try { localStorage.setItem(key, value) } catch { /* Private windows can block storage. */ }
    window.dispatchEvent(new Event(key))
  }
  function subscribe(update: () => void) {
    const sync = (event: StorageEvent) => {
      if (event.key === key || event.key === null) {
        memory = ''
        update()
      }
    }
    window.addEventListener('storage', sync)
    window.addEventListener(key, update)
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener(key, update)
    }
  }
  return { get, set, useValue: () => useSyncExternalStore(subscribe, get) }
}

// A random cache namespace only. The server's session cookie is the authority.
export const sessionKey = localValue('mealroute.session')
const saved = localValue('mealroute.saved')

export function useFavorites() {
  const ids = new Set(saved.useValue().split(',').map(Number).filter(id => Number.isSafeInteger(id) && id > 0))
  function toggle(id: number) {
    const next = new Set(ids)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    saved.set(Array.from(next).join(','))
  }
  return { ids, toggle }
}
