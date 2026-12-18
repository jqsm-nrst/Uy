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
      // вариант: строка или { label, value }, где label это подпись на кнопке
      const choices = field.options.map(option => (typeof option === 'string' ? { label: option, value: option } : option))
      if (field.custom) choices.push({ label: '+ Своя', value: '__custom__' })

      for (const option of choices) {
        const chip = document.createElement('label')
        const radio = document.createElement('input')
        radio.type = 'radio'
        radio.name = field.name
        radio.value = option.value
        radio.checked = option.value === field.value
        const text = document.createElement('span')
        text.textContent = option.label
        // у варианта может быть картинка (аватарка), её ставим перед подписью
        if (option.html) text.insertAdjacentHTML('afterbegin', option.html)
        chip.append(radio, text)
        chips.append(chip)
      }
      wrap.append(chips)

      if (field.custom) {
        const custom = document.createElement('input')
        custom.name = field.name + '-custom'
        custom.placeholder = field.customPlaceholder || 'Своё название'
        custom.maxLength = 30
        custom.hidden = true
        wrap.append(custom)
        wrap.addEventListener('change', () => {
          custom.hidden = wrap.querySelector('input[type="radio"]:checked')?.value !== '__custom__'
          if (!custom.hidden) custom.focus()
        })
      }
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
    for (const field of fields) {
      values[field.name] = (data.get(field.name) ?? field.value ?? '').trim()
      // выбрали «+ Своя»: берём то, что вписали
      if (values[field.name] === '__custom__') values[field.name] = (data.get(field.name + '-custom') ?? '').trim()
    }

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
  if (Array.isArray(saved)) {
    // один раз возвращаем стартовых членов семьи, которых нет в сохранённом списке.
    // Потом удалять людей можно как обычно: они больше не вернутся
    if (localStorage.getItem('familyRestored') !== '1') {
      for (const person of family) {
        if (!saved.some(p => p.name === person.name)) saved.push(person)
      }
      localStorage.setItem('family', JSON.stringify(saved))
      localStorage.setItem('familyRestored', '1')
    }
    family.splice(0, family.length, ...saved)
  }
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
    {
      name: 'avatar',
      label: 'Иконка',
      value: person ? avatarOf(person) : 'boy',
      options: Object.entries(avatarKinds).map(([value, kind]) => ({ label: kind.label, value, html: personAvatar({ avatar: value }, 'small') })),
    },
  ], values => {
    if (!values.name) return 'Напиши имя'
    if (nameTaken(values.name, person)) return 'Такое имя уже есть'
    if (!values.leave || !values.back) return 'Укажи оба времени'
    if (values.leave >= values.back) return 'Уйти надо раньше, чем прийти'
    if (person) {
      renameInTasks(person.name, values.name)
      if (me === person.name) me = values.name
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

// комнаты, которые добавили сами, чтобы они оставались в списке
let customRooms = []
try {
  customRooms = JSON.parse(localStorage.getItem('customRooms')) || []
} catch {}

function roomOptions(current) {
  const options = [...roomChoices, ...customRooms.map(room => ({ label: room, value: room }))]
  // комната, которую робот получил с сервера, остаётся выбранной кнопкой
  if (current && !options.some(option => option.value === current)) {
    options.unshift({ label: t(current), value: current })
  }
  return options
}

function editRobot(robot) {
  const options = roomOptions(robot.room)

  openForm('Настройки робота', [
    { name: 'name', label: 'Имя', value: robot.name },
    { name: 'room', label: 'Комната', value: robot.room, options, custom: true, customPlaceholder: 'Например, гараж' },
  ], values => {
    if (!values.name) return 'Напиши имя'
    if (!values.room) return 'Выбери комнату или впиши свою'
    if (nameTaken(values.name, robot)) return 'Такое имя уже есть'
    if (!options.some(option => option.value === values.room)) {
      customRooms.push(values.room)
      localStorage.setItem('customRooms', JSON.stringify(customRooms))
    }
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
