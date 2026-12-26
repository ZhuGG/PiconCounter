import { icon } from './art.js'
import {
  TYPES,
  TAGS,
  PICON,
  uuid,
  dateKey,
  localTime,
  normalizeRecipe,
  preset,
  preview,
  standard,
  grams,
  timestamp,
  validDate,
} from './model.js'
import { esc, num, unit, control, notice } from './views.js'

export const dialog = document.querySelector('dialog')
const find = (s) => dialog.querySelector(s)
const selected = (b) => (b ? ' selected' : '')
const checked = (b) => (b ? ' checked' : '')
function options(map, current) {
  return Object.entries(map)
    .map(([v, n]) => `<option value="${v}"${selected(v === current)}>${n}</option>`)
    .join('')
}
export function modal(title, content, wide = false) {
  dialog.className = wide ? 'wide' : ''
  dialog.innerHTML = `<div class="row modal-top"><h2 id="modal-title">${title}</h2>${control('close', 'close', 'Fermer')}</div>${content}<p role="alert" class="form-error"></p>`
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
export function formError(message) {
  find('.form-error').textContent = message
  find('.form-error').scrollIntoView({ block: 'nearest' })
}
export function about() {
  modal(
    'Le verre standard',
    `<p>En France, un verre standard correspond à <b>10 g d’alcool pur</b>. Le verre que vous servez peut en contenir plusieurs.</p>
    <p>Pour chaque ingrédient, on multiplie le volume en ml par le degré divisé par 100, puis par 0,789 g/ml. On additionne les grammes obtenus avant de diviser par 10.</p>
    <div class="example"><strong>Un Picon-bière</strong><p>25 cl de bière à 5 % et 3 cl de Picon à 18 % donnent environ 14,12 g d’alcool pur, soit 1,41 verre standard.</p></div>
    <p>Les quantités sont estimées à partir de vos saisies. Les repères portent sur tous les alcools. La semaine commence le lundi.</p>
    <a class="link" href="#prevention">Comprendre les repères ${icon('arrow', 17)}</a>`,
  )
}

function partRow(p) {
  return `<div class="part">
    <label>Ingrédient<input name="part" maxlength="60" value="${esc(p.name)}" placeholder="Nom" required></label>
    <label>Volume (cl)<input name="cl" type="number" step="any" min="0.01" max="1000" inputmode="decimal" value="${p.ml ? Number((p.ml / 10).toFixed(6)) : ''}" required></label>
    <label>Alcool (%)<input name="abv" type="number" step="any" min="0" max="100" inputmode="decimal" value="${p.abv ?? ''}" required></label>
    ${control('remove-part', 'minus', 'Retirer cet ingrédient')}</div>`
}
const timeFields = (date, time) => `<div class="pair">
    <label>Date<input type="date" name="date" max="${dateKey()}" value="${date}" required></label>
    <label>Heure<input type="time" name="time" value="${time}" required></label></div>`

export function editForm(state, date, old, onSave, onDelete) {
  const water = old && !old.recipe
  const recipe = old?.recipe ?? state.recipe
  const at = old ? localTime(new Date(old.time)) : localTime()
  const labels = old?.tags ?? state.selectedTags
  modal(
    old ? 'Modifier l’entrée' : 'Ajouter une boisson',
    `<form id="drink">
    ${
      water
        ? '<h3>Verre d’eau</h3>'
        : `
      ${
        state.favorites.length
          ? `<label>Recettes enregistrées<select id="reuse"><option value="">Choisir une recette</option>
        ${state.favorites.map((r, i) => `<option value="${i}">${esc(r.name)} · ${num(standard(r))} ${unit(standard(r))}</option>`).join('')}</select></label>`
          : ''
      }
      <div class="pair">
        <label>Type de boisson<select name="kind">${options(TYPES, recipe.kind)}</select></label>
        <label>Nom de la boisson<input name="drinkName" maxlength="60" required value="${esc(recipe.name)}"></label>
      </div>
      <div class="presets" ${recipe.kind === 'picon' ? '' : 'hidden'}>${Object.entries(PICON)
        .map(([k, v]) => `<button type="button" class="link" data-preset="${k}">${v}</button>`)
        .join('')}</div>
      <div class="composition">
        <strong>Quantités dans votre verre</strong>
        <small>Adaptez les exemples à votre portion et au degré indiqué sur la bouteille.</small>
        <div id="parts">${recipe.parts.map(partRow).join('')}</div>
        <button type="button" class="link" data-action="part">${icon('plus', 17)}Ajouter un ingrédient</button>
      </div>
      <div class="estimate" aria-live="polite"></div>
    `
    }
    ${timeFields(old?.date ?? date, at)}
    ${
      water
        ? ''
        : `<details ${labels.length ? 'open' : ''}><summary>Contexte (facultatif)</summary><div class="tags">
      ${TAGS.map((t) => `<label><input type="checkbox" name="tags" value="${t}"${checked(labels.includes(t))}>${t}</label>`).join('')}
      </div></details>
      <label class="inline"><input name="favorite" type="checkbox">Mémoriser cette recette</label>`
    }
    <div class="actions form-actions">
      ${old ? `<button type="button" class="danger" id="remove">${icon('trash', 18)}Supprimer</button>` : ''}
      <button type="submit" class="primary">Enregistrer</button>
    </div></form>`,
  )
  const form = find('form'),
    fields = form.elements
  const id = old?.id ?? uuid()
  const readRecipe = () =>
    normalizeRecipe({
      kind: fields.kind.value,
      name: fields.drinkName.value,
      parts: Array.from(form.querySelectorAll('.part'), (row) => {
        const [name, cl, abv] = row.querySelectorAll('input')
        return { name: name.value, ml: Math.round(cl.valueAsNumber * 1e7) / 1e6, abv: abv.valueAsNumber }
      }),
    })
  function update() {
    if (water) return
    const box = find('.estimate')
    try {
      const r = readRecipe(),
        d = fields.date.value
      if (!validDate(d)) throw Error()
      const projected = preview(state, { id, date: d, time: new Date().toISOString(), recipe: r })
      box.innerHTML = `<strong>${num(standard(r))} ${unit(standard(r))} · ${num(grams(r))} g d’alcool pur</strong>
        <small>Après saisie · Jour ${num(projected.day)} · Semaine ${num(projected.week)}</small>
        ${projected.replacesDry ? '<small>Cette saisie retirera la mention « Jour sans alcool ».</small>' : ''}
        ${notice(projected.warning)}`
    } catch {
      box.textContent = 'Complétez la composition et la date pour obtenir une estimation.'
    }
  }
  function load(r) {
    fields.kind.value = r.kind
    fields.drinkName.value = r.name
    find('.presets').hidden = r.kind !== 'picon'
    find('#parts').innerHTML = r.parts.map(partRow).join('')
    update()
  }
  if (!water) {
    fields.kind.onchange = () => {
      if (find('#reuse')) find('#reuse').value = ''
      load(preset(fields.kind.value))
    }
    if (find('#reuse'))
      find('#reuse').onchange = (e) => {
        if (e.target.value !== '') load(state.favorites[e.target.value])
      }
    form.oninput = update
    form.onclick = (e) => {
      const btn = e.target.closest('button')
      if (!btn) return
      if (btn.dataset.preset) load(preset(btn.dataset.preset))
      if (btn.dataset.action === 'part') {
        find('#parts').insertAdjacentHTML('beforeend', partRow({ name: '' }))
        find('.part:last-child input').focus()
      }
      if (btn.dataset.action === 'remove-part' && find('#parts').childElementCount > 1)
        btn.closest('.part').remove()
      update()
    }
    update()
  }
  if (old) find('#remove').onclick = () => onDelete(old)
  form.onsubmit = (e) => {
    e.preventDefault()
    try {
      const data = new FormData(form)
      const entry = { id, date: data.get('date'), time: timestamp(data.get('date'), data.get('time')) }
      if (old && old.date === entry.date && data.get('time') === at) entry.time = old.time
      const now = new Date()
      if (!old && entry.date === dateKey(now) && data.get('time') === localTime(now))
        entry.time = now.toISOString()
      if (!water) {
        entry.recipe = readRecipe()
        entry.tags = data.getAll('tags')
      }
      onSave(entry, data.has('favorite'))
    } catch (err) {
      formError(err.message)
    }
  }
}

export function preferences(state, save, actions) {
  const s = state.settings
  modal(
    'Réglages',
    `<form id="goals">
    <label>Mon objectif<select name="goalMode">${options({ observe: 'Observer mes habitudes', reduce: 'Réduire ma consommation', pause: 'Prévoir des jours sans alcool' }, s.goalMode)}</select></label>
    <label id="weekLimit">Plafond personnel par semaine (verres standard)
      <input type="number" name="weeklyGoal" step="any" min="0.5" max="10" inputmode="decimal" value="${s.weeklyGoal}" required></label>
    <label id="pauses">Jours sans alcool par semaine
      <input type="number" name="dryDaysGoal" min="0" max="7" value="${s.dryDaysGoal}" required></label>
    <label class="inline"><input type="checkbox" name="still" ${checked(s.still)}>Suspendre les animations</label>
    <button class="primary">Enregistrer</button>
  </form>
  ${state.favorites.length ? `<h3>Mes recettes</h3>${state.favorites.map((r, i) => `<div class="row"><span>${esc(r.name)}</span>${control('forget', 'trash', 'Oublier la recette', `data-index="${i}"`)}</div>`).join('')}` : ''}
  <h3>Mes données</h3>
  <p>Le journal reste dans ce navigateur. Si vous effacez ses données, vous perdrez vos saisies. Conservez votre export JSON en lieu sûr, son contenu est lisible en clair.</p>
  <div class="actions">
    <button class="secondary" id="export">${icon('download', 17)}Exporter</button>
    <button class="secondary" id="import">${icon('upload', 17)}Importer</button>
    <input type="file" id="file" accept=".json,application/json" hidden>
  </div>
  <button class="danger" id="clear">${icon('trash', 17)}Effacer mes données</button>`,
  )
  const form = find('#goals')
  const sync = () => {
    for (const [id, mode] of [
      ['#weekLimit', 'reduce'],
      ['#pauses', 'pause'],
    ]) {
      find(id).hidden = form.elements.goalMode.value !== mode
      find(id + ' input').disabled = find(id).hidden
    }
  }
  form.onchange = sync
  sync()
  form.onsubmit = (e) => {
    e.preventDefault()
    const { goalMode, weeklyGoal, dryDaysGoal, still } = form.elements
    save({
      goalMode: goalMode.value,
      weeklyGoal: weeklyGoal.valueAsNumber,
      dryDaysGoal: dryDaysGoal.valueAsNumber,
      still: still.checked,
    })
  }
  find('#export').onclick = actions.export
  find('#import').onclick = () => find('#file').click()
  find('#file').onchange = (e) => actions.import(e.target.files[0])
  find('#clear').onclick = actions.clear
}
