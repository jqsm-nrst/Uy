// Тема: светлая или тёмная.
// Подключается в <head>, чтобы тема применилась до первой отрисовки и страница не мигала.
// Если тему ещё не выбирали, берём ту, что стоит в системе.

let theme = null
try {
  // раньше тема лежала внутри 'look', забираем её оттуда, чтобы выбор не потерялся
  theme = localStorage.getItem('theme') ?? JSON.parse(localStorage.getItem('look'))?.theme
} catch {}
if (theme !== 'light' && theme !== 'dark') {
  theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}
document.documentElement.dataset.theme = theme

function setTheme(value) {
  theme = value
  document.documentElement.dataset.theme = value
  try {
    localStorage.setItem('theme', value)
  } catch {}
}
