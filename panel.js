// ---------- панель роботов на узких экранах ----------

const robotsPanel = $('.right')
const robotsToggle = $('.robots-toggle')

function setRobots(open) {
  robotsPanel.classList.toggle('show', open)
  robotsToggle.setAttribute('aria-expanded', open)
}

robotsToggle.addEventListener('click', () => setRobots(!robotsPanel.classList.contains('show')))
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') setRobots(false)
})
document.addEventListener('click', event => {
  if (!event.target.isConnected) return
  if (!event.target.closest('.right, .robots-toggle')) setRobots(false)
})
