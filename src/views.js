import { icon, waterGlass } from './art.js'
import {
  TYPES,
  LIMIT,
  dateKey,
  dateOffset,
  noon,
  weekStart,
  localTime,
  summarize,
  standard,
  advice,
} from './model.js'

export const pages = {
  suivi: ['sun', 'Mon suivi'],
  journal: ['journal', 'Journal'],
  tendances: ['trends', 'Tendances'],
  prevention: ['shield', 'Prévention'],
}
export const esc = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const numbers = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
export const num = (n) => (n > 0 && n < 0.01 ? '< 0,01' : numbers.format(n))
export const unit = (n) => (n >= 2 ? 'verres standard' : 'verre standard')
export const plural = (n) => (n >= 2 ? 's' : '')
export const fmt = (date, options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) => {
  const s = noon(date).toLocaleDateString('fr-FR', options)
  return s.charAt(0).toUpperCase() + s.slice(1)
}
export const short = (date) => fmt(date, { day: 'numeric', month: 'short' })
const period = (days) => `${short(days[0].date)} – ${short(days.at(-1).date)}`
export const control = (action, glyph, label, extra = '') =>
  `<button type="button" class="round" data-action="${action}" title="${label}" aria-label="${label}" ${extra}>${icon(glyph, 18)}</button>`
const add = `<button class="primary" data-action="add">${icon('plus', 22)}Ajouter une boisson</button>`
const details = (url, name) =>
  `<a class="source" href="${url}" target="_blank" rel="noopener noreferrer">${name} ${icon('external', 16)}</a>`

export function dateNav(key, step = 1, title = fmt(key)) {
  return `<div class="date-nav">
    ${control('prev', 'left', 'Reculer', `data-step="-${step}"`)}
    <label class="picker">${icon('calendar', 18)}${title}<input type="date" id="day" aria-label="Choisir une date" value="${key}" max="${dateKey()}"></label>
    ${control('next', 'right', 'Avancer', `data-step="${step}" ${key === dateKey() ? 'disabled' : ''}`)}
  </div>`
}

export function notice(warning) {
  return warning
    ? `<aside class="notice">${icon('alert')}<div><strong>${warning}</strong>
    <p>Privilégiez une boisson sans alcool et prévoyez un retour sans conduire.</p></div>
    <a href="#prevention">Voir les conseils ${icon('arrow', 17)}</a></aside>`
    : ''
}

function weekCard(week, key, settings) {
  const days = week.days
    .map((d, i) => {
      const status = d.dry ? 'sans alcool' : d.total ? num(d.total) + ' ' + unit(d.total) : 'non renseigné'
      return `<button class="day ${d.dry ? 'dry' : d.total >= 2 ? 'high' : d.total ? 'logged' : ''}"
      data-action="day" data-date="${d.date}" aria-label="${fmt(d.date)}, ${status}" title="${status}"
      ${d.date === key ? 'aria-current="date"' : ''} ${d.date > dateKey() ? 'disabled' : ''}>
      ${['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'][i]}<span>${noon(d.date).getDate()}</span>
      <i>${d.dry ? icon('leaf', 14) : d.total ? num(d.total) : ''}</i>
    </button>`
    })
    .join('')
  return `<section class="card week">
    <div class="row"><h2>${icon('calendar')}${weekStart(key) === weekStart(dateKey()) ? 'Cette semaine' : 'Semaine du ' + short(week.days[0].date)}</h2>
      <a class="link" href="#tendances">Tendances ${icon('arrow', 17)}</a></div>
    <div class="days">${days}</div>
    <div class="metrics">
      <div>${icon('glass', 22)}<span><b>${num(week.total)}</b> ${unit(week.total)}<small>${settings.goalMode === 'reduce' ? 'Plafond personnel de ' + num(settings.weeklyGoal) : 'Repère de 10 maximum'}</small></span></div>
      <div>${icon('leaf', 23)}<span><b>${week.dry}</b> jour${plural(week.dry)} sans alcool<small>${settings.goalMode === 'pause' ? 'Objectif de ' + settings.dryDaysGoal + ' jour' + plural(settings.dryDaysGoal) : 'Jours confirmés uniquement'}</small></span></div>
    </div>
  </section>`
}

export function entries(day) {
  const marker = day.dry
    ? `<div class="entry"><span class="badge">${icon('leaf')}</span>
    <strong>Jour sans alcool</strong>${control('dry', 'close', 'Retirer la confirmation', `data-date="${day.date}"`)}</div>`
    : ''
  if (!day.items.length && !day.dry)
    return `<div class="empty">${icon('journal', 27)}<span>Aucune boisson enregistrée pour cette journée.</span></div>`
  return (
    marker +
    day.items
      .map((e) => {
        const r = e.recipe
        const subtitle = r ? r.parts.map((p) => `${num(p.ml / 10)} cl à ${num(p.abv)} %`).join(' + ') : 'Eau'
        return `<div class="entry">
      <span class="badge ${r ? '' : 'blue'}">${icon(r ? 'glass' : 'drop')}</span>
      <div class="entry-text"><strong>${esc(r?.name ?? 'Verre d’eau')}</strong>
        <small>${localTime(new Date(e.time))}${r ? ' · ' + subtitle : ''}${e.tags?.length ? ' · ' + e.tags.join(', ') : ''}</small>
      </div>
      ${r ? `<b>${num(standard(r))} ${unit(standard(r))}</b>` : ''}
      ${control('edit', 'edit', 'Modifier cette entrée', `data-id="${esc(e.id)}"`)}
    </div>`
      })
      .join('')
  )
}

export function home(state, key, still) {
  const week = summarize(state, weekStart(key))
  const day = week.days.find((d) => d.date === key)
  const today = key === dateKey()
  const warning = advice(day.total, week.total, state.settings)
  const tip = day.total
    ? 'Prévoyez votre retour avec une personne qui n’a pas bu. L’eau ne réduit pas l’alcoolémie.'
    : 'Une bière de 50 cl à 6 % représente environ 2,4 verres standard. Le volume et le degré comptent tous les deux.'
  return `<div class="title-row">
    <h1>${today ? 'Aujourd’hui' : fmt(key, { weekday: 'long', day: 'numeric', month: 'long' })}</h1>
    ${dateNav(key)}
  </div>
  ${!today ? '<button class="link back" data-action="today">Revenir à aujourd’hui</button>' : ''}
  <section class="hero">
    <div class="scenery" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <canvas class="glass" width="370" height="300" tabindex="0" aria-label="Verre interactif. Glissez ou utilisez les flèches pour faire bouger le liquide. Entrée pour rejouer."></canvas>
    <div class="summary">
      <h2>${icon('glass', 20)}Consommation du jour</h2>
      <div class="measure">
        <strong class="counter ${day.total > 99 ? 'long' : ''}">${num(day.total)}</strong>
        <div><div class="units">${unit(day.total)} ${control('about', 'info', 'Comprendre le verre standard')}</div>
        <span>${num(day.grams)} g d’alcool pur</span></div>
      </div>
      <div class="actions">${add}
        ${day.grams === 0 ? `<button class="secondary ${day.dry ? 'selected' : ''}" aria-pressed="${day.dry}" data-action="dry" data-date="${key}">${icon(day.dry ? 'check' : 'leaf', 20)}Jour sans alcool</button>` : ''}
      </div>
    </div>
    <div class="hero-controls"><button data-action="explore">${icon('glass', 17)}Explorer le verre</button>
    ${control('motion', still ? 'play' : 'pause', still ? 'Activer les animations' : 'Suspendre les animations')}</div>
  </section>
  ${notice(warning)}
  <div class="dashboard">
    ${weekCard(week, key, state.settings)}
    <section class="card water">
      <h2>${icon('drop')}Hydratation</h2>
      ${waterGlass(day.water)}
      <div class="water-count"><b>${day.water}</b> verre${plural(day.water)} d’eau</div>
      <div class="water-actions">${day.water ? control('unwater', 'minus', 'Retirer le dernier verre d’eau') : ''}
        <button data-action="water">${icon('plus', 19)}Ajouter un verre</button></div>
    </section>
    <section class="card log">
      <div class="row"><h2>${icon('journal')}Journal du jour</h2><a class="link" href="#journal">Tout voir ${icon('arrow', 17)}</a></div>
      ${entries(day)}
    </section>
    <section class="card tip">
      <div class="row"><h2>${icon('bulb')}${day.total ? 'Pour votre retour' : 'Le saviez-vous ?'}</h2><a href="#prevention" class="round" aria-label="Conseils de prévention">${icon('arrow', 19)}</a></div>
      <p>${tip}</p>
    </section>
  </div>`
}

export function journal(state, key, filter, limit) {
  const dates = new Set([
    ...state.entries.map((e) => e.date),
    ...state.waters.map((e) => e.date),
    ...state.dryDays,
  ])
  const days = [...dates]
    .filter((d) => d <= key)
    .sort()
    .reverse()
  const filtered = days
    .map((date) => {
      const d = summarize(state, date, 1).days[0]
      if (filter === 'dry') return d.dry ? d : null
      if (filter !== 'all') {
        d.items = d.items.filter((e) => (filter === 'water' ? !e.recipe : e.recipe))
        d.dry = false
        if (!d.items.length) return null
      }
      return d
    })
    .filter(Boolean)
  const buttons = [
    ['all', 'Tout'],
    ['drinks', 'Boissons'],
    ['water', 'Eau'],
    ['dry', 'Sans alcool'],
  ]
  return `<div class="title-row"><h1>Journal</h1>${add}</div>
    <div class="row filters"><div class="tabs">${buttons.map(([f, l]) => `<button data-action="filter" data-filter="${f}" aria-pressed="${filter === f}">${l}</button>`).join('')}</div>
    ${dateNav(key, 1, `Jusqu’au ${short(key)} ${key.slice(0, 4)}`)}</div>
    ${
      filtered
        .slice(0, limit)
        .map(
          (d) => `<section class="card history">
      <div class="row"><h2>${fmt(d.date)}</h2><button class="link" data-action="open-day" data-date="${d.date}">Voir le jour ${icon('arrow', 17)}</button></div>
      ${entries(d)}</section>`,
        )
        .join('') ||
      `<section class="card blank">${icon('journal', 34)}<h2>Aucune entrée à afficher</h2>
        <p>${dates.size ? 'Modifiez la date ou le filtre pour retrouver vos saisies.' : 'Vos boissons et vos jours sans alcool confirmés apparaîtront ici.'}</p>
        <a class="link" href="#suivi">Mon suivi ${icon('arrow', 18)}</a></section>`
    }
    ${filtered.length > limit ? '<button class="secondary more" data-action="more">Afficher la suite</button>' : ''}`
}

export function trends(state, key, length) {
  const range = summarize(state, length === 7 ? weekStart(key) : dateOffset(key, 1 - length), length)
  const ceiling = Math.max(3, ...range.days.map((d) => d.total))
  const categories = new Map()
  const bars = range.days
    .map((d) => {
      const status = d.total ? num(d.total) + ' ' + unit(d.total) : d.dry ? 'Sans alcool' : 'Non renseigné'
      for (const e of d.items)
        if (e.recipe) {
          const type = TYPES[e.recipe.kind]
          categories.set(type, (categories.get(type) ?? 0) + standard(e.recipe))
        }
      return `<button data-action="open-day" data-date="${d.date}" title="${short(d.date)} · ${status}"
      aria-label="${fmt(d.date)}, ${status}" ${d.date > dateKey() ? 'disabled' : ''}>
      <span style="height:${(100 * d.total) / ceiling}%" class="bar ${d.total >= LIMIT.day ? 'high' : ''}">
        <i>${d.dry ? icon('leaf', 17) : d.total ? num(d.total) : '–'}</i></span>
      <small>${length === 7 ? fmt(d.date, { weekday: 'short' }).slice(0, 3) : noon(d.date).getDate()}</small></button>`
    })
    .join('')
  return `<div class="title-row"><h1>Tendances</h1>${dateNav(key, length, period(range.days))}</div>
    <div class="tabs"><button data-action="range" data-length="7" aria-pressed="${length === 7}">Semaine</button>
    <button data-action="range" data-length="30" aria-pressed="${length === 30}">30 jours</button></div>
    <section class="card chart">
      <div class="row"><h2>${icon('trends')}Verres standard par jour</h2>${control('about', 'info', 'Comprendre le verre standard')}</div>
      <div class="bars ${length === 30 ? 'month' : ''}"><div style="bottom:${200 / ceiling}%" class="guide"><span>2</span></div>${bars}</div>
      <div class="legend">${icon('leaf', 17)} Sans alcool <span>– Non renseigné</span><span>Repère de 2 par jour</span></div>
    </section>
    <div class="dashboard">
      <section class="card results"><h2>Bilan de la période</h2>
        <p>Verres standard notés <b>${num(range.total)}</b></p>
        <p>Jours sans alcool confirmés <b>${range.dry}</b></p>
        <p>Jours au-dessus du repère quotidien <b>${range.days.filter((d) => d.total > 2).length}</b></p>
        <p>Jours non renseignés <b>${range.unknown}</b></p>
      </section>
      <section class="card results"><h2>Par type de boisson</h2>${
        categories.size
          ? [...categories]
              .sort((a, b) => b[1] - a[1])
              .map(([t, n]) => `<p>${t} <b>${num(n)} ${unit(n)}</b></p>`)
              .join('')
          : '<p>Aucune consommation renseignée.</p>'
      }</section>
    </div>
    ${length === 7 ? notice(advice(0, range.total, state.settings)) : ''}`
}

export function prevention() {
  return `<div class="title-row"><h1>Prévention</h1><a class="link" href="#urgence">En cas d’urgence ${icon('down', 18)}</a></div>
    <section class="card references"><h2>${icon('shield')}Les repères français pour les adultes</h2>
      <p>Même à faible dose, l’alcool présente des risques. Moins vous buvez, plus vous les réduisez.</p>
      <div class="limits"><div><b>2</b> verres standard maximum par jour</div>
        <div><b>10</b> verres standard maximum par semaine</div>
        <div><b>2</b> jours sans alcool au minimum par semaine</div></div>
      <p>Ces repères concernent tous les alcools cumulés. Ils ne constituent pas une quantité à atteindre.</p>
      <button class="link" data-action="about">Comment calculer un verre standard ? ${icon('arrow', 17)}</button>
    </section>
    <div class="dashboard help">
      <section class="card"><h2>Quand éviter l’alcool ?</h2>
        <p>Si vous conduisez, manipulez des machines ou pratiquez une activité à risque, choisissez une boisson sans alcool.</p>
        <p>Zéro alcool pendant la grossesse, l’allaitement et pour les mineurs. En cas de maladie ou de traitement, demandez conseil à un professionnel de santé.</p>
        <h2>Réduire les risques</h2>
        <p>Buvez lentement, mangez et alternez avec de l’eau. Anticipez votre retour. Le journal ne mesure ni votre alcoolémie ni votre aptitude à conduire.</p>
        ${details('https://www.santepubliquefrance.fr/alcool/comment-reduire-les-risques-de-la-consommation-dalcool', 'Santé publique France')}
        ${details('https://www.alcool-info-service.fr/sinformer-et-evaluer-sa-consommation/alcool-et-sante/les-reperes-de-consommation-quest-ce-que-cest', 'Alcool Info Service')}
      </section>
      <section class="card support"><h2>${icon('phone')}Besoin d’en parler ?</h2>
        <p>Alcool Info Service vous écoute de façon anonyme, 7 jours sur 7 de 8 h à 23 h en France. Appel non surtaxé.</p>
        <a class="primary" href="tel:0980980930">0 980 980 930</a>
        ${details('https://alcool-info-service.fr/nous-appeler', 'Consulter le service')}
      </section>
    </div>
    <section class="card emergency" id="urgence" tabindex="-1">
      <h2>${icon('alert')}Urgence en France</h2><p>Une personne ne répond plus, respire mal ou perd connaissance après avoir bu ? Appelez immédiatement le 15 ou le 112. Restez avec elle et suivez les consignes des secours.</p>
      <div class="actions"><a class="primary" href="tel:15">Appeler le 15</a><a class="primary" href="tel:112">Appeler le 112</a></div>
      ${details('https://www.ameli.fr/assure/sante/themes/alcool-sante/binge-drinking', 'Assurance Maladie')}
    </section>`
}
