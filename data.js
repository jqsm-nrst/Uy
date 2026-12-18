// Роботы, которых нет в API, добавляем сами
const extraRobots = [
  { name: 'Bubbles', job: 'laundry', battery: 72, room: 'bathroom' },
  { name: 'Sparkle', job: 'cleaning windows', battery: 54, room: 'living room' },
  { name: 'Sprout', job: 'watering plants', battery: 91, room: 'balcony' },
]

// leave = во сколько уходит, back = во сколько приходит
const family = [
  { name: 'Нурсат', emoji: '👨‍💻', leave: '09:00', back: '18:30' },
  { name: 'Мама', emoji: '👩', leave: '08:30', back: '17:00' },
  { name: 'Папа', emoji: '👨', leave: '08:00', back: '19:00' },
  { name: 'Сестра', emoji: '👧', leave: '07:40', back: '15:30' },
]

const startTasks = [
  { text: 'Пропылесосить гостиную', who: 'Dusty', done: false },
  { text: 'Приготовить ужин', who: 'Мама', done: false },
  { text: 'Купить продукты', who: 'Мама', done: false },
  { text: 'Полить цветы', who: 'Sprout', done: true },
]

const colors = ['blue', 'purple', 'yellow', 'pink', 'green']