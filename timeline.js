// ---------- полоса дня ----------

const timeline = document.createElement('div')
timeline.id = 'timeline'
timeline.innerHTML = `
  <div class="tl-head"><span>День роботов</span><span class="tl-note"></span></div>
  <div class="tl-bar">
    <div class="tl-track"></div>
    <div class="tl-marker">${icon('robot')}<svg class="zzz" viewBox="0 7 28 21" aria-hidden="true">
      <circle cx="2.5" cy="25" r="1.6"/>
      <circle cx="6.5" cy="22" r="1.9"/>
      <path d="M10.5 15.8l4-.7-3.6 4.9 4.4-.7" stroke-width="2.6"/>
      <path d="M18.5 10.6l5.6-1-5 6.9 6-1" stroke-width="3"/>
    </svg></div>
    <div class="tl-tip"></div>
  </div>
  <div class="tl-hours"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>
  <div class="tl-legend">
    <span><i class="working"></i>можно работать</span>
    <span><i class="returning"></i>едут на станцию</span>
    <span><i class="station"></i>кто-то дома</span>
  </div>
`
$('.page-head').after(timeline)

// Полосу можно кликнуть или тянуть маркер. Над курсором всплывает время,
// а у отметок ещё и кто уходит или приходит.
const bar = timeline.querySelector('.tl-bar')
const tip = timeline.querySelector('.tl-tip')
let tlEvents = [] // отметки уходов и приходов: { min, label }
let dragging = false
let renderQueued = false

// пока тянем, перерисовываем не чаще одного раза за кадр
function scheduleRender() {
  if (renderQueued) return
  renderQueued = true
  requestAnimationFrame(() => {
    renderQueued = false
    render()
  })
}

function barPosition(event) {
  const box = bar.getBoundingClientRect()
  const x = Math.min(box.width, Math.max(0, event.clientX - box.left))
  return { x, width: box.width, minute: Math.min(1435, Math.round(x / box.width * 288) * 5) }
}

function showTip(event) {
  const { x, width, minute } = barPosition(event)
  const near = tlEvents.find(item => Math.abs(item.min / 1440 * width - x) < 8)
  tip.textContent = near ? toText(near.min) + ' · ' + near.label : toText(minute)
  tip.style.left = x + 'px'
  tip.classList.add('show')
}

function dragTo(event) {
  now = barPosition(event).minute
  live = false
  scheduleRender()
}

function stopDrag() {
  dragging = false
  bar.classList.remove('dragging')
}

bar.addEventListener('pointerdown', event => {
  dragging = true
  bar.setPointerCapture(event.pointerId)
  bar.classList.add('dragging')
  showTip(event)
  dragTo(event)
})
bar.addEventListener('pointermove', event => {
  showTip(event)
  if (dragging) dragTo(event)
})
bar.addEventListener('pointerup', event => {
  stopDrag()
  if (event.pointerType !== 'mouse') tip.classList.remove('show')
})
bar.addEventListener('pointercancel', () => {
  stopDrag()
  tip.classList.remove('show')
})
bar.addEventListener('pointerleave', () => {
  if (!dragging) tip.classList.remove('show')
})

function showTimeline() {
  timeline.hidden = page !== 'home'
  timeline.querySelector('.tl-note').textContent = getMode(now).info

  // идём по дню шагами по 5 минут и склеиваем одинаковые куски
  const parts = []
  for (let minute = 0; minute < 1440; minute += 5) {
    const id = modesOfDay()[minute].id
    if (parts.at(-1)?.id === id) parts.at(-1).size++
    else parts.push({ id, size: 1 })
  }

  // цветной кусок сразу после другого цветного (жёлтый после зелёного) помечаем join-left:
  // CSS подсовывает его под скруглённый край предыдущего
  const colored = part => part && part.id !== 'station'
  timeline.querySelector('.tl-track').innerHTML = parts
    .map((part, i) => {
      const join = colored(parts[i - 1]) && colored(part) ? 'join-left' : ''
      return `<div class="${part.id} ${join}" style="flex-grow: ${part.size}"></div>`
    })
    .join('')
  // отметки: во сколько кто уходит и приходит
  tlEvents = family.flatMap(person => [
    { min: toMinutes(person.leave), label: person.name + ' уходит' },
    { min: toMinutes(person.back), label: person.name + ' приходит' },
  ])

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
// «Сейчас» возвращает и время, и сегодняшний день
nowButton.addEventListener('click', () => {
  live = true
  now = clockNow()
  if (selectedDate !== toDate(new Date())) pickDate(toDate(new Date()))
  render()
})
clock.before(nowButton)

setInterval(() => {
  if (live && now !== clockNow()) {
    // настоящие часы перешли через полночь: если смотрели «сегодня», переходим на новый день
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    if (clockNow() < now && selectedDate === toDate(yesterday)) shiftDay(1)
    now = clockNow()
    render()
  }
}, 5000)

function render() {
  updateBatteries()
  $('#hours').textContent = toText(now).slice(0, 2)
  $('#minutes').textContent = toText(now).slice(3)
  nowButton.classList.toggle('show', !live)
  showTimeline()
  const mode = getMode(now)
  banner.hidden = page === 'home'
  banner.innerHTML = icon(mode.id)
  banner.append(mode.info)
  title.textContent = pages[page]
  showProfile()
  // на Обзоре здороваемся с тем, кто сейчас за экраном
  $('#subtitle').textContent = (page === 'home' && me ? 'Привет, ' + me + '! ' : '') + descriptions[page]
  form.hidden = page !== 'tasks'
  // дата справа от заголовка; на вкладке «Роботы» день не важен
  $('.date-wrap').hidden = page === 'robots'
  $('#date-text').textContent = longDate(selectedDate)
  $('#robots-box').hidden = page !== 'home'
  list.innerHTML = ''
  showRobotList()
  showSideTasks()
  showHomeBox()
  showWeather()
  if (getNotices().map(notice => notice.title).join('|') !== noticeSig) showNotices()

  for (const button of nav.children) {
    button.classList.toggle('active', button.dataset.page === page)
  }

  if (page === 'robots') showRobots()
  if (page === 'family') showFamily(family)
  if (page === 'tasks') {
    const dayTasks = tasks.filter(task => task.date === selectedDate)
    if (dayTasks.length > 0) showTasks(dayTasks)
    else showText('empty', 'На этот день задач нет')
  }
}
