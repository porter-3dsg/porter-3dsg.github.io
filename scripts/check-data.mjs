import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'

const read = name => readFileSync(new URL('../' + name, import.meta.url))
const { objects } = JSON.parse(read('src/data/room.json'))
const { tasks, budget, sourcePolicy } = JSON.parse(read('src/data/tasks.json'))
const cloud = gunzipSync(read('public/scene/room.bin'))
const ids = new Map(objects.map(o => [o.id, o.payloadBytes]))
assert.equal(ids.size, 45)
assert.equal(cloud.length % 10, 0)
let cursor = 0
for (const [index, obj] of objects.entries()) {
  assert.equal(obj.pointOffset, cursor)
  assert.ok(obj.pointCount > 0 && obj.payloadBytes > 0)
  for (let i = 0; i < obj.pointCount; i++, cursor++) assert.equal(cloud[10 * cursor + 9], index)
}
assert.ok(cursor < cloud.length / 10)
for (; cursor < cloud.length / 10; cursor++) assert.equal(cloud[10 * cursor + 9], 255)
assert.deepEqual(tasks.map(t => t.id), ['reading', 'gallery', 'departure'])
assert.equal(sourcePolicy, 'porter_treib_log_survival')
assert.equal(budget, Math.floor(objects.reduce((sum, o) => sum + o.payloadBytes, 0) * 0.35))
for (const { targetLocalIds: target, targetBytes } of tasks) {
  assert.equal(new Set(target).size, target.length)
  assert.ok(target.every(id => ids.has(id)))
  assert.equal(target.reduce((sum, id) => sum + ids.get(id), 0), targetBytes)
  assert.ok(targetBytes <= budget)
}
const [reading, gallery] = tasks.map(t => t.targetLocalIds)
assert.deepEqual(reading.filter(id => gallery.includes(id)), [15, 38])
assert.ok(gallery.includes(4) && !gallery.includes(16) && !gallery.includes(52))
const rows = JSON.parse(read('src/data/compression.json'))
assert.equal(rows[0].tick, 0)
assert.ok(rows.at(-1).tick <= 5000)
for (const [i, { tick, recall }] of rows.entries()) {
  assert.ok(Number.isInteger(tick) && (!i || tick > rows[i - 1].tick))
  assert.equal(recall.length, 5)
  // Relative recall can exceed Keep-All if a distractor leaves the candidate set.
  assert.ok(recall.every(n => Number.isFinite(n) && n >= 0))
}
const at = percent => rows.filter(r => r.tick <= Math.round(percent * 50)).at(-1).recall
assert.deepEqual(at(0), [100,100,100,100,100])
assert.equal(at(40)[1], 104.92)
assert.deepEqual(at(50), [100,90.16,86.89,86.89,62.95])
assert.deepEqual(at(60), [100,86.89,86.89,86.89,55.41])
assert.deepEqual(at(75), [100,78.69,55.74,45.9,42.95])
assert.deepEqual(at(85), [100,36.07,32.79,36.07,18.69])
assert.equal(at(91)[0], 100)
assert.equal(at(91.88)[0], 100)
assert.equal(at(91.90)[0], 95.08)
assert.deepEqual(at(95), [85.25,24.59,19.67,14.75,4.26])
assert.deepEqual(at(100), [0,0,0,0,0])
console.log('OK:', cursor, 'points,', objects.length, 'objects,', tasks.length, 'tasks, 5001 compression targets')
