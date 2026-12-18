// Русские названия для значений, которые приходят из API и data.js по-английски.
// Если значения в словаре нет (например, комнату вписали сами), оно показывается как есть.

const ru = {
  // комнаты
  'living room': 'Гостиная',
  'kitchen': 'Кухня',
  'bedroom': 'Спальня',
  'bathroom': 'Ванная',
  'hallway': 'Коридор',
  'entrance': 'Прихожая',
  'study': 'Кабинет',
  'balcony': 'Балкон',
  'lobby': 'Холл',
  'open-plan': 'Опенспейс',
  'meeting-room-2': 'Переговорная 2',
  'quiet-room': 'Тихая комната',

  // чем занят робот
  'vacuuming': 'Пылесосит',
  'laundry': 'Стирает',
  'cleaning windows': 'Моет окна',
  'watering plants': 'Поливает растения',

  // под чем застрял
  'standing desk': 'рабочий стол',
  'something': 'что-то',
}

// кнопки выбора комнаты: подпись по-русски, значение как в API
const roomChoices = [
  { label: 'Гостиная', value: 'living room' },
  { label: 'Кухня', value: 'kitchen' },
  { label: 'Спальня', value: 'bedroom' },
  { label: 'Ванная', value: 'bathroom' },
  { label: 'Коридор', value: 'hallway' },
  { label: 'Прихожая', value: 'entrance' },
  { label: 'Кабинет', value: 'study' },
  { label: 'Балкон', value: 'balcony' },
]

// 'kitchen' → 'Кухня'
function t(text) {
  const key = String(text ?? '').trim().toLowerCase()
  if (ru[key]) return ru[key]
  const meeting = key.match(/^meeting-room-(\d+)$/)
  if (meeting) return 'Переговорная ' + meeting[1]
  return text
}
