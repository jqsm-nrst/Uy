const $ = selector => document.querySelector(selector)
const nav = $('#nav')
const list = $('#list')
const title = $('#title')
const banner = $('#banner')
const form = $('#task-form')
const clock = $('#clock')
let now = clockNow()
let live = true // true = показываем настоящее время

function clockNow() {
  const date = new Date()
  return date.getHours() * 60 + date.getMinutes()
}

// иконки: хочешь свою, замени то, что внутри кавычек
const icons = {
  logo: '<path d="M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6"/>',
  home: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  tasks: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M8 12l3 3 5-6"/>',
  robots: '<rect x="4" y="8" width="16" height="12" rx="4"/><path d="M12 8V4M9 13v1M15 13v1"/>',
  robot: '<rect x="4" y="8" width="16" height="12" rx="4"/><path d="M12 8V4M9 13v1M15 13v1"/>',
  family: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.5 2.5-6 6-6s6 2.500 6 6M16 5a3.500 3.500 0 010 6.500M18 14.500c2 .8 3 2.800 3 5.500"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M5 21c0-4 3-7 7-7s7 3 7 7"/>',
  notes: '<path d="M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h5"/>',
  bell: '<path d="M6 9a6 6 0 0112 0c0 6 2 7 2 7H4s2-1 2-7M10 20h4"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="4"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  station: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  returning: '<path d="M9 7L4 12l5 5M4 12h11a5 5 0 000-10"/>',
  working: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
  sleep: '<path d="M20 14.500A8.500 8.500 0 019.500 4 8.500 8.500 0 1020 14.500z"/>',
  power: '<path d="M12 3v9M7 6.500a8 8 0 1010 0"/>',
  restart: '<path d="M20 12a8 8 0 11-2.500-5.800M20 4v5h-5"/>',
  settings: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  alert: '<path d="M12 4l9 16H3zM12 10v4M12 17v.01"/>',
  palette: '<path d="M12 3a9 9 0 100 18c1.500 0 2.200-1 1.800-2.100-.4-1.100.2-2.100 1.500-2.100H17a4 4 0 004-4c0-5-4-9.800-9-9.800z"/><circle cx="7.500" cy="11" r=".6"/><circle cx="10" cy="7" r=".6"/><circle cx="15" cy="7" r=".6"/>',
}

const iconStyle = 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"'

function icon(name) {
  return `<svg class="icon" data-icon="${name}" viewBox="0 0 24 24" ${iconStyle}>${icons[name] || ''}</svg>`
}

// пустые svg, которые написаны прямо в index.html (логотип, колокольчик...)
for (const svg of document.querySelectorAll('svg[data-icon]')) {
  svg.outerHTML = icon(svg.dataset.icon)
}

const pages = {
  home: 'Обзор',
  tasks: 'Задачи',
  robots: 'Роботы',
  family: 'Семья',
}

let page = 'home'
let robots = [...extraRobots]
let selectedDate = toDate(new Date())
let tasks = loadTasks()
let who = ''

// дата → '2026-12-16'
function toDate(date) {
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return date.getFullYear() + '-' + m + '-' + d
}

// ---------- данные ----------

async function loadRobots() {
  try {
    const res = await fetch('https://www.jsontidy.com/api/fake/robots')
    if (!res.ok) throw new Error('код ' + res.status)
    const data = await res.json()

    // приводим роботов из API к тому же виду, что и наши
    const vacuums = data.map(r => ({
      id: r.name,
      name: r.name,
      job: 'vacuuming',
      battery: r.battery,
      room: r.location.room,
      status: r.status,
      stuckUnder: r.status === 'stuck' ? (r.stuck_under || 'something') : null,
    }))
    robots = [...vacuums, ...extraRobots]
    applyRobotSettings()
    fillWho()
    showNotices()
    render()
  } catch (error) {
    console.error('Пылесосы не загрузились:', error)
  }
}

function loadTasks() {
  let saved = null
  try {
    saved = JSON.parse(localStorage.getItem('tasks'))
  } catch {}

  // у старых задач даты ещё нет, ставим им сегодняшнюю
  const result = (saved || startTasks).map(task => ({ date: selectedDate, ...task }))
  localStorage.setItem('tasks', JSON.stringify(result))
  return result
}

function saveTasks() {
  localStorage.setItem('tasks', JSON.stringify(tasks))
}

// ---------- логика времени ----------

// '18:30' → 1110 (минут от начала дня)
function toMinutes(text) {
  const [h, m] = text.split(':').map(Number)
  return h * 60 + m
}

// 1110 → '18:30'
function toText(minutes) {
  const h = String(Math.floor(minutes / 60)).padStart(2, '0')
  const m = String(minutes % 60).padStart(2, '0')
  return h + ':' + m
}

function isHome(person, now) {
  return now < toMinutes(person.leave) || now >= toMinutes(person.back)
}

function getMode(now) {
  const atHome = family.filter(person => isHome(person, now))

  if (atHome.length > 0) {
    return { id: 'station', text: 'На станции', info: 'Дома: ' + atHome.map(p => p.name).join(', ') + '. Роботы на станции, чтобы не мешать.' }
  }

  if (family.length === 0) {
    return { id: 'working', text: 'Работает', info: 'В семье пока никого нет. Роботы работают весь день.' }
  }

  const first = Math.min(...family.map(p => toMinutes(p.back)))

  if (first - now <= 30) {
    return { id: 'returning', text: 'Едет на станцию', info: 'В ' + toText(first) + ' придут домой. Роботы возвращаются на станцию.' }
  }

  return { id: 'working', text: 'Работает', info: 'Дома никого. Роботы работают до ' + toText(first - 30) + '.' }
}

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

// ---------- сон и отключение роботов ----------

let robotStates = {}
try {
  robotStates = JSON.parse(localStorage.getItem('robotStates')) || {}
} catch {}

// как показывать статусы, которые приходят из API
const statusNames = {
  docked: 'На станции',
  cleaning: 'Убирает',
  updating: 'Обновляется',
}

// кто главнее: твои кнопки → застрял → люди дома → статус из API
const restarting = new Set() // кто сейчас перезагружается

function restartRobot(robot) {
  if (restarting.has(robot)) return
  restarting.add(robot)
  delete robotStates[robot.name] // после перезагрузки он не спит и не выключен
  localStorage.setItem('robotStates', JSON.stringify(robotStates))
  render()

  setTimeout(() => {
    restarting.delete(robot)
    render()
  }, 3000)
}

function robotStatus(robot, mode) {
  if (restarting.has(robot)) return 'Перезагружается...'
  if (robotStates[robot.name] === 'sleep') return 'Спит'
  if (robotStates[robot.name] === 'off') return 'Выключен'
  if (robot.stuckUnder) return 'Застрял: ' + robot.stuckUnder
  if (mode.id === 'working' && robot.status) return statusNames[robot.status] || robot.status
  return mode.text
}

function robotProblem(name) {
  const robot = robots.find(r => r.name === name)
  if (!robot) return ''
  if (robotStates[robot.name] === 'sleep') return name + ' спит, задачу не начнёт'
  if (robotStates[robot.name] === 'off') return name + ' выключен, задачу не начнёт'
  if (robot.stuckUnder) return name + ' не справится: он застрял'
  return ''
}

function addRobotButtons(li, robot) {
  const box = document.createElement('div')
  box.className = 'robot-actions'

  for (const [state, label] of [['sleep', 'Сон'], ['off', 'Отключить'], ['restart', 'Перезагрузить'], ['settings', 'Настройки']]) {
    const active = robotStates[robot.name] === state
    const button = document.createElement('button')
    button.type = 'button'
    button.title = active ? 'Включить обратно' : label
    button.setAttribute('aria-label', button.title)
    button.classList.toggle('on', active)
    button.innerHTML = icon(state === 'off' ? 'power' : state)
    if (state === 'restart') {
      button.classList.toggle('spinning', restarting.has(robot))
      button.addEventListener('click', () => restartRobot(robot))
      box.append(button)
      continue
    }
    if (state === 'settings') {
      button.addEventListener('click', () => editRobot(robot))
      box.append(button)
      continue
    }
    button.addEventListener('click', () => {
      // повторное нажатие на ту же кнопку возвращает робота в работу
      if (active) delete robotStates[robot.name]
      else robotStates[robot.name] = state
      localStorage.setItem('robotStates', JSON.stringify(robotStates))
      render()
    })
    box.append(button)
  }

  li.append(box)
}

function card(index, html) {
  const li = document.createElement('li')
  li.innerHTML = html
  list.append(li)
  return li
}

function showRobots() {
  const mode = getMode(now)

  robots.forEach((robot, i) => {
    const li = card(i, `
      <b>${icon('robot')}${robot.name}</b>
      <p>${robot.job} · ${robot.room}</p>
      <p>${robotStatus(robot, mode)} · ${robot.battery}%</p>
    `)
    addRobotButtons(li, robot)
  })
}

function showText(className, text) {
  const li = document.createElement('li')
  li.className = className
  li.dataset.key = className + text.split(' ·')[0]
  li.textContent = text
  list.append(li)
}

function showHome() {
  const todo = tasks.filter(task => task.date === selectedDate && !task.done)
  const atHome = family.filter(person => isHome(person, now))

  const day = selectedDate === toDate(new Date()) ? 'сегодня' : shortDate(selectedDate)
  showText('heading', 'Задачи на ' + day + ' · ' + todo.length)
  if (todo.length > 0) showTasks(todo)
  else showText('empty', 'Задач нет, можно отдыхать')

  showText('heading', 'Кто сейчас дома · ' + atHome.length)
  if (atHome.length > 0) showFamily(atHome)
  else showText('empty', 'Дома никого')
}

function showFamily(people) {
  people.forEach((person, i) => {
    const li = card(i, `
      <b>${icon('person')}<span></span></b>
      <p>Уходит в ${person.leave}, приходит в ${person.back}</p>
      <p>${isHome(person, now) ? 'Сейчас дома' : 'Сейчас не дома'}</p>
    `)
    li.querySelector('b span').textContent = person.name
    li.dataset.key = keyOf(person)
    if (page !== 'family') return

    const actions = document.createElement('div')
    actions.className = 'actions'
    actions.innerHTML = '<button class="edit">Изменить</button><button class="delete">Удалить</button>'
    actions.querySelector('.edit').addEventListener('click', () => editPerson(person))
    actions.querySelector('.delete').addEventListener('click', () => {
      removeSmoothly(li, () => {
        family.splice(family.indexOf(person), 1)
        saveFamily()
      })
    })
    li.append(actions)
  })

  if (page === 'family') {
    const li = document.createElement('li')
    li.className = 'add-card'
    li.dataset.key = 'add-person'
    li.innerHTML = '<button type="button">+ Добавить человека</button>'
    li.querySelector('button').addEventListener('click', () => editPerson())
    list.append(li)
  }
}

function showTasks(items) {
  items.forEach((task, i) => {
    const li = card(i, `
      <b></b>
      <p></p>
      <div class="actions">
        <button class="toggle">${task.done ? 'Вернуть' : 'Готово'}</button>
        <button class="edit">Изменить</button>
        <button class="delete">Удалить</button>
      </div>
    `)

    li.dataset.key = keyOf(task)

    // текст вводит человек, поэтому textContent, а не innerHTML
    li.querySelector('b').textContent = task.text
    const exists = [...family, ...robots].some(x => x.name === task.who)
    li.querySelector('p').textContent = exists ? 'Делает: ' + task.who : 'Не назначена'
    li.classList.toggle('done', task.done)

    const problem = !task.done && robotProblem(task.who)
    if (problem) {
      const warning = document.createElement('p')
      warning.className = 'warning'
      warning.textContent = problem
      li.querySelector('.actions').before(warning)
    }

    li.querySelector('.edit').addEventListener('click', () => editTask(task))

    li.querySelector('.toggle').addEventListener('click', () => {
      const change = () => {
        task.done = !task.done
        saveTasks()
        render()
      }
      // на Обзоре готовая задача пропадает, поэтому уводим её плавно
      if (page === 'home') removeSmoothly(li, change)
      else change()
    })

    li.querySelector('.delete').addEventListener('click', () => {
      removeSmoothly(li, () => {
        tasks = tasks.filter(t => t !== task)
        saveTasks()
        render()
      })
    })
  })
}

// к какой группе в правой панели относится робот
function robotGroup(robot, mode) {
  if (restarting.has(robot) || robotStates[robot.name]) return 'inactive'
  if (mode.id === 'returning') return 'returning'
  if (mode.id === 'working' && robot.status !== 'docked') return 'working'
  return 'station'
}

const groupNames = {
  working: 'Работают',
  returning: 'Едут на станцию',
  station: 'На станции',
  inactive: 'Отключены',
}

// подпись под именем: что сейчас с роботом
function robotNote(robot, group) {
  if (restarting.has(robot)) return 'перезагружается'
  if (robotStates[robot.name] === 'sleep') return 'спит'
  if (robotStates[robot.name] === 'off') return 'выключен'
  if (robot.stuckUnder) return 'застрял'
  if (robot.battery < 25 && group !== 'station') return 'пора на станцию'
  if (group === 'station') return robot.battery < 100 ? 'заряжается' : 'на станции'
  return robot.room
}

const ringLength = 2 * Math.PI * 15

function showRobotList() {
  const robotList = $('#robot-list')
  const panel = $('.right')
  const scrolls = [robotList.scrollTop, panel.scrollTop]
  const mode = getMode(now)

  // сводка из трёх чисел
  const groups = { working: [], returning: [], station: [], inactive: [] }
  for (const robot of robots) groups[robotGroup(robot, mode)].push(robot)
  const stats = [
    [groups.working.length, 'работают'],
    [groups.station.length + groups.returning.length, 'на станции'],
    [robots.filter(r => r.battery < 25).length, 'мало заряда'],
  ]
  const summary = $('#robot-summary')
  summary.innerHTML = ''
  for (const [value, label] of stats) {
    const box = document.createElement('div')
    box.className = 'stat'
    box.innerHTML = '<b></b><span></span>'
    box.querySelector('b').textContent = value
    box.querySelector('span').textContent = label
    summary.append(box)
  }

  // роботы по группам, у каждого кольцо заряда
  robotList.innerHTML = ''
  for (const group of ['working', 'returning', 'station', 'inactive']) {
    if (groups[group].length === 0) continue

    const title = document.createElement('li')
    title.className = 'group'
    title.textContent = groupNames[group]
    robotList.append(title)

    for (const robot of groups[group]) {
      const problem = robot.stuckUnder || robot.battery < 25
      const li = document.createElement('li')
      li.className = ['rob', 'g-' + group, robotStates[robot.name] || '', robot.battery < 25 ? 'low' : ''].join(' ').replace(/\s+/g, ' ').trim()
      li.innerHTML = `
        <div class="ring">
          <svg viewBox="0 0 36 36" aria-hidden="true">
            <circle class="track" cx="18" cy="18" r="15"/>
            <circle class="arc" cx="18" cy="18" r="15" transform="rotate(-90 18 18)"
              stroke-dasharray="${(robot.battery / 100 * ringLength).toFixed(1)} ${ringLength.toFixed(1)}"/>
          </svg>
          ${icon(problem ? 'alert' : 'robot')}
          <span class="dot"></span>
        </div>
        <div class="info">
          <b></b>
          <small></small>
        </div>
      `
      li.querySelector('b').textContent = robot.name
      li.querySelector('small').textContent = robot.battery + '% · ' + robotNote(robot, group)
      robotList.append(li)
    }
  }

  robotList.scrollTop = scrolls[0]
  panel.scrollTop = scrolls[1]
}

// ---------- заметки ----------

let notes = []
try {
  notes = JSON.parse(localStorage.getItem('notes')) || []
} catch {}

function saveNotes() {
  localStorage.setItem('notes', JSON.stringify(notes))
  showNotes()
}

function showNotes() {
  const noteList = $('#note-list')
  noteList.innerHTML = ''

  for (const note of notes) {
    const li = document.createElement('li')
    li.dataset.key = keyOf(note)
    li.classList.toggle('checked', note.done)
    li.innerHTML = `
      <input type="checkbox">
      <span></span>
      <button title="Удалить">✕</button>
    `
    li.querySelector('span').textContent = note.text

    const checkbox = li.querySelector('input')
    checkbox.checked = note.done
    checkbox.addEventListener('change', () => {
      note.done = checkbox.checked
      saveNotes()
    })

    li.querySelector('button').addEventListener('click', () => {
      removeSmoothly(li, () => {
        notes = notes.filter(n => n !== note)
        saveNotes()
      })
    })

    noteList.append(li)
  }
}

$('#note-form').addEventListener('submit', event => {
  event.preventDefault()
  const input = $('#note-input')
  const text = input.value.trim()
  if (!text) return

  notes.push({ text, done: false })
  input.value = ''
  saveNotes()
})

showNotes()

// ---------- окно с формой (одно на всё) ----------

function openForm(title, fields, onSave) {
  const dialog = document.createElement('dialog')
  dialog.className = 'modal'
  dialog.innerHTML = `
    <form novalidate>
      <h3></h3>
      <div class="fields"></div>
      <p class="error" role="alert"></p>
      <div class="modal-actions">
        <button type="button" class="cancel">Отмена</button>
        <button class="primary">Сохранить</button>
      </div>
    </form>
  `
  dialog.querySelector('h3').textContent = title
  const box = dialog.querySelector('.fields')

  for (const field of fields) {
    const wrap = document.createElement(field.options ? 'fieldset' : 'label')
    const label = document.createElement(field.options ? 'legend' : 'span')
    label.textContent = field.label
    wrap.append(label)

    if (field.options) {
      const chips = document.createElement('div')
      chips.className = 'chips'
      for (const option of field.options) {
        const chip = document.createElement('label')
        const radio = document.createElement('input')
        radio.type = 'radio'
        radio.name = field.name
        radio.value = option
        radio.checked = option === field.value
        const text = document.createElement('span')
        text.textContent = option
        chip.append(radio, text)
        chips.append(chip)
      }
      wrap.append(chips)
    } else {
      const input = document.createElement('input')
      input.type = field.type || 'text'
      input.name = field.name
      input.value = field.value || ''
      wrap.append(input)
    }
    box.append(wrap)
  }

  const form = dialog.querySelector('form')
  form.addEventListener('submit', event => {
    event.preventDefault()
    const data = new FormData(form)
    const values = {}
    for (const field of fields) values[field.name] = (data.get(field.name) ?? field.value ?? '').trim()

    const error = onSave(values)
    if (error) dialog.querySelector('.error').textContent = error
    else dialog.close()
  })

  dialog.querySelector('.cancel').addEventListener('click', () => dialog.close())
  dialog.addEventListener('close', () => dialog.remove())
  document.body.append(dialog)
  dialog.showModal()
}

function nameTaken(name, except) {
  return [...family, ...robots].some(x => x !== except && x.name === name)
}

// если кого-то переименовали, его задачи переходят на новое имя
function renameInTasks(oldName, newName) {
  if (oldName === newName) return
  for (const task of tasks) if (task.who === oldName) task.who = newName
  saveTasks()
  if (who === oldName) who = newName
}

function editTask(task) {
  openForm('Изменить задачу', [
    { name: 'text', label: 'Что сделать', value: task.text },
    { name: 'who', label: 'Кто делает', value: task.who, options: [...family, ...robots].map(x => x.name) },
  ], values => {
    if (!values.text) return 'Напиши, что нужно сделать'
    task.text = values.text
    task.who = values.who
    saveTasks()
    render()
  })
}

// ---------- семья ----------

try {
  const saved = JSON.parse(localStorage.getItem('family'))
  if (Array.isArray(saved)) family.splice(0, family.length, ...saved)
} catch {}

function saveFamily() {
  localStorage.setItem('family', JSON.stringify(family))
  fillWho()
  render()
}

function editPerson(person) {
  openForm(person ? 'Изменить график' : 'Новый человек', [
    { name: 'name', label: 'Имя', value: person?.name },
    { name: 'leave', label: 'Во сколько уходит', type: 'time', value: person?.leave || '09:00' },
    { name: 'back', label: 'Во сколько приходит', type: 'time', value: person?.back || '18:00' },
  ], values => {
    if (!values.name) return 'Напиши имя'
    if (nameTaken(values.name, person)) return 'Такое имя уже есть'
    if (!values.leave || !values.back) return 'Укажи оба времени'
    if (values.leave >= values.back) return 'Уйти надо раньше, чем прийти'
    if (person) {
      renameInTasks(person.name, values.name)
      Object.assign(person, values)
    } else {
      family.push(values)
    }
    saveFamily()
  })
}

// ---------- настройки робота ----------

let robotSettings = {}
try {
  robotSettings = JSON.parse(localStorage.getItem('robotSettings')) || {}
} catch {}

function applyRobotSettings() {
  for (const robot of robots) {
    robot.id ??= robot.name
    Object.assign(robot, robotSettings[robot.id])
  }
}

function editRobot(robot) {
  openForm('Настройки робота', [
    { name: 'name', label: 'Имя', value: robot.name },
    { name: 'room', label: 'Комната', value: robot.room },
  ], values => {
    if (!values.name || !values.room) return 'Заполни оба поля'
    if (nameTaken(values.name, robot)) return 'Такое имя уже есть'
    if (robotStates[robot.name] && robot.name !== values.name) {
      robotStates[values.name] = robotStates[robot.name]
      delete robotStates[robot.name]
      localStorage.setItem('robotStates', JSON.stringify(robotStates))
    }
    renameInTasks(robot.name, values.name)
    robotSettings[robot.id] = values
    localStorage.setItem('robotSettings', JSON.stringify(robotSettings))
    Object.assign(robot, values)
    fillWho()
    showNotices()
    render()
  })
}

// ---------- полоса дня ----------

const timeline = document.createElement('div')
timeline.id = 'timeline'
timeline.innerHTML = `
  <div class="tl-head"><span>День роботов</span><span class="tl-note"></span></div>
  <div class="tl-bar"><div class="tl-track"></div><div class="tl-marker">${icon('robot')}<span class="zzz"><i>z</i><i>z</i><i>z</i></span></div></div>
  <div class="tl-hours"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>
  <div class="tl-legend">
    <span><i class="working"></i>можно работать</span>
    <span><i class="returning"></i>едут на станцию</span>
    <span><i class="station"></i>кто-то дома</span>
  </div>
`
$('header').after(timeline)

timeline.querySelector('.tl-bar').addEventListener('click', event => {
  const box = event.currentTarget.getBoundingClientRect()
  const part = (event.clientX - box.left) / box.width
  now = Math.min(1435, Math.max(0, Math.round(part * 288) * 5))
  live = false
  render()
})

function showTimeline() {
  timeline.hidden = page !== 'home'
  timeline.querySelector('.tl-note').textContent = getMode(now).info

  // идём по дню шагами по 5 минут и склеиваем одинаковые куски
  const parts = []
  for (let t = 0; t < 1440; t += 5) {
    const id = getMode(t).id
    if (parts.at(-1)?.id === id) parts.at(-1).size++
    else parts.push({ id, size: 1 })
  }

  timeline.querySelector('.tl-track').innerHTML = parts
    .map(part => `<div class="${part.id}" style="flex-grow: ${part.size}"></div>`)
    .join('')
  const marker = timeline.querySelector('.tl-marker')
  marker.style.left = (now / 1440 * 100) + '%'
  // класс = состояние: working, returning или station. Цвет меняет CSS
  marker.className = 'tl-marker ' + getMode(now).id
}

// ---------- настоящее время ----------

const nowButton = document.createElement('button')
nowButton.type = 'button'
nowButton.className = 'now-button'
nowButton.textContent = 'Сейчас'
nowButton.addEventListener('click', () => {
  live = true
  now = clockNow()
  render()
})
clock.before(nowButton)

setInterval(() => {
  if (live && now !== clockNow()) {
    now = clockNow()
    render()
  }
}, 5000)

function render() {
  $('#hours').textContent = toText(now).slice(0, 2)
  $('#minutes').textContent = toText(now).slice(3)
  nowButton.classList.toggle('show', !live)
  showTimeline()
  const mode = getMode(now)
  banner.hidden = page === 'home'
  banner.innerHTML = icon(mode.id)
  banner.append(mode.info)
  title.innerHTML = icon(page) + pages[page]
  form.hidden = page !== 'tasks'
  $('#date-row').hidden = page !== 'home' && page !== 'tasks'
  $('#date-text').textContent = longDate(selectedDate)
  $('#notes').hidden = page !== 'home'
  list.innerHTML = ''
  showRobotList()

  for (const button of nav.children) {
    button.classList.toggle('active', button.dataset.page === page)
  }

  if (page === 'home') showHome()
  if (page === 'robots') showRobots()
  if (page === 'family') showFamily(family)
  if (page === 'tasks') {
    const dayTasks = tasks.filter(task => task.date === selectedDate)
    if (dayTasks.length > 0) showTasks(dayTasks)
    else showText('empty', 'На этот день задач нет')
  }
}

// ---------- выпадающие окошки ----------

function closePopups(except) {
  for (const popup of document.querySelectorAll('.popup.open')) {
    if (popup !== except) popup.classList.remove('open')
  }
}

for (const button of document.querySelectorAll('[data-popup]')) {
  button.addEventListener('click', () => {
    const popup = document.getElementById(button.dataset.popup)
    closePopups(popup)
    popup.classList.toggle('open')
  })
}

// если нажали внутри окошка (например, потянули ползунок) и отпустили снаружи, окошко не закрываем
let pressedInside = false
document.addEventListener('pointerdown', event => {
  pressedInside = Boolean(event.target.closest('.popup-wrap'))
})

document.addEventListener('click', event => {
  if (!event.target.isConnected) return
  if (!event.target.closest('.popup-wrap') && !pressedInside) closePopups()
})

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closePopups()
})

// ---------- список "кто делает" ----------

function fillWho() {
  const box = $('#who-popup')
  box.innerHTML = ''
  const all = [...family, ...robots]
  if (!all.some(item => item.name === who)) who = all[0]?.name ?? ''
  $('#who-text').textContent = who

  for (const [label, items] of [['Семья', family], ['Роботы', robots]]) {
    const heading = document.createElement('small')
    heading.textContent = label
    box.append(heading)

    for (const item of items) {
      const button = document.createElement('button')
      button.type = 'button'
      button.classList.toggle('selected', item.name === who)

      const avatar = document.createElement('span')
      avatar.className = 'avatar'
      avatar.textContent = item.name[0]
      button.append(avatar, item.name)

      button.addEventListener('click', () => {
        who = item.name
        fillWho()
        closePopups()
      })
      box.append(button)
    }
  }
}

// ---------- календарь ----------

function parseDate(text) {
  const [y, m, d] = text.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function longDate(text) {
  const date = parseDate(text)
  return date.toLocaleDateString('ru', { day: 'numeric', month: 'long' }) + ', ' + date.getFullYear()
}

function shortDate(text) {
  return parseDate(text).toLocaleDateString('ru', { day: 'numeric', month: 'long' })
}

let shownMonth = parseDate(selectedDate)

function showCalendar() {
  const year = shownMonth.getFullYear()
  const month = shownMonth.getMonth()
  const name = shownMonth.toLocaleDateString('ru', { month: 'long' })
  $('#cal-title').textContent = name[0].toUpperCase() + name.slice(1) + ' ' + year

  const box = $('#cal-days')
  box.innerHTML = ''

  const empty = (new Date(year, month, 1).getDay() + 6) % 7 // неделя с понедельника
  for (let i = 0; i < empty; i++) box.append(document.createElement('span'))

  const count = new Date(year, month + 1, 0).getDate()
  for (let d = 1; d <= count; d++) {
    const value = toDate(new Date(year, month, d))
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = d
    button.classList.toggle('today', value === toDate(new Date()))
    button.classList.toggle('selected', value === selectedDate)
    button.addEventListener('click', () => pickDate(value))
    box.append(button)
  }
}

function pickDate(value) {
  selectedDate = value
  shownMonth = parseDate(value)
  closePopups()
  showCalendar()
  render()
}

for (const button of document.querySelectorAll('[data-month]')) {
  button.addEventListener('click', () => {
    shownMonth = new Date(shownMonth.getFullYear(), shownMonth.getMonth() + Number(button.dataset.month), 1)
    showCalendar()
  })
}

$('#today').addEventListener('click', () => pickDate(toDate(new Date())))

// ---------- уведомления ----------

const dismissed = new Set()

function getNotices() {
  const result = []

  for (const robot of robots) {
    if (robot.stuckUnder) {
      result.push({ title: robot.name + ': застрял', text: robot.room + ', ' + robot.stuckUnder + '. Нужно вытащить' })
    }
    if (robot.battery < 25) {
      result.push({ title: robot.name + ': низкий заряд', text: 'Осталось ' + robot.battery + '%, пора на станцию' })
    }
  }

  // эти пока выдуманные, потом будут приходить с бэка
  const [first, second] = extraRobots
  if (first) result.push({ title: first.name + ': замена масла', text: 'Плановое обслуживание, запиши на эту неделю' })
  if (second) result.push({ title: second.name + ': проверь фильтр', text: 'Фильтр не чистили 30 дней' })

  return result.filter(notice => !dismissed.has(notice.title))
}

function showNotices() {
  const box = $('#notice-list')
  const notices = getNotices()
  box.innerHTML = ''
  $('#badge').textContent = notices.length || ''

  if (notices.length === 0) {
    box.innerHTML = '<li class="none">Новых уведомлений нет</li>'
  }

  for (const notice of notices) {
    const li = document.createElement('li')
    li.dataset.key = notice.title
    li.innerHTML = `<div><b></b><small></small></div><button type="button" aria-label="Убрать">✕</button>`
    li.querySelector('b').textContent = notice.title
    li.querySelector('small').textContent = notice.text
    li.querySelector('button').addEventListener('click', () => {
      removeSmoothly(li, () => {
        dismissed.add(notice.title)
        showNotices()
      })
    })
    box.append(li)
  }
}

// ---------- события ----------

for (const id in pages) {
  const button = document.createElement('button')
  button.innerHTML = icon(id) + pages[id]
  button.dataset.page = id
  button.addEventListener('click', () => {
    page = id
    render()
  })
  nav.append(button)
}

clock.addEventListener('click', event => {
  const button = event.target.closest('button')
  if (!button) return

  const day = 24 * 60
  now = (now + Number(button.dataset.step) + day) % day
  live = false
  render()
})

form.addEventListener('submit', event => {
  event.preventDefault()
  const input = $('#task-input')
  const text = input.value.trim()
  if (!text) return

  tasks.push({ text, who, date: selectedDate, done: false })
  input.value = ''
  saveTasks()
  render()
})

applyRobotSettings()
fillWho()
showCalendar()
showNotices()
render()
loadRobots()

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

// ---------- панель роботов на узких экранах ----------

const robotsPanel = $('.right')
const robotsToggle = $('.robots-toggle')

function setRobots(open) {
  robotsPanel.classList.toggle('show', open)
  robotsToggle.setAttribute('aria-expanded', open)
}

robotsToggle.addEventListener('click', () => setRobots(!robotsPanel.classList.contains('show')))
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') setRobots(false)
})
document.addEventListener('click', event => {
  if (!event.target.isConnected) return
  if (!event.target.closest('.right, .robots-toggle')) setRobots(false)
})
