// Optional author-side export. The site itself uses only the files in public/ and src/data/.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

const root = fileURLToPath(new URL('..', import.meta.url))
const scene = resolve(root, process.argv[2] || '../Porter_Viz_Paper/web/public/generated/room0')
const results = resolve(root, process.argv[3] || '../Porter_CG/results')
const data = resolve(root, 'src/data')
const assets = resolve(root, 'public/scene')
mkdirSync(data, { recursive: true })
mkdirSync(assets, { recursive: true })
const json = (name, value) => writeFileSync(resolve(data, name + '.json'), JSON.stringify(value, null, 2) + '\n')
const manifest = JSON.parse(readFileSync(resolve(scene, 'manifest.json')))
const objects = manifest.objects.map(({ id, caption, payloadBytes, pointOffset, pointCount }) =>
  ({ id, caption, payloadBytes, pointOffset, pointCount }))
const tasks = manifest.tasks.map(({ id, title, description, requirements, targetLocalIds }) =>
  ({ id, title, description, requirements: requirements.map(r => r.text), targetLocalIds }))
json('room', { objects, tasks, budget: manifest.scheduling.budgetBytes, sourcePolicy: manifest.tasks[0].schedule.policy })

// Preserve the original object offsets; separate the architectural shell for cutaway rendering.
// Each point is 3 signed millimetre coordinates followed by R, G, B and an object index.
const blocks = []
for (const layer of ['object', 'background']) {
  const file = name => readFileSync(resolve(scene, manifest.assets[layer + name]))
  const bytes = file('Positions')
  const xyz = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4)
  const rgb = file('Colors')
  if (xyz.length !== rgb.length || xyz.length % 3) throw new Error('Invalid geometry: ' + layer)
  const buffer = Buffer.alloc(xyz.length / 3 * 10)
  let cursor = 0
  let index = 0
  for (let i = 0; i < xyz.length; i += 3) {
    if (layer === 'background' && xyz[i + 2] > 1.175) continue // ceiling
    if (layer === 'object') {
      while (i / 3 >= objects[index].pointOffset + objects[index].pointCount) index++
    }
    for (let k = 0; k < 3; k++) {
      buffer.writeInt16LE(Math.round(xyz[i + k] * 1000), cursor + k * 2)
      buffer[cursor + 6 + k] = rgb[i + k]
    }
    buffer[cursor + 9] = layer === 'background' ? 255 : index
    cursor += 10
  }
  blocks.push(buffer.subarray(0, cursor))
}
const packed = Buffer.concat(blocks)
writeFileSync(resolve(assets, 'room.bin'), gzipSync(packed, { level: 9 }))
console.log('Room points:', packed.length / 10)

const input = resolve(results, 'jitoma_tier3_residency/aggregate_oracle_dense_v2/aggregate_payload_byte_curves.csv')
const [header, ...rows] = readFileSync(input, 'utf8').trim().split(/\r?\n/).map(row => row.split(','))
const policies = ['porter_dynamic', 'dense_requirement_clip_per_byte', 'clip_per_byte', 'largest_first', 'random']
const checkpoints = [50, 60, 75, 85, 91, 95].map(offload => {
  const row = rows.find(r => Number(r[header.indexOf('payload_bytes_offloaded_percent')]) === offload)
  const recall = policies.map(name => Number(Number(row[header.indexOf(name + '_retention_percent')]).toFixed(2)))
  return { offload, recall }
})
json('compression', checkpoints)
