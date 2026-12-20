import world from '@svg-maps/world'
import { expect, it } from 'vitest'
import { mapViewBox, shapes } from './map-shapes'

const originalShapes: { id: string; path: string }[] = world.locations

it('keeps all non-China shapes and the reference projection unchanged', () => {
  const ids = new Set(['cn', 'hk', 'mo', 'tw'])
  expect(mapViewBox).toBe(world.viewBox)
  expect(new Set(shapes.filter(s => s.code === 'CN').map(s => s.id))).toEqual(ids)
  expect(shapes.filter(s => !ids.has(s.id))).toEqual(
    originalShapes.filter(s => !ids.has(s.id)).map(({id,path}) => ({ id, path, code: id.toUpperCase() })),
  )
})
