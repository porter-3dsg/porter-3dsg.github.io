import room from './data/room.json'
import { tasks } from './data/tasks.json'
import { icon } from './icons'
import { objectCaption, onLanguageChange, text } from './language'
import type { RoomView } from './scene'

export type Task = typeof tasks[number]
export type Action = 'keep' | 'push' | 'pull' | 'remote'
const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const totalBytes = room.objects.reduce((sum, o) => sum + o.payloadBytes, 0)
const mib = (bytes: number) => (bytes / 1048576).toFixed(2)
const actionText: Record<Action, [string, string]> = {
  keep: ['Keep on robot', '保留在本地'], push: ['Push to cloud', '推送至云端'],
  pull: ['Pull to robot', '拉取至本地'], remote: ['Stay in cloud', '保留在云端'],
}
const taskZh: Record<string, { title: string, description: string }> = {
  reading: { title: '舒适阅读', description: '找一把舒适的椅子、一本书和一盏阅读灯。' },
  gallery: { title: '布置画展', description: '为墙上的画作打光，在旁边摆上花瓶和绿植。' },
  departure: { title: '离开房间', description: '合上百叶窗，锁好门，检查灯是否已关。' },
}
const title = (task: Task) => text(task.title, taskZh[task.id].title)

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
    get('object-id').textContent = text('Object ', '物体 ') + String(id).padStart(2, '0') + ' · ' + text(...actionText[roles[index]])
    get('object-name').textContent = objectCaption(caption)
    get('object-info').textContent = mib(payloadBytes) + text(' MiB payload · Anchor on robot', ' MiB 载荷 · 锚点在本地')
  }
  function showTransition() {
    get('sequence').innerHTML = title(from) + icon('right') + title(to)
    get('task-description').textContent = text(to.description, taskZh[to.id].description)
    const bytes = to.targetBytes
    get('resident').textContent = to.targetLocalIds.length + ' / ' + room.objects.length + text(' payloads', ' 个载荷')
    get('fill').style.width = (100 * bytes / totalBytes) + '%'
    get('bytes').textContent = text(mib(bytes) + ' of ' + mib(totalBytes) + ' MiB on board', '本地占用 ' + mib(bytes) + ' / ' + mib(totalBytes) + ' MiB')
    for (const role of ['push', 'pull', 'keep']) get(role).textContent = String(roles.filter(r => r === role).length)
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.task === to.id)))
    view?.transition(roles)
  }
  function switchTask() {
    roles = actions(from, to)
    showTransition()
    select(-1)
  }
  function seek(value: number) {
    progress = Math.min(1, Math.max(0, value))
    time.valueAsNumber = Math.round(progress * 1000)
    time.style.setProperty('--time', (progress * 100) + '%')
    time.setAttribute('aria-valuetext', Math.round(progress * 100) + text('% from ', '% 从') + title(from) + text(' to ', '到') + title(to))
    view?.seek(progress)
  }
  function updatePlay() {
    const label = animation ? text('Pause transition', '暂停') : progress === 1 ? text('Replay transition', '重播') : text('Play transition', '播放')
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
        switchTask()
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
    expand.title = enlarged() ? text('Exit fullscreen', '退出全屏') : text('Fullscreen', '全屏')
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
  function updateLanguage() {
    for (const button of buttons) {
      const task = tasks.find(t => t.id === button.dataset.task)!
      button.querySelector('span')!.textContent = title(task)
    }
    const touch = matchMedia('(pointer: coarse)').matches
    get('hint').textContent = text(
      touch ? 'Drag to rotate · Tap an object to inspect' : 'Drag to rotate  ·  Click an object to inspect',
      '拖动旋转视角 · 点选物体查看详情',
    )
    load.textContent = viewer.classList.contains('static')
      ? text('Static preview · 3D view unavailable', '静态预览 · 三维视图不可用')
      : text('Loading 3D scene…', '正在加载三维场景…')
    get('tooltip').hidden = true
    showTransition()
    select(selected)
    seek(progress)
    updatePlay()
    updateExpand()
  }
  onLanguageChange(updateLanguage)
  updateLanguage()
  const controls = [...buttons, play, time, get<HTMLButtonElement>('reset')]
  controls.forEach(control => { control.disabled = true })
  function fallback() {
    pause()
    from = tasks[0]
    to = tasks[1]
    view = undefined
    roles = actions(from, to)
    selected = -1
    viewer.classList.add('static')
    updateLanguage()
    controls.forEach(control => { control.disabled = true })
    get('pins').replaceChildren()
    inspect.hidden = true
    load.hidden = false
  }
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
