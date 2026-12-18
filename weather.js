// ---------- город и погода в шапке ----------

// Погода от Open-Meteo: бесплатно, без ключа. Берём прогноз по часам,
// поэтому погода следует за часами и календарём сайта: передвинул время, увидел прогноз на него.

// города с районами; lat/lon = примерный центр района
const cities = [
  {
    name: 'Алматы', lat: 43.238, lon: 76.946,
    districts: [
      ['Алмалинский', 43.252, 76.917], ['Ауэзовский', 43.226, 76.853], ['Бостандыкский', 43.212, 76.913],
      ['Жетысуский', 43.289, 76.944], ['Медеуский', 43.234, 76.978], ['Наурызбайский', 43.190, 76.800],
      ['Турксибский', 43.330, 76.970], ['Алатауский', 43.272, 76.820],
    ],
  },
  {
    name: 'Астана', lat: 51.128, lon: 71.430,
    districts: [
      ['Алматинский', 51.150, 71.500], ['Байконур', 51.170, 71.450], ['Есильский', 51.100, 71.430],
      ['Сарыарка', 51.180, 71.400], ['Нура', 51.070, 71.400],
    ],
  },
  {
    name: 'Шымкент', lat: 42.317, lon: 69.590,
    districts: [
      ['Абайский', 42.340, 69.560], ['Аль-Фарабийский', 42.320, 69.600], ['Енбекшинский', 42.300, 69.620],
      ['Каратауский', 42.360, 69.640], ['Туран', 42.280, 69.560],
    ],
  },
  {
    name: 'Кызылорда', lat: 44.853, lon: 65.509,
    districts: [
      ['Центр', 44.853, 65.509], ['Левобережье', 44.815, 65.520], ['Северная часть', 44.885, 65.500],
      ['Тасбогет', 44.770, 65.555], ['Акжарма', 44.857, 65.357],
    ],
  },
]

// иконки погоды в том же стиле, что и остальные
Object.assign(icons, {
  pin: '<path d="M12 21s-6.500-5.700-6.500-11a6.500 6.500 0 0113 0C18.500 15.300 12 21 12 21z"/><circle cx="12" cy="10" r="2.300"/>',
  thermo: '<path d="M14 14.800V5a2 2 0 10-4 0v9.800a4 4 0 104 0zM12 10v6.500"/>',
  clear: icons.sun,
  night: icons.moon,
  partly: '<path d="M8 2.500V4M3.200 7.500H2M4.300 3.800l1 1M11.700 3.800l-1 1M4.800 10.800a3.500 3.500 0 016.400-3.300"/><path d="M9 20a3.500 3.500 0 01-.400-7A5 5 0 0118.300 12a3.500 3.500 0 01-.300 8z"/>',
  cloud: '<path d="M7 18.500a4 4 0 01-.500-7.970A6 6 0 0118 9.500a4.500 4.500 0 01-.500 9z"/>',
  fog: '<path d="M7 12a4 4 0 01-.200-7.990A6 6 0 0118 5a3.500 3.500 0 01-.500 7M4 16h16M6 20h12"/>',
  drizzle: '<path d="M7 14a4 4 0 01-.500-7.970A6 6 0 0118 5a4.500 4.500 0 01-.500 9zM9 18v1.500M15 18v1.500M12 20v1.500"/>',
  rain: '<path d="M7 14a4 4 0 01-.500-7.970A6 6 0 0118 5a4.500 4.500 0 01-.500 9zM8.500 17l-1 3.500M12.500 17l-1 3.500M16.500 17l-1 3.500"/>',
  snow: '<path d="M7 14a4 4 0 01-.500-7.970A6 6 0 0118 5a4.500 4.500 0 01-.500 9zM8 18h.01M12 18h.01M16 18h.01M10 21h.01M14 21h.01"/>',
  storm: '<path d="M7 14a4 4 0 01-.500-7.970A6 6 0 0118 5a4.500 4.500 0 01-.500 9zM13 14l-2.500 3.500h3L11 21"/>',
})

// код погоды WMO → иконка и подпись
function weatherKind(code, isDay) {
  if (code === 0) return isDay ? ['clear', 'Ясно'] : ['night', 'Ясно']
  if (code <= 2) return isDay ? ['partly', 'Переменная облачность'] : ['cloud', 'Переменная облачность']
  if (code === 3) return ['cloud', 'Облачно']
  if (code <= 48) return ['fog', 'Туман']
  if (code <= 57) return ['drizzle', 'Морось']
  if (code <= 67 || (code >= 80 && code <= 82)) return ['rain', 'Дождь']
  if (code <= 77 || code === 85 || code === 86) return ['snow', 'Снег']
  return ['storm', 'Гроза']
}

// ---------- выбранное место ----------

let place = null
try {
  place = JSON.parse(localStorage.getItem('place'))
} catch {}
if (place?.city === 'Москва') place = null
if (!place?.lat) place = { city: cities[0].name, district: '', lat: cities[0].lat, lon: cities[0].lon }

function savePlace(value) {
  place = value
  localStorage.setItem('place', JSON.stringify(place))
  closePopups()
  showPlace()
  loadWeather()
}

function showPlace() {
  $('#place-city').textContent = place.city
  $('#place-district').textContent = place.district
  $('#place-button').title = place.city + (place.district ? ', ' + place.district : '')
}

// ---------- окошко выбора: города → районы, плюс поиск любого города ----------

const placeList = $('#place-list')
const placeSearch = $('#place-search')
let openedCity = null // город, у которого сейчас показаны районы

function placeRow(title, sub, selected, onClick) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'place-row'
  button.classList.toggle('selected', selected)
  button.innerHTML = '<span><b></b><small></small></span>'
  button.querySelector('b').textContent = title
  button.querySelector('small').textContent = sub
  button.addEventListener('click', onClick)
  placeList.append(button)
  return button
}

function placeHeading(text) {
  const small = document.createElement('small')
  small.className = 'place-heading'
  small.textContent = text
  placeList.append(small)
}

function showPlaceList() {
  placeList.innerHTML = ''

  if (openedCity) {
    const back = document.createElement('button')
    back.type = 'button'
    back.className = 'place-back'
    back.textContent = '‹ Все города'
    back.addEventListener('click', () => {
      openedCity = null
      showPlaceList()
    })
    placeList.append(back)

    placeHeading(openedCity.name + ': районы')
    placeRow('Весь город', '', place.city === openedCity.name && !place.district, () =>
      savePlace({ city: openedCity.name, district: '', lat: openedCity.lat, lon: openedCity.lon }))
    for (const [name, lat, lon] of openedCity.districts) {
      placeRow(name, '', place.city === openedCity.name && place.district === name, () =>
        savePlace({ city: openedCity.name, district: name, lat, lon }))
    }
    return
  }

  placeHeading('Города')
  for (const city of cities) {
    const row = placeRow(city.name, city.districts.length + ' районов', place.city === city.name, () => {
      openedCity = city
      showPlaceList()
    })
    row.classList.add('has-more')
  }
}

// поиск любого города через геокодер Open-Meteo; районов у найденных нет
let searchTimer = 0
placeSearch.addEventListener('input', () => {
  clearTimeout(searchTimer)
  const text = placeSearch.value.trim()
  if (text.length < 2) {
    showPlaceList()
    return
  }
  searchTimer = setTimeout(() => findCity(text), 300)
})

async function findCity(text) {
  try {
    const url = 'https://geocoding-api.open-meteo.com/v1/search?count=6&language=ru&format=json&name=' + encodeURIComponent(text)
    const data = await (await fetch(url)).json()
    if (placeSearch.value.trim() !== text) return // пока ждали ответ, ввели другое

    placeList.innerHTML = ''
    placeHeading('Найдено')
    if (!data.results?.length) {
      const empty = document.createElement('p')
      empty.className = 'place-empty'
      empty.textContent = 'Ничего не нашлось'
      placeList.append(empty)
      return
    }
    for (const found of data.results) {
      const sub = [found.admin1, found.country].filter(Boolean).join(', ')
      placeRow(found.name, sub, false, () => {
        placeSearch.value = ''
        openedCity = null
        savePlace({ city: found.name, district: '', lat: found.latitude, lon: found.longitude })
      })
    }
  } catch {
    placeList.innerHTML = '<p class="place-empty">Поиск сейчас не работает</p>'
  }
}

// открыли окошко: сразу показываем районы текущего города
$('#place-button').addEventListener('click', () => {
  openedCity = cities.find(city => city.name === place.city && place.district) || null
  placeSearch.value = ''
  showPlaceList()
})

// ---------- прогноз ----------

let forecast = null // { key, loaded, time: { '2026-12-18T14:00': [temp, code] }, sun: { '2026-12-18': [восход, заход] } }
try {
  forecast = JSON.parse(localStorage.getItem('forecast'))
} catch {}

function placeKey() {
  return place.lat.toFixed(3) + ',' + place.lon.toFixed(3)
}

async function loadWeather() {
  const key = placeKey()
  // свежий прогноз для этого места уже есть (моложе 30 минут), заново не грузим
  if (forecast?.key === key && forecast.sun && Date.now() - forecast.loaded < 30 * 60 * 1000) {
    showWeather()
    return
  }
  try {
    const url = 'https://api.open-meteo.com/v1/forecast?hourly=temperature_2m,weather_code&daily=sunrise,sunset' +
      '&timezone=auto&past_days=7&forecast_days=16&latitude=' + place.lat + '&longitude=' + place.lon
    const res = await fetch(url)
    if (!res.ok) throw new Error('код ' + res.status)
    const data = await res.json()
    if (key !== placeKey()) return // пока грузили, выбрали другое место

    const time = {}
    data.hourly.time.forEach((t, i) => {
      time[t] = [Math.round(data.hourly.temperature_2m[i]), data.hourly.weather_code[i]]
    })
    // восход и заход по дням, в минутах от начала дня: '2026-12-18' → [487, 1024]
    const sun = {}
    data.daily.time.forEach((day, i) => {
      sun[day] = [toMinutes(data.daily.sunrise[i].slice(11)), toMinutes(data.daily.sunset[i].slice(11))]
    })
    forecast = { key, loaded: Date.now(), time, sun }
    try {
      localStorage.setItem('forecast', JSON.stringify(forecast))
    } catch {}
  } catch (error) {
    console.error('Погода не загрузилась:', error)
  }
  showWeather()
}

// погода на выбранный день и час на часах сайта
function showWeather() {
  const box = $('#weather')
  const hour = String(Math.floor(now / 60)).padStart(2, '0')
  const item = forecast?.key === placeKey() && forecast.time[selectedDate + 'T' + hour + ':00']
  box.hidden = !item
  if (!item) return

  const [temp, code] = item
  // день или ночь решаем по точному времени восхода и захода, с точностью до минуты
  const sun = forecast.sun?.[selectedDate]
  const isDay = sun ? now >= sun[0] && now < sun[1] : now >= 7 * 60 && now < 18 * 60
  const [kind, text] = weatherKind(code, isDay)
  const sign = temp > 0 ? '+' : temp < 0 ? '−' : ''
  // перерисовываем, только если что-то поменялось (render зовётся часто, например пока тянут полосу)
  const sig = kind + temp + selectedDate
  if (box.dataset.sig === sig) return
  box.dataset.sig = sig
  box.innerHTML = icon(kind) + icon('thermo') + '<span></span>'
  box.querySelector('span').textContent = sign + Math.abs(temp) + '°'
  box.title = text + ', ' + sign + Math.abs(temp) + '°' +
    (sun ? '\nВосход ' + toText(sun[0]) + ' · Закат ' + toText(sun[1]) : '')
}

$('#place-icon').outerHTML = icon('pin')
showPlace()
loadWeather()
setInterval(loadWeather, 30 * 60 * 1000)
