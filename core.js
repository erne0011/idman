// Saf hesaplar. Tarihler 'YYYY-MM-DD' metnidir.
export const REGIONS = { 'Göğüs':'Push','Omuz':'Push','Arka kol':'Push','Sırt':'Pull','Arka omuz':'Pull','Trapez':'Pull','Ön kol':'Pull','Ön bacak':'Legs','Arka bacak':'Legs','Kalça':'Legs','Kalf':'Legs','Karın':'Karın' };
export const BAR_PLATES = [2.5, 5, 10, 15, 20];
const OLD_DAYS = 45, OPEN_MS = 4 * 36e5;

export const ymd = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const toDate = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d, 12); };
export const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate()+n); return ymd(d); };
export const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);

export function range(mode, day) {
  if (mode === 'week') { const a = addDays(day, -((toDate(day).getDay()+6)%7)); return [a, addDays(a, 6)]; }
  const d = toDate(day);
  return [ymd(new Date(d.getFullYear(), d.getMonth(), 1, 12)), ymd(new Date(d.getFullYear(), d.getMonth()+1, 0, 12))];
}
export function shift(mode, day, n) {
  if (mode === 'week') return addDays(day, 7*n);
  const d = toDate(day); return ymd(new Date(d.getFullYear(), d.getMonth()+n, 1, 12));
}

export const plateTotal = (base, plates) => base + 2*plates.reduce((a, b) => a+b, 0);

// En ağır set: kilo ve o kilodaki ortalama tekrar. Desteklide en az destek.
export function top(ex, sets) {
  const ws = sets.map(s => ex.type === 'bw' ? 0 : s.w), w = ex.type === 'as' ? Math.min(...ws) : Math.max(...ws);
  const at = sets.filter((_, i) => ws[i] === w);
  return { w, r: at.reduce((a, s) => a+s.r, 0)/at.length };
}
export function cmp(ex, before, after) {
  const a = top(ex, before), b = top(ex, after);
  const d = b.w !== a.w ? (b.w-a.w)*(ex.type === 'as' ? -1 : 1) : b.r-a.r;
  return Math.abs(d) < 1e-9 ? 0 : Math.sign(d);
}
export const setCount = e => e.tur ? e.tur*e.sets.length : e.sets.length;

// Eskiden yeniye bütün kayıtlar; aynı günde oluşturulma sırası geçerlidir.
export function history(state, exId) {
  const out = [];
  state.workouts.forEach((w, i) => w.entries.forEach(e => { if (e.ex === exId) out.push({ ...e, wid: w.id, date: w.date, i }); }));
  return out.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.i-b.i);
}
export const lastEntry = (state, exId, exceptWid) => history(state, exId).filter(h => h.wid !== exceptWid).at(-1) || null;
export function prevEntry(state, exId, wid) {
  const h = history(state, exId), i = h.findIndex(x => x.wid === wid);
  return i > 0 ? h[i-1] : null;
}
export function record(ex, hist) {
  return hist.reduce((best, h) => !best || cmp(ex, [best], h.sets) > 0 ? top(ex, h.sets) : best, null);
}

export function summary(state, wid) {
  const w = state.workouts.find(x => x.id === wid), gains = [];
  for (const e of w.entries) {
    const ex = state.exercises.find(x => x.id === e.ex), p = prevEntry(state, e.ex, wid);
    if (p && cmp(ex, p.sets, e.sets) > 0) gains.push({ ex, from: top(ex, p.sets), to: top(ex, e.sets) });
  }
  return { moves: w.entries.length, sets: w.entries.reduce((a, e) => a+setCount(e), 0), gains };
}

export function analysis(state, mode, day) {
  const [a, b] = range(mode, day), [pa, pb] = range(mode, addDays(a, -1));
  const inR = (d, x, y) => d >= x && d <= y, filled = state.workouts.filter(w => w.entries.length);
  const byId = Object.fromEntries(state.exercises.map(e => [e.id, e])), types = {}, reg = {};
  const now = filled.filter(w => inR(w.date, a, b));
  for (const w of now) {
    const t = new Set([w.type]);
    if (w.entries.some(e => byId[e.ex].g === 'Karın')) t.add('Karın');
    t.forEach(k => types[k] = (types[k]||0)+1);
  }
  for (const w of filled) for (const e of w.entries) {
    const name = byId[e.ex].region, r = reg[name] ||= { name, n: 0, prev: 0, last: '' };
    if (inR(w.date, a, b)) r.n += setCount(e);
    if (inR(w.date, pa, pb)) r.prev += setCount(e);
    if (w.date > r.last) r.last = w.date;
  }
  const moves = [];
  for (const ex of state.exercises) {
    const h = history(state, ex.id), cur = h.filter(x => inR(x.date, a, b));
    if (!cur.length) continue;
    const to = cur.at(-1), from = h.filter(x => x.date < a).at(-1) || (cur.length > 1 ? cur[0] : null);
    moves.push({ ex, from, to, dir: from ? cmp(ex, from.sets, to.sets) : null });
  }
  const order = Object.keys(REGIONS);
  const regions = Object.values(reg).map(r => ({ ...r, diff: r.n-r.prev })).sort((x, y) => y.n-x.n || order.indexOf(x.name)-order.indexOf(y.name));
  return { start: a, end: b, total: now.length, types, moves, regions };
}

export function avg7(weights) {
  const days = Object.keys(weights).sort();
  return days.map(d => { const from = addDays(d, -6), v = days.filter(x => x >= from && x <= d).map(x => weights[x]); return { date: d, kg: weights[d], avg: v.reduce((p, q) => p+q, 0)/v.length }; });
}

// Günü geçmiş ve 4 saattir dokunulmamış açık idmanı kapatır, boşsa siler.
export function autoClose(state, today, now) {
  for (const w of state.workouts) if (!w.done && w.date < today && now-(w.t||0) >= OPEN_MS) w.done = true;
  state.workouts = state.workouts.filter(w => !(w.done && !w.entries.length));
}

// Son idmandaki sıra üstte, hiç yapılmayanlar sonra; 45 günden eskiler ayrı.
export function orderList(state, exs, today, wid) {
  const pos = new Map();
  exs.forEach((e, k) => { const l = lastEntry(state, e.id, wid); pos.set(e, l ? { date: l.date, i: l.i, j: state.workouts[l.i].entries.findIndex(x => x.ex === e.id), k } : { date: '', i: -1, j: 0, k }); });
  const s = [...exs].sort((x, y) => { const a = pos.get(x), b = pos.get(y); return a.date !== b.date ? (a.date < b.date ? 1 : -1) : b.i-a.i || a.j-b.j || a.k-b.k; });
  const old = e => pos.get(e).date && daysBetween(pos.get(e).date, today) > OLD_DAYS;
  return { main: s.filter(e => !old(e)), old: s.filter(old) };
}
