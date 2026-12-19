import { readFileSync, writeFileSync } from 'node:fs'
import { Resvg } from '@resvg/resvg-js'

const countries = JSON.parse(readFileSync('src/data/country-source.json', 'utf8'))
// Compare both the overall palette and where colours occur on the flag.
const palette = ['ffffff','161616','d02030','f78916','ffcd10','15864b','103782','52bdee','792b54']
  .map(hex => hex.match(/../g).map(pair => parseInt(pair, 16)))
function signature(code) {
  const png = readFileSync('public/flags/' + code.toLowerCase() + '.png')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="96" height="64"><image width="96" height="64" preserveAspectRatio="none" xlink:href="data:image/png;base64,${png.toString('base64')}"/></svg>`
  const image = new Resvg(svg, { fitTo: { mode: 'width', value: 96 } }).render()
  const { pixels, width, height } = image
  const bins = Array(37 * palette.length).fill(0)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const offset = (y * width + x) * 4
      if (pixels[offset + 3] < 128) continue
      const distances = palette.map(rgb => rgb.reduce((d, c, i) => d + (pixels[offset+i] - c) ** 2, 0))
      const color = distances.indexOf(Math.min(...distances))
      const cell = 1 + Math.floor(x * 6 / width) + 6 * Math.floor(y * 6 / height)
      bins[color] += 1 / (width * height)
      bins[cell * palette.length + color] += 1.5 / (width * height)
    }
  }
  return bins
}
const vectors = countries.map(({code}) => ({code, bins: signature(code)}))
const nearest = Object.fromEntries(vectors.map(({code, bins}) => {
  const ranked = vectors.filter(other => other.code !== code)
    .map(other => ({code: other.code, distance: bins.reduce((sum, n, i) => sum + Math.abs(n - other.bins[i]), 0)}))
    .sort((a,b) => a.distance - b.distance)
  return [code, ranked.slice(0, 8).map(item => item.code)]
}))
writeFileSync('src/data/flag-neighbors.json', JSON.stringify(nearest).replaceAll('],"', '],\n"') + '\n')
