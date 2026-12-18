// ---------- рисуем ----------

// у каждой задачи и заметки свой номерок, чтобы узнать её после перерисовки
const keys = new WeakMap()
let nextKey = 0

function keyOf(item) {
  if (!keys.has(item)) keys.set(item, String(nextKey++))
  return keys.get(item)
}

// 1) элемент тает  2) запоминаем, где стояли остальные
// 3) меняем данные  4) остальные плавно едут со старых мест на новые
async function removeSmoothly(el, change) {
  el.style.pointerEvents = 'none'
  if (el.closest('#note-list, #notice-list')) return collapse(el, change)
  const out = el.animate(
    { opacity: 0, transform: 'scale(.9)' },
    { duration: 250, easing: 'ease', fill: 'forwards' }
  )
  await out.finished

  const selector = '[data-key], #notes'
  const id = node => node.dataset.key ?? 'notes'
  const before = new Map()
  for (const node of document.querySelectorAll(selector)) {
    before.set(id(node), node.getBoundingClientRect())
  }

  change()

  for (const node of document.querySelectorAll(selector)) {
    const old = before.get(id(node))
    if (!old || node.hidden) continue
    const box = node.getBoundingClientRect()
    const x = old.left - box.left
    const y = old.top - box.top
    if (x || y) {
      node.animate(
        [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }],
        { duration: 400, easing: 'cubic-bezier(.22, 1, .36, 1)' }
      )
    }
  }
}

// для заметок и уведомлений: строка тает и плавно сжимается до нуля,
// поэтому рамка вокруг уменьшается вместе с ней, без рывка
async function collapse(el, change) {
  const list = el.parentElement
  el.style.overflow = 'hidden'
  el.style.boxSizing = 'border-box'
  const style = getComputedStyle(el)

  await el.animate([
    {
      height: el.getBoundingClientRect().height + 'px',
      paddingTop: style.paddingTop,
      paddingBottom: style.paddingBottom,
      borderBottomWidth: style.borderBottomWidth,
      opacity: 1,
    },
    { opacity: 0, offset: .4 },
    { height: '0px', paddingTop: '0px', paddingBottom: '0px', borderBottomWidth: '0px', opacity: 0 },
  ], { duration: 380, easing: 'ease', fill: 'forwards' }).finished

  change()

  // если появилась надпись "Новых уведомлений нет", она тоже выезжает плавно
  const none = list.querySelector('.none')
  if (none) {
    none.style.overflow = 'hidden'
    const s = getComputedStyle(none)
    none.animate([
      { height: '0px', paddingTop: '0px', paddingBottom: '0px', opacity: 0 },
      { height: none.getBoundingClientRect().height + 'px', paddingTop: s.paddingTop, paddingBottom: s.paddingBottom, opacity: 1 },
    ], { duration: 300, easing: 'ease' })
  }
}
