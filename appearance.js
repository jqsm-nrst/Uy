// ---------- оформление: тема и цвет ----------

const root = document.documentElement
const hueRange = $('#hue-range')
const satRange = $('#sat-range')

// готовые цвета: оттенок и насыщенность
const swatches = [
  { name: 'Серый', h: 0, s: 0 },
  { name: 'Синий', h: 220, s: 70 },
  { name: 'Бирюзовый', h: 185, s: 65 },
  { name: 'Зелёный', h: 145, s: 55 },
  { name: 'Янтарный', h: 38, s: 75 },
  { name: 'Оранжевый', h: 18, s: 75 },
  { name: 'Розовый', h: 335, s: 65 },
  { name: 'Фиолетовый', h: 265, s: 60 },
]

for (const swatch of swatches) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'swatch'
  button.title = swatch.name
  button.setAttribute('aria-label', swatch.name)
  button.dataset.h = swatch.h
  button.dataset.s = swatch.s
  button.style.setProperty('--swatch', swatch.s ? `hsl(${swatch.h} ${swatch.s}% 48%)` : 'hsl(0 0% 40%)')
  button.addEventListener('click', () => {
    look.h = swatch.h
    look.s = swatch.s
    syncLook()
  })
  $('#swatches').append(button)
}

// применяем look и подсвечиваем выбранное в окошке
function syncLook() {
  applyLook()
  hueRange.value = look.h
  satRange.value = look.s
  for (const button of $('#theme-mode').children) {
    button.classList.toggle('active', button.dataset.theme === look.theme)
  }
  for (const button of $('#swatches').children) {
    button.classList.toggle('active', Number(button.dataset.h) === look.h && Number(button.dataset.s) === look.s)
  }
}

for (const button of $('#theme-mode').children) {
  button.addEventListener('click', () => {
    look.theme = button.dataset.theme
    syncLook()
  })
}

hueRange.addEventListener('input', () => {
  look.h = Number(hueRange.value)
  if (look.s === 0) look.s = 60 // двинули оттенок на сером: даём цвету появиться
  syncLook()
})

satRange.addEventListener('input', () => {
  look.s = Number(satRange.value)
  syncLook()
})

// пока тянем ползунок, цвет меняется почти без задержки
for (const range of [hueRange, satRange]) {
  range.addEventListener('pointerdown', () => root.classList.add('live'))
}
document.addEventListener('pointerup', () => root.classList.remove('live'))

$('#theme-reset').addEventListener('click', () => {
  look.s = 0
  syncLook()
})

syncLook()
