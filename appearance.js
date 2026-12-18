// ---------- кнопка смены темы в шапке ----------

const themeToggle = $('#theme-toggle')
let switchTimer = 0

// в светлой теме показываем луну (включить тёмную), в тёмной солнце
function showThemeButton() {
  const dark = theme === 'dark'
  themeToggle.innerHTML = icon(dark ? 'sun' : 'moon')
  themeToggle.title = dark ? 'Светлая тема' : 'Тёмная тема'
  themeToggle.setAttribute('aria-label', themeToggle.title)
}

themeToggle.addEventListener('click', () => {
  // пока тема меняется, у элементов выключены свои плавные переходы,
  // иначе каждая кнопка догоняет новый цвет со своей задержкой и смена тянется
  const root = document.documentElement
  root.classList.add('switching')
  setTheme(theme === 'dark' ? 'light' : 'dark')
  showThemeButton()
  clearTimeout(switchTimer)
  switchTimer = setTimeout(() => root.classList.remove('switching'), 250)
})

showThemeButton()
