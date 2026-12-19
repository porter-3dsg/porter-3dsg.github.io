import room from './data/room.json'
import { icon } from './icons'
import type { RoomView } from './scene'

export type Task = typeof room.tasks[number]
export type Action = 'keep' | 'push' | 'pull' | 'remote'
const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const tasks = room.tasks
const totalBytes = room.objects.reduce((sum, o) => sum + o.payloadBytes, 0)
const mib = (bytes: number) => (bytes / 1048576).toFixed(2)
const summaries: Record<string, string> = {
  reading: 'Find a comfortable chair, a book and a reading light.',
  hosting: 'Find a sofa, extra seats and a table for guests.',
  departure: 'Close the blinds, secure the door and check the lights.',
}
const actionText = { keep: 'Keep on robot', push: 'Push to cloud', pull: 'Pull to robot', remote: 'Stay in cloud' }

export function actions(from: Task, to: Task): Action[] {
  return room.objects.map(({ id }) => {
    const before = from.targetLocalIds.includes(id)
    const after = to.targetLocalIds.includes(id)
    return before ? (after ? 'keep' : 'push') : (after ? 'pull' : 'remote')
  })
}

export async function demo() {
  const viewer = get('viewer'), canvas = get<HTMLCanvasElement>('scene')
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-task]')]
  const time = get<HTMLInputElement>('time'), play = get<HTMLButtonElement>('play')
  const inspect = get('inspect'), load = get('load'), expand = get('expand')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let from = tasks[0], to = tasks[1]
  let roles = actions(from, to)
  let progress = 0.52
  let animation = 0
  let view: RoomView | undefined
  let selected = -1

  function select(index: number) {
    selected = index
    inspect.hidden = index < 0
    view?.select(index)
    if (index < 0) return
    const { id, caption, payloadBytes } = room.objects[index]
    get('object-id').textContent = 'Object ' + String(id).padStart(2, '0') + ' · ' + actionText[roles[index]]
    get('object-name').textContent = caption
    get('object-info').textContent = mib(payloadBytes) + ' MiB payload · Anchor on robot'
  }
  function showTransition() {
    roles = actions(from, to)
    get('sequence').innerHTML = from.title + icon('right') + to.title
    get('task-description').textContent = summaries[to.id]
    const bytes = room.objects.reduce((sum, o) => sum + (to.targetLocalIds.includes(o.id) ? o.payloadBytes : 0), 0)
    get('resident').textContent = to.targetLocalIds.length + ' / ' + room.objects.length + ' payloads'
    get('fill').style.width = (100 * bytes / totalBytes) + '%'
    get('bytes').textContent = mib(bytes) + ' of ' + mib(totalBytes) + ' MiB on board'
    for (const role of ['push', 'pull', 'keep']) get(role).textContent = String(roles.filter(r => r === role).length)
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.task === to.id)))
    view?.transition(roles)
    select(-1)
  }
  function seek(value: number) {
    progress = Math.min(1, Math.max(0, value))
    time.valueAsNumber = Math.round(progress * 1000)
    time.style.setProperty('--time', (progress * 100) + '%')
    time.setAttribute('aria-valuetext', Math.round(progress * 100) + '% from ' + from.title + ' to ' + to.title)
    view?.seek(progress)
  }
  function updatePlay() {
    const label = animation ? 'Pause transition' : progress === 1 ? 'Replay transition' : 'Play transition'
    play.innerHTML = icon(animation ? 'pause' : progress === 1 ? 'reset' : 'play')
    play.title = label
    play.setAttribute('aria-label', label)
  }
  function pause() {
    cancelAnimationFrame(animation)
    animation = 0
    updatePlay()
  }
  function start() {
    pause()
    if (progress === 1) seek(0)
    let last = performance.now()
    function step(now: number) {
      seek(progress + Math.min(100, Math.max(0, now - last)) / 5200)
      last = now
      if (progress < 1) animation = requestAnimationFrame(step)
      else pause()
    }
    animation = requestAnimationFrame(step)
    updatePlay()
  }
  buttons.forEach(button => {
    button.onclick = () => {
      const next = tasks.find(task => task.id === button.dataset.task)!
      pause()
      if (next !== to) {
        from = to
        to = next
        showTransition()
      }
      seek(reduced.matches ? 1 : 0)
      if (!reduced.matches) start()
      else updatePlay()
    }
  })
  play.onclick = () => animation ? pause() : start()
  time.oninput = () => { seek(time.valueAsNumber / 1000); pause() }
  time.onpointerdown = pause
  get('reset').onclick = () => { select(-1); view?.reset() }
  get('close-object').onclick = () => select(-1)
  const enlarged = () => !!document.fullscreenElement || viewer.classList.contains('enlarged')
  function updateExpand() {
    expand.innerHTML = icon(enlarged() ? 'shrink' : 'expand')
    expand.title = enlarged() ? 'Exit fullscreen' : 'Fullscreen'
    expand.setAttribute('aria-label', expand.title)
  }
  expand.onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen()
    else if (viewer.classList.contains('enlarged')) viewer.classList.remove('enlarged')
    else {
      try { await viewer.requestFullscreen() }
      catch { viewer.classList.add('enlarged') }
    }
    updateExpand()
  }
  document.addEventListener('fullscreenchange', updateExpand)
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      if (selected !== -1) select(-1)
      viewer.classList.remove('enlarged')
      updateExpand()
    }
  })
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })
  new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) pause() }).observe(viewer)
  showTransition()
  seek(progress)
  const controls = [...buttons, play, time, get<HTMLButtonElement>('reset')]
  controls.forEach(control => { control.disabled = true })
  function fallback() {
    pause()
    from = tasks[0]
    to = tasks[1]
    view = undefined
    showTransition()
    viewer.classList.add('static')
    controls.forEach(control => { control.disabled = true })
    get('pins').replaceChildren()
    inspect.hidden = true
    load.textContent = 'Static preview · 3D view unavailable'
    load.hidden = false
  }
  if (matchMedia('(pointer: coarse)').matches) get('hint').textContent = 'Drag to rotate · Tap an object to inspect'
  try {
    const { createRoom } = await import('./scene')
    view = await createRoom(canvas, select)
    view.transition(roles)
    view.seek(progress)
    load.hidden = true
    viewer.classList.add('ready')
    canvas.addEventListener('webglcontextlost', fallback, { once: true })
    controls.forEach(control => { control.disabled = false })
  } catch (error) {
    console.warn('Using the static PORTER illustration:', error)
    fallback()
  }
}
