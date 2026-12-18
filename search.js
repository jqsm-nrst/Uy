// ---------- поиск в шапке ----------
// Ищет сразу по задачам, заметкам, роботам и семье.
// Поле стеклянное: когда есть что показать, оно само вытягивается вниз в список результатов.
// Лучшее совпадение дописывается в поле серым: Tab или → принимают его.
// Нажал на результат: открылась нужная вкладка, карточка прокрутилась в центр и мигнула.
// Ctrl+K (на Mac ⌘K) или / ставят курсор в поиск, стрелки выбирают, Enter открывает, Esc закрывает.

const searchBox = $('#search')
const searchInput = $('#search-input')
const searchDrop = $('.search-drop')
const searchResults = $('#search-results')
const ghost = $('.search-ghost')
const isMac = /Mac|iPhone|iPad/.test(navigator.platform)
searchInput.title = 'Поиск · ' + (isMac ? '⌘K' : 'Ctrl+K')

let found = [] // найденное: { group, title, sub, open }
let active = 0 // какой результат выбран стрелками

// регистр и ё не важны: «Ёлка» найдётся по «елка»
function norm(text) {
  return String(text ?? '').toLowerCase().replaceAll('ё', 'е')
}

function searchAll(query) {
  const q = norm(query.trim())
  if (!q) return []
  const has = (...parts) => parts.some(part => norm(part).includes(q))
  const limit = 5 // не больше пяти в каждой группе, чтобы список не разрастался

  const groups = [
    ['Задачи', tasks.filter(task => has(task.text, task.who)).map(task => ({
      title: task.text,
      sub: shortDate(task.date) + ' · ' + (task.who || 'не назначена') + (task.done ? ' · готово' : ''),
      open: () => openTask(task),
    }))],
    ['Заметки', notes.filter(note => has(note.text)).map(note => ({
      title: note.text,
      sub: note.done ? 'Заметка · отмечена' : 'Заметка',
      open: () => openNote(note),
    }))],
    ['Роботы', robots.filter(robot => has(robot.name, t(robot.job), t(robot.room))).map(robot => ({
      title: robot.name,
      sub: robotDoing(robot),
      open: () => openRobot(robot),
    }))],
    ['Семья', family.filter(person => has(person.name)).map(person => ({
      title: person.name,
      sub: 'Уходит в ' + person.leave + ', приходит в ' + person.back,
      open: () => openPerson(person),
    }))],
  ]

  const result = groups.flatMap(([group, items]) => items.slice(0, limit).map(item => ({ group, ...item })))
  // наверх то, что начинается с набранного: его и дописываем в поле
  const first = result.findIndex(item => norm(item.title).startsWith(q))
  if (first > 0) result.unshift(...result.splice(first, 1))
  return result
}

// текст с подсвеченным совпадением; всё через textContent, потому что текст вводит человек
function highlight(el, text, query) {
  const at = norm(text).indexOf(norm(query.trim()))
  if (at < 0 || !query.trim()) {
    el.textContent = text
    return
  }
  const end = at + query.trim().length
  const mark = document.createElement('mark')
  mark.textContent = text.slice(at, end)
  el.append(text.slice(0, at), mark, text.slice(end))
}

// серое продолжение в поле: набрал «Ма», дописалось «ма»
function completion() {
  const query = searchInput.value
  const best = found[0]
  const atEnd = searchInput.selectionStart === query.length
  if (!query || !best || !atEnd || !norm(best.title).startsWith(norm(query))) return ''
  return best.title.slice(query.length)
}

function showGhost() {
  const [typed, rest] = ghost.children
  typed.textContent = searchInput.value
  rest.textContent = completion()
}

// высота списка плавно идёт к новой: поле растёт вниз и сжимается обратно
function fitDrop() {
  const open = searchBox.classList.contains('open')
  searchDrop.style.height = open ? Math.min(searchResults.scrollHeight, searchDrop.dataset.max || 380) + 'px' : '0px'
}

function openSearch() {
  if (searchBox.classList.contains('open')) return
  closePopups()
  searchBox.classList.add('open', 'appearing') // при первом раскрытии строки въезжают по очереди
  setTimeout(() => searchBox.classList.remove('appearing'), 450)
}

function closeSearch() {
  searchBox.classList.remove('open')
  fitDrop()
}

function showResults() {
  const query = searchInput.value
  found = searchAll(query)
  active = 0
  showGhost()

  if (!query.trim()) {
    closeSearch()
    return
  }

  searchResults.innerHTML = ''
  if (found.length === 0) {
    searchResults.innerHTML = '<p class="search-empty">Ничего не нашлось</p>'
  }

  let group = ''
  found.forEach((item, index) => {
    if (item.group !== group) {
      group = item.group
      const heading = document.createElement('small')
      heading.textContent = group
      searchResults.append(heading)
    }
    const button = document.createElement('button')
    button.type = 'button'
    button.tabIndex = -1
    button.setAttribute('role', 'option')
    button.style.setProperty('--i', index)
    button.innerHTML = '<b></b><span></span>'
    highlight(button.querySelector('b'), item.title, query)
    button.querySelector('span').textContent = item.sub
    button.addEventListener('pointermove', () => setActive(index))
    button.addEventListener('pointerdown', event => event.preventDefault()) // фокус остаётся в поле
    button.addEventListener('click', () => pick(index))
    searchResults.append(button)
  })

  openSearch()
  setActive(0)
  fitDrop()
}

function setActive(index) {
  const buttons = searchResults.querySelectorAll('button')
  if (buttons.length === 0) return
  active = (index + buttons.length) % buttons.length
  buttons.forEach((button, i) => button.classList.toggle('active', i === active))
  buttons[active].scrollIntoView({ block: 'nearest' })
}

function pick(index) {
  const item = found[index]
  if (!item) return
  searchInput.value = ''
  searchInput.blur()
  showResults()
  item.open()
}

// приняли серое продолжение
function acceptCompletion() {
  if (!completion()) return false
  searchInput.value = found[0].title // целиком, чтобы и первые буквы стали как в названии
  showResults()
  return true
}

searchInput.addEventListener('input', showResults)
searchInput.addEventListener('focus', () => {
  if (searchInput.value.trim()) showResults()
})
searchInput.addEventListener('blur', () => {
  closeSearch()
  ghost.children[1].textContent = ''
})
searchInput.addEventListener('keydown', event => {
  if (event.key === 'ArrowDown') setActive(active + 1)
  else if (event.key === 'ArrowUp') setActive(active - 1)
  else if (event.key === 'Enter') pick(active)
  else if ((event.key === 'Tab' && !event.shiftKey) || event.key === 'ArrowRight') {
    if (!acceptCompletion()) return // дописывать нечего: Tab и стрелка работают как обычно
  } else if (event.key === 'Escape') {
    searchInput.value = ''
    searchInput.blur()
    showResults()
  } else return
  event.preventDefault()
})
// курсор ушёл с конца строки: серое продолжение прячем
searchInput.addEventListener('keyup', showGhost)
searchInput.addEventListener('click', showGhost)
// поле прокрутилось вбок (длинный текст): серое едет вместе с ним
searchInput.addEventListener('scroll', () => { ghost.scrollLeft = searchInput.scrollLeft })

// Ctrl+K / ⌘K в любом месте, а / только когда не печатаешь в другом поле.
// Смотрим на саму клавишу (event.code), а не на букву: в русской раскладке
// Ctrl+K приходит как Ctrl+Л, и тогда срабатывал бы поиск браузера.
document.addEventListener('keydown', event => {
  const typing = event.target.closest('input, textarea, [contenteditable]')
  const ctrlK = (event.ctrlKey || event.metaKey) && event.code === 'KeyK'
  const slash = event.key === '/' || (event.code === 'Slash' && !event.shiftKey)
  if (ctrlK || (slash && !typing && !event.ctrlKey && !event.metaKey)) {
    event.preventDefault()
    searchInput.focus()
    searchInput.select()
  }
})

// ---------- открыть найденное ----------

// карточка прокручивается в центр и мигает
function flash(el) {
  if (!el) return
  el.scrollIntoView({ block: 'center', behavior: 'smooth' })
  el.classList.remove('flash')
  void el.offsetWidth // чтобы мигание запустилось заново, даже если уже мигало
  el.classList.add('flash')
  setTimeout(() => el.classList.remove('flash'), 1600)
}

function openTask(task) {
  selectedDate = task.date
  shownMonth = parseDate(task.date)
  showCalendar()
  setPage('tasks')
  flash($(`#list [data-key="${keyOf(task)}"]`))
}

// заметки всегда в правой панели, вкладку менять не нужно
function openNote(note) {
  flash($(`#note-list [data-key="${keyOf(note)}"]`))
}

function openPerson(person) {
  setPage('family')
  flash($(`#list [data-key="${keyOf(person)}"]`))
}
