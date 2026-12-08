'use strict';

/* =========================================================================
   Exercise library: quick search, and the top 3 alternatives for each exercise.
   Every exercise keeps its own history by name, so an alternative gets its own
   "previous" column, progression suggestions, PRs, machine settings and weight jump.
   Loaded before app.js; uses its helpers and state at call time.
   ========================================================================= */

const MUSCLES = {
  chest: 'Chest', upperchest: 'Upper chest', shoulders: 'Shoulders', sidedelts: 'Side delts', reardelts: 'Rear delts',
  triceps: 'Triceps', lats: 'Lats', back: 'Mid back', biceps: 'Biceps', quads: 'Quads', hamstrings: 'Hamstrings',
  glutes: 'Glutes', calves: 'Calves', core: 'Core', cardio: 'Cardio',
};

// [name, muscle, compound, type]
const EX_ROWS = [
  ['Barbell bench press', 'chest', 1], ['Dumbbell bench press', 'chest', 1], ['Machine chest press', 'chest', 1],
  ['Smith machine bench press', 'chest', 1], ['Push-up', 'chest', 1], ['Chest dip', 'chest', 1],
  ['Cable fly', 'chest', 0], ['Pec deck', 'chest', 0], ['Dumbbell fly', 'chest', 0],
  ['Incline barbell press', 'upperchest', 1], ['Incline dumbbell press', 'upperchest', 1], ['Incline machine press', 'upperchest', 1],
  ['Incline Smith press', 'upperchest', 1], ['Low-to-high cable fly', 'upperchest', 0],
  ['Seated dumbbell shoulder press', 'shoulders', 1], ['Machine shoulder press', 'shoulders', 1], ['Barbell overhead press', 'shoulders', 1],
  ['Arnold press', 'shoulders', 1],
  ['Dumbbell lateral raise', 'sidedelts', 0], ['Cable lateral raise', 'sidedelts', 0], ['Machine lateral raise', 'sidedelts', 0],
  ['Upright row (wide grip)', 'sidedelts', 0],
  ['Reverse pec deck', 'reardelts', 0], ['Cable rear-delt fly', 'reardelts', 0], ['Bent-over dumbbell reverse fly', 'reardelts', 0],
  ['Face pull', 'reardelts', 0],
  ['Cable triceps pushdown', 'triceps', 0], ['Rope triceps pushdown', 'triceps', 0], ['Overhead cable triceps extension', 'triceps', 0],
  ['Dumbbell overhead triceps extension', 'triceps', 0], ['EZ-bar skull crusher', 'triceps', 0], ['Triceps dip machine', 'triceps', 0],
  ['Close-grip bench press', 'triceps', 1],
  ['Lat pulldown', 'lats', 1], ['Assisted pull-up', 'lats', 1], ['Pull-up', 'lats', 1], ['Single-arm cable pulldown', 'lats', 0],
  ['Straight-arm cable pulldown', 'lats', 0],
  ['Chest-supported row', 'back', 1], ['Seated cable row', 'back', 1], ['Machine row', 'back', 1], ['Barbell row', 'back', 1],
  ['Single-arm dumbbell row', 'back', 1], ['T-bar row', 'back', 1],
  ['EZ-bar curl', 'biceps', 0], ['Dumbbell curl', 'biceps', 0], ['Hammer curl', 'biceps', 0], ['Cable curl', 'biceps', 0],
  ['Preacher curl', 'biceps', 0], ['Incline dumbbell curl', 'biceps', 0], ['Rope hammer curl', 'biceps', 0],
  ['Cross-body hammer curl', 'biceps', 0], ['Reverse-grip EZ-bar curl', 'biceps', 0],
  ['Leg press', 'quads', 1], ['Hack squat', 'quads', 1], ['Goblet squat', 'quads', 1], ['Barbell back squat', 'quads', 1],
  ['Smith machine squat', 'quads', 1], ['Leg extension', 'quads', 0], ['Bulgarian split squat', 'quads', 1],
  ['Walking lunge', 'quads', 1], ['Reverse lunge', 'quads', 1], ['Step-up', 'quads', 1],
  ['Romanian deadlift', 'hamstrings', 1], ['Dumbbell RDL', 'hamstrings', 1], ['Cable pull-through', 'hamstrings', 0],
  ['Seated leg curl', 'hamstrings', 0], ['Lying leg curl', 'hamstrings', 0],
  ['Hip thrust', 'glutes', 1], ['Glute bridge', 'glutes', 0],
  ['Standing calf raise', 'calves', 0], ['Seated calf raise', 'calves', 0], ['Leg press calf raise', 'calves', 0],
  ['Smith machine calf raise', 'calves', 0],
  ['Plank', 'core', 0, 'time'], ['Side plank', 'core', 0, 'time'], ['Dead bug', 'core', 0], ['Cable crunch', 'core', 0],
  ['Machine crunch', 'core', 0], ['Hanging knee raise', 'core', 0], ['Ab wheel rollout', 'core', 0],
  ['Incline treadmill walk', 'cardio', 0, 'cardio'], ['Stationary bike', 'cardio', 0, 'cardio'], ['Elliptical', 'cardio', 0, 'cardio'],
  ['Rowing machine', 'cardio', 0, 'cardio'], ['Stair climber', 'cardio', 0, 'cardio'],
];
const EX_LIB = EX_ROWS.map(([name, muscle, compound, type]) => ({ name, muscle, compound: !!compound, type: type || 'reps' }));

// Hand-picked top 3 for every exercise in the 4-day template (based on the doc's swap list).
const ALTS = {
  'machine or barbell bench press': ['Dumbbell bench press', 'Machine chest press', 'Smith machine bench press'],
  'incline dumbbell press': ['Incline machine press', 'Incline barbell press', 'Incline Smith press'],
  'seated chest press or cable fly': ['Pec deck', 'Dumbbell fly', 'Machine chest press'],
  'seated shoulder press': ['Seated dumbbell shoulder press', 'Machine shoulder press', 'Arnold press'],
  'dumbbell lateral raise': ['Cable lateral raise', 'Machine lateral raise', 'Upright row (wide grip)'],
  'cable triceps pushdown': ['Rope triceps pushdown', 'Overhead cable triceps extension', 'Triceps dip machine'],
  'overhead cable triceps extension': ['Dumbbell overhead triceps extension', 'EZ-bar skull crusher', 'Rope triceps pushdown'],
  'lat pulldown or assisted pull-up': ['Assisted pull-up', 'Single-arm cable pulldown', 'Pull-up'],
  'chest-supported row': ['Seated cable row', 'Machine row', 'Single-arm dumbbell row'],
  'seated cable row': ['Machine row', 'Chest-supported row', 'Single-arm dumbbell row'],
  'reverse pec deck or cable rear-delt fly': ['Face pull', 'Cable rear-delt fly', 'Bent-over dumbbell reverse fly'],
  'ez-bar or dumbbell curl': ['Cable curl', 'Preacher curl', 'Incline dumbbell curl'],
  'hammer curl': ['Rope hammer curl', 'Cross-body hammer curl', 'Reverse-grip EZ-bar curl'],
  'leg press or squat variation': ['Hack squat', 'Goblet squat', 'Smith machine squat'],
  'romanian deadlift (db or barbell)': ['Dumbbell RDL', 'Cable pull-through', 'Hip thrust'],
  'seated or lying leg curl': ['Lying leg curl', 'Seated leg curl', 'Cable pull-through'],
  'leg extension': ['Goblet squat', 'Bulgarian split squat', 'Hack squat'],
  'walking lunge or split squat': ['Bulgarian split squat', 'Reverse lunge', 'Step-up'],
  'standing or seated calf raise': ['Leg press calf raise', 'Seated calf raise', 'Smith machine calf raise'],
  'plank': ['Dead bug', 'Side plank', 'Ab wheel rollout'],
  'cable crunch or dead bug': ['Hanging knee raise', 'Ab wheel rollout', 'Machine crunch'],
  'incline dumbbell press or machine chest press': ['Incline machine press', 'Dumbbell bench press', 'Push-up'],
  'cable row or machine row': ['Seated cable row', 'Chest-supported row', 'Single-arm dumbbell row'],
  'cable or dumbbell lateral raise': ['Machine lateral raise', 'Upright row (wide grip)', 'Arnold press'],
  'preacher curl or cable curl': ['EZ-bar curl', 'Dumbbell curl', 'Incline dumbbell curl'],
  'rope triceps pushdown': ['Cable triceps pushdown', 'Overhead cable triceps extension', 'Triceps dip machine'],
  'optional cardio': ['Incline treadmill walk', 'Stationary bike', 'Elliptical'],
};

const libEntry = (name) => EX_LIB.find((x) => keyOf(x.name) === keyOf(name));
const programEx = (name) => S.program.flatMap((d) => d.exercises).find((x) => keyOf(x.name) === keyOf(name));

/** Muscle group for any exercise: library entry, else guess from the template's muscle note. */
function muscleOf(name, note = '') {
  const lib = libEntry(name);
  if (lib) return lib.muscle;
  const hay = keyOf(`${note} ${name}`);
  const guess = [['upper chest', 'upperchest'], ['side delt', 'sidedelts'], ['rear delt', 'reardelts'], ['chest', 'chest'], ['shoulder', 'shoulders'],
    ['tricep', 'triceps'], ['vertical pull', 'lats'], ['pulldown', 'lats'], ['back', 'back'], ['row', 'back'], ['bicep', 'biceps'], ['curl', 'biceps'],
    ['quad', 'quads'], ['hamstring', 'hamstrings'], ['glute', 'glutes'], ['calf', 'calves'], ['calves', 'calves'], ['core', 'core'], ['cardio', 'cardio']];
  return guess.find(([k]) => hay.includes(k))?.[1] || null;
}

/** Top 3 alternatives for an exercise slot. */
function alternativesFor(slotName, note = '') {
  const set = ALTS[keyOf(slotName)];
  if (set) return set;
  const m = muscleOf(slotName, note);
  if (!m) return [];
  const self = libEntry(slotName);
  return EX_LIB.filter((x) => x.muscle === m && keyOf(x.name) !== keyOf(slotName))
    .sort((a, b) => (b.compound === !!self?.compound) - (a.compound === !!self?.compound))
    .slice(0, 3).map((x) => x.name);
}

/** Every exercise you could pick: library, your plan, and anything you've logged before. */
function allExercises() {
  const seen = new Map();
  const add = (name, extra) => { const k = keyOf(name); if (k && !seen.has(k)) seen.set(k, { name, ...extra }); };
  S.program.flatMap((d) => d.exercises).forEach((e) => add(e.name, { muscle: muscleOf(e.name, e.muscle), compound: e.compound, type: e.type, inPlan: true }));
  EX_LIB.forEach((e) => add(e.name, e));
  S.workouts.forEach((w) => w.exercises.forEach((e) => add(e.name, { muscle: muscleOf(e.name, e.muscle), compound: !!e.compound, type: e.type || 'reps' })));
  return [...seen.values()];
}

/** Switch a logged exercise to another exercise, keeping the slot's sets and rep range. */
function switchExercise(e, name) {
  if (!name || keyOf(name) === keyOf(e.name)) return;
  e.base ||= e.name;
  e.slotType ||= e.type || 'reps';
  e.slotRange ||= [e.repMin, e.repMax];
  const info = programEx(name) || libEntry(name);
  const type = info?.type || e.slotType;
  e.name = name;
  if (info) e.compound = !!info.compound;
  if (type !== e.type) {
    e.type = type;
    [e.repMin, e.repMax] = type === e.slotType ? e.slotRange : type === 'time' ? [30, 60] : type === 'cardio' ? [10, 20] : [10, 15];
  }
  e.rir = null; e.reset = false;
  e.sets.forEach((s) => { if (!s.done) { s.w = ''; s.r = ''; } });
}

/** The alternative used most recently in this slot (so the dropdown can mark it). */
function lastUsedInSlot(slot) {
  for (const w of finished()) {
    const e = w.exercises.find((x) => keyOf(x.base || x.name) === keyOf(slot));
    if (e) return e.name;
  }
  return null;
}

function variantPicker(w, e, i) {
  const slot = e.base || e.name;
  const prog = programEx(slot);
  const alts = alternativesFor(slot, prog?.muscle || e.muscle);
  const opts = [slot, ...alts];
  if (!opts.some((n) => keyOf(n) === keyOf(e.name))) opts.push(e.name);
  const used = lastUsedInSlot(slot);
  const label = (n) => {
    const lp = lastPerformance(n, w.id, w.date);
    const tags = [keyOf(n) === keyOf(slot) ? 'main' : '', used && keyOf(used) === keyOf(n) && keyOf(n) !== keyOf(slot) ? 'last used' : ''].filter(Boolean);
    return `${n}${tags.length ? ` (${tags.join(', ')})` : ''}${lp ? ` · last ${lp.sets.slice(0, 1).map((s) => fmtSet(s, e)).join('')}` : ''}`;
  };
  return `<select class="variant" data-a-change="variant" data-i="${i}" aria-label="Switch exercise">
    ${opts.map((n) => `<option value="${esc(n)}" ${keyOf(n) === keyOf(e.name) ? 'selected' : ''}>${esc(label(n))}</option>`).join('')}
    <option value="__search">🔍 Search all exercises…</option>
  </select>`;
}

// ---------- quick search ----------
function searchExercises(q, group) {
  const qn = keyOf(q);
  const toks = qn.split(/\s+/).filter(Boolean);
  const recentRank = new Map();
  finished().forEach((w, i) => w.exercises.forEach((e) => { const k = keyOf(e.name); if (!recentRank.has(k)) recentRank.set(k, i); }));
  return allExercises()
    .filter((x) => (!group || x.muscle === group) && toks.every((t) => `${keyOf(x.name)} ${keyOf(MUSCLES[x.muscle] || '')}`.includes(t)))
    .map((x) => {
      const n = keyOf(x.name);
      let s = !qn ? 0 : n.startsWith(qn) ? 0 : n.split(/[\s\-(]+/).some((wd) => wd.startsWith(toks[0])) ? 1 : 2;
      if (recentRank.has(n)) s -= 0.5 - Math.min(recentRank.get(n), 40) / 100;
      if (x.inPlan) s -= 0.2;
      return [s + n.length / 1000, x];
    })
    .sort((a, b) => a[0] - b[0]).map((r) => r[1]).slice(0, 60);
}

function viewExerciseSearch() {
  const xs = ui.exSearch;
  const target = xs.mode === 'swap' ? S.active.exercises[xs.i] : null;
  return `
  <div class="row" style="margin-bottom:12px"><button class="icon-btn" data-a="exs-close" aria-label="Back">‹</button>
    <b class="grow ellipsis">${target ? `Switch ${esc(target.name)}` : 'Add exercise'}</b></div>
  <div class="search-box"><input id="ex-q" type="search" placeholder="Search exercises (e.g. row, curl, chest)" value="${esc(xs.q)}" autocomplete="off" enterkeyhint="search"></div>
  <div class="chips" style="margin:10px 0">${Object.entries(MUSCLES).map(([k, l]) => `<button class="chip ${xs.group === k ? 'on' : ''}" data-a="exs-group" data-v="${k}">${l}</button>`).join('')}</div>
  <div id="ex-results">${exerciseResultsHtml()}</div>`;
}
function exerciseResultsHtml() {
  const xs = ui.exSearch;
  const list = searchExercises(xs.q, xs.group);
  xs.list = list;
  const custom = xs.q.trim() && !list.some((x) => keyOf(x.name) === keyOf(xs.q)) ? `<button class="btn block" data-a="exs-custom">Use “${esc(xs.q.trim())}” as a custom exercise</button>` : '';
  if (!list.length) return `<div class="card empty">No matches.</div>${custom}`;
  return `<div class="card">${list.map((x, k) => {
    const lp = lastPerformance(x.name);
    return `<div class="list-item tap" data-a="exs-pick" data-k="${k}"><div class="grow">
      <div class="ellipsis">${esc(x.name)}${x.inPlan ? ' <span class="tag">In plan</span>' : ''}</div>
      <div class="food-macros ellipsis">${esc(MUSCLES[x.muscle] || 'Other')}${x.compound ? ' · compound' : ''}${lp ? ` · last ${esc(fmtDate(lp.date, { month: 'short', day: 'numeric' }))}: ${esc(lp.sets.map((s) => fmtSet(s, lp.e)).join(', '))}` : ''}</div>
    </div><span class="muted">›</span></div>`;
  }).join('')}</div>${custom}`;
}
function renderExerciseResults() { const el = $('#ex-results'); if (el) el.innerHTML = exerciseResultsHtml(); }

function openExerciseSearch(mode, i) {
  ui.exSearch = { mode, i: i == null ? null : Number(i), q: '', group: null, list: [], y: window.scrollY };
  render(); window.scrollTo(0, 0);
}
function closeExerciseSearch() {
  const y = ui.exSearch?.y || 0;
  ui.exSearch = null; render(); window.scrollTo(0, y);
}
function pickExercise(name) {
  const xs = ui.exSearch;
  if (xs.mode === 'swap') {
    switchExercise(S.active.exercises[xs.i], name);
  } else {
    const tmpl = programEx(name);
    const lib = libEntry(name);
    const base = tmpl || ex(name, MUSCLES[lib?.muscle] || '', 3, lib?.type === 'time' ? 30 : lib?.type === 'cardio' ? 10 : 8, lib?.type === 'time' ? 60 : lib?.type === 'cardio' ? 20 : 12, { type: lib?.type, compound: lib?.compound });
    if (lib?.type === 'cardio') base.sets = 1;
    S.active.exercises.push(logExercise(base));
  }
  save();
  toast(xs.mode === 'swap' ? `Switched to ${name}` : `${name} added`);
  closeExerciseSearch();
}

const exerciseActions = {
  'exs-open'(d) { openExerciseSearch(d.mode, d.i); },
  'exs-close'() { closeExerciseSearch(); },
  'exs-group'(d) { ui.exSearch.group = ui.exSearch.group === d.v ? null : d.v; render(); },
  'exs-pick'(d) { const x = ui.exSearch.list[d.k]; if (x) pickExercise(x.name); },
  'exs-custom'() { pickExercise(ui.exSearch.q.trim()); },
};

document.addEventListener('input', (ev) => {
  if (ev.target.id === 'ex-q' && ui.exSearch) { ui.exSearch.q = ev.target.value; renderExerciseResults(); }
});
document.addEventListener('change', (ev) => {
  const el = ev.target;
  if (el.dataset.aChange !== 'variant' || !S.active) return;
  if (el.value === '__search') return openExerciseSearch('swap', el.dataset.i);
  const e = S.active.exercises[el.dataset.i];
  if (e.sets.some((s) => s.done) && !confirm(`Switch to ${el.value}? Sets you already completed will count toward ${el.value}.`)) { el.value = e.name; return; }
  switchExercise(e, el.value);
  save(); render();
});
document.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.id === 'ex-q') ev.target.blur(); });

// ---------- form cues (tap an exercise name to show them) ----------
const CUES = {
  'barbell bench press': 'Shoulder blades squeezed back and down · lower the bar to mid-chest, press up and slightly back',
  'machine or barbell bench press': 'Shoulder blades squeezed back and down · lower under control to mid-chest, press without bouncing',
  'dumbbell bench press': 'Shoulder blades back, feet planted · lower until a deep chest stretch, press the dumbbells up and in',
  'machine chest press': 'Handles level with mid-chest · keep shoulders down and back, press without locking out hard',
  'smith machine bench press': 'Bench set so the bar touches mid-chest · shoulder blades back, control the lowering',
  'push-up': 'Body in a straight line, core tight · elbows about 45° from your sides, chest to the floor',
  'chest dip': 'Lean the torso forward · lower until shoulders are just below elbows, keep shoulders down',
  'cable fly': 'Slight bend in the elbows, locked in · hug a big tree, feel the stretch at the back',
  'pec deck': 'Shoulders down against the pad · squeeze the handles together, slow on the way back',
  'dumbbell fly': 'Soft elbows, fixed angle · lower to a comfortable stretch, not past shoulder level',
  'seated chest press or cable fly': 'Shoulders down and back · control the stretch, squeeze at the finish',
  'incline barbell press': 'Bench about 30° · bar to upper chest, wrists stacked over elbows',
  'incline dumbbell press': 'Bench about 30° · dumbbells lower to upper chest, press up and slightly in',
  'incline machine press': 'Seat so handles line up with upper chest · shoulders back, smooth reps',
  'incline smith press': 'Bench about 30°, bar to upper chest · shoulder blades pinned',
  'incline dumbbell press or machine chest press': 'Shoulders back and down · moderate effort, smooth controlled reps',
  'low-to-high cable fly': 'Cables low, arms sweep up to chin height · soft elbows, squeeze the upper chest',
  'seated shoulder press': 'Back flat on the pad, core braced · press overhead without arching the lower back',
  'seated dumbbell shoulder press': 'Back on the pad, dumbbells start at ear level · press up, don’t clash them at the top',
  'machine shoulder press': 'Handles start around chin height · press up, ribs down, no lower-back arch',
  'barbell overhead press': 'Squeeze glutes and brace · bar travels close to the face, head through at the top',
  'arnold press': 'Start palms facing you · rotate as you press, reverse it slowly on the way down',
  'dumbbell lateral raise': 'Slight lean forward, soft elbows · lead with the elbows up to shoulder height, no swinging',
  'cable lateral raise': 'Cable behind or beside you · raise to shoulder height, slow 2–3 second lowering',
  'cable or dumbbell lateral raise': 'Lead with the elbows · stop at shoulder height, no swinging',
  'machine lateral raise': 'Pads on the outside of the elbows · raise to shoulder height, pause briefly',
  'upright row (wide grip)': 'Wide grip · pull elbows to shoulder height only, stop if shoulders pinch',
  'reverse pec deck': 'Chest on the pad, arms long · sweep back with the rear delts, don’t shrug',
  'reverse pec deck or cable rear-delt fly': 'Arms long, slight bend · sweep back with rear delts, don’t shrug',
  'cable rear-delt fly': 'Cross the cables, arms long · pull out and back, pause at the end',
  'bent-over dumbbell reverse fly': 'Hinge forward, flat back · raise out to the sides, lead with the pinkies',
  'face pull': 'Rope at face height · pull to the forehead, elbows high, rotate the hands back',
  'cable triceps pushdown': 'Elbows pinned to your sides · fully straighten, slow on the way up',
  'rope triceps pushdown': 'Elbows pinned · split the rope at the bottom and squeeze',
  'overhead cable triceps extension': 'Face away from the cable, elbows by your head · deep stretch, then fully straighten',
  'dumbbell overhead triceps extension': 'Both hands on one dumbbell · lower behind the head, elbows pointing up',
  'ez-bar skull crusher': 'Upper arms angled slightly back · lower to the forehead or just behind, elbows in',
  'triceps dip machine': 'Shoulders down, torso upright · press down to full lockout',
  'close-grip bench press': 'Hands about shoulder width · elbows tucked, bar to lower chest',
  'lat pulldown': 'Thighs locked under the pad · pull elbows down to your sides, bar to upper chest',
  'lat pulldown or assisted pull-up': 'Lead with the elbows to your sides · full stretch at the top, no swinging',
  'assisted pull-up': 'Use just enough assistance to stop at the effort target · chest up, full hang at the bottom',
  'pull-up': 'Start from a dead hang · pull the chest toward the bar, control the way down',
  'single-arm cable pulldown': 'Reach long at the top · pull the elbow down to your hip',
  'straight-arm cable pulldown': 'Arms nearly straight, hinge slightly · sweep the bar to your thighs with the lats',
  'chest-supported row': 'Chest stays on the pad · pull elbows back toward the hips, squeeze the shoulder blades',
  'seated cable row': 'Sit tall, slight knee bend · pull to the lower ribs, no rocking back',
  'cable row or machine row': 'Chest up · pull elbows back, controlled reps without rocking',
  'machine row': 'Chest on the pad · pull elbows back, pause, slow return',
  'barbell row': 'Hinge to about 45°, flat back · pull the bar to the lower ribs',
  'single-arm dumbbell row': 'Hand and knee on the bench, flat back · pull the dumbbell to the hip',
  't-bar row': 'Hinge with a flat back · pull handles to the chest, don’t jerk',
  'ez-bar curl': 'Elbows stay by your sides · squeeze at the top, lower slowly',
  'dumbbell curl': 'Elbows still, palms up · full stretch at the bottom, no swinging',
  'ez-bar or dumbbell curl': 'Elbows pinned to your sides · full range, slow lowering',
  'hammer curl': 'Palms face each other · elbows still, squeeze at the top',
  'cable curl': 'Step back so tension starts at the bottom · elbows pinned',
  'preacher curl': 'Armpits snug on the pad · lower almost to straight, don’t bounce',
  'preacher curl or cable curl': 'Elbows fixed · full range, controlled lowering',
  'incline dumbbell curl': 'Bench about 45°, arms hanging · curl without the elbows drifting forward',
  'rope hammer curl': 'Thumbs up on the rope · elbows pinned, squeeze at the top',
  'cross-body hammer curl': 'Curl the dumbbell across toward the opposite shoulder · elbow stays still',
  'reverse-grip ez-bar curl': 'Palms down · elbows pinned, lighter weight, strict reps',
  'leg press': 'Feet shoulder width, mid-platform · lower until hips start to tuck, don’t lock the knees hard',
  'leg press or squat variation': 'Brace and keep heels down · go as deep as you can with a neutral back',
  'hack squat': 'Back flat on the pad · knees track over the toes, go deep under control',
  'goblet squat': 'Hold the weight at your chest · sit between the heels, chest up',
  'barbell back squat': 'Brace before each rep · knees out over the toes, hips and chest rise together',
  'smith machine squat': 'Feet slightly forward · sit down between the heels, keep the chest up',
  'leg extension': 'Knee lined up with the machine pivot · squeeze at the top, slow down',
  'bulgarian split squat': 'Rear foot on the bench · drop the back knee straight down, front heel planted',
  'walking lunge': 'Long steps · back knee toward the floor, push through the front heel',
  'walking lunge or split squat': 'Front heel planted · drop the back knee straight down, torso upright',
  'reverse lunge': 'Step back, drop the back knee · push through the front heel to stand',
  'step-up': 'Whole foot on the box · drive through the heel, don’t push off the back leg',
  'romanian deadlift': 'Soft knees, push the hips back · bar slides down the thighs, stop at a hamstring stretch with a flat back',
  'romanian deadlift (db or barbell)': 'Hips back, soft knees · flat back, stop at a strong hamstring stretch',
  'dumbbell rdl': 'Dumbbells close to the legs · hinge back until a hamstring stretch, flat back',
  'cable pull-through': 'Face away, rope between the legs · hinge back, then drive the hips forward',
  'seated leg curl': 'Knees lined up with the pivot, pad above the heels · squeeze, slow return',
  'lying leg curl': 'Hips pressed into the pad · curl heels toward the glutes, slow down',
  'seated or lying leg curl': 'Hips stay down · full squeeze, slow 2–3 second lowering',
  'hip thrust': 'Upper back on the bench, chin tucked · drive through heels, squeeze glutes at the top',
  'glute bridge': 'Feet flat, close to the hips · push through heels, squeeze at the top',
  'standing calf raise': 'Full stretch at the bottom, pause · rise as high as possible',
  'seated calf raise': 'Pad snug on the thighs · deep stretch, pause, then press all the way up',
  'standing or seated calf raise': 'Pause in the deep stretch · rise all the way up, no bouncing',
  'leg press calf raise': 'Balls of the feet on the edge · full stretch, then press through the big toe',
  'smith machine calf raise': 'Balls of the feet on a plate · full stretch at the bottom, pause at the top',
  'plank': 'Elbows under the shoulders · squeeze glutes, ribs down, straight line',
  'side plank': 'Elbow under the shoulder · hips high, body in a straight line',
  'dead bug': 'Lower back pressed into the floor · extend opposite arm and leg slowly',
  'cable crunch': 'Kneel, rope by the head · curl the ribs toward the hips, hips stay still',
  'cable crunch or dead bug': 'Curl the ribs down (crunch) or keep the lower back flat (dead bug) · slow reps',
  'machine crunch': 'Curl the chest toward the hips · exhale hard at the bottom',
  'hanging knee raise': 'No swinging · curl the pelvis up, lower slowly',
  'ab wheel rollout': 'Squeeze glutes, ribs down · roll out only as far as the back stays flat',
  'incline treadmill walk': 'Steady pace, don’t hold the rails · able to talk in short sentences',
  'stationary bike': 'Easy to moderate effort · able to talk in short sentences',
  'elliptical': 'Upright posture · steady moderate pace',
  'rowing machine': 'Legs, then body, then arms · reverse on the way back',
  'stair climber': 'Light hands on the rails · steady pace',
  'optional cardio': 'Easy to moderate pace · you should be able to talk in short sentences',
};
const cuesFor = (name) => CUES[keyOf(name)] || '';

// ---------- exercise demos ----------
// Start and finish photos from Free Exercise DB (public domain, github.com/yuhonas/free-exercise-db),
// resized and bundled in demos/ so they work offline. Shown as a slow crossfade.
const DEMOS = {
  'barbell bench press': 'Barbell_Bench_Press_-_Medium_Grip',
  'machine or barbell bench press': 'Barbell_Bench_Press_-_Medium_Grip',
  'dumbbell bench press': 'Dumbbell_Bench_Press',
  'machine chest press': 'Machine_Bench_Press',
  'smith machine bench press': 'Smith_Machine_Bench_Press',
  'push-up': 'Pushups',
  'chest dip': 'Dips_-_Chest_Version',
  'cable fly': 'Flat_Bench_Cable_Flyes',
  'pec deck': 'Butterfly',
  'dumbbell fly': 'Dumbbell_Flyes',
  'seated chest press or cable fly': 'Butterfly',
  'incline barbell press': 'Barbell_Incline_Bench_Press_-_Medium_Grip',
  'incline dumbbell press': 'Incline_Dumbbell_Press',
  'incline machine press': 'Leverage_Incline_Chest_Press',
  'incline smith press': 'Smith_Machine_Incline_Bench_Press',
  'incline dumbbell press or machine chest press': 'Incline_Dumbbell_Press',
  'low-to-high cable fly': 'Low_Cable_Crossover',
  'seated shoulder press': 'Seated_Dumbbell_Press',
  'seated dumbbell shoulder press': 'Seated_Dumbbell_Press',
  'machine shoulder press': 'Machine_Shoulder_Military_Press',
  'barbell overhead press': 'Standing_Military_Press',
  'arnold press': 'Arnold_Dumbbell_Press',
  'dumbbell lateral raise': 'Side_Lateral_Raise',
  'cable lateral raise': 'Cable_Seated_Lateral_Raise',
  'cable or dumbbell lateral raise': 'Side_Lateral_Raise',
  'machine lateral raise': 'Seated_Side_Lateral_Raise',
  'upright row (wide grip)': 'Upright_Cable_Row',
  'reverse pec deck': 'Reverse_Machine_Flyes',
  'reverse pec deck or cable rear-delt fly': 'Reverse_Machine_Flyes',
  'cable rear-delt fly': 'Cable_Rear_Delt_Fly',
  'bent-over dumbbell reverse fly': 'Seated_Bent-Over_Rear_Delt_Raise',
  'face pull': 'Face_Pull',
  'cable triceps pushdown': 'Triceps_Pushdown',
  'rope triceps pushdown': 'Triceps_Pushdown_-_Rope_Attachment',
  'overhead cable triceps extension': 'Cable_Rope_Overhead_Triceps_Extension',
  'dumbbell overhead triceps extension': 'Dumbbell_One-Arm_Triceps_Extension',
  'ez-bar skull crusher': 'EZ-Bar_Skullcrusher',
  'triceps dip machine': 'Dip_Machine',
  'close-grip bench press': 'Close-Grip_Barbell_Bench_Press',
  'lat pulldown': 'Wide-Grip_Lat_Pulldown',
  'lat pulldown or assisted pull-up': 'Wide-Grip_Lat_Pulldown',
  'assisted pull-up': 'Band_Assisted_Pull-Up',
  'pull-up': 'Pullups',
  'single-arm cable pulldown': 'One_Arm_Lat_Pulldown',
  'straight-arm cable pulldown': 'Straight-Arm_Pulldown',
  'chest-supported row': 'Lying_T-Bar_Row',
  'seated cable row': 'Seated_Cable_Rows',
  'cable row or machine row': 'Seated_Cable_Rows',
  'machine row': 'Leverage_Iso_Row',
  'barbell row': 'Bent_Over_Barbell_Row',
  'single-arm dumbbell row': 'One-Arm_Dumbbell_Row',
  't-bar row': 'T-Bar_Row_with_Handle',
  'ez-bar curl': 'EZ-Bar_Curl',
  'dumbbell curl': 'Dumbbell_Bicep_Curl',
  'ez-bar or dumbbell curl': 'Dumbbell_Bicep_Curl',
  'hammer curl': 'Hammer_Curls',
  'cable curl': 'Standing_Biceps_Cable_Curl',
  'preacher curl': 'Preacher_Curl',
  'preacher curl or cable curl': 'Preacher_Curl',
  'incline dumbbell curl': 'Incline_Dumbbell_Curl',
  'rope hammer curl': 'Cable_Hammer_Curls_-_Rope_Attachment',
  'cross-body hammer curl': 'Cross_Body_Hammer_Curl',
  'reverse-grip ez-bar curl': 'Reverse_Barbell_Curl',
  'leg press': 'Leg_Press',
  'leg press or squat variation': 'Leg_Press',
  'hack squat': 'Hack_Squat',
  'goblet squat': 'Goblet_Squat',
  'barbell back squat': 'Barbell_Squat',
  'smith machine squat': 'Smith_Machine_Squat',
  'leg extension': 'Leg_Extensions',
  'bulgarian split squat': 'Split_Squat_with_Dumbbells',
  'walking lunge': 'Bodyweight_Walking_Lunge',
  'walking lunge or split squat': 'Bodyweight_Walking_Lunge',
  'reverse lunge': 'Dumbbell_Rear_Lunge',
  'step-up': 'Dumbbell_Step_Ups',
  'romanian deadlift': 'Romanian_Deadlift',
  'romanian deadlift (db or barbell)': 'Romanian_Deadlift',
  'dumbbell rdl': 'Stiff-Legged_Dumbbell_Deadlift',
  'cable pull-through': 'Pull_Through',
  'seated leg curl': 'Seated_Leg_Curl',
  'lying leg curl': 'Lying_Leg_Curls',
  'seated or lying leg curl': 'Seated_Leg_Curl',
  'hip thrust': 'Barbell_Hip_Thrust',
  'glute bridge': 'Barbell_Glute_Bridge',
  'standing calf raise': 'Standing_Calf_Raises',
  'seated calf raise': 'Seated_Calf_Raise',
  'standing or seated calf raise': 'Standing_Calf_Raises',
  'leg press calf raise': 'Calf_Press_On_The_Leg_Press_Machine',
  'smith machine calf raise': 'Smith_Machine_Calf_Raise',
  'plank': 'Plank',
  'side plank': 'Side_Bridge',
  'dead bug': 'Dead_Bug',
  'cable crunch': 'Cable_Crunch',
  'cable crunch or dead bug': 'Cable_Crunch',
  'machine crunch': 'Ab_Crunch_Machine',
  'hanging knee raise': 'Hanging_Leg_Raise',
  'ab wheel rollout': 'Ab_Roller',
  'incline treadmill walk': 'Walking_Treadmill',
  'stationary bike': 'Bicycling_Stationary',
  'elliptical': 'Elliptical_Trainer',
  'rowing machine': 'Rowing_Stationary',
  'stair climber': 'Stairmaster',
  'optional cardio': 'Walking_Treadmill',
};
const demoFor = (name) => DEMOS[keyOf(name)] || '';

function demoHtml(name, id) {
  if (!id) return '';
  return `<div class="demo" role="img" aria-label="${esc(name)}: start and finish position">
    <img src="demos/${id}/0.jpg" alt="" loading="lazy">
    <img src="demos/${id}/1.jpg" alt="" loading="lazy" class="d2">
    <span class="demo-tag">Start ⇄ Finish</span>
  </div>`;
}
const videoLink = (name) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} proper form`)}`;
