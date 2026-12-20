import world from '@svg-maps/world'

const originalShapes: { id: string; path: string }[] = world.locations

export const chinaRegions: Record<string, string> = {
  tw: '中国台湾',
  hk: '中国香港',
  mo: '中国澳门',
}

export const mapViewBox = world.viewBox
export const shapes = originalShapes.map(({ id, path }) => ({
  id,
  path,
  code: chinaRegions[id] ? 'CN' : id.toUpperCase(),
}))
