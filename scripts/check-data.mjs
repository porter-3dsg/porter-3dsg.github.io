import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'

const read = name => readFileSync(new URL('../' + name, import.meta.url))
const { objects, tasks, budget } = JSON.parse(read('src/data/room.json'))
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
assert.deepEqual(tasks.map(t => t.id), ['reading', 'hosting', 'departure'])
for (const { targetLocalIds: target } of tasks) {
  assert.equal(new Set(target).size, target.length)
  assert.ok(target.every(id => ids.has(id)))
  assert.ok(target.reduce((sum, id) => sum + ids.get(id), 0) <= budget)
}
const rows = JSON.parse(read('src/data/compression.json'))
assert.deepEqual(rows.map(row => row.offload), [50,60,75,85,91,95])
for (const { recall } of rows) {
  assert.equal(recall.length, 5)
  assert.ok(recall.every(n => Number.isFinite(n) && n >= 0 && n <= 100))
}
assert.deepEqual(rows.at(-1).recall, [85.25,24.59,19.67,14.75,4.26])
assert.equal(rows.at(-2).recall[0], 100)
console.log('OK:', cursor, 'points,', objects.length, 'objects,', tasks.length, 'tasks,', rows.length, 'checkpoints')
