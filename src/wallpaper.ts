import dunes from './assets/landscapes/dunes.webp'
import marsh from './assets/landscapes/marsh.webp'
import terraces from './assets/landscapes/terraces.webp'
import volcano from './assets/landscapes/volcano.webp'

const landscapes = { dunes, marsh, terraces, volcano }
const names = Object.keys(landscapes) as (keyof typeof landscapes)[]
const key = 'terramind.wallpaper'

export function sessionWallpaper() {
  try {
    const saved = sessionStorage.getItem(key)
    const match = names.find(name => name === saved)
    if (match) return landscapes[match]
  } catch {
    // Storage may be disabled. The app still selects once at startup.
  }

  const name = names[Math.floor(Math.random() * names.length)]
  try {
    sessionStorage.setItem(key, name)
  } catch {
    // Keep the selected image even when storage is read-only.
  }
  return landscapes[name]
}
