'use strict';

/* =========================================================================
   Calories burned by workouts and other activity.
   Estimates use MET values from the 2024 Adult Compendium of Physical Activities
   and count only the calories above rest ((MET − 1) × kg × hours), so eating
   them back doesn't double-count what you'd burn sitting anyway.
   Loaded before app.js; uses its helpers and state at call time.
   ========================================================================= */

const MET_STRENGTH = { normal: 3.5, hard: 5.0, max: 6.0 }; // codes 02054, 02052, 02050
// Cardio inside workouts, matched by name.
const CARDIO_METS = [
  [/stair|step mill/i, 9.3], [/bike|cycl/i, 6.8], [/row/i, 4.8], [/elliptical/i, 5.0],
  [/incline|treadmill|walk/i, 5.3], [/run|jog/i, 9.8],
];
// Quick-add activities on the Diet tab.
const ACTIVITIES = [
  ['Walking (moderate pace)', 3.5], ['Walking (brisk)', 4.3], ['Incline treadmill walk', 5.3], ['Running (6 mph)', 9.8],
  ['Cycling (outdoor, moderate)', 8.0], ['Stationary bike', 6.8], ['Elliptical', 5.0], ['Rowing machine', 4.8],
  ['Stair climber', 9.3], ['Swimming laps', 5.8], ['Hiking', 6.0], ['Yoga', 2.5], ['Sports (casual)', 6.0],
];

/** Bodyweight in kg on (or before) a date; falls back to the latest weigh-in, then 75 kg. */
function weightKg(date) {
  const ws = weightSeries();
  const on = [...ws].reverse().find(([d]) => d <= date) || ws.at(-1);
  const w = on ? on[1] : num(S.profile.weight);
  if (!w) return { kg: 75, guessed: true };
  return { kg: unit() === 'kg' ? w : w * 0.453592, guessed: false };
}
const kcalFor = (met, kg, min) => Math.max(0, (met - 1) * kg * (min / 60));

/** Estimated calories for a workout: strength time at a MET set by effort, plus any cardio minutes. */
function workoutKcal(w) {
  const { kg } = weightKg(w.date);
  const st = workoutStats(w);
  let cardioMin = 0, cardioKcal = 0;
  for (const e of w.exercises) {
    if (e.type !== 'cardio') continue;
    const min = sum(e.sets.filter((s) => s.done).map((s) => num(s.w) || 0));
    const met = CARDIO_METS.find(([re]) => re.test(e.name))?.[1] || 5.0;
    cardioMin += min; cardioKcal += kcalFor(met, kg, min);
  }
  // Timed workouts that look wrong (edited later, left open) fall back to about 2.5 min per set.
  const bySets = st.sets * 2.5;
  let total = st.dur && st.dur >= 10 && st.dur <= Math.max(150, bySets * 3) ? st.dur : Math.max(10, bySets + cardioMin);
  const strengthMin = Math.max(0, total - cardioMin);
  const met = w.effort >= 5 ? MET_STRENGTH.max : w.effort === 4 ? MET_STRENGTH.hard : MET_STRENGTH.normal;
  return Math.round(kcalFor(met, kg, strengthMin) + cardioKcal);
}
const workoutBurn = (w) => w.kcal ?? workoutKcal(w);

function activitiesOn(date) { return S.activity[date] || []; }
/** All calories burned on a date: workouts + logged activities. */
function exerciseKcal(date) {
  return Math.round(sum(S.workouts.filter((w) => w.date === date).map(workoutBurn)) + sum(activitiesOn(date).map((a) => a.kcal || 0)));
}
/** Calorie budget for a date: the goal, plus exercise when that setting is on. */
const calBudget = (date) => Number(S.settings.calGoal) + (S.settings.addExercise ? exerciseKcal(date) : 0);

// ---------- one-tap cardio ----------
const shortName = (n) => n.replace(/\s*\(.*\)$/, '');
const metOf = (name) => (ACTIVITIES.find(([n]) => n === name) || [, 3.5])[1];

/** Your usual cardio: most recent distinct activity + length first; a 20-min walk if nothing's logged yet. */
function quickCardio(limit = 3) {
  const seen = new Map();
  for (const d of Object.keys(S.activity).sort().reverse()) {
    for (const a of [...S.activity[d]].reverse()) {
      const k = `${a.name}|${a.min}`;
      if (!seen.has(k)) seen.set(k, { name: a.name, min: a.min });
      if (seen.size >= limit) break;
    }
    if (seen.size >= limit) break;
  }
  if (!seen.size) seen.set('walk', { name: 'Walking (moderate pace)', min: 20 });
  return [...seen.values()];
}

function cardioChips(date) {
  const kg = weightKg(date).kg;
  return quickCardio().map((q) => `<button class="chip cardio-chip" data-a="act-quick" data-d="${date}" data-n="${esc(q.name)}" data-m="${q.min}">+ ${esc(shortName(q.name))} ${q.min} min · ${Math.round(kcalFor(metOf(q.name), kg, q.min))} kcal</button>`).join('');
}
function otherCardioRow(date) {
  return `<div class="row" style="margin-top:8px">
      <select id="act-type" class="grow" style="min-width:0">${ACTIVITIES.map(([n], k) => `<option value="${k}">${esc(n)}</option>`).join('')}</select>
      <input id="act-min" type="number" inputmode="numeric" placeholder="min" style="width:72px">
      <button class="btn sm" data-a="act-add" data-d="${date}">Add</button>
    </div>`;
}
function activityRows(date, deletable = true) {
  return activitiesOn(date).map((a, k) => `<div class="list-item"><div class="grow"><div>${esc(a.name)}</div><div class="food-macros">${a.min} min · estimate</div></div>
      <div class="num" style="text-align:right">${a.kcal}<div class="tiny muted">kcal</div></div>${deletable ? `<button class="icon-btn" data-a="act-del" data-d="${date}" data-k="${k}" aria-label="Delete">✕</button>` : ''}</div>`).join('');
}

/** Compact cardio card for Today and Train: one-tap adds for your usual cardio. */
function cardioCard(date = today()) {
  const acts = activitiesOn(date);
  const min = sum(acts.map((a) => num(a.min) || 0));
  const kcal = sum(acts.map((a) => a.kcal || 0));
  return `<div class="card">
    <div class="row between"><h2>Cardio</h2><span class="small muted num">${acts.length ? `${min} min · ${kcal} kcal today` : 'nothing yet today'}</span></div>
    <div class="chips" style="margin-top:6px">${cardioChips(date)}<button class="chip" data-a="act-other">${ui.actOther ? '× Close' : '+ Other'}</button></div>
    ${ui.actOther ? otherCardioRow(date) : ''}
    ${acts.length ? `<div style="margin-top:6px">${activityRows(date)}</div>` : ''}
  </div>`;
}

/** Full exercise card on the Diet tab: workouts + cardio for that day. */
function activityCard(date) {
  const ws = S.workouts.filter((w) => w.date === date);
  const acts = activitiesOn(date);
  const total = exerciseKcal(date);
  const guessed = weightKg(date).guessed;
  return `<div class="card">
    <div class="meal-head"><h3>Exercise</h3><span class="small muted num">${total} kcal</span></div>
    ${ws.map((w) => { const st = workoutStats(w); return `<div class="list-item"><div class="grow"><div>${esc(w.name)} workout</div>
      <div class="food-macros">${st.dur ? `${st.dur} min · ` : ''}${st.sets} sets · estimate</div></div><div class="num" style="text-align:right">${workoutBurn(w)}<div class="tiny muted">kcal</div></div></div>`; }).join('')}
    ${activityRows(date)}
    ${!ws.length && !acts.length ? '<div class="small muted">No exercise logged.</div>' : ''}
    <div class="chips" style="margin-top:8px">${cardioChips(date)}</div>
    ${otherCardioRow(date)}
    <p class="tiny muted" style="margin:8px 0 0">Estimates from standard activity values and ${guessed ? 'an assumed 165 lb (log your weight for accuracy)' : 'your bodyweight'}.
      ${S.settings.addExercise ? 'Added to the day’s calorie budget.' : 'Not added to your budget (change in Plan → Settings).'}</p>
  </div>`;
}

function addActivity(date, name, min) {
  (S.activity[date] ||= []).push({ id: uid(), name, min, kcal: Math.round(kcalFor(metOf(name), weightKg(date).kg, min)) });
  save(); render();
  const t = sum(activitiesOn(date).map((a) => a.kcal || 0));
  toast(`${shortName(name)} ${min} min added · ${t} kcal of cardio ${date === today() ? 'today' : 'that day'}`);
}

const activityActions = {
  'act-quick'(d) { addActivity(d.d || today(), d.n, Number(d.m)); },
  'act-add'(d) {
    const [name] = ACTIVITIES[Number($('#act-type').value)] || [];
    const min = num($('#act-min').value);
    if (!name || !(min > 0)) return toast('Enter how many minutes');
    ui.actOther = false;
    addActivity(d.d || ui.dietDate, name, min);
  },
  'act-other'() { ui.actOther = !ui.actOther; render(); },
  'act-del'(d) { const date = d.d || ui.dietDate; S.activity[date].splice(d.k, 1); save(); render(); },
};
