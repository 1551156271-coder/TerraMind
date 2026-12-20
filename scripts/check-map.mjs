import console from 'node:console'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import world from '@svg-maps/world'
import svgpath from 'svgpath'

const data = name => JSON.parse(readFileSync('src/data/' + name + '.json', 'utf8'))
const cards = data('country-source')
const points = data('map-points')

// Ray crossing over all rings also checks holes in the mainland polygon.
function contains(path, [x, y]) {
  let inside = false
  let first, last
  svgpath(path).abs().iterate(([command, a, b]) => {
    if (command === 'M') {
      first = last = [a, b]
      return
    }
    assert.ok(command === 'L' || command === 'Z')
    const next = command === 'Z' ? first : [a, b]
    const [u, v] = last
    const [w, z] = next
    if ((v > y) !== (z > y) && x < u + (w-u) * (y-v) / (z-v)) inside = !inside
    last = next
  })
  return inside
}

const shapes = new Map(world.locations.map(shape => [shape.id.toUpperCase(), shape.path]))
const failed = []
for (const {code} of cards) {
  const point = points[code]
  const shape = shapes.get(code)
  if (!shape || !point || !point.every(Number.isFinite) || !contains(shape, point)) failed.push(code)
  const png = readFileSync('public/flags/' + code.toLowerCase() + '.png')
  assert.equal(png.subarray(0,8).toString('hex'), '89504e470d0a1a0a', code)
}
assert.deepEqual(failed, [], 'Missing or misplaced map markers')
console.log(cards.length + ' country shapes, marker positions and PNG headers checked')
