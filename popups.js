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

      // у людей своя аватарка, у роботов первая буква имени
      if (family.includes(item)) {
        button.innerHTML = personAvatar(item)
      } else {
        const avatar = document.createElement('span')
        avatar.className = 'avatar'
        avatar.textContent = item.name[0]
        button.append(avatar)
      }
      button.append(item.name)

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

// сдвинуть выбранный день на n дней (часы перешли через полночь)
function shiftDay(n) {
  const date = parseDate(selectedDate)
  selectedDate = toDate(new Date(date.getFullYear(), date.getMonth(), date.getDate() + n))
  shownMonth = parseDate(selectedDate)
  showCalendar()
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

let dismissed = new Set()
try {
  dismissed = new Set(JSON.parse(localStorage.getItem('dismissed')) || [])
} catch {}
let noticeSig = '' // по нему видно, что набор уведомлений изменился

function getNotices() {
  const result = []

  for (const robot of robots) {
    if (isDead(robot)) {
      result.push({ title: robot.name + ': разрядился', text: t(robot.room) + ', ' + t(robot.stuckUnder) + '. Отнесите на станцию и перезагрузите' })
    } else if (robot.stuckUnder && robot.battery <= 10) {
      const hours = Math.max(1, Math.round(robot.battery / 0.05 / 60))
      result.push({ title: robot.name + ': скоро разрядится', text: 'Застрял: ' + t(robot.room) + ', ' + t(robot.stuckUnder) + '. Заряда ещё примерно на ' + hours + ' ч, нужна помощь' })
    } else if (robot.stuckUnder) {
      result.push({ title: robot.name + ': застрял', text: t(robot.room) + ', ' + t(robot.stuckUnder) + '. Нужно вытащить и перезагрузить' })
    }
    if (!robot.stuckUnder && robot.battery < 25) {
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
  noticeSig = notices.map(notice => notice.title).join('|')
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
        localStorage.setItem('dismissed', JSON.stringify([...dismissed]))
        showNotices()
      })
    })
    box.append(li)
  }
}
