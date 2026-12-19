import { writeFileSync } from 'node:fs'
import world from '@svg-maps/world'
import svgpath from 'svgpath'
import polylabel from 'polylabel'

// Find a point inside the largest landmass, in the exact projection of the quiz map.
const points = {}
for (const {id, path} of world.locations) {
  const rings = []
  svgpath(path).abs().iterate(([cmd, x, y]) => {
    if (cmd === 'M') rings.push([])
    if (cmd === 'M' || cmd === 'L') rings.at(-1).push([x, y])
    else if (cmd !== 'Z') throw Error('Unsupported path command ' + cmd)
  })
  function area(ring) {
    return Math.abs(ring.reduce((sum, [x,y], i) => {
      const [a,b] = ring[(i+1) % ring.length]
      return sum + x*b - y*a
    }, 0))
  }
  const largest = rings.sort((a,b) => area(b) - area(a))[0]
  const [x,y] = polylabel([largest], 0.01)
  points[id.toUpperCase()] = [+x.toFixed(4), +y.toFixed(4)]
}
writeFileSync('src/data/map-points.json', JSON.stringify(points).replaceAll('],"', '],\n"') + '\n')
