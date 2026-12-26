import test from 'node:test'
import assert from 'node:assert/strict'
import {
  TYPES,
  grams,
  standard,
  preset,
  normalizeRecipe,
  restore,
  initialState,
  dateOffset,
  validDate,
  timestamp,
  weekStart,
  summarize,
  preview,
  upsert,
  advice,
} from '../src/model.js'
import { createFluid, impulse, integrate, profileHeight } from '../src/fluid.js'
import { entries } from '../src/views.js'

const date = '2025-01-01'
const time = '2025-01-01T12:15:00Z'
const drink = (key = 'demi', id = 'abc') => ({ date, time, id, recipe: preset(key), tags: ['repas'] })
const almost = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} ≠ ${b}`)

test('La dose dépend du volume et du degré, tous alcools confondus', () => {
  almost(grams(preset('demi')), 14.1231)
  almost(standard(preset('pinte')), 2.6826)
  almost(standard(preset('beer')), 0.98625)
  almost(standard(preset('wine')), 1.1835)
  for (const key of Object.keys(TYPES)) {
    const r = preset(key)
    assert.deepEqual(normalizeRecipe(r), r)
    assert.ok(standard(r) > 0)
  }
})
test('Cocktail, plusieurs alcools, degré décimal et diluant', () => {
  const r = normalizeRecipe({
    kind: 'cocktail',
    parts: [
      { ml: 45, abv: '37,5' },
      { ml: 15, abv: 20 },
      { ml: 110, abv: 0 },
    ],
  })
  almost(grams(r), 15.681375)
  almost(grams(normalizeRecipe({ kind: 'other', parts: [{ ml: 330, abv: 0 }] })), 0)
})
test('Anciennes recettes, contextes, eau, alias et objectifs sont migrés sans utiliser les totaux stockés', () => {
  const state = restore({
    entries: [
      { date, recipe: { key: 'large' }, grams: 0, tags: ['repas', 'inconnu'] },
      { date, time, beerMl: 260, piconMl: 20, beerAbv: 5, piconAbv: 17 },
    ],
    waters: [{ date }],
    settings: { weeklyGoal: 20 },
  })
  almost(summarize(state, date).total, 2.6826 + 1.29396)
  assert.deepEqual(state.entries[0].tags, ['repas'])
  assert.equal(state.waters.length, 1)
  assert.equal(state.settings.weeklyGoal, 10)
  assert.deepEqual(restore(JSON.parse(JSON.stringify(state))), state)
})
test('Sauvegarde complète avec recette favorite, dates et doublons', () => {
  const state = restore({
    ...initialState(),
    favorites: [preset('wine')],
    entries: [drink(), drink()],
    dryDays: [date, '2024-12-31', '2024-12-31'],
  })
  assert.notEqual(state.entries[0].id, state.entries[1].id)
  assert.deepEqual(state.dryDays, ['2024-12-31'])
  assert.deepEqual(restore(JSON.parse(JSON.stringify(state))), state)
})
test('Refus des sauvegardes incomplètes, valeurs hors limites et schémas inconnus', () => {
  for (const data of [
    null,
    {},
    [],
    { entries: [{}] },
    { waters: [{ date: '2023-02-29' }] },
    { entries: [{ date, recipe: {} }] },
    { entries: [drink()], waters: 'bad' },
    { entries: [], schemaVersion: 99 },
    { entries: [], favorites: [{ kind: 'other', parts: [] }] },
  ])
    assert.throws(() => restore(data))
  for (const n of [-1, '', 101, null, 'abc', Infinity])
    assert.throws(() => normalizeRecipe({ kind: 'beer', parts: [{ ml: 20, abv: n }] }))
})
test('Les noms et identifiants importés restent du texte', () => {
  const e = drink('wine', '"><img src=x>')
  e.recipe.name = '<img onerror=alert(1)>'
  assert.doesNotMatch(entries({ items: [e] }), /<img/)
})
test('Semaines locales à cheval sur deux années et changement d’heure', () => {
  assert.equal(weekStart('2025-01-05'), '2024-12-30')
  assert.equal(weekStart('2025-01-06'), '2025-01-06')
  assert.equal(dateOffset('2026-03-29', 1), '2026-03-30')
  assert.equal(dateOffset('2026-10-25', 1), '2026-10-26')
  assert.equal(validDate('2024-02-29'), true)
  assert.equal(validDate('2023-02-29'), false)
  assert.throws(() => timestamp('2999-12-31', '10:00'))
  assert.throws(() => timestamp(date, '25:00'))
})
test('Jour vide, eau et jour explicitement confirmé sont distincts', () => {
  const state = initialState()
  state.waters.push({ date, time, id: 'w' })
  assert.equal(summarize(state, date).dry, 0)
  assert.equal(summarize(state, date).unknown, 7)
  state.dryDays.push(date)
  assert.equal(summarize(state, date).dry, 1)
  assert.equal(preview(state, drink()).replacesDry, true)
  assert.deepEqual(state.dryDays, [date])
  upsert(state, drink())
  assert.deepEqual(state.dryDays, [])
  assert.equal(summarize(state, date).days[0].water, 1)
})
test('Une modification remplace une entrée, sans cumul ni mutation à la prévisualisation', () => {
  const state = initialState()
  upsert(state, drink())
  const next = drink('pinte')
  const estimate = preview(state, next)
  almost(estimate.day, standard(next.recipe))
  assert.match(estimate.warning, /dépassé/)
  almost(summarize(state, date).total, standard(preset('demi')))
  next.date = '2025-01-03'
  upsert(state, next)
  assert.equal(summarize(state, date, 1).total, 0)
  assert.equal(state.entries.length, 1)
})
test('Les repères sont évalués avant l’arrondi, même en mode observation', () => {
  const { settings } = initialState()
  assert.equal(advice(1.999, 9.999, settings), '')
  assert.match(advice(2, 10, settings), /jour atteint.*hebdomadaire atteint/)
  assert.match(advice(2.001, 10.001, settings), /jour dépassé.*hebdomadaire dépassé/)
  assert.match(advice(1, 3, { goalMode: 'reduce', weeklyGoal: 2 }), /personnel dépassé/)
})
test('La fraction de volume utilise la section réelle du récipient', () => {
  almost(
    profileHeight(
      [
        [0, 1],
        [10, 1],
      ],
      0.5,
    ),
    5,
  )
  almost(
    profileHeight(
      [
        [0, 0],
        [10, 10],
      ],
      0.125,
    ),
    5,
  )
})
test('Les vagues amorties restent bornées et reviennent à l’équilibre', () => {
  const f = createFluid(0.6)
  impulse(f, 100, 100)
  for (let i = 0; i < 600; i++) {
    integrate(f, { x: 0, z: 0 }, i === 10 ? 5 : 1 / 60)
    assert.ok(Math.abs(f.x) <= 0.52 && Math.abs(f.z) <= 0.46)
  }
  assert.ok(Math.abs(f.x) + Math.abs(f.z) + f.energy < 0.001)
})
