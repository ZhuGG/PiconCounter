export const STORAGE_KEY = 'picon-counter-state-v1'
export const LIMIT = { day: 2, week: 10 }
export const TAGS = [
  'apéro',
  'repas',
  'fête',
  'stress',
  'solitude',
  'fatigue',
  'pression sociale',
  'envie réelle',
  'autre',
]
export const TYPES = {
  beer: 'Bière',
  wine: 'Vin',
  bubbles: 'Champagne / mousseux',
  cider: 'Cidre / poiré',
  spirit: 'Spiritueux',
  aperitif: 'Apéritif',
  liqueur: 'Liqueur',
  cocktail: 'Cocktail',
  picon: 'Picon-bière',
  other: 'Autre boisson',
}

const picon = (ml, abv, extra) => [
  ['Bière', ml, abv],
  ['Picon', extra, 18],
]
const recipes = {
  demi: picon(250, 5, 30),
  pinte: picon(500, 5, 50),
  leger: picon(250, 4.5, 20),
  schwartz: picon(330, 5.2, 35),
  beer: [['Bière', 250, 5]],
  wine: [['Vin', 125, 12]],
  bubbles: [['Champagne', 100, 12]],
  cider: [['Cidre', 250, 4.5]],
  spirit: [['Spiritueux', 30, 40]],
  aperitif: [['Apéritif', 60, 18]],
  liqueur: [['Liqueur', 40, 25]],
  cocktail: [
    ['Rhum', 40, 40],
    ['Jus de fruits', 120, 0],
  ],
  other: [['Boisson', 100, 10]],
}
export const PICON = { demi: 'Demi', pinte: 'Pinte', leger: 'Léger', schwartz: 'Shwartz' }
const aliases = { classic: 'demi', large: 'pinte', light: 'leger' }
const record = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

export function preset(key) {
  if (key === 'picon') key = 'demi'
  const kind = Object.hasOwn(PICON, key) ? 'picon' : key
  const name = kind === 'picon' ? 'Picon-bière · ' + PICON[key] : TYPES[key]
  return { kind, name, parts: recipes[key].map(([name, ml, abv]) => ({ name, ml, abv })) }
}

export function uuid() {
  return (
    globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + '-' + Math.random().toString(36).slice(2)
  )
}
export function pad(n) {
  return String(n).padStart(2, '0')
}
export function dateKey(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
export function localTime(d = new Date()) {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}
export function noon(key) {
  return new Date(`${key}T12:00:00`)
}
export function validDate(key) {
  return typeof key === 'string' && /^\d{4}-\d\d-\d\d$/.test(key) && dateKey(noon(key)) === key
}
export function dateOffset(key, n) {
  const d = noon(key)
  d.setDate(d.getDate() + n)
  return dateKey(d)
}
export function weekStart(key) {
  return dateOffset(key, -((noon(key).getDay() + 6) % 7))
}
export function timestamp(day, time) {
  const d = new Date(`${day}T${time}:00`)
  if (!validDate(day) || dateKey(d) !== day || localTime(d) !== time)
    throw Error('Vérifiez la date et l’heure.')
  if (d > new Date()) throw Error('Choisissez une date et une heure déjà passées.')
  return d.toISOString()
}

export function initialState() {
  return {
    schemaVersion: 3,
    recipe: preset('beer'),
    entries: [],
    waters: [],
    dryDays: [],
    favorites: [],
    settings: { goalMode: 'observe', weeklyGoal: 10, dryDaysGoal: 2, still: false },
    flagsByDate: {},
    selectedTags: [],
  }
}

function bounded(value, min, max) {
  if ((typeof value !== 'number' && typeof value !== 'string') || String(value).trim() === '') {
    throw Error('Complétez les quantités et les degrés.')
  }
  const n = Number(String(value).replace(',', '.'))
  if (!Number.isFinite(n) || n < min || n > max) throw Error('Vérifiez les quantités et les degrés.')
  return n
}

const label = (v, fallback) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 60) : fallback)

// V1 et V2 conservaient les volumes de bière et de Picon séparément, en ml.
function legacy(input) {
  const key = Object.hasOwn(aliases, input.key) ? aliases[input.key] : input.key
  const base = Object.hasOwn(PICON, key) ? preset(key) : null
  const parts = [
    { name: 'Bière', ml: input.beerMl ?? base?.parts[0].ml, abv: input.beerAbv ?? base?.parts[0].abv },
    { name: 'Picon', ml: input.piconMl ?? base?.parts[1].ml, abv: input.piconAbv ?? base?.parts[1].abv },
  ]
  if (Number(parts[1].ml) === 0) parts.pop()
  return { kind: 'picon', name: base?.name ?? label(input.name, 'Picon-bière'), parts }
}

export function normalizeRecipe(input) {
  if (!record(input)) throw Error('Recette manquante.')
  const r = input.parts === undefined ? legacy(input) : input
  if (typeof r.kind !== 'string' || !Object.hasOwn(TYPES, r.kind)) throw Error('Boisson inconnue.')
  if (!Array.isArray(r.parts) || !r.parts.length) throw Error('Composition manquante.')
  const parts = r.parts.map((p) => ({
    name: label(p.name, 'Ingrédient'),
    ml: bounded(p.ml, 0.1, 10000),
    abv: bounded(p.abv, 0, 100),
  }))
  return { kind: r.kind, name: label(r.name, TYPES[r.kind]), parts }
}

export function grams(r) {
  return r.parts.reduce((sum, p) => sum + (p.ml * p.abv * 0.789) / 100, 0)
}
export function standard(r) {
  return grams(r) / 10
}
export function tags(values) {
  return Array.isArray(values) ? [...new Set(values.filter((t) => TAGS.includes(t)))] : []
}

function missing() {
  throw Error('Journal incomplet ou illisible. Vos données sont inchangées.')
}
export function restore(raw) {
  if (!record(raw) || (!Array.isArray(raw.entries) && !Array.isArray(raw.waters))) missing()
  if (raw.schemaVersion > 3) throw Error('Cette sauvegarde nécessite une version plus récente.')
  const state = initialState()
  const ids = new Set()
  for (const list of ['entries', 'waters']) {
    if (raw[list] !== undefined && !Array.isArray(raw[list])) missing()
    for (const item of raw[list] ?? []) {
      if (!record(item)) missing()
      const d = item.time ? new Date(item.time) : noon(item.date)
      const date = item.date ?? dateKey(d)
      if (!Number.isFinite(d.getTime()) || !validDate(date)) missing()
      let id = String(item.id ?? '')
      if (!id || ids.has(id)) id = uuid()
      ids.add(id)
      const entry = { id, date, time: d.toISOString() }
      if (list === 'entries') {
        entry.recipe = normalizeRecipe(item.recipe ?? item)
        entry.tags = tags(item.tags)
      }
      state[list].push(entry)
    }
  }
  if (raw.recipe) state.recipe = normalizeRecipe(raw.recipe)
  if (raw.favorites !== undefined && !Array.isArray(raw.favorites)) missing()
  state.favorites = (raw.favorites ?? []).map(normalizeRecipe)
  if (record(raw.flagsByDate)) state.flagsByDate = raw.flagsByDate
  state.selectedTags = tags(raw.selectedTags)
  const s = raw.settings ?? {}
  if (['reduce', 'pause'].includes(s.goalMode)) state.settings.goalMode = s.goalMode
  // Les anciens plafonds personnels pouvaient dépasser les repères nationaux.
  if (s.weeklyGoal != null) state.settings.weeklyGoal = Math.min(10, bounded(s.weeklyGoal, 0.5, 50))
  if (s.dryDaysGoal != null) state.settings.dryDaysGoal = Math.round(bounded(s.dryDaysGoal, 0, 7))
  state.settings.still = s.still === true
  if (raw.dryDays !== undefined && !Array.isArray(raw.dryDays)) missing()
  const occupied = new Set(state.entries.filter((e) => grams(e.recipe) > 0).map((e) => e.date))
  for (const date of new Set(raw.dryDays ?? [])) {
    if (!validDate(date)) missing()
    if (!occupied.has(date)) state.dryDays.push(date)
  }
  return state
}

export function upsert(state, entry) {
  const key = entry.recipe ? 'entries' : 'waters'
  const index = state[key].findIndex((item) => item.id === entry.id)
  if (index < 0) state[key].push(entry)
  else state[key][index] = entry
  if (entry.recipe) {
    if (grams(entry.recipe) > 0) state.dryDays = state.dryDays.filter((k) => k !== entry.date)
    state.recipe = entry.recipe
  }
}

export function summarize(state, start, length = 7) {
  const days = Array.from({ length }, (_, i) => ({
    date: dateOffset(start, i),
    grams: 0,
    water: 0,
    dry: false,
    items: [],
  }))
  const byDate = new Map(days.map((d) => [d.date, d]))
  for (const item of [...state.entries, ...state.waters]) {
    const day = byDate.get(item.date)
    if (!day) continue
    day.items.push(item)
    if (item.recipe) day.grams += grams(item.recipe)
    else day.water++
  }
  const dry = new Set(state.dryDays)
  for (const day of days) {
    day.total = day.grams / 10
    day.dry = day.total === 0 && dry.has(day.date)
    day.items.sort((a, b) => b.time.localeCompare(a.time))
  }
  return {
    days,
    total: days.reduce((sum, d) => sum + d.total, 0),
    dry: days.filter((d) => d.dry).length,
    unknown: days.filter((d) => !d.dry && d.total === 0 && d.date <= dateKey()).length,
  }
}

export function advice(day, week, settings) {
  const alerts = []
  if (day >= LIMIT.day) alerts.push(`Repère du jour ${day > LIMIT.day ? 'dépassé' : 'atteint'}`)
  if (week >= LIMIT.week) alerts.push(`Repère hebdomadaire ${week > LIMIT.week ? 'dépassé' : 'atteint'}`)
  if (settings.goalMode === 'reduce' && week >= settings.weeklyGoal && settings.weeklyGoal < LIMIT.week) {
    alerts.push(`Plafond personnel ${week > settings.weeklyGoal ? 'dépassé' : 'atteint'}`)
  }
  return alerts.join(' · ')
}

export function preview(state, entry) {
  const next = { ...state, entries: [...state.entries] }
  upsert(next, entry)
  const week = summarize(next, weekStart(entry.date))
  const day = week.days.find((d) => d.date === entry.date)
  return {
    day: day.total,
    week: week.total,
    warning: advice(day.total, week.total, state.settings),
    replacesDry: state.dryDays.includes(entry.date) && day.total > 0,
  }
}
