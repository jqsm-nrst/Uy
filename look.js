// Оформление: тема (светлая или тёмная) и цвет.
// Подключается в <head>, чтобы цвет применился до первой отрисовки и страница не мигала.

const defaultLook = { theme: 'light', h: 220, s: 0 } // s: 0 = серый по умолчанию
let look = { ...defaultLook }
try {
  Object.assign(look, JSON.parse(localStorage.getItem('look')))
} catch {}
look.h = Math.min(360, Math.max(0, Number(look.h) || 0))
look.s = Math.min(100, Math.max(0, Number(look.s) || 0))
if (look.theme !== 'dark') look.theme = 'light'

// hsl → rgb (всё от 0 до 1)
function hslToRgb(h, s, l) {
  const k = n => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return [f(0), f(8), f(4)]
}

// насколько цвет светлый для глаза (0 чёрный, 1 белый)
function luma([r, g, b]) {
  const c = v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b)
}

// яркость главного цвета (кнопки, выбранный день).
// В светлой теме цвет тёмный, но жёлтый и салатовый от природы светлые,
// поэтому их затемняем, пока белый текст на них не станет читаться.
function accentLightness({ h, s, theme }) {
  if (theme === 'dark') return 92 - s * 0.2
  let l = 10 + s * 0.3
  while (l > 6 && luma(hslToRgb(h, s / 100, l / 100)) > 0.18) l -= 1
  return l
}

function applyLook() {
  const root = document.documentElement
  root.dataset.theme = look.theme
  root.style.setProperty('--h', look.h)
  root.style.setProperty('--s', look.s + '%')
  root.style.setProperty('--al', accentLightness(look).toFixed(1) + '%')
  try {
    localStorage.setItem('look', JSON.stringify(look))
  } catch {}
}

applyLook()
