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
    if (robot.stuckUnder) freeRobot(robot)
    render()
  }, 3000)
}

// человек достал робота и перезагрузил: он больше не застрял
function freeRobot(robot) {
  robot.stuckUnder = null
  robot.status = robot.battery > 0 ? 'cleaning' : 'docked' // разряженного несут на станцию
  robot.base = robot.battery // заряд дальше считаем от этого момента
  robot.baseMinute = now
}

// застрял и заряд кончился
function isDead(robot) {
  return !!robot.stuckUnder && robot.battery <= 0
}

function robotStatus(robot, mode) {
  if (restarting.has(robot)) return 'Перезагружается...'
  if (robotStates[robot.name] === 'sleep') return 'Спит'
  if (robotStates[robot.name] === 'off') return 'Выключен'
  if (isDead(robot)) return 'Разрядился: стоит не на станции'
  if (robot.stuckUnder) return 'Застрял: ' + t(robot.stuckUnder)
  if (mode.id === 'working' && robot.status) return statusNames[robot.status] || robot.status
  return mode.text
}

function robotProblem(name) {
  const robot = robots.find(r => r.name === name)
  if (!robot) return ''
  if (robotStates[robot.name] === 'sleep') return name + ' спит, задачу не начнёт'
  if (robotStates[robot.name] === 'off') return name + ' выключен, задачу не начнёт'
  if (isDead(robot)) return name + ' не справится: он разрядился'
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

function card(html) {
  const li = document.createElement('li')
  li.innerHTML = html
  list.append(li)
  return li
}

function showRobots() {
  const mode = getMode(now)

  for (const robot of robots) {
    const li = card(`
      <b>${icon('robot')}<span class="name"></span></b>
      <p class="job"></p>
      <p class="state"></p>
    `)
    li.dataset.robot = robot.name
    li.querySelector('.name').textContent = robot.name
    li.querySelector('.job').textContent = t(robot.job) + ' · ' + t(robot.room)
    li.querySelector('.state').textContent = robotStatus(robot, mode) + ' · ' + robot.battery + '%'
    addRobotButtons(li, robot)
  }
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
  people.forEach(person => {
    const li = card(`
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
  items.forEach(task => {
    const li = card(`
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

// Заряд зависит от времени на часах. Отправная точка: заряд в минуту запуска
// страницы, дальше проходим минуты до выбранного времени: на станции заряжается,
// в работе и в дороге тратится, спящие и выключенные не меняются.
let modeCache = { key: '', modes: [] }

function modesOfDay() {
  const key = JSON.stringify(family.map(person => [person.leave, person.back]))
  if (modeCache.key !== key) {
    const modes = []
    for (let minute = 0; minute < 1440; minute++) modes.push(getMode(minute))
    modeCache = { key, modes }
  }
  return modeCache.modes
}

function batteryRate(robot, mode) {
  if (robot.stuckUnder) return -0.05
  const group = robotGroup(robot, mode)
  if (group === 'station') return 0.3
  if (group === 'inactive') return 0
  return -0.12
}

function updateBatteries() {
  const modes = modesOfDay()
  for (const robot of robots) {
    robot.base ??= robot.battery
    robot.baseMinute ??= startMinute
    const from = robot.baseMinute
    let level = robot.base
    if (now >= from) {
      for (let minute = from; minute < now; minute++) {
        level = Math.min(100, Math.max(0, level + batteryRate(robot, modes[minute])))
      }
    } else {
      for (let minute = from - 1; minute >= now; minute--) {
        level = Math.min(100, Math.max(0, level - batteryRate(robot, modes[minute])))
      }
    }
    robot.battery = Math.round(level)
  }
}

// страница «Роботы», карточка нужного робота прокручивается в центр и мигает
function openRobot(robot) {
  if (typeof setRobots === 'function') setRobots(false)
  setPage('robots')
  const target = [...document.querySelectorAll("#list [data-robot]")].find(el => el.dataset.robot === robot.name)
  if (!target) return
  target.scrollIntoView({ block: 'center', behavior: 'smooth' })
  target.classList.add('flash')
  setTimeout(() => target.classList.remove('flash'), 1600)
}

// к какой группе в правой панели относится робот
function robotGroup(robot, mode) {
  if (restarting.has(robot) || robotStates[robot.name]) return 'inactive'
  if (robot.stuckUnder) return 'help'
  if (mode.id === 'returning') return 'returning'
  if (mode.id === 'working' && robot.status !== 'docked') return 'working'
  return 'station'
}

const groupNames = {
  help: 'Нужна помощь',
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
  if (isDead(robot)) return 'разрядился'
  if (robot.stuckUnder) return 'застрял'
  if (robot.battery < 25 && group !== 'station') return 'пора на станцию'
  if (group === 'station') return robot.battery < 100 ? 'заряжается' : 'на станции'
  return t(robot.room)
}

const ringLength = 2 * Math.PI * 15

function showRobotList() {
  const robotList = $('#robot-list')
  const panel = $('.right')
  const scrolls = [robotList.scrollTop, panel.scrollTop]
  const mode = getMode(now)

  // сводка из трёх чисел
  const groups = { help: [], working: [], returning: [], station: [], inactive: [] }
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
  for (const group of ['help', 'working', 'returning', 'station', 'inactive']) {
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

      // нажал на робота: открылась страница «Роботы» и его карточка подсветилась
      li.tabIndex = 0
      li.setAttribute('role', 'button')
      li.setAttribute('aria-label', 'Открыть ' + robot.name)
      li.addEventListener('click', () => openRobot(robot))
      li.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          openRobot(robot)
        }
      })
      robotList.append(li)
    }
  }

  robotList.scrollTop = scrolls[0]
  panel.scrollTop = scrolls[1]
}
