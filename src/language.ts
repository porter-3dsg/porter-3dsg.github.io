const storageKey = 'porter-language'
const listeners = new Set<() => void>()

export function text(en: string, zh: string) {
  return document.documentElement.lang === 'zh-CN' ? zh : en
}

export function onLanguageChange(update: () => void) {
  listeners.add(update)
}

// Captions are display strings only. The schedule always uses the same object IDs.
const captions: Record<string, string> = {
  stool: '凳子', 'glowing candle': '点燃的蜡烛', 'shelf bracket': '搁板支架',
  'wall art': '墙上画作', 'wooden door': '木门', 'decorative vase': '装饰花瓶',
  'wooden table': '木桌', 'wooden crate': '木箱', 'window panel': '窗板',
  'round ottoman': '圆脚凳', 'decorative pillow': '装饰靠枕', 'bowl or plate': '碗或盘子',
  'white sofa': '白色沙发', 'light switch panel': '灯光开关面板', 'digital thermostat': '数字温控器',
  'stack of books': '一摞书', 'shelf or ledge': '搁板或台沿', 'decorative candle holder': '装饰烛台',
  'window blind': '百叶窗', 'vintage lantern': '复古提灯', 'circular dish': '圆盘',
  'throw blanket': '盖毯', rug: '地毯', 'wooden coffee table': '木质茶几',
  'window with vertical blinds': '带垂直百叶帘的窗户', 'ceramic vase': '陶瓷花瓶',
  'artificial plant': '仿真植物', armchair: '扶手椅', 'ceiling light fixture': '顶灯',
  'cozy armchair': '舒适的扶手椅', 'light fixture': '灯具', 'white couch': '白色沙发',
  'plant pot': '花盆', 'layered mousse cake': '多层慕斯蛋糕', 'waste bin': '垃圾桶',
  'cushion or pillow': '软垫或靠枕', 'sticky note': '便签', 'room divider': '隔断',
}

export function objectCaption(caption: string) {
  return text(caption, captions[caption] ?? caption)
}

export function initLanguage() {
  const button = document.querySelector<HTMLButtonElement>('#language')!
  // Keep the English page readable without JS. Only replace text and attributes,
  // never the controls, the WebGL canvas, or the active scene.
  const updates: (() => void)[] = []
  for (const attr of ['text', 'aria-label', 'alt', 'title']) {
    const key = attr === 'text' ? 'data-zh' : 'data-zh-' + attr
    for (const el of document.querySelectorAll<HTMLElement>('[' + key + ']')) {
      const en = attr === 'text' ? el.textContent! : el.getAttribute(attr)!
      const zh = el.getAttribute(key)!
      updates.push(() => {
        if (attr === 'text') el.textContent = text(en, zh)
        else el.setAttribute(attr, text(en, zh))
      })
    }
  }
  function apply(lang: string) {
    document.documentElement.lang = lang
    for (const update of updates) update()
    for (const update of listeners) update()
  }
  try {
    if (localStorage.getItem(storageKey) === 'zh-CN') apply('zh-CN')
  } catch { /* Browsers may block storage. The switch still works until reload. */ }
  button.onclick = () => {
    apply(text('zh-CN', 'en'))
    try { localStorage.setItem(storageKey, document.documentElement.lang) } catch { /* Session only. */ }
  }
}
