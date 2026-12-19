import { afterEach, expect, it, vi } from 'vitest'
import { sessionWallpaper } from './wallpaper'

afterEach(() => {
  vi.restoreAllMocks()
  sessionStorage.clear()
})

it('keeps one selection across reloads and redraws for a fresh tab session', () => {
  const random = vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValue(0.99)
  const first = sessionWallpaper()
  expect(sessionWallpaper()).toBe(first)
  expect(random).toHaveBeenCalledTimes(1)
  sessionStorage.clear()
  expect(sessionWallpaper()).not.toBe(first)
})

it('repairs unknown selections and tolerates unavailable storage', () => {
  sessionStorage.setItem('terramind.wallpaper', 'removed')
  expect(sessionWallpaper()).toBeTruthy()
  expect(sessionStorage.getItem('terramind.wallpaper')).not.toBe('removed')
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error() })
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error() })
  expect(sessionWallpaper()).toBeTruthy()
})
