import {
  STORAGE_KEY,
  TYPES,
  uuid,
  dateKey,
  dateOffset,
  initialState,
  restore,
  summarize,
  upsert,
  validDate,
} from './src/model.js'
import { pages, home, journal, trends, prevention, esc } from './src/views.js'
import { icon } from './src/art.js'
import { dialog, modal, editForm, preferences, about, formError } from './src/forms.js'
import { mountGlass } from './src/glass.js'

const $ = (s) => document.querySelector(s)
const motion = matchMedia('(prefers-reduced-motion: reduce)')
let state = initialState(),
  stored = null,
  locked = false
let key = dateKey(),
  currentDate = key,
  filter = 'all',
  limit = 14,
  length = 7
let view, glass, demo, timer, sensorController
const still = () => motion.matches || state.settings.still

function toast(msg) {
  clearTimeout(timer)
  $('.toast').textContent = msg
  timer = setTimeout(() => ($('.toast').textContent = ''), 3500)
}

function fail(message) {
  if (dialog.open) formError(message)
  else toast(message)
}

function download(data) {
  const file = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = file
  a.download = `picon-counter-${dateKey()}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(file), 2000)
}

function read() {
  try {
    stored = localStorage.getItem(STORAGE_KEY)
    state = stored === null ? initialState() : restore(JSON.parse(stored))
    locked = false
    $('#storage').innerHTML = ''
  } catch {
    locked = true
    $('#storage').innerHTML =
      `<div class="notice">Journal inaccessible. Écriture suspendue pour protéger les données.
      ${stored !== null ? '<button data-action="rescue">Télécharger le fichier original</button>' : 'Autorisez le stockage local puis rechargez la page.'}</div>`
  }
}

// On vérifie l'instantané avant chaque écriture. Une erreur laisse l'état affiché intact.
function change(edit, message, options = {}) {
  if (locked && !options.replace) {
    fail('Écriture suspendue. Consultez le message en haut de page.')
    return false
  }
  try {
    if (localStorage.getItem(STORAGE_KEY) !== stored) {
      dialog.close()
      read()
      render()
      toast('Journal modifié ailleurs. Vérifiez les données puis réessayez.')
      return false
    }
    const next = structuredClone(state)
    const result = edit(next) ?? next
    const raw = options.clear ? null : JSON.stringify(result)
    if (options.clear) localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, raw)
    state = result
    stored = raw
    locked = false
    $('#storage').innerHTML = ''
  } catch {
    fail('Enregistrement impossible. Vérifiez l’espace disponible et le stockage local.')
    return false
  }
  if (options.date) key = options.date
  if (dialog.open) dialog.close()
  if (options.pour && view === 'suivi') window.scrollTo(0, 0)
  render(options.pour)
  if (message) toast(message)
  return true
}

function render(pour = false) {
  const hash = location.hash.slice(1)
  view = Object.hasOwn(pages, hash) ? hash : hash === 'urgence' ? 'prevention' : 'suivi'
  document.body.classList.toggle('still', still())
  document.title = pages[view][1] + ' · Picon Counter'
  const focus = document.activeElement
  const restoreAction = focus?.dataset.action
  glass?.dispose()
  glass = null
  $('nav').innerHTML = Object.entries(pages)
    .map(
      ([v, [glyph, label]]) =>
        `<a href="#${v}" ${view === v ? 'aria-current="page"' : ''}>${icon(glyph, 19)}${label}</a>`,
    )
    .join('')
  $('#settings').innerHTML = icon('settings', 21) + '<span>Réglages</span>'
  $('main').innerHTML = {
    suivi: () => home(state, key, still()),
    journal: () => journal(state, key, filter, limit),
    tendances: () => trends(state, key, length),
    prevention,
  }[view]()
  if (view === 'suivi') {
    const last = summarize(state, key, 1).days[0].items[0]
    const kind = last?.recipe?.kind ?? 'water'
    glass = mountGlass($('.glass'), kind, still(), pour)
    if (motion.matches) $('[data-action="motion"]').hidden = true
  }
  $('footer').innerHTML = `<span>${icon('lock', 15)}Données conservées sur cet appareil</span>
    <a href="#prevention">Alcool et santé · Repères et aide ${icon('arrow', 15)}</a>`
  if (restoreAction) {
    const next = [...document.querySelectorAll('main [data-action]')].find(
      (el) =>
        el.dataset.action === restoreAction &&
        el.dataset.date === focus.dataset.date &&
        el.dataset.id === focus.dataset.id,
    )
    next?.focus({ preventScroll: true })
  }
}

function openEditor(old) {
  editForm(
    state,
    key,
    old,
    (item, favorite) => {
      change(
        (next) => {
          upsert(next, item)
          next.selectedTags = []
          if (favorite && !next.favorites.some((r) => JSON.stringify(r) === JSON.stringify(item.recipe)))
            next.favorites.push(item.recipe)
        },
        old ? 'Entrée modifiée' : 'Boisson enregistrée',
        { date: item.date, pour: !old },
      )
    },
    (item) => {
      if (!confirm('Supprimer cette entrée du journal ?')) return
      change((next) => {
        next.entries = next.entries.filter((e) => e.id !== item.id)
        next.waters = next.waters.filter((e) => e.id !== item.id)
      }, 'Entrée supprimée')
    },
  )
}

function settings() {
  preferences(
    state,
    (value) =>
      change((next) => {
        next.settings = value
      }, 'Réglages enregistrés'),
    {
      export: () => download(JSON.stringify({ ...state, exportedAt: new Date().toISOString() }, null, 2)),
      import: async (file) => {
        if (!file) return
        const source = $('#file')
        try {
          const imported = restore(JSON.parse(await file.text()))
          if (!dialog.open || $('#file') !== source) return
          const msg = `Remplacer le journal et les réglages actuels par cette sauvegarde ?\n\nBoissons : ${imported.entries.length}\nVerres d’eau : ${imported.waters.length}\nJours sans alcool : ${imported.dryDays.length}`
          if (confirm(msg)) change(() => imported, 'Journal importé', { replace: true, date: dateKey() })
        } catch {
          formError('Fichier invalide ou incompatible. Le journal est inchangé.')
        }
        if ($('#file')) $('#file').value = ''
      },
      clear: () => {
        if (
          confirm(
            'Effacer définitivement toutes les entrées, les recettes et les réglages sur cet appareil ?',
          )
        ) {
          change(initialState, 'Données locales effacées', { clear: true, replace: true, date: dateKey() })
        }
      },
    },
  )
}

function explore() {
  const initial = summarize(state, key, 1).days[0].items[0]?.recipe?.kind ?? 'water'
  const choices = { water: 'Eau', ...TYPES }
  modal(
    'Explorer le verre',
    `<div class="theatre">
    <canvas class="glass" width="370" height="300" tabindex="0" aria-label="Inclinez le verre avec le doigt ou les flèches. Entrée pour rejouer."></canvas></div>
    <div class="demo-tools"><select aria-label="Boisson à explorer">${Object.entries(choices)
      .map(([k, v]) => `<option value="${k}" ${initial === k ? 'selected' : ''}>${esc(v)}</option>`)
      .join('')}</select>
    <button class="primary" data-action="replay" ${still() ? 'disabled' : ''}>${icon('play', 17)}Rejouer</button></div>
    <p>${still() ? 'Les animations sont en pause.' : 'Glissez sur le verre ou utilisez les flèches du clavier.'} Cette démonstration ne modifie pas le journal. Le niveau est illustratif.</p>
    <button class="link" data-action="sensor" ${still() || !window.DeviceOrientationEvent ? 'hidden' : ''}>Incliner avec le téléphone</button>
    <p id="sensor-status" role="status"></p>`,
    true,
  )
  demo = mountGlass($('.theatre canvas'), initial, still(), true)
  $('.demo-tools select').onchange = (e) => demo.play(e.target.value)
}

function stopSensors() {
  sensorController?.abort()
  sensorController = null
  demo?.tilt(0, 0)
}
async function sensors(button) {
  const status = $('#sensor-status')
  if (sensorController) {
    stopSensors()
    button.textContent = 'Incliner avec le téléphone'
    status.textContent = ''
    return
  }
  button.disabled = true
  try {
    const api = window.DeviceOrientationEvent
    if (api.requestPermission && (await api.requestPermission()) !== 'granted') throw Error()
    if (!button.isConnected || !dialog.open) return
    sensorController = new AbortController()
    const { signal } = sensorController
    let origin
    window.addEventListener(
      'deviceorientation',
      (e) => {
        if (!Number.isFinite(e.gamma) || !Number.isFinite(e.beta) || document.hidden) return
        origin ??= { x: e.gamma, y: e.beta }
        const angle = ((screen.orientation?.angle ?? 0) * Math.PI) / 180
        const x = e.gamma - origin.x,
          y = e.beta - origin.y
        demo.tilt(
          (x * Math.cos(angle) + y * Math.sin(angle)) * 0.012,
          (y * Math.cos(angle) - x * Math.sin(angle)) * 0.006,
        )
      },
      { signal },
    )
    button.textContent = 'Désactiver les capteurs'
    status.textContent = 'Gardez votre téléphone en position naturelle puis inclinez-le.'
    setTimeout(() => {
      if (!signal.aborted && !origin) {
        stopSensors()
        button.textContent = 'Incliner avec le téléphone'
        status.textContent = 'Capteurs indisponibles. Utilisez le geste au doigt.'
      }
    }, 4000)
  } catch {
    status.textContent = 'Accès indisponible. Utilisez le geste au doigt.'
  } finally {
    button.disabled = false
  }
}

const actions = {
  close: () => dialog.close(),
  settings,
  about,
  explore,
  sensor: sensors,
  replay: () => demo.play($('.demo-tools select').value),
  rescue: () => download(stored),
  motion: () =>
    change((next) => {
      next.settings.still = !next.settings.still
    }),
  add: () => openEditor(),
  edit: (b) => openEditor([...state.entries, ...state.waters].find((e) => e.id === b.dataset.id)),
  water: () => {
    const now = new Date()
    if (key !== dateKey())
      now.setFullYear(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, Number(key.slice(8)))
    change(
      (next) => {
        next.waters.push({ id: uuid(), date: key, time: now.toISOString() })
      },
      'Verre d’eau ajouté',
      { pour: true },
    )
  },
  unwater: () => {
    const last = summarize(state, key, 1).days[0].items.find((e) => !e.recipe)
    if (last)
      change((next) => {
        next.waters = next.waters.filter((e) => e.id !== last.id)
      }, 'Dernier verre d’eau retiré')
  },
  dry: (b) => {
    const d = b.dataset.date
    if (summarize(state, d, 1).total > 0) return
    const has = state.dryDays.includes(d)
    change(
      (next) => {
        next.dryDays = has ? next.dryDays.filter((k) => k !== d) : [...next.dryDays, d]
      },
      has ? 'Confirmation retirée' : 'Jour sans alcool confirmé',
    )
  },
  forget: (b) => {
    if (
      change((next) => {
        next.favorites.splice(Number(b.dataset.index), 1)
      }, '')
    )
      settings()
  },
  filter: (b) => {
    filter = b.dataset.filter
    limit = 14
    render()
  },
  more: () => {
    limit += 14
    render()
  },
  range: (b) => {
    length = Number(b.dataset.length)
    render()
  },
  today: () => {
    key = dateKey()
    render()
  },
  day: (b) => {
    key = b.dataset.date
    render()
  },
  'open-day': (b) => {
    key = b.dataset.date
    location.hash = 'suivi'
  },
  prev: step,
  next: step,
}
function step(button) {
  const k = dateOffset(key, Number(button.dataset.step))
  key = k > dateKey() ? dateKey() : k
  render()
}

document.addEventListener('click', (e) => {
  if (e.target.closest('a') && dialog.open) dialog.close()
  const b = e.target.closest('button[data-action]')
  if (b && Object.hasOwn(actions, b.dataset.action)) actions[b.dataset.action](b)
})
document.addEventListener('change', (e) => {
  if (e.target.id === 'day' && validDate(e.target.value) && e.target.value <= dateKey()) {
    key = e.target.value
    render()
  }
})
dialog.addEventListener('close', () => {
  stopSensors()
  demo?.dispose()
  demo = null
  if (!dialog.open) dialog.innerHTML = ''
})
dialog.addEventListener('click', (e) => {
  if (e.target !== dialog) return
  const r = dialog.getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close()
})
window.addEventListener('hashchange', () => {
  if (dialog.open) dialog.close()
  render()
  if (location.hash === '#urgence') $('#urgence').focus()
  else {
    window.scrollTo(0, 0)
    $('main').focus({ preventScroll: true })
  }
})
function rollDate() {
  if (dateKey() !== currentDate) {
    if (key === currentDate) key = dateKey()
    currentDate = dateKey()
    render()
  }
}
setInterval(rollDate, 30000)
document.addEventListener('visibilitychange', rollDate)
motion.addEventListener('change', () => {
  if (demo) dialog.close()
  render()
})
window.addEventListener('storage', (e) => {
  if ((e.key === STORAGE_KEY || !e.key) && !dialog.open) {
    read()
    render()
  }
})
read()
render(true)
if ('serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').catch(() => toast('Mode hors ligne indisponible.'))
