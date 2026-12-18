const $ = selector => document.querySelector(selector)
const nav = $('#nav')
const list = $('#list')
const title = $('#title')
const banner = $('#banner')
const form = $('#task-form')
const clock = $('#clock')
let now = clockNow()
let live = true // true = показываем настоящее время
const startMinute = now // с этой минуты считаем, как меняется заряд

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
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6L6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>',
  moon: '<path d="M20 14.500A8.500 8.500 0 019.500 4 8.500 8.500 0 1020 14.500z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.200-4.200"/>',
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

// описание под заголовком вкладки
const descriptions = {
  home: 'Главное за день: задачи, роботы и то, что требует внимания',
  tasks: 'Домашние дела на выбранный день и кто за них отвечает',
  robots: 'Состояние, заряд и работа всех роботов в доме',
  family: 'Кто чем занят и сколько дел у каждого',
}

let page = loadPage()

function loadPage() {
  try {
    const saved = localStorage.getItem('page')
    if (Object.hasOwn(pages, saved)) return saved
  } catch {}
  return 'home'
}

function setPage(id) {
  page = id
  try {
    localStorage.setItem('page', id)
  } catch {}
  render()
}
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
