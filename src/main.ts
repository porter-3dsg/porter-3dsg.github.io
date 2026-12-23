import { icon } from './icons'
import results from './data/compression.json'
import { demo } from './demo'
import { initLanguage, text } from './language'

initLanguage()
document.querySelectorAll<HTMLElement>('[data-icon]').forEach(el => {
  el.innerHTML = icon(el.dataset.icon!)
})

const dialog = document.querySelector<HTMLDialogElement>('#video-dialog')!
const video = dialog.querySelector('video')!
document.querySelector<HTMLButtonElement>('#open-video')!.onclick = () => {
  dialog.showModal()
  // Only request the poster and the movie after the visitor opens the player.
  video.poster = './porter-overview.webp'
  video.src = dialog.querySelector<HTMLAnchorElement>('a[download]')!.href
  video.play().catch(() => { /* Native controls remain available if playback is blocked. */ })
}
dialog.querySelector('button')!.onclick = () => dialog.close()
dialog.onclick = event => { if (event.target === dialog) dialog.close() }
dialog.onkeydown = event => { if (event.key === 'Escape') event.stopPropagation() }
dialog.onclose = () => {
  video.pause()
  video.removeAttribute('src')
  video.load()
}

const labels = ['PORTER', 'Requirement/Byte', 'CLIP/Byte', 'Largest-First', 'Random']
const bars = document.querySelector<HTMLElement>('#bars')!
const slider = document.querySelector<HTMLInputElement>('#offload')!
const output = document.querySelector<HTMLOutputElement>('#offload-value')!
const maxRecall = Math.max(...results.flatMap(row => row.recall))
const chartScale = Math.ceil(maxRecall / 5) * 5
bars.style.setProperty('--reference', 10000 / chartScale + '%')
for (const label of labels) {
  const row = document.createElement('div')
  row.className = 'bar'
  row.innerHTML = '<span>' + label + '</span><div><i></i></div><b></b>'
  bars.append(row)
}
function showResults() {
  const percent = slider.valueAsNumber
  const tick = Math.round(percent * 50)
  // The export stores the start of each run of identical measured values.
  let index = results.length - 1
  while (index > 0 && results[index].tick > tick) index--
  output.value = percent + '%'
  slider.setAttribute('aria-valuetext', output.value)
  slider.style.setProperty('--progress', output.value)
  results[index].recall.forEach((value, i) => {
    const row = bars.children[i]
    row.querySelector('i')!.style.width = value * 100 / chartScale + '%'
    row.querySelector('b')!.textContent = (Number.isInteger(value) ? value : value.toFixed(2)) + '%'
  })
}
slider.oninput = showResults
for (const button of document.querySelectorAll<HTMLButtonElement>('#ticks button')) {
  button.onclick = () => {
    slider.value = button.value
    showResults()
  }
}
showResults()

const copy = document.querySelector<HTMLButtonElement>('#copy')!
const bib = document.querySelector('#bibtex')!
let copyTimer = 0
copy.onclick = async () => {
  const label = copy.querySelector('span')!
  clearTimeout(copyTimer)
  try {
    await navigator.clipboard.writeText(bib.textContent!)
    label.textContent = text('Copied!', '已复制！')
  } catch {
    const range = document.createRange()
    range.selectNodeContents(bib)
    window.getSelection()?.removeAllRanges()
    window.getSelection()?.addRange(range)
    label.textContent = text('Selected · Copy manually', '已选中，请手动复制')
  }
  copyTimer = window.setTimeout(() => { label.textContent = text('Copy BibTeX', '复制 BibTeX') }, 3000)
}

demo()
