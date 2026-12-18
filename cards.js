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
  robot.baseMinute = absMinute()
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
    li.querySelector('.job').textContent = robotDoing(robot)
    li.querySelector('.state').textContent = robotStatus(robot, mode)
    const bat = document.createElement('span')
    bat.className = 'bat ' + batteryLevel(robot.battery)
    bat.textContent = robot.battery + '%'
    li.querySelector('.state').append(bat)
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

function showFamily(people) {
  const day = selectedDate === toDate(new Date()) ? 'сегодня' : shortDate(selectedDate)

  people.forEach(person => {
    const home = isHome(person, now)
    const li = card(`
      <b>${personAvatar(person)}<span class="name"></span></b>
      <p>Уходит в ${person.leave}, приходит в ${person.back}</p>
      <p class="presence${home ? ' home' : ''}">${home ? 'Сейчас дома' : 'Сейчас не дома'}</p>
    `)
    li.querySelector('.name').textContent = person.name
    li.dataset.key = keyOf(person)
    if (page !== 'family') return

    // на вкладке «Семья» над статусом показываем, какие у человека дела на выбранный день
    li.querySelector('.presence').before(personTasks(person, day))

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

// список дел человека: галочкой можно сразу отметить, что сделано
function personTasks(person, day) {
  const own = tasks.filter(task => task.date === selectedDate && task.who === person.name)
  const left = own.filter(task => !task.done).length

  const box = document.createElement('div')
  box.className = 'person-tasks'
  box.innerHTML = '<small></small><ul></ul>'
  box.querySelector('small').textContent = own.length === 0
    ? 'Дел на ' + day + ' нет'
    : 'Дела на ' + day + ' · ' + (left === 0 ? 'всё готово' : 'осталось ' + left + ' из ' + own.length)

  for (const task of own) {
    const item = document.createElement('li')
    item.classList.toggle('checked', task.done)
    item.innerHTML = '<label><input type="checkbox"><span></span></label>'
    item.querySelector('span').textContent = task.text
    const checkbox = item.querySelector('input')
    checkbox.checked = task.done
    checkbox.addEventListener('change', () => {
      task.done = checkbox.checked
      saveTasks()
      render()
    })
    box.querySelector('ul').append(item)
  }

  if (own.length === 0) box.querySelector('ul').remove()
  return box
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

// Время для заряда считаем сплошным: день из календаря + минуты на часах.
// Раньше брались только минуты, и после полуночи 00:30 оказывалось «раньше» 19:00,
// заряд считался назад и убывал, хотя роботы стояли на станции
const startDay = toDate(new Date())

function absMinute() {
  const days = Math.round((parseDate(selectedDate) - parseDate(startDay)) / 86400000)
  return days * 1440 + now
}

function modeAt(modes, minute) {
  return modes[((minute % 1440) + 1440) % 1440]
}

function updateBatteries() {
  const modes = modesOfDay()
  for (const robot of robots) {
    robot.base ??= robot.battery
    // заряд из API считаем зарядом на 00:00 сегодняшнего дня и дальше идём только вперёд.
    // Раньше точкой отсчёта была минута открытия страницы, и утро того же дня считалось
    // назад от вечера: заряд упирался в 0 и ночью на станции не рос
    robot.baseMinute ??= 0
    const from = robot.baseMinute
    // дальше двух суток не считаем: к тому времени заряд давно упрётся в 0 или 100
    const to = Math.max(from - 2880, Math.min(from + 2880, absMinute()))
    let level = robot.base
    if (to >= from) {
      for (let minute = from; minute < to; minute++) {
        level = Math.min(100, Math.max(0, level + batteryRate(robot, modeAt(modes, minute))))
      }
    } else {
      for (let minute = from - 1; minute >= to; minute--) {
        level = Math.min(100, Math.max(0, level - batteryRate(robot, modeAt(modes, minute))))
      }
    }
    robot.battery = Math.round(level)
  }
}

// страница «Роботы», карточка нужного робота прокручивается в центр и мигает
function openRobot(robot) {
  setPage('robots')
  flash([...document.querySelectorAll('#list [data-robot]')].find(el => el.dataset.robot === robot.name))
}

// к какой группе в сводке относится робот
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

// чем робот занят: работу (пылесосит, стирает...) показываем, только пока он работает.
// На станции, в дороге или выключенный он ничего не делает
function robotDoing(robot) {
  const group = robotGroup(robot, getMode(now))
  if (group === 'working') return t(robot.job) + ' · ' + t(robot.room)
  if (group === 'help') return t(robot.room)
  return groupNames[group]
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

// уровень заряда для цвета: полный зелёный, средний жёлтый, мало красный
function batteryLevel(battery) {
  if (battery >= 60) return 'bat-full'
  if (battery >= 25) return 'bat-mid'
  return 'bat-low'
}

function showRobotList() {
  const robotList = $('#robot-list')
  const mode = getMode(now)

  // сводка из трёх чисел
  const groups = { help: [], working: [], returning: [], station: [], inactive: [] }
  for (const robot of robots) groups[robotGroup(robot, mode)].push(robot)
  const low = robots.filter(r => r.battery < 25).length
  const stats = [
    [groups.working.length, 'работают', groups.working.length ? 'good' : ''],
    [groups.station.length + groups.returning.length, 'на станции', ''],
    [low, 'мало заряда', low ? 'bad' : 'good'],
    [groups.help.length, 'нужна помощь', groups.help.length ? 'bad' : 'good'],
  ]
  const summary = $('#robot-summary')
  summary.innerHTML = ''
  for (const [value, label, tone] of stats) {
    const box = document.createElement('div')
    box.className = ('stat ' + tone).trim()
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
      li.className = ['rob', 'g-' + group, robotStates[robot.name] || '', robot.battery < 25 ? 'low' : '', batteryLevel(robot.battery).replace('bat', 'lvl')].join(' ').replace(/\s+/g, ' ').trim()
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
}
