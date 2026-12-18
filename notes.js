// ---------- заметки ----------

let notes = []
try {
  notes = JSON.parse(localStorage.getItem('notes')) || []
} catch {}

function saveNotes() {
  localStorage.setItem('notes', JSON.stringify(notes))
  showNotes()
}

function showNotes() {
  const noteList = $('#note-list')
  noteList.innerHTML = ''

  for (const note of notes) {
    const li = document.createElement('li')
    li.dataset.key = keyOf(note)
    li.classList.toggle('checked', note.done)
    li.innerHTML = `
      <input type="checkbox">
      <span></span>
      <button title="Удалить">✕</button>
    `
    li.querySelector('span').textContent = note.text

    const checkbox = li.querySelector('input')
    checkbox.checked = note.done
    checkbox.addEventListener('change', () => {
      note.done = checkbox.checked
      saveNotes()
    })

    li.querySelector('button').addEventListener('click', () => {
      removeSmoothly(li, () => {
        notes = notes.filter(n => n !== note)
        saveNotes()
      })
    })

    noteList.append(li)
  }
}

$('#note-form').addEventListener('submit', event => {
  event.preventDefault()
  const input = $('#note-input')
  const text = input.value.trim()
  if (!text) return

  notes.push({ text, done: false })
  input.value = ''
  saveNotes()
})

showNotes()
