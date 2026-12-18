// ---------- события ----------

for (const id in pages) {
  const button = document.createElement('button')
  button.innerHTML = icon(id) + pages[id]
  button.dataset.page = id
  button.addEventListener('click', () => setPage(id))
  nav.append(button)
}

clock.addEventListener('click', event => {
  const button = event.target.closest('button')
  if (!button) return

  const day = 24 * 60
  const next = now + Number(button.dataset.step)
  if (next >= day) shiftDay(1) // перевели через полночь вперёд: наступил следующий день
  if (next < 0) shiftDay(-1)
  now = (next + day) % day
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
