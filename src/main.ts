import { icon } from './icons'
import results from './data/compression.json'
import { demo } from './demo'

document.querySelectorAll<HTMLElement>('[data-icon]').forEach(el => {
  el.innerHTML = icon(el.dataset.icon!)
})

const labels = ['PORTER', 'Requirement/Byte', 'CLIP/Byte', 'Largest-First', 'Random']
const bars = document.querySelector('#bars')!
const checks = document.querySelector('#checks')!
for (const label of labels) {
  const row = document.createElement('div')
  row.className = 'bar'
  row.innerHTML = '<span>' + label + '</span><div><i></i></div><b></b>'
  bars.append(row)
}
for (const { offload, recall } of results) {
  const button = document.createElement('button')
  button.textContent = offload + '%'
  button.onclick = () => {
    for (const item of checks.children) item.setAttribute('aria-pressed', String(item === button))
    recall.forEach((value, i) => {
      const row = bars.children[i]
      row.querySelector('i')!.style.width = value + '%'
      row.querySelector('b')!.textContent = (value === 100 ? '100' : value.toFixed(2)) + '%'
    })
  }
  checks.append(button)
}
checks.querySelectorAll('button').forEach(button => {
  if (button.textContent === '91%') button.click()
})

const copy = document.querySelector<HTMLButtonElement>('#copy')!
const bib = document.querySelector('#bibtex')!
let copyTimer = 0
copy.onclick = async () => {
  const label = copy.querySelector('span')!
  clearTimeout(copyTimer)
  try {
    await navigator.clipboard.writeText(bib.textContent!)
    label.textContent = 'Copied!'
  } catch {
    const range = document.createRange()
    range.selectNodeContents(bib)
    window.getSelection()?.removeAllRanges()
    window.getSelection()?.addRange(range)
    label.textContent = 'Selected · Copy manually'
  }
  copyTimer = window.setTimeout(() => { label.textContent = 'Copy BibTeX' }, 3000)
}

demo()
