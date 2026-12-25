import * as C from './core.js';
import * as D from './data.js';
import { load, save } from './store.js';

const $ = q => document.querySelector(q), app = $('#app');
let S, ana = { mode: 'week', day: null }, cal = null, showOld = false, filt = null, form = null, kgNow = null;
const today = () => C.ymd(new Date());
const MON = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
const up = s => s.toLocaleUpperCase('tr'), UP = s => s.toUpperCase(); // hareket adları İngilizce
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const f = (n, d = 2) => String(+(+n).toFixed(d)).replace('.', ',');
const dm = s => { const d = C.toDate(s); return `${d.getDate()} ${MON[d.getMonth()]}`; };
const dms = s => { const d = C.toDate(s); return `${d.getDate()} ${MON[d.getMonth()].slice(0, 3)}`; };
const col = g => `--c:var(--${g})`;
const X = id => S.exercises.find(e => e.id === id), W = id => S.workouts.find(w => w.id === id);
const fail = () => toast('Kaydedilemedi. Uygulamayı kapatıp yeniden aç.');
const keep = () => save(S, fail);
const commit = () => { keep(); render(); };
const go = r => { S.nav.push(r); commit(); }, back = () => { S.nav.pop(); commit(); };
const b = (a, t, c = '', st = '', x = '') => `<button data-a="${esc(a)}" class="${c}" style="${st}" ${x}>${t}</button>`;
const backB = t => b('back', '← '+t, 'back');
let tt; function toast(m) { $('#toast').textContent = m; $('#toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('#toast').classList.remove('on'), 2600); }

const reps = s => s.map(x => x.r).join('/');
const same = s => s.every(x => x.w === s[0].w);
function txt(ex, e, long) { // long: liste satırı
  const s = e.sets, r = long ? s.map(x => x.r).join(' / ') : reps(s);
  if (e.tur) return `${e.tur} tur · ${r}`;
  if (ex.type === 'bw') return r;
  if (s.some(x => x.w == null)) return 'Henüz yapılmadı';
  if (!same(s)) return s.map(x => `${f(x.w)}×${x.r}`).join(' · ');
  return long ? `${f(s[0].w)} kg${ex.type === 'as' ? ' destek' : ''} · ${r}` : `${f(s[0].w)} × ${r}`;
}
const tops = (ex, sets) => { const t = C.top(ex, sets); return ex.type === 'bw' ? f(t.r, 1) : `${f(t.w)}×${f(t.r, 1)}`; };
const isAbs = e => X(e.ex).g === 'Karın';

/* ---------- Ana sayfa ---------- */
function home() {
  const t = today(), [a, z] = C.range('month', cal ||= t), y = C.toDate(a), by = {};
  for (const w of S.workouts) if (w.entries.length) (by[w.date] ||= []).push(w);
  const n = Object.entries(by).filter(([d]) => d >= a && d <= z).reduce((p, [, v]) => p+v.length, 0);
  let h = `<div class="main pad col" style="padding-top:8px"><div class="bt"><span class="i" style="font-size:54px">${up(MON[y.getMonth()])}</span><span class="bt">${b('mon:-1', '‹', 'sq', '', 'aria-label="Önceki ay"')}<span style="text-align:center;font-weight:600" class="mut">${n} idman${y.getFullYear() !== C.toDate(t).getFullYear() ? '<br>'+y.getFullYear() : ''}</span>${b('mon:1', '›', 'sq', '', 'aria-label="Sonraki ay"')}</span></div><div class="cal" id="cal" style="margin-top:8px">`;
  h += ['Pt','Sa','Ça','Pe','Cu','Ct','Pz'].map(x => `<b>${x}</b>`).join('')+'<span></span>'.repeat((y.getDay()+6)%7);
  for (let d = a; d <= z; d = C.addDays(d, 1)) {
    const ws = by[d] || [], ts = [...new Set(ws.map(w => w.type))], main = ts.filter(x => x !== 'Karın'), k = main.length ? main : ts;
    const bg = k.length > 1 ? `background:linear-gradient(135deg,var(--${k[0]}) 50%,var(--${k[1]}) 50%)` : k.length ? `background:var(--${k[0]})` : '';
    const abs = main.length && ws.some(w => w.entries.some(isAbs));
    h += b('day:'+d, `${+d.slice(8)}${abs ? '<u></u>' : ''}`, `d i ${k.length ? 'on' : ''} ${d === t ? 'now' : ''} ${d > t ? 'fut' : ''}`, bg, `aria-label="${dm(d)}${ts.length ? ', '+ts.join(', ')+(abs ? ', Karın' : '') : ''}"`);
  }
  h += '</div><div class="f1" style="min-height:14px"></div>';
  const o = S.workouts.filter(w => !w.done).at(-1);
  if (o) h += `<div class="types">${b('open:'+o.id, `<span class="i">${up(o.type)}</span><span style="font-size:16px;font-weight:700">Devam et →</span>`, 't w', col(o.type)+';height:84px')}</div>`;
  else h += typeBtns(t);
  return h+'<div style="height:14px;flex:none"></div></div>'+nav();
}
const lastOf = t => { const w = S.workouts.filter(w => w.entries.length && (t === 'Karın' ? w.entries.some(isAbs) : w.type === t)).map(w => w.date).sort().at(-1); return w ? dm(w) : ''; };
const typeBtns = d => `<div class="types">${['Push','Pull','Legs','Upper'].map(t => b(`start:${t}:${d}`, `<span class="i">${up(t)}</span><span>${lastOf(t)}</span>`, 't', col(t))).join('')}${b(`start:Karın:${d}`, `<span class="i">+ KARIN</span><span>${lastOf('Karın')}</span>`, 't w', col('Karın'))}</div>`;
const nav = () => `<div class="nav">${[['home','Ana Sayfa'],['ana','Analiz'],['kilo','Kilo']].map(([k, t]) => b('tab:'+k, t, S.tab === k ? 'a' : '')).join('')}</div>`;

/* ---------- İdman listesi ---------- */
function list({ wid }) {
  const w = W(wid), t = today(), has = id => w.entries.some(e => e.ex === id), inW = e => w.extra.includes(e.id) || has(e.id);
  const G = w.type === 'Upper' ? ['Push','Pull'] : [w.type];
  const main = C.orderList(S, S.exercises.filter(e => (G.includes(e.g) && !e.hidden) || (e.g !== 'Karın' && inW(e))), w.date, wid);
  const abs = w.abs || w.type === 'Karın' ? C.orderList(S, S.exercises.filter(e => e.g === 'Karın' && (!e.hidden || inW(e))), w.date, wid) : null;
  const li = e => { const en = w.entries.find(x => x.ex === e.id); return b(`rec:${wid}:${e.id}`, `<span><strong>${esc(e.n)}</strong><span class="mut">${txt(e, en || last(e, wid), true)}</span></span>${en ? '<span class="ok" aria-label="Kaydedildi">✓</span>' : ''}`, 'li', col(e.g)); };
  const old = main.old.filter(e => !has(e.id)), vis = [...main.main, ...main.old.filter(e => has(e.id))], s = C.summary(S, wid);
  let h = `<div class="top" style="${col(w.type)}">${backB(w.date === t ? 'Ana Sayfa' : dm(w.date))}<div class="bt" style="align-items:end"><span class="i" style="font-size:58px">${up(w.type)}</span><span style="font-size:16px;font-weight:600">${s.moves} hareket · ${s.sets} set</span></div></div><div class="main pad">`;
  if (w.type !== 'Karın') { h += vis.map(li).join(''); if (old.length) h += b('old', `<span class="mut" style="font-weight:600">Diğerleri (${old.length})</span><span class="mut">${showOld ? '−' : '+'}</span>`, 'li')+(showOld ? old.map(li).join('') : ''); }
  if (abs) h += (w.type !== 'Karın' ? '<div class="i sec">KARIN</div>' : '')+[...abs.main, ...abs.old].map(li).join('');
  const ka = w.type !== 'Karın' && !w.entries.some(isAbs) ? b('abs:'+wid, w.abs ? '− KARIN' : '+ KARIN', '', 'background:var(--Karın);color:#fff') : '';
  return h+`</div><div class="foot"><div class="row">${b('lib:'+wid, '+ HAREKET')}${ka}</div>${b('end:'+wid, w.entries.length ? 'BİTİR' : 'VAZGEÇ', 'save')}</div>`;
}

/* ---------- Kayıt ---------- */
const norm = (ex, sets) => sets.map(s => ex.type === 'bw' ? { w: 0, r: s.r } : ex.type === 'pl' ? { r: s.r, p: s.p || [], w: s.p ? s.w : ex.base } : { w: s.w, r: s.r });
const last = (ex, wid) => C.lastEntry(S, ex.id, wid) || { sets: ex.def, tur: ex.tur };
function openRec(wid, id) {
  const ex = X(id), en = W(wid).entries.find(e => e.ex === id), src = en || last(ex, wid);
  S.draft = { wid, ex: id, sets: norm(ex, structuredClone(src.sets)), tur: ex.mat ? src.tur || ex.tur : 0, sel: ex.mat ? 0 : -1, edit: !!en };
  go({ s: 'rec', wid, ex: id });
}
function plateSvg(ps) {
  const H = { 2.5: 46, 5: 62, 10: 88, 15: 108, 20: 126 }, s = [...ps].sort((a, c) => c-a), w = Math.min(17, 84/Math.max(s.length, 1)-3);
  return `<svg viewBox="0 0 340 132" style="width:100%;height:46cqh;display:block" aria-hidden="true"><g fill="rgba(255,255,255,.72)"><rect x="4" y="61" width="332" height="10" rx="3"/><rect x="96" y="54" width="7" height="24"/><rect x="237" y="54" width="7" height="24"/></g>${s.map((p, i) => { const x = 94-(i+1)*(w+3), h = H[p]; return `<g fill="#fff"><rect x="${x}" y="${66-h/2}" width="${w}" height="${h}" rx="3"/><rect x="${340-x-w}" y="${66-h/2}" width="${w}" height="${h}" rx="3"/></g>`; }).join('')}</svg>`;
}
function rec({ wid, ex: id }) {
  const d = S.draft, ex = X(id), w = W(wid), cur = d.sets[Math.max(d.sel, 0)], prev = C.lastEntry(S, id, wid), all = d.sel < 0;
  const mix = ex.type !== 'bw' && !same(d.sets), s = v => v ? 's' : '';
  let hero, h;
  if (ex.type === 'bw') hero = `<div><div class="i num">${ex.mat ? d.tur*d.sets.reduce((a, x) => a+x.r, 0) : d.sets.reduce((a, x) => a+x.r, 0)}</div><div class="sub" style="font-weight:600">toplam tekrar</div></div>`;
  else if (ex.type === 'pl') hero = `<div style="width:100%">${plateSvg(cur.p)}<div class="i num b">${f(cur.w)}<span style="font-size:.36em">KG</span></div><div class="sub" style="margin-top:2px">${ex.base ? `bar ${f(ex.base)}` : ''}${ex.base && cur.p.length ? ' + ' : ''}${cur.p.length ? `iki yana ${cur.p.map(p => f(p)).join(' + ')}` : ''}</div></div>`;
  else hero = `<div><div class="i num ${f(cur.w ?? 0).length > 4 ? 'l' : ''}">${cur.w == null ? '–' : f(cur.w)}<span>KG</span></div>${ex.type === 'as' ? '<div class="sub" style="font-weight:600">destek</div>' : ''}</div>`;
  h = `<div class="top col f1" style="${col(ex.g)};min-height:0"><div class="bt">${backB(w.date === today() ? up(w.type).charAt(0)+w.type.slice(1) : dm(w.date))}${b('set:'+id, '⋯', 'sq', '', 'aria-label="Hareket ayarları"')}</div><div class="i" style="font-size:33px">${esc(UP(ex.n))}</div><div class="sub">${prev ? 'Geçen sefer '+txt(ex, prev, true) : 'İlk kayıt'}</div><div class="hero">${hero}</div>${!all && !ex.mat ? `<div style="text-align:center;font-weight:600">${d.sel+1}. set</div>` : ''}</div><div class="foot" style="${col(ex.g)}">`;
  if (ex.type === 'pl') h += `<div class="lab">Tek tarafa ekle</div><div class="row">${C.BAR_PLATES.map(p => b('p+:'+p, '+'+f(p))).join('')}${b('p-', 'SİL')}</div>`;
  else if (ex.type !== 'bw') h += `<div class="row strip" id="strip">${[...new Set([...ex.list, ...d.sets.map(x => x.w).filter(x => x != null)])].sort((a, c) => a-c).map(v => b('w:'+v, f(v), s(v === cur.w && (all ? !mix : true)))).join('')}${b('w+', '+ KG', '', 'font-size:17px')}</div>`;
  const n = ex.mat ? d.tur : d.sets.length;
  h += `<div class="row">${[2, 3].map(v => b('x:'+v, 'x'+v, s(n === v))).join('')}</div><div class="row">${d.sets.map((x, i) => b('sel:'+i, `<span>${x.r}${ex.mat ? `<small style="font-size:12px">${ex.mat[i]}</small>` : mix ? `<small>${x.w == null ? '–' : f(x.w)} kg</small>` : ''}</span>`, 'z '+(d.sel === i ? 'pick' : ''))).join('')}</div>`;
  const quick = ex.g === 'Karın' ? '' : [6, 8, 10, 12].map(v => b('r:'+v, v, s(all ? d.sets.every(x => x.r === v) : cur.r === v))).join('');
  h += `<div class="row">${b('r-', '−', '', '', 'data-hold aria-label="Tekrar azalt"')}${quick}${b('r+', '+', '', '', 'data-hold aria-label="Tekrar artır"')}</div>${b('save', 'KAYDET', 'save')}`;
  return h+(d.edit ? b('unrec', 'Bu kaydı sil', 'del', 'margin:-6px 0 -8px') : '')+'</div>';
}

/* ---------- Hareket ekleme ---------- */
const FILT = { 'Göğüs':['Göğüs'], 'Omuz':['Omuz'], 'Arka kol':['Arka kol'], 'Sırt':['Sırt','Arka omuz','Trapez'], 'Ön kol':['Ön kol'], 'Bacak':['Ön bacak','Arka bacak','Kalça','Kalf'], 'Karın':['Karın'] };
function lib({ wid }) {
  const w = W(wid); filt ||= { Pull: 'Sırt', Legs: 'Bacak', 'Karın': 'Karın' }[w.type] || 'Göğüs';
  const G = w.type === 'Upper' ? ['Push','Pull'] : [w.type], R = FILT[filt], g = C.REGIONS[R[0]];
  const inList = e => (G.includes(e.g) && !e.hidden) || w.extra.includes(e.id) || w.entries.some(x => x.ex === e.id) || (e.g === 'Karın' && w.abs && !e.hidden);
  const own = S.exercises.filter(e => R.includes(e.region) && !inList(e)), more = D.LIBRARY.filter(l => R.includes(l.region) && !X(l.id));
  return `<div class="pad" style="padding-top:2px">${backB(w.type)}<div class="i h1">HAREKET EKLE</div><div class="row" style="flex-wrap:wrap;${col(g)}">${Object.keys(FILT).map(k => b('filt:'+k, up(k), k === filt ? 's' : '', 'flex:1 0 22%;font-size:17px;height:46px')).join('')}</div></div><div class="main pad" style="margin-top:8px">${[...own, ...more].map(e => b(`addx:${wid}:${e.id}`, `<span><strong>${esc(e.n)}</strong><span class="mut">${D.TYPES[e.type]}</span></span><span class="add">+</span>`, 'li')).join('') || '<p class="mut">Bu bölgedeki bütün hareketler listende.</p>'}</div><div class="foot">${b('newx:'+wid, 'LİSTEDE YOK, KENDİM YAZAYIM', 'save sm')}</div>`;
}
const chips = (k, o, v, st) => `<div class="ch" style="${st}">${o.map(([x, t]) => b(`${k}:${x}`, t, x === v ? 's' : '')).join('')}</div>`;
const regs = () => Object.keys(C.REGIONS).map(r => [r, r]);
const newx = () => `<div class="main pad" style="padding-top:2px">${backB('Hareket ekle')}<div class="i h1">YENİ HAREKET</div><input id="fn" data-f="n" value="${esc(form.n)}" placeholder="Hareketin adı" maxlength="50" autocomplete="off" autocorrect="off" enterkeyhint="done" aria-label="Hareketin adı"><div class="i sec">BÖLGE</div>${chips('fr', regs(), form.region, col(C.REGIONS[form.region]))}<div class="i sec">AĞIRLIK TİPİ</div>${chips('ft', Object.entries(D.TYPES), form.type, '')}</div><div class="foot">${b('mkx', 'EKLE', 'save')}</div>`;

/* ---------- Hareket ayarı ---------- */
function setx({ ex: id }) {
  const e = X(id), L = ['db','st','as'].includes(e.type);
  return `<div class="main pad" style="padding-top:2px">${backB('Geri')}<div class="i h1">${esc(UP(e.n))}</div>${e.mat ? '' : `<div class="i sec">AĞIRLIK TİPİ</div>${chips('et', Object.entries(D.TYPES), e.type, '')}<div class="i sec">BÖLGE</div>${chips('er', regs(), e.region, col(e.g))}`}${L ? `<div class="i sec">AĞIRLIKLAR (KG)</div><p class="mut" style="margin:0 0 8px">Çıkarmak için ağırlığa dokun.</p><div class="ch" style="grid-template-columns:repeat(5,1fr)">${e.list.map(v => b('ew-:'+v, f(v))).join('')}${b('ew+', '+', 's')}</div>` : ''}${e.type === 'pl' ? `<div class="i sec">BOŞ AĞIRLIK</div>${b('eb', `${f(e.base)} kg · değiştir`, 'save sm')}` : ''}<div style="height:20px"></div>${e.hidden ? b('hide', 'Listeye geri ekle', 'del', 'color:var(--ink)') : b('hide', 'Listeden kaldır', 'del')}<p class="mut" style="text-align:center">Kaldırsan da geçmiş kayıtların durur.</p></div>`;
}

/* ---------- Gün ve özet ---------- */
function day({ date }) {
  const ws = S.workouts.filter(w => w.date === date && w.entries.length), t = ws[0]?.type, s = ws.map(w => C.summary(S, w.id));
  let h = `<div class="top" style="${t ? col(t) : ''}">${backB(MON[C.toDate(date).getMonth()])}<div class="i" style="font-size:50px">${up(dm(date))}</div><div class="sub" style="font-weight:600">${ws.length ? `${ws.map(w => w.type).join(' + ')} · ${s.reduce((a, x) => a+x.moves, 0)} hareket · ${s.reduce((a, x) => a+x.sets, 0)} set` : 'Kayıt yok'}</div></div><div class="main pad">`;
  for (const w of ws) h += (ws.length > 1 ? `<div class="i sec" style="color:var(--${w.type})">${up(w.type)}</div>` : '')+w.entries.map(e => { const ex = X(e.ex); return b(`rec:${w.id}:${e.ex}`, `<strong>${esc(ex.n)}</strong><span class="i">${txt(ex, e)}</span>`, 'li'); }).join('')+`<div class="row" style="margin-top:12px">${b('open:'+w.id, '+ HAREKET EKLE')}</div>${b('delw:'+w.id, ws.length > 1 ? `${w.type} idmanını sil` : 'İdmanı sil', 'del')}`;
  if (ws.length) h += '<p class="mut">Düzeltmek için harekete dokun.</p>';
  h += '</div>';
  return h+(!ws.length ? `<div class="foot"><div class="lab" style="margin-bottom:2px">Bu güne idman ekle</div>${typeBtns(date)}</div>` : '');
}
function sum({ wid }) {
  const w = W(wid), s = C.summary(S, wid), st = (n, t) => `<span><span class="i" style="font-size:54px">${n}</span><br>${t}</span>`;
  return `<div class="col f1 pad" style="${col(w.type)};color:#fff;min-height:0;background:linear-gradient(0deg,var(--c) 30%,transparent),var(--k),var(--c)"><div class="i" style="font-size:min(112px,27vw);line-height:1.14;padding-top:28px">${up(w.type)}<br>BİTTİ</div><div class="st" style="margin-top:18px;font-weight:600">${st(s.moves, 'hareket')}${st(s.sets, 'set')}${s.gains.length ? st(s.gains.length, 'gelişme') : ''}</div><div class="main col"><div class="f1"></div>${s.gains.map(g => `<div class="li" style="border:0;border-top:1px solid rgba(255,255,255,.35)"><strong>${esc(g.ex.n)}</strong><span class="i">${g.from.w !== g.to.w ? `${f(g.from.w)} → ${f(g.to.w)} KG` : `${f(g.from.r, 1)} → ${f(g.to.r, 1)} TEKRAR`}</span></div>`).join('')}</div><div style="padding:14px 0 var(--sb)">${b('sumok', 'TAMAM', 'save', 'background:#fff;color:var(--ink)')}</div></div>`;
}

/* ---------- Analiz ---------- */
function analiz() {
  const t = today(), A = C.analysis(S, ana.mode, ana.day ||= t), a = C.toDate(A.start), z = C.toDate(A.end), yr = a.getFullYear() !== C.toDate(t).getFullYear() ? ' '+a.getFullYear() : '';
  const ti = ana.mode === 'month' ? MON[a.getMonth()]+yr : a.getMonth() === z.getMonth() ? `${a.getDate()}-${dm(A.end)}${yr}` : `${dms(A.start)} - ${dms(A.end)}`;
  let h = `<div class="main pad" style="padding-top:8px"><div class="bt"><span class="i" style="font-size:36px">${up(ti)}</span><span class="bt">${b('per:-1', '‹', 'sq', '', 'aria-label="Önceki"')}${b('per:1', '›', 'sq', '', 'aria-label="Sonraki"')}</span></div><div class="row" style="margin:10px 0 12px">${b('mode:week', 'HAFTA', ana.mode === 'week' ? 's' : '')}${b('mode:month', 'AY', ana.mode === 'month' ? 's' : '')}</div>`;
  if (!A.total) return h+`<p class="mut" style="font-size:16px;margin-top:22px">${S.workouts.some(w => w.entries.length) ? 'Bu dönemde idman kaydı yok.' : 'İlk idmanını kaydedince burada görünür.'}</p></div>`+nav();
  h += `<div class="mut" style="font-weight:600">${A.total} idman · ${['Push','Pull','Legs','Upper','Karın'].filter(k => A.types[k]).map(k => `${k} ${A.types[k]}`).join(' · ')}</div>`;
  for (const g of ['Push','Pull','Legs','Karın']) {
    const m = A.moves.filter(x => x.ex.g === g); if (!m.length) continue;
    h += `<div class="i sec" style="color:var(--${g})">${up(g)}</div>`+m.map(x => b('hist:'+x.ex.id, `<strong>${esc(x.ex.n)}</strong><span class="i" style="${x.dir ? `color:var(--${g})` : ''}">${x.from ? `${tops(x.ex, x.from.sets)} → ` : ''}${tops(x.ex, x.to.sets)}${x.ex.type === 'bw' ? ' <small style="font:600 13px var(--t)">tekrar</small>' : ''} ${x.dir === null ? '<small class="mut" style="font:600 12px var(--t)">ilk kayıt</small>' : x.dir > 0 ? '↑' : x.dir < 0 ? '↓' : '='}</span>`, 'li')).join('');
  }
  const mx = Math.max(...A.regions.map(r => r.n), 1);
  h += '<div class="i sec" style="margin-bottom:12px">BÖLGELER</div>'+A.regions.map(r => `<div class="bar" style="${col(C.REGIONS[r.name])}"><span>${r.name}<br><small>${dms(r.last)}</small></span><i style="width:${r.n/mx*100}%"></i><span style="text-align:right;white-space:nowrap"><span class="i">${r.n}</span> <small>${r.diff > 0 ? '+'+r.diff : r.diff < 0 ? '−'+-r.diff : '='}</small></span></div>`).join('');
  return h+`<p class="mut" style="font-size:13px">Set sayısı, önceki ${ana.mode === 'week' ? 'haftaya' : 'aya'} göre farkı ve son çalıştığın gün.</p></div>`+nav();
}
function hist({ ex: id }) {
  const e = X(id), H = C.history(S, id), bw = e.type === 'bw', T = H.map(x => C.top(e, x.sets)), rc = C.record(e, H);
  let h = `<div class="main pad" style="padding-top:2px"><div class="bt">${backB('Analiz')}${b('set:'+id, '⋯', 'sq', '', 'aria-label="Hareket ayarları"')}</div><div class="i" style="font-size:33px;margin-bottom:14px">${esc(UP(e.n))}</div>`;
  if (!H.length) return h+'<p class="mut">Kayıt yok.</p></div>';
  const v = T.map(t => bw ? t.r : e.type === 'as' ? -t.w : t.w), lo = Math.min(...v), hi = Math.max(...v), diff = bw ? T.at(-1).r-T[0].r : T.at(-1).w-T[0].w;
  const kgs = Object.keys(S.weights).sort(), kd = kgs.filter(d => d <= H.at(-1).date).at(-1) || kgs[0];
  h += `<div class="st"><span><span class="i">${bw ? f(rc.r, 1) : `${f(rc.w)}×${f(rc.r, 1)}`}</span><br><span class="mut">rekor</span></span><span><span class="i" style="color:var(--${e.g})">${diff > 0 ? '+' : diff < 0 ? '−' : ''}${f(Math.abs(diff), 1)}${bw ? '' : ' KG'}</span><br><span class="mut">başlangıçtan beri</span></span>${kd && !bw && e.type !== 'as' ? `<span><span class="i">%${Math.round(rc.w/S.weights[kd]*100)}</span><br><span class="mut">vücut kilona oran</span></span>` : ''}</div>`;
  const n = v.length, wd = Math.max(340, 50+n*52), x = i => 26+(n > 1 ? i*(wd-60)/(n-1) : 0), y = k => hi === lo ? 110 : 172-(k-lo)/(hi-lo)*128;
  let p = `M${x(0)} ${y(v[0])}`; for (let i = 1; i < n; i++) p += `H${x(i)}V${y(v[i])}`; p += `H${wd-8}`;
  h += `<div class="gx" id="gx"><svg width="${wd}" height="222" viewBox="0 0 ${wd} 222" role="img" aria-label="Gelişim grafiği"><path d="${p}V196H${x(0)}Z" fill="var(--${e.g})" opacity=".12"/><path d="${p}" fill="none" stroke="var(--${e.g})" stroke-width="5"/>${v.map((k, i) => `<rect x="${x(i)-6}" y="${y(k)-6}" width="12" height="12" fill="#121315"/><text x="${x(i)}" y="${y(k)-14}" text-anchor="middle" font-size="19" class="i">${f(T[i].r, 1)}</text>${!bw && (!i || v[i-1] !== k) ? `<text x="${x(i)+(i === n-1 && n > 1 ? -10 : 10)}" y="${y(k)+20}" ${i === n-1 && n > 1 ? 'text-anchor="end"' : ''} font-size="13" fill="#5a5e66">${f(T[i].w)} kg</text>` : ''}`).join('')}<g font-size="13" fill="#5a5e66"><text x="${x(0)-6}" y="216">${dm(H[0].date)}</text>${n > 1 ? `<text x="${wd-8}" y="216" text-anchor="end">${dm(H.at(-1).date)}</text>` : ''}</g></svg></div>`;
  return h+[...H].reverse().map(q => b('day:'+q.date, `<strong>${dm(q.date)}${q.date.slice(0, 4) !== today().slice(0, 4) ? ' '+q.date.slice(0, 4) : ''}</strong><span class="i">${txt(e, q)}</span>`, 'li')).join('')+'<div style="height:24px"></div></div>';
}

/* ---------- Kilo ---------- */
function kilo() {
  const t = today(), A = C.avg7(S.weights), L = A.at(-1); kgNow ??= S.weights[t] ?? L?.kg ?? null;
  let h = `<div class="main pad" style="padding-top:8px"><div class="i" style="font-size:46px">KİLO</div>`;
  if (kgNow == null) return h+`<p class="mut" style="font-size:16px;margin:16px 0">İlk ölçümünü bir kez yaz, sonra 0,1'lik adımlarla girersin.</p>${b('kask', 'KİLOMU GİR', 'save')}</div>`+nav();
  h += b('kask', f(kgNow, 1).includes(',') ? f(kgNow, 1) : f(kgNow, 1)+',0', 'i', 'display:block;width:100%;text-align:center;font-size:min(140px,34vw);margin:16px 0', 'aria-label="Kiloyu elle yaz"')+`<div class="row">${b('k-', '− 0,1', '', '', 'data-hold')}${b('k+', '+ 0,1', '', '', 'data-hold')}</div>${b('ksave', S.weights[t] === kgNow ? 'BUGÜN KAYDEDİLDİ' : 'KAYDET', 'save', 'margin-top:8px')}`;
  if (L) {
    const m = t.slice(0, 7), before = A.filter(x => x.date < m).at(-1) || A.find(x => x.date.startsWith(m)), ch = L.date.startsWith(m) && before !== L ? L.avg-before.avg : null;
    h += `<div class="st" style="margin-top:20px"><span><span class="i" style="font-size:30px">${f(L.avg, 1)}</span><br><span class="mut">7 günlük ortalama</span></span>${ch != null ? `<span><span class="i" style="font-size:30px">${ch > .049 ? '+' : ch < -.049 ? '−' : ''}${f(Math.abs(ch), 1)} KG</span><br><span class="mut">bu ay</span></span>` : ''}</div>`;
    const P = A.filter(x => C.daysBetween(x.date, L.date) <= 90), all = [...P.flatMap(x => [x.kg, x.avg]), ...(S.goal ? [S.goal] : [])], lo = Math.min(...all)-.3, hi = Math.max(...all)+.3, span = Math.max(C.daysBetween(P[0].date, L.date), 1);
    const x = d => P.length > 1 ? 8+C.daysBetween(P[0].date, d)/span*324 : 170, y = k => 12+(hi-k)/(hi-lo)*140;
    h += `<svg viewBox="0 0 340 178" style="width:100%" role="img" aria-label="Kilo grafiği">${P.map(q => `<rect x="${x(q.date)-4}" y="${y(q.kg)-4}" width="8" height="8" fill="#9a9ea6"/>`).join('')}<path d="${P.map((q, i) => `${i ? 'L' : 'M'}${x(q.date)} ${y(q.avg)}`).join('')}" fill="none" stroke="#121315" stroke-width="5" stroke-linejoin="round"/>${S.goal ? `<path d="M0 ${y(S.goal)}H340" stroke="#a3151a" stroke-width="2" stroke-dasharray="7 6"/>` : ''}<g font-size="13" fill="#5a5e66"><text x="0" y="174">${dms(P[0].date)}</text>${P.length > 1 ? `<text x="340" y="174" text-anchor="end">${dms(L.date)}</text>` : ''}</g></svg>`;
  }
  h += b('goal', `<strong>Hedef kilo</strong><span class="i">${S.goal ? f(S.goal, 1)+' KG' : '+ EKLE'}</span>`, 'li');
  if (A.length) h += '<div class="i sec">ÖLÇÜMLER</div>'+[...A].reverse().slice(0, 60).map(q => b('kdel:'+q.date, `<strong>${dm(q.date)}</strong><span class="i">${f(q.kg, 1)} KG</span>`, 'li')).join('');
  return h+'<div style="height:20px"></div></div>'+nav();
}

/* ---------- Pencereler ---------- */
const dlg = $('#dlg');
function ask(title, text, okT, cb) { dlg.innerHTML = `<h2>${up(title)}</h2><p>${esc(text)}</p><div class="row"><button data-d="no">VAZGEÇ</button><button data-d="ok" style="background:var(--Push);color:#fff">${okT}</button></div>`; dlg.onclick = e => { const d = e.target.closest('button')?.dataset.d; if (!d) return; dlg.close(); if (d === 'ok') cb(); }; dlg.showModal(); }
function num(title, init, [lo, hi], cb, clear) {
  dlg.innerHTML = `<h2>${up(title)}</h2><form><input inputmode="decimal" autocomplete="off" value="${init == null ? '' : f(init)}" aria-label="${title}"><div class="err" role="alert"></div><div class="row"><button type="button" data-d="${clear ? 'clr' : 'no'}">${clear ? 'KALDIR' : 'VAZGEÇ'}</button><button data-d="ok" style="background:var(--ink);color:#fff">TAMAM</button></div></form>`;
  const i = dlg.querySelector('input');
  dlg.onclick = e => { const d = e.target.closest('button')?.dataset.d; if (d === 'no') dlg.close(); if (d === 'clr') { dlg.close(); clear(); } };
  dlg.querySelector('form').onsubmit = e => { e.preventDefault(); const t = i.value.trim().replace(',', '.'), v = Math.round(+t*100)/100; if (!t || !(v >= lo && v <= hi)) { dlg.querySelector('.err').textContent = `${f(lo)} ile ${f(hi)} arasında bir sayı yaz.`; return; } dlg.close(); cb(v); };
  dlg.showModal(); i.focus(); i.select();
}

/* ---------- Eylemler ---------- */
const eachSet = fn => { const d = S.draft; d.sel < 0 ? d.sets.forEach(fn) : fn(d.sets[d.sel]); };
const touch = w => w.t = Date.now();
const clean = () => S.workouts = S.workouts.filter(w => w.entries.length);
const A = {
  tab(k) { S.tab = k; S.nav = []; kgNow = null; if (k === 'ana') ana.day = null; if (k === 'home') cal = null; commit(); },
  back() { const r = S.nav.at(-1); if (r?.s === 'rec') S.draft = null; if (r?.s === 'list' && !W(r.wid).entries.length) { S.nav.pop(); clean(); return commit(); } if (r?.s === 'lib') filt = null; back(); },
  mon(n) { cal = C.shift('month', cal, +n); render(); },
  day(d) { if (d > today()) return toast('Bu gün henüz gelmedi.'); go({ s: 'day', date: d }); },
  start(t, d) { const w = { id: crypto.randomUUID?.() || String(Date.now()), date: d, type: t, abs: false, extra: [], entries: [], done: d !== today(), t: Date.now() }; S.workouts.push(w); showOld = false; go({ s: 'list', wid: w.id }); },
  open(id) { showOld = false; go({ s: 'list', wid: id }); },
  old() { showOld = !showOld; render(); },
  abs(id) { const w = W(id); w.abs = !w.abs; touch(w); commit(); },
  end(id) { const w = W(id); if (!w.entries.length) return A.back(); const was = w.done; w.done = true; if (was) return A.back(); S.nav = [{ s: 'sum', wid: id }]; commit(); },
  sumok() { S.nav = []; S.tab = 'home'; cal = null; commit(); },
  rec: (wid, ex) => openRec(wid, ex),
  sel(i) { const d = S.draft; d.sel = d.sel === +i && !X(d.ex).mat ? -1 : +i; commit(); },
  w(v) { eachSet(s => s.w = +v); commit(); },
  'w+'() { num('Ağırlık ekle', null, [0.5, 500], v => { const e = X(S.draft.ex); e.list = [...new Set([...e.list, v])].sort((a, c) => a-c); eachSet(s => s.w = v); commit(); }); },
  'p+'(p) { const e = X(S.draft.ex), cur = S.draft.sets[Math.max(S.draft.sel, 0)]; if (cur.p.length >= 7) return toast('Bir tarafa en fazla 7 plaka.'); const n = [...cur.p, +p]; eachSet(s => { s.p = [...n]; s.w = C.plateTotal(e.base, n); }); commit(); },
  'p-'() { const e = X(S.draft.ex), n = S.draft.sets[Math.max(S.draft.sel, 0)].p.slice(0, -1); eachSet(s => { s.p = [...n]; s.w = C.plateTotal(e.base, n); }); commit(); },
  x(n) { const d = S.draft; if (X(d.ex).mat) d.tur = +n; else { while (d.sets.length < +n) d.sets.push(structuredClone(d.sets.at(-1))); d.sets.length = +n; d.sel = -1; } commit(); },
  r(v) { eachSet(s => s.r = +v); commit(); },
  'r+'() { eachSet(s => s.r = Math.min(200, s.r+1)); commit(); },
  'r-'() { eachSet(s => s.r = Math.max(1, s.r-1)); commit(); },
  save() {
    const d = S.draft, w = W(d.wid); if (d.sets.some(s => s.w == null)) return toast('Önce kiloyu seç.');
    const e = { ex: d.ex, sets: d.sets, ...(d.tur ? { tur: d.tur } : {}) }, i = w.entries.findIndex(x => x.ex === d.ex);
    i < 0 ? w.entries.push(e) : w.entries[i] = e; touch(w); S.draft = null; navigator.storage?.persist?.().catch(() => {}); back();
  },
  unrec() { ask('Kaydı sil', `${X(S.draft.ex).n} bu idmandan silinsin mi?`, 'SİL', () => { const { wid, ex } = S.draft, w = W(wid); w.entries = w.entries.filter(e => e.ex !== ex); S.draft = null; S.nav.pop(); if (!w.entries.length && w.done) { clean(); S.nav = S.nav.filter(r => r.wid !== wid); } commit(); }); },
  delw(id) { const w = W(id); ask('İdmanı sil', `${dm(w.date)} ${w.type} idmanı kalıcı olarak silinecek.`, 'SİL', () => { S.workouts = S.workouts.filter(x => x !== w); S.nav = S.nav.filter(r => r.wid !== id); commit(); }); },
  lib(id) { filt = null; go({ s: 'lib', wid: id }); },
  filt(k) { filt = k; render(); $('.main').scrollTop = 0; },
  addx(wid, id) { let e = X(id); if (!e) { const l = D.LIBRARY.find(x => x.id === id); e = D.make(l.n, l.region, l.type, null, l.region === 'Karın' ? 20 : 10, l.type === 'pl' ? { base: l.base } : {}); S.exercises.push(e); } addTo(wid, e); },
  newx(wid) { const w = W(wid); form = { wid, n: '', region: FILT[filt || 'Göğüs'][0], type: w.type === 'Karın' ? 'bw' : 'st' }; go({ s: 'newx', wid }); $('#fn').focus(); },
  fr(r) { form.region = r; render(); }, ft(t) { form.type = t; render(); },
  mkx() {
    const n = form.n.trim().replace(/\s+/g, ' '); if (!n) { toast('Hareketin adını yaz.'); return $('#fn').focus(); }
    const old = S.exercises.find(e => e.n.toLocaleLowerCase('tr') === n.toLocaleLowerCase('tr')); S.nav.pop();
    if (old) { toast('Bu hareket zaten vardı, onu ekledim.'); return addTo(form.wid, old); }
    const e = D.make(n, form.region, form.type); let id = e.id || 'hareket', k = 2; while (X(id) || D.LIBRARY.some(l => l.id === id)) id = `${e.id || 'hareket'}-${k++}`; e.id = id; S.exercises.push(e); addTo(form.wid, e);
  },
  set(id) { go({ s: 'setx', ex: id }); },
  et(t) { const e = cx(); if (e.type === t) return; e.type = t; if (t === 'db') e.list = [...D.DUMBBELLS]; else if ((t === 'st' || t === 'as') && !e.list.length) e.list = [...D.STACK]; e.def = norm(e, e.def).map(s => ({ ...s, w: t === 'bw' ? 0 : t === 'pl' ? e.base : s.w || null })); redraft(e); commit(); },
  er(r) { const e = cx(); e.region = r; e.g = C.REGIONS[r]; commit(); },
  'ew-'(v) { const e = cx(); e.list = e.list.filter(x => x !== +v); commit(); },
  'ew+'() { num('Ağırlık ekle', null, [0.5, 500], v => { const e = cx(); e.list = [...new Set([...e.list, v])].sort((a, c) => a-c); commit(); }); },
  eb() { const e = cx(); num('Boş ağırlık', e.base, [0, 200], v => { e.base = v; e.def.forEach(s => s.w = C.plateTotal(v, s.p || [])); if (S.draft?.ex === e.id) S.draft.sets.forEach(s => s.w = C.plateTotal(v, s.p)); commit(); }); },
  hide() { const e = cx(); e.hidden = !e.hidden; for (const w of S.workouts) w.extra = w.extra.filter(x => x !== e.id); toast(e.hidden ? 'Listeden kaldırıldı.' : 'Listeye eklendi.'); commit(); },
  mode(m) { ana = { mode: m, day: null }; render(); $('.main').scrollTop = 0; },
  per(n) { ana.day = C.shift(ana.mode, ana.day, +n); render(); },
  hist(id) { go({ s: 'hist', ex: id }); },
  'k+'() { kgNow = Math.min(300, Math.round(kgNow*10+1)/10); render(); }, 'k-'() { kgNow = Math.max(30, Math.round(kgNow*10-1)/10); render(); },
  kask() { num('Kilon', kgNow, [30, 300], v => { kgNow = Math.round(v*10)/10; if (!Object.keys(S.weights).length) A.ksave(); else render(); }); },
  ksave() { S.weights[today()] = kgNow; commit(); toast('Kilon kaydedildi.'); },
  kdel(d) { ask('Ölçümü sil', `${dm(d)} ölçümü (${f(S.weights[d], 1)} kg) silinsin mi?`, 'SİL', () => { delete S.weights[d]; kgNow = null; commit(); }); },
  goal() { num('Hedef kilo', S.goal, [30, 300], v => { S.goal = Math.round(v*10)/10; commit(); }, S.goal ? () => { S.goal = null; commit(); } : null); },
  anyway() { sessionStorage.setItem('tarayici', '1'); start(); },
};
const cx = () => X(S.nav.at(-1).ex);
function redraft(e) { const d = S.draft; if (d?.ex === e.id) d.sets = norm(e, d.sets).map(s => ({ ...s, w: e.type === 'bw' ? 0 : s.w || (e.type === 'pl' ? e.base : null) })); }
function addTo(wid, e) { const w = W(wid); e.hidden = false; if (e.g === 'Karın') w.abs = true; if (!w.extra.includes(e.id)) w.extra.push(e.id); touch(w); S.nav.pop(); openRec(wid, e.id); }

/* ---------- Çizim ---------- */
const SC = { home, ana: analiz, kilo, list, rec, lib, newx, setx, day, sum, hist };
let lastKey = '';
function valid(r) { return (!r.wid || W(r.wid)) && (!r.ex || X(r.ex)) && (r.s !== 'rec' || (S.draft?.wid === r.wid && S.draft.ex === r.ex)) && (r.s !== 'newx' || form); }
function render() {
  while (S.nav.length && !valid(S.nav.at(-1))) S.nav.pop();
  const r = S.nav.at(-1), key = JSON.stringify(r || S.tab)+S.nav.length, same = key === lastKey, m = $('.main')?.scrollTop, st = $('#strip')?.scrollLeft; lastKey = key;
  app.innerHTML = SC[r?.s || S.tab](r);
  if (same && $('.main')) $('.main').scrollTop = m;
  const s = $('#strip'); if (s) { const on = s.querySelector('.s'); if (same) s.scrollLeft = st; else if (on) s.scrollLeft = on.offsetLeft-s.offsetLeft-(s.clientWidth-on.offsetWidth)/2; }
  const g = $('#gx'); if (g) g.scrollLeft = g.scrollWidth;
}
const run = a => { const [k, ...v] = a.split(':'); A[k](...v); };
let held = false, ht;
app.addEventListener('click', e => { const q = e.target.closest('[data-a]'); if (held) { held = false; return; } $('#toast').classList.remove('on'); if (q) run(q.dataset.a); });
app.addEventListener('pointerdown', e => { held = false; clearInterval(ht); const q = e.target.closest('[data-hold]'); if (!q) return; const a = q.dataset.a; q.addEventListener('touchend', () => { clearTimeout(ht); clearInterval(ht); setTimeout(() => held = false, 60); }, { once: true }); ht = setTimeout(() => { held = true; run(a); ht = setInterval(() => run(a), 90); }, 450); });
for (const n of ['pointerup','pointercancel']) addEventListener(n, () => { clearTimeout(ht); clearInterval(ht); setTimeout(() => held = false, 60); });
app.addEventListener('contextmenu', e => e.preventDefault());
app.addEventListener('input', e => { if (e.target.dataset.f) form[e.target.dataset.f] = e.target.value; });
app.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'fn') e.target.blur(); });
let sx = null; // takvimde yana kaydırma
app.addEventListener('touchstart', e => { sx = e.target.closest('#cal') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
app.addEventListener('touchend', e => { if (!sx) return; const x = e.changedTouches[0].clientX-sx[0], y = e.changedTouches[0].clientY-sx[1]; sx = null; if (Math.abs(x) > 60 && Math.abs(y) < 50) { held = true; setTimeout(() => held = false, 60); A.mon(x < 0 ? 1 : -1); } });

/* ---------- Açılış ---------- */
let seen = '';
function fresh() { // öne gelince ya da gün değişince
  const t = today(); C.autoClose(S, t, Date.now()); if (S.draft && !W(S.draft.wid)) S.draft = null;
  if (seen && seen !== t) { cal = null; ana.day = null; kgNow = null; } seen = t; commit();
}
const iosTab = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone;
async function start() {
  if (iosTab && !sessionStorage.getItem('tarayici')) {
    app.innerHTML = `<div class="col f1 pad" style="padding-top:40px"><div class="i" style="font-size:52px">ÖNCE ANA<br>EKRANA EKLE</div><p style="font-size:18px;line-height:1.6;margin-top:22px">1. Safari'de <b>Paylaş</b> düğmesine bas.<br>2. <b>Ana Ekrana Ekle</b>'yi seç.<br>3. Uygulamayı ana ekrandaki ikonundan aç.</p><p class="mut" style="font-size:16px">Kayıtların o ikondaki uygulamada durur. Burada girersen oraya geçmez.</p><div class="f1"></div>${b('anyway', 'Yine de tarayıcıda aç', 'del', 'color:var(--mute);margin-bottom:var(--sb)')}</div>`; return;
  }
  try { S = await load(); } catch { app.innerHTML = '<div class="pad col f1" style="justify-content:center"><div class="i h1">KAYITLAR AÇILAMADI</div><p>Kayıtların silinmedi. Uygulamayı tamamen kapatıp yeniden aç.</p><button class="save" onclick="location.reload()">YENİDEN DENE</button></div>'; return; }
  S ||= D.seed();
  const w = S.nav.length && S.nav.map(r => r.wid && W(r.wid)).find(Boolean); if (!w || Date.now()-(w.t||0) > 4*36e5) { S.nav = []; S.draft = null; S.tab = 'home'; }
  fresh(); document.addEventListener('visibilitychange', () => { if (!document.hidden) fresh(); });
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
start();
