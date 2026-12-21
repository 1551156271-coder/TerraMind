import { useState } from 'react'

const key = 'terramind-favorites'

function readFavorites() {
  const data: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
  if (!Array.isArray(data)) throw new Error('Invalid favorites')
  return new Set(data.filter((id): id is string => typeof id === 'string'))
}

export function useFavorites() {
  const [ids, setIds] = useState(() => {
    try { return readFavorites() } catch { return new Set<string>() }
  })
  function toggle(id: string) {
    try {
      const next = readFavorites()
      if (next.has(id)) next.delete(id)
      else next.add(id)
      localStorage.setItem(key, JSON.stringify([...next]))
      setIds(next)
    } catch { window.alert('收藏保存失败，请检查浏览器存储权限。') }
  }
  return { ids, toggle }
}
