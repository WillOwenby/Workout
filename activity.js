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

function activityCard(date) {
  const ws = S.workouts.filter((w) => w.date === date);
  const acts = activitiesOn(date);
  const total = exerciseKcal(date);
  const guessed = weightKg(date).guessed;
  return `<div class="card">
    <div class="meal-head"><h3>Exercise</h3><span class="small muted num">${total} kcal</span></div>
    ${ws.map((w) => { const st = workoutStats(w); return `<div class="list-item"><div class="grow"><div>${esc(w.name)} workout</div>
      <div class="food-macros">${st.dur ? `${st.dur} min · ` : ''}${st.sets} sets · estimate</div></div><div class="num" style="text-align:right">${workoutBurn(w)}<div class="tiny muted">kcal</div></div></div>`; }).join('')}
    ${acts.map((a, k) => `<div class="list-item"><div class="grow"><div>${esc(a.name)}</div><div class="food-macros">${a.min} min · estimate</div></div>
      <div class="num" style="text-align:right">${a.kcal}<div class="tiny muted">kcal</div></div><button class="icon-btn" data-a="act-del" data-k="${k}" aria-label="Delete">✕</button></div>`).join('')}
    ${!ws.length && !acts.length ? '<div class="small muted">No exercise logged.</div>' : ''}
    <div class="row" style="margin-top:8px">
      <select id="act-type" class="grow" style="min-width:0">${ACTIVITIES.map(([n], k) => `<option value="${k}">${esc(n)}</option>`).join('')}</select>
      <input id="act-min" type="number" inputmode="numeric" placeholder="min" style="width:72px">
      <button class="btn sm" data-a="act-add">Add</button>
    </div>
    <p class="tiny muted" style="margin:8px 0 0">Estimates from standard activity values and ${guessed ? 'an assumed 165 lb (log your weight for accuracy)' : 'your bodyweight'}.
      ${S.settings.addExercise ? 'Added to today’s calorie budget.' : 'Not added to your budget (change in Plan → Settings).'}</p>
  </div>`;
}

const activityActions = {
  'act-add'() {
    const [name, met] = ACTIVITIES[Number($('#act-type').value)] || [];
    const min = num($('#act-min').value);
    if (!name || !(min > 0)) return toast('Enter how many minutes');
    const d = ui.dietDate;
    (S.activity[d] ||= []).push({ id: uid(), name, min, kcal: Math.round(kcalFor(met, weightKg(d).kg, min)) });
    save(); render(); toast(`${name} added`);
  },
  'act-del'(d) { S.activity[ui.dietDate].splice(d.k, 1); save(); render(); },
};
