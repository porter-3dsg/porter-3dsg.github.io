import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { icon } from './icons'
import { objectCaption, text } from './language'
import room from './data/room.json'
import type { Action } from './demo'

export interface RoomView {
  transition(roles: Action[]): void
  seek(progress: number): void
  select(index: number): void
  reset(): void
}

// Same frozen map and vertical Push/Pull metaphor as Porter_Viz_Paper.
// Use a single cutaway view and draw only when the camera or timeline changes.
const objects = room.objects
const actions = { remote: 0, keep: 1, push: 2, pull: 3 }
const callouts = {
  push: [45, 4, 5],
  pull: [4, 5, 45],
  keep: [38],
}
const names: Record<number, [string, string]> = {
  4: ['Wall art', '墙上画作'], 5: ['Door', '门'], 38: ['Coffee table', '茶几'], 45: ['Armchair', '扶手椅'],
}
const vertexShader = `
  attribute vec3 rgb;
  uniform float role, lift, mixValue, pointSize, focus, fade;
  varying vec4 paint;
  varying vec3 worldPos;
  void main() {
    vec3 p = position;
    p.z += lift;
    worldPos = p;
    vec3 color = clamp((rgb - 0.5) * 1.08 + 0.48, 0.0, 1.0);
    float a = 1.0;
    if (role < -0.5) {
      color = mix(color, vec3(0.87,0.91,0.90), p.z < -1.435 ? 0.38 : 0.22);
      a = 0.93;
    } else if (role < 0.5) {
      color = mix(color, vec3(0.87,0.91,0.90), 0.53);
      a = 0.72;
    } else {
      vec3 tint = role < 1.5 ? vec3(0.0,0.59,0.46) :
                  role < 2.5 ? vec3(1.0,0.43,0.09) : vec3(0.09,0.48,0.98);
      vec3 lit = tint * (0.3 + 0.86 * dot(rgb, vec3(0.299,0.587,0.114)));
      color = mix(color, lit, mixValue);
    }
    if (focus > 0.5) color = mix(color, vec3(0.0,0.85,0.72),0.48);
    paint = vec4(color, a * fade);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = pointSize;
  }
`
const fragmentShader = `
  varying vec4 paint;
  varying vec3 worldPos;
  uniform vec3 viewDir;
  uniform float role;
  void main() {
    float r = length(gl_PointCoord-vec2(0.5));
    if (r > 0.5) discard;
    // Peel away only the near walls, not the objects being scheduled.
    if (worldPos.z > -1.38) {
      if ((worldPos.y > 3.29 && viewDir.y > 0.04) ||
          (worldPos.y < -1.07 && viewDir.y < -0.04) ||
          (worldPos.x < -0.77 && viewDir.x < -0.04) ||
          (worldPos.x > 6.75 && viewDir.x > 0.04)) {
        if (role < 0.5) discard;
        if (worldPos.y > 3.29 && viewDir.y > 0.04) discard;
      }
    }
    gl_FragColor = vec4(paint.rgb,paint.a * (1.0 - smoothstep(0.35,0.5,r)));
  }
`

async function loadCloud() {
  const response = await fetch(import.meta.env.BASE_URL + 'scene/room.bin')
  if (!response.ok || !response.body) throw Error('Scene unavailable')
  const unpacked = response.body.pipeThrough(new DecompressionStream('gzip'))
  const data = new DataView(await new Response(unpacked).arrayBuffer())
  const count = data.byteLength / 10
  if (!Number.isInteger(count) || count < objects.reduce((n, o) => n + o.pointCount, 0)) throw Error('Incomplete scene')
  const position = new Float32Array(3 * count), color = new Uint8Array(3 * count)
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 3; k++) {
      position[i * 3 + k] = data.getInt16(i * 10 + k * 2, true) / 1000
      color[i * 3 + k] = data.getUint8(i * 10 + 6 + k)
    }
  }
  return { count, position, color }
}

export async function createRoom(canvas: HTMLCanvasElement, onSelect: (index: number) => void): Promise<RoomView> {
  if (!canvas.getContext('webgl2', { alpha:true, antialias:true })) throw Error('WebGL 2 unavailable')
  const { count, position, color } = await loadCloud()
  const renderer = new T.WebGLRenderer({ canvas, alpha:true, antialias:true })
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-5, 5, 3, -3, 0.1, 70)
  camera.up.set(0, 0, 1)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minPolarAngle = 0.08
  controls.maxPolarAngle = Math.PI * 0.49
  controls.rotateSpeed = 0.7
  controls.minZoom = 0.65
  controls.maxZoom = 3.6
  // Wheel scrolling still navigates the paper. Pinch, keyboard, or fullscreen to zoom.
  canvas.addEventListener('wheel', event => {
    controls.enableZoom = !!document.fullscreenElement || !!canvas.closest('.enlarged') || event.ctrlKey
  }, { capture:true, passive:true })
  canvas.addEventListener('pointerdown', () => { controls.enableZoom = true }, true)

  const viewDir = new T.Vector3()
  const pointClouds = [...objects, {pointOffset: objects.reduce((n, o) => n + o.pointCount, 0), pointCount: count}].map((o, index) => {
    const start = o.pointOffset * 3
    const end = start + o.pointCount * 3
    const buffer = new T.BufferGeometry()
    buffer.setAttribute('position', new T.BufferAttribute(position.subarray(start, end), 3))
    buffer.setAttribute('rgb', new T.BufferAttribute(color.subarray(start, end), 3, true))
    buffer.computeBoundingBox()
    buffer.computeBoundingSphere()
    const shell = index === objects.length
    const material = new T.ShaderMaterial({
      vertexShader, fragmentShader, transparent:true, depthWrite:true,
      uniforms: {
        role:{ value:shell ? -1 : 0 }, viewDir:{ value:viewDir }, lift:{ value:0 },
        focus:{ value:0 }, pointSize:{ value:1 }, mixValue:{ value:0 }, fade:{ value:1 },
      },
    })
    const points = new T.Points(buffer, material)
    points.renderOrder = shell ? 0 : 1
    scene.add(points)
    return points
  })
  const models = pointClouds.slice(0, -1)
  // Keep a muted silhouette at the original position while its payload moves.
  const silhouettes = models.map(m => {
    const material = m.material.clone()
    material.uniforms.viewDir.value = viewDir
    const ghost = new T.Points(m.geometry, material)
    ghost.visible = false
    scene.add(ghost)
    return ghost
  })
  const floor = new T.Mesh(new T.PlaneGeometry(7.73, 4.59), new T.MeshBasicMaterial({color:0x8a8483}))
  floor.position.set(2.99, 1.15, -1.536)
  scene.add(floor)

  let width = 1, height = 1, frustum = 6, focus = -1, pending = 0
  let roles: Action[] = [], progress = 0.52
  const pins = document.getElementById('pins')!
  const tooltip = document.getElementById('tooltip')!
  const badges: { index:number; element:HTMLElement }[] = []
  function placeBadges() {
    const occupied: { x:number; y:number; w:number }[] = []
    for (const { index, element } of badges) {
      const cloud = models[index]
      const box = cloud.geometry.boundingBox!
      const anchor = box.getCenter(new T.Vector3())
      const u = cloud.material.uniforms
      anchor.z += u.lift.value * u.fade.value + Math.min(0.22, (box.max.z - box.min.z) * 0.29)
      anchor.project(camera)
      const x = (1 + anchor.x) * width / 2, y = (1 - anchor.y) * height / 2
      // Avoid overlaps at intermediate widths as labels move with the camera.
      const compact = width < 520
      const w = compact ? 44 : 59
      const gap = compact ? 29 : 38
      const preferred = roles[index] === 'keep' ? (compact ? 11 : 30) : (compact ? 24 : 46)
      // Shorten the leader for high objects such as the picture on the wall.
      let lead = Math.min(y - gap, preferred)
      const blocked = () => occupied.some(b => Math.abs(b.x - x) < w + b.w && Math.abs(b.y - (y - lead)) < gap)
      while (blocked() && y > lead + gap) lead += gap / 2
      element.hidden = focus >= 0 || x < w || x > width - w || y > height - 12
        || lead < 8 || y < lead + gap || blocked()
      if (element.hidden) continue
      element.style.left = x + 'px'
      element.style.top = (y - lead) + 'px'
      element.style.setProperty('--lead', lead + 'px')
      occupied.push({ x, y:y - lead, w })
    }
  }
  function render() {
    pending = 0
    viewDir.copy(camera.position).sub(controls.target).normalize()
    const scale = height * camera.zoom / frustum
    const dpr = renderer.getPixelRatio()
    pointClouds.forEach((cloud, i) => {
      const u = cloud.material.uniforms
      const diameter = i === models.length ? 0.044 : 0.026
      u.pointSize.value = dpr * Math.max(i === models.length ? 1.55 : 1.25, diameter * scale)
      if (silhouettes[i]) silhouettes[i].material.uniforms.pointSize.value = u.pointSize.value
    })
    renderer.render(scene, camera)
    placeBadges()
  }
  function invalidate() {
    if (!pending) pending = requestAnimationFrame(render)
  }
  function resize() {
    width = Math.max(1, canvas.clientWidth)
    height = Math.max(1, canvas.clientHeight)
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(width, height, false)
    const aspect = width / height
    frustum = Math.max(width < 490 ? 7.05 : 7.45, 9.95 / aspect)
    camera.top = frustum / 2
    camera.bottom = -camera.top
    camera.right = frustum * aspect / 2
    camera.left = -camera.right
    camera.updateProjectionMatrix()
    invalidate()
  }
  function reset() {
    camera.zoom = 1
    controls.target.set(3, 1.15, -0.14)
    camera.position.copy(controls.target).add(new T.Vector3(-5.25, 12, 8.4))
    camera.updateProjectionMatrix()
    controls.update()
    invalidate()
  }
  function select(index: number) {
    focus = index
    models.forEach((m, i) => {
      m.material.uniforms.focus.value = i === index ? 1 : 0
      silhouettes[i].material.uniforms.focus.value = i === index ? 1 : 0
    })
    invalidate()
  }
  function seek(t: number) {
    progress = t
    const ease = t * t * (3 - 2 * t)
    models.forEach((m, i) => {
      const u = m.material.uniforms
      const role = roles[i]
      const flying = role === 'push' || role === 'pull'
      const amount = !flying ? 0 : role === 'push' ? ease : 1 - ease
      silhouettes[i].visible = amount > 0.02
      u.role.value = actions[role]
      u.mixValue.value = role === 'keep' ? 0.62 : flying ? 0.28 + 0.56 * Math.sin(t * Math.PI) : 0
      u.lift.value = amount * 0.97
      u.fade.value = 1 - T.MathUtils.smoothstep(amount, 0.8, 1)
      m.visible = u.fade.value > 0.01
    })
    invalidate()
  }
  function transition(next: Action[]) {
    roles = next
    pins.replaceChildren()
    badges.length = 0
    for (const role of ['push', 'pull', 'keep'] as const) {
      const id = callouts[role].find(id => roles[objects.findIndex(o => o.id === id)] === role)
      if (id === undefined) continue
      const element = document.createElement('span')
      element.className = 'pin ' + role
      element.innerHTML = icon(role === 'push' ? 'up' : role === 'pull' ? 'down' : 'keep') + text(...names[id])
      pins.append(element)
      badges.push({ index:objects.findIndex(o => o.id === id), element })
    }
    seek(progress)
  }

  const ray = new T.Raycaster()
  function pick(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect()
    const pointer = new T.Vector2((event.clientX - rect.left) * 2 / width - 1, 1 - (event.clientY - rect.top) * 2 / height)
    ray.setFromCamera(pointer, camera)
    ray.params.Points!.threshold = Math.max(.018, 3 * frustum / (height * camera.zoom))
    // Offset the ray by each cloud's visual displacement, restoring it after every hit test.
    let index = -1, depth = Infinity
    for (const [i, m] of models.entries()) {
      const u = m.material.uniforms
      const lift = m.visible ? u.lift.value : 0
      ray.ray.origin.z -= lift
      const hits = ray.intersectObject(m, false)
      ray.ray.origin.z += lift
      const hit = hits.find(({point:p}) => !(p.z > -1.38 &&
        ((p.y > 3.29 && viewDir.y > 0.04) || (u.role.value < 0.5 && (
          (p.y < -1.07 && viewDir.y < -0.04) || (p.x < -0.77 && viewDir.x < -0.04) ||
          (p.x > 6.75 && viewDir.x > 0.04))))))
      if (hit && hit.distance < depth) { depth = hit.distance; index = i }
    }
    return index
  }
  let down = { x: 0, y: 0 }
  canvas.addEventListener('pointerdown', e => {
    down = { x:e.clientX, y:e.clientY }
    tooltip.hidden = true
  })
  canvas.addEventListener('pointerup', e => {
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 5) onSelect(pick(e))
  })
  canvas.addEventListener('pointerleave', () => { tooltip.hidden = true })
  let lastHover = 0
  canvas.addEventListener('pointermove', e => {
    if (e.buttons || e.pointerType !== 'mouse' || performance.now() - lastHover < 65) return
    lastHover = performance.now()
    const index = pick(e)
    canvas.style.cursor = index < 0 ? 'grab' : 'pointer'
    tooltip.hidden = index < 0
    if (index < 0) return
    tooltip.textContent = objectCaption(objects[index].caption)
    tooltip.style.left = Math.min(width - tooltip.offsetWidth - 6, e.offsetX + 12) + 'px'
    tooltip.style.top = Math.max(0, e.offsetY - 37) + 'px'
  })
  canvas.addEventListener('keydown', e => {
    if (e.key === 'Home') reset()
    else if (e.key === '+' || e.key === '=' || e.key === '-') {
      camera.zoom = T.MathUtils.clamp(camera.zoom * (e.key === '-' ? 0.85 : 1 / 0.85), controls.minZoom, controls.maxZoom)
      camera.updateProjectionMatrix()
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      camera.position.sub(controls.target).applyAxisAngle(camera.up, e.key === 'ArrowLeft' ? 0.1 : -0.1).add(controls.target)
      controls.update()
    } else return
    e.preventDefault()
    invalidate()
  })
  controls.addEventListener('change', invalidate)
  new ResizeObserver(resize).observe(canvas)
  resize()
  reset()
  return { select, reset, transition, seek }
}
