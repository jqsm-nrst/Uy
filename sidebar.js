// ---------- правая панель: задачи на выбранный день ----------

const sideList = $('#side-task-list')

$('#side-all').addEventListener('click', () => setPage('tasks'))

function showSideTasks() {
  // сначала то, что ещё не сделано
  const dayTasks = tasks
    .filter(task => task.date === selectedDate)
    .sort((a, b) => a.done - b.done)
  const left = dayTasks.filter(task => !task.done).length

  const today = selectedDate === toDate(new Date())
  $('#side-day').textContent = today ? 'На сегодня' : 'На ' + shortDate(selectedDate)
  $('#side-count').textContent = dayTasks.length ? left + ' / ' + dayTasks.length : ''

  sideList.innerHTML = ''
  if (dayTasks.length === 0) {
    const li = document.createElement('li')
    li.className = 'none'
    li.textContent = 'Задач нет, можно отдыхать'
    sideList.append(li)
    return
  }

  for (const task of dayTasks) {
    const li = document.createElement('li')
    li.classList.toggle('checked', task.done)
    li.innerHTML = `
      <input type="checkbox" aria-label="Готово">
      <button type="button" class="side-task"><span></span><small></small></button>
    `
    li.querySelector('span').textContent = task.text
    const exists = [...family, ...robots].some(x => x.name === task.who)
    li.querySelector('small').textContent = !exists ? 'Не назначена' : task.who === me ? 'Вы' : task.who
    li.classList.toggle('mine', task.who === me)

    const problem = !task.done && robotProblem(task.who)
    if (problem) {
      li.classList.add('problem')
      li.querySelector('small').textContent = problem
    }

    const checkbox = li.querySelector('input')
    checkbox.checked = task.done
    checkbox.addEventListener('change', () => {
      task.done = checkbox.checked
      saveTasks()
      render()
    })

    // нажал на текст: открылась вкладка «Задачи» и карточка подсветилась
    li.querySelector('.side-task').addEventListener('click', () => openTask(task))
    sideList.append(li)
  }
}
