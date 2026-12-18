// ---------- аватарки семьи ----------

// у каждого человека свой рисунок и свой цвет, чтобы по иконке было видно, кто это.
// hue = оттенок цвета (0–360), из него CSS делает фон и цвет линий
const avatarKinds = {
  coder: {
    label: 'С ноутбуком',
    hue: 215,
    // голова и ноутбук перед ним
    svg: '<circle cx="12" cy="6.500" r="3.300"/><rect x="5.500" y="12" width="13" height="7.500" rx="1.500"/><path d="M3.500 21h17M12 15.400v.6"/>',
  },
  mom: {
    label: 'С длинными волосами',
    hue: 335,
    // волосы до плеч обрамляют лицо, сзади пучок
    svg: '<circle cx="12" cy="3.300" r="1.500"/><path d="M7 15.500V10a5 5 0 0110 0v5.500"/><circle cx="12" cy="10.300" r="3"/><path d="M5 22c.7-3 3.300-5 7-5s6.300 2 7 5"/>',
  },
  dad: {
    label: 'В галстуке',
    hue: 170,
    // короткая стрижка, усы и галстук
    svg: '<circle cx="12" cy="8" r="4"/><path d="M8.200 7c1.500-2 6.100-2 7.600 0M10.300 9.900h3.400M5 21.500c0-4 3-7 7-7s7 3 7 7M12 14.500l-1.300 2.200 1.300 4.800 1.300-4.800z"/>',
  },
  girl: {
    label: 'С хвостиками',
    hue: 280,
    // два хвостика по бокам и бантик
    svg: '<circle cx="12" cy="9.500" r="3.500"/><path d="M8.500 8.500L5 6.500l.5 5.500 3-2M15.500 8.500L19 6.500l-.5 5.500-3-2M10.500 4.300l1.500 1 1.500-1v2l-1.500-1-1.500 1zM6.500 21.500c.5-3 2.500-5 5.500-5s5 2 5.500 5"/>',
  },
  boy: {
    label: 'В кепке',
    hue: 25,
    svg: '<circle cx="12" cy="9.500" r="3.500"/><path d="M8.300 8.500a3.700 3.700 0 017.400 0H20M6.500 21c.5-3 2.500-5 5.500-5s5 2 5.500 5"/>',
  },
  elder: {
    label: 'В очках',
    hue: 50,
    svg: '<circle cx="12" cy="4" r="1.600"/><circle cx="12" cy="10" r="4"/><path d="M9 10h.01M15 10h.01M10.200 10h3.600M5.500 21c.6-2.800 3-4.500 6.500-4.500s5.900 1.700 6.500 4.500"/>',
  },
}

// кому какой рисунок, если ещё не выбирали
const defaultAvatars = { Нурсат: 'coder', Мама: 'mom', Папа: 'dad', Сестра: 'girl', Брат: 'boy', Бабушка: 'elder', Дедушка: 'elder' }

function avatarOf(person) {
  if (avatarKinds[person.avatar]) return person.avatar
  if (defaultAvatars[person.name]) return defaultAvatars[person.name]
  // остальным по кругу, начиная с тех, что ещё никому не достались
  const kinds = Object.keys(avatarKinds)
  const used = family.map(p => p.avatar || defaultAvatars[p.name]).filter(Boolean)
  const free = kinds.filter(kind => !used.includes(kind))
  const index = Math.max(0, family.indexOf(person))
  return free[index % (free.length || 1)] || kinds[index % kinds.length]
}

function personAvatar(person, size = '') {
  const kind = avatarKinds[avatarOf(person)]
  return `<span class="pa ${size}" style="--h: ${kind.hue}" title="${kind.label}"><svg viewBox="0 0 24 24" ${iconStyle}>${kind.svg}</svg></span>`
}

// ---------- профиль: кто сейчас за экраном ----------

let me = ''
try {
  me = localStorage.getItem('me') || ''
} catch {}

function currentPerson() {
  return family.find(person => person.name === me) || family[0]
}

function showProfile() {
  const person = currentPerson()
  me = person?.name || ''
  $('#profile-avatar').innerHTML = person ? personAvatar(person) : icon('person')
  $('#profile-name').textContent = person ? person.name : 'Гость'

  const box = $('#profile-list')
  box.innerHTML = ''
  for (const item of family) {
    const button = document.createElement('button')
    button.type = 'button'
    button.classList.toggle('selected', item === person)
    button.innerHTML = personAvatar(item) + '<span></span>'
    button.querySelector('span:last-child').textContent = item.name
    button.addEventListener('click', () => {
      me = item.name
      try {
        localStorage.setItem('me', me)
      } catch {}
      closePopups()
      render()
    })
    box.append(button)
  }
}

// ---------- правая панель: кто сейчас дома ----------

function showHomeBox() {
  const list = $('#home-list')
  const atHome = family.filter(person => isHome(person, now))
  $('#home-count').textContent = atHome.length + ' / ' + family.length
  list.innerHTML = ''

  if (family.length === 0) {
    list.innerHTML = '<li class="none">В семье пока никого нет</li>'
    return
  }

  // сначала те, кто дома
  const sorted = [...family].sort((a, b) => isHome(b, now) - isHome(a, now))
  for (const person of sorted) {
    const home = isHome(person, now)
    const li = document.createElement('li')
    li.classList.toggle('away', !home)
    li.innerHTML = personAvatar(person) + '<div><b></b><small></small></div><span class="presence-dot"></span>'
    li.querySelector('b').textContent = person.name + (person.name === me ? ' (вы)' : '')
    li.querySelector('small').textContent = !home
      ? 'Вернётся в ' + person.back
      : now < toMinutes(person.leave) ? 'Дома, уйдёт в ' + person.leave : 'Дома'
    li.addEventListener('click', () => openPerson(person))
    list.append(li)
  }
}
