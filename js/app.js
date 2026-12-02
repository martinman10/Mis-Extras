// ============================================================
//  HORAX · Mis extras
//  Cada cuenta de Google ve solo lo suyo. Los datos se guardan en este dispositivo (separados por cuenta) y, si entrás con Google, también en la nube.
// ============================================================
const STORAGE_KEY = 'hxyo_data_v1';
const MODE_KEY = 'hxyo_mode';
const THEME_KEY = 'hxyo_theme';
const INSTALL_KEY = 'hxyo_install_dismissed';
const CIERRE_DIA = 25; // el período cierra el 25: va del 26 del mes anterior al 25, y se cobra el mes siguiente al cierre

const DEFAULT_SETTINGS = {
    name: '', theme: '#1E5AA8',
    // Valores de la empresa: cada persona nueva arranca con estos y los puede cambiar en Ajustes.
    rate: 342.7161, // valor de cada hora extra
    base: 30842,    // sueldo base
    nightRate: 35.99, // valor de cada hora nocturna
    weekendRate: 41.69, // valor de cada hora de fin de semana
    goal: 40,       // objetivo de horas por período
    min: 30         // mínimo de horas por período
};
const FROZEN_FIELDS = ['rate', 'base', 'nightRate', 'weekendRate'];
// Un período solo conserva sus valores propios si ya apretaste "Ya cobré el sueldo"; si no, vale lo de Ajustes.
function effField(p, f, s) { return (p.salaryReceived && p[f] > 0) ? p[f] : s[f]; }

// ============================================================
//  APARIENCIA (color + claro/oscuro)
// ============================================================
const THEME_DEFAULT = '#1E5AA8';
const THEME_COLORS = [
    { hex: '#1E5AA8', name: 'Azul' },
    { hex: '#1E3A5F', name: 'Azul marino' },
    { hex: '#2F6B4F', name: 'Verde bosque' },
    { hex: '#3F4A59', name: 'Grafito' },
    { hex: '#0F6B73', name: 'Petróleo' },
    { hex: '#8C2F39', name: 'Bordó' }
];
function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgbToHex(c) { return '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase(); }
function mixRgb(a, b, t) { return a.map((v, i) => v + (b[i] - v) * t); }
function relLum(c) {
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
}
function contrastRatio(l1, l2) { return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); }
function onColorFor(hex) { return contrastRatio(relLum(hexToRgb(hex)), 1) >= 4.0 ? '#FFFFFF' : '#1B2330'; }

const DARK_CARD = [24, 28, 36];
function getModePref() { try { return localStorage.getItem(MODE_KEY) || 'auto'; } catch (_) { return 'auto'; } }
function isDarkNow() {
    const m = getModePref();
    if (m === 'dark') return true;
    if (m === 'light') return false;
    return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
}
let lastThemeHex = THEME_DEFAULT;
function applyAppearance() {
    document.documentElement.setAttribute('data-theme', isDarkNow() ? 'dark' : 'light');
    applyTheme(lastThemeHex);
}
function setModePref(m) {
    try { localStorage.setItem(MODE_KEY, m); } catch (_) {}
    applyAppearance();
    renderModeSeg();
}
function renderModeSeg() {
    const seg = document.getElementById('modeSeg');
    if (!seg) return;
    const cur = getModePref();
    seg.querySelectorAll('button').forEach(b => b.classList.toggle('sel', b.dataset.mode === cur));
}
try {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (getModePref() === 'auto') applyAppearance(); });
} catch (_) {}

function applyTheme(hex) {
    const found = THEME_COLORS.find(c => c.hex.toLowerCase() === String(hex || '').toLowerCase());
    hex = found ? found.hex : THEME_DEFAULT;
    lastThemeHex = hex;
    const dark = isDarkNow();
    const rgb = hexToRgb(hex);
    const BLACK = [0, 0, 0], WHITE = [255, 255, 255];
    let ink = rgb, bg;
    if (dark) {
        const cardLum = relLum(DARK_CARD);
        for (let i = 1; i <= 20 && contrastRatio(relLum(ink), cardLum) < 4.5; i++) ink = mixRgb(rgb, WHITE, i * 0.05);
        bg = mixRgb(DARK_CARD, rgb, 0.22);
    } else {
        for (let i = 1; i <= 20 && contrastRatio(relLum(ink), 1) < 4.2; i++) ink = mixRgb(rgb, BLACK, i * 0.05);
        bg = mixRgb(rgb, WHITE, relLum(rgb) > 0.5 ? 0.6 : 0.88);
    }
    const st = document.documentElement.style;
    st.setProperty('--primary', hex);
    st.setProperty('--primary-rgb', rgb.join(', '));
    st.setProperty('--primary-dark', rgbToHex(mixRgb(rgb, BLACK, 0.15)));
    st.setProperty('--primary-light', rgbToHex(mixRgb(rgb, WHITE, 0.2)));
    st.setProperty('--primary-bg', rgbToHex(bg));
    st.setProperty('--primary-ink', rgbToHex(ink));
    st.setProperty('--primary-ink-light', rgbToHex(mixRgb(ink, WHITE, 0.25)));
    st.setProperty('--on-primary', onColorFor(hex));
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0F1217' : hex);
    try { localStorage.setItem(THEME_KEY, hex); } catch (_) {}
}
try { applyTheme(localStorage.getItem(THEME_KEY)); } catch (_) {}
applyAppearance();

// ============================================================
//  UTILIDADES
// ============================================================
const $ = id => document.getElementById(id);

function hoyMVD() {
    try {
        const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Montevideo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
        const get = t => Number(parts.find(p => p.type === t).value);
        return { year: get('year'), month: get('month') - 1, day: get('day') };
    } catch (_) {
        const d = new Date();
        return { year: d.getFullYear(), month: d.getMonth(), day: d.getDate() };
    }
}
function hoyDate() { const h = hoyMVD(); return new Date(h.year, h.month, h.day); }
function formatDate(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function parseDate(ds) { const [y, m, d] = ds.split('-').map(Number); return new Date(y, m - 1, d); }
function todayStr() { return formatDate(hoyDate()); }
function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function monthName(m) { return capitalize(new Date(2000, m, 1).toLocaleDateString('es-ES', { month: 'long' })); }
function fmtDayMonth(d) { return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', ''); }
function formatDateDisplay(ds) { return parseDate(ds).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }); }
function weekdayShort(ds) { return parseDate(ds).toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', ''); }
function escapeHtml(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function timeToMin(t) { const [h, m] = t.split(':').map(Number); return h * 60 + m; }
function entryHours(e) { const d = timeToMin(e.end) - timeToMin(e.start); return (d < 0 ? d + 1440 : d) / 60; } // fin menor que inicio = termina al día siguiente
function endedAt(e) { const [h, m] = e.end.split(':').map(Number), d = parseDate(e.date); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + (e.end < e.start ? 1 : 0), h, m) <= new Date(); }
function fmtHours(h) { return String(Math.round(h * 100) / 100).replace('.', ','); }
function fmtMoney(n) {
    n = Math.round(n * 100) / 100;
    let s;
    try { s = Math.abs(n).toLocaleString('es-UY', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }); } catch (_) { s = String(Math.abs(n)); }
    return (n < 0 ? '−$ ' : '$ ') + s;
}
// "30.842" y "30842" valen lo mismo; "35,99" y "35.99" también
function parseNum(str) {
    let s = String(str == null ? '' : str).trim().replace(/\s/g, '').replace(/^\$/, '');
    if (s === '') return null;
    const t = s.replace(/[x×]/gi, '*');
    if (/^-?\d+([.,]\d+)?([*+\/-]\d+([.,]\d+)?)+$/.test(t)) { try { const v = Function('return ' + t.replace(/,/g, '.'))(); return isFinite(v) ? Math.round(v * 100) / 100 : NaN; } catch (_) { return NaN; } }
    if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    else if (s.includes(',') && s.includes('.')) s = s.replace(/\./g, '').replace(',', '.');
    else s = s.replace(',', '.');
    const n = Number(s);
    return isFinite(n) ? n : NaN;
}
function numToInput(n) { return (n == null || n === 0) ? '' : String(n).replace('.', ','); }

let toastTimeout = null;
function showToast(msg, ms = 2400) {
    const el = $('toast');
    if (!el) return;
    el.classList.remove('has-action');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => el.classList.remove('show'), ms);
}

function showConfirm({ title = '¿Estás seguro?', message = '', okText = 'Confirmar', cancelText = 'Cancelar', danger = false, warn = false } = {}) {
    return new Promise(resolve => {
        const modal = $('confirmModal');
        $('confirmTitle').textContent = title;
        $('confirmMessage').textContent = message;
        const icon = $('confirmIcon');
        icon.classList.toggle('danger', danger);
        icon.innerHTML = danger ? '<i class="fas fa-trash-alt"></i>' : '<i class="fas fa-triangle-exclamation"></i>';
        const okBtn = $('confirmOkBtn'), cancelBtn = $('confirmCancelBtn');
        okBtn.textContent = okText; cancelBtn.textContent = cancelText;
        okBtn.classList.toggle('btn-danger', danger);
        okBtn.classList.toggle('btn-warn', warn);
        modal.style.display = 'flex';
        function cleanup(result) {
            modal.style.display = 'none';
            okBtn.removeEventListener('click', onOk);
            cancelBtn.removeEventListener('click', onCancel);
            modal.removeEventListener('click', onOverlay);
            document.removeEventListener('keydown', onKey);
            resolve(result);
        }
        function onOk() { cleanup(true); }
        function onCancel() { cleanup(false); }
        function onOverlay(ev) { if (ev.target.id === 'confirmModal') cleanup(false); }
        function onKey(ev) { if (ev.key === 'Escape') cleanup(false); }
        okBtn.addEventListener('click', onOk);
        cancelBtn.addEventListener('click', onCancel);
        modal.addEventListener('click', onOverlay);
        document.addEventListener('keydown', onKey);
    });
}

// ============================================================
//  DATOS (se guardan en este dispositivo)
//  data = { settings, entries: [{id,date,start,end,done,comment}],
//           periods: { 'AAAA-MM': { goal, min, night, weekend, rate, base, nightRate, weekendRate,
//                                    expenses: [{id,name,amount,paid}], incomes: [{id,name,amount}] } } }
// ============================================================
// Cada cuenta de Google guarda lo suyo en claves propias de este celu (…_<uid>). Sin cuenta se usa la clave simple.
const ACTIVE_UID_KEY = 'hxyo_active_uid';
let activeUid = ''; try { activeUid = localStorage.getItem(ACTIVE_UID_KEY) || ''; } catch (_) {}
const nsKey = (base, uid) => (uid === undefined ? activeUid : uid) ? `${base}_${uid === undefined ? activeUid : uid}` : base;
const dataKey = () => nsKey(STORAGE_KEY);
const tsKey = () => nsKey('hxyo_cloud_ts');         // cuándo cambió por última vez lo de este dispositivo
const syncedKey = () => nsKey('hxyo_cloud_synced'); // versión de la nube con la que quedó igual la última vez
let data = loadData();

function emptyData() { return { settings: { ...DEFAULT_SETTINGS }, entries: [], periods: {}, people: [] }; }
function normalizeData(raw) {
    const d = emptyData();
    if (!raw || typeof raw !== 'object') return d;
    d.settings = { ...DEFAULT_SETTINGS, ...(raw.settings || {}) };
    d.people = Array.isArray(raw.people) ? raw.people.map((x, i) => ({ id: x.id || i + 1, name: String(x.name || ''), amount: Number(x.amount) || 0 })) : [];
    d.entries = Array.isArray(raw.entries) ? raw.entries.filter(e => e && /^\d{4}-\d{2}-\d{2}$/.test(e.date) && /^\d{2}:\d{2}$/.test(e.start) && /^\d{2}:\d{2}$/.test(e.end)).map((e, i) => ({
        id: Number.isFinite(e.id) ? e.id : i + 1, date: e.date, start: e.start, end: e.end, done: !!e.done, comment: String(e.comment || '')
    })) : [];
    const seen = new Set();
    d.entries.forEach(e => { while (seen.has(e.id)) e.id++; seen.add(e.id); });
    if (raw.periods && typeof raw.periods === 'object') {
        for (const [k, p] of Object.entries(raw.periods)) {
            if (!/^\d{4}-\d{2}$/.test(k) || !p || typeof p !== 'object') continue;
            const q = { ...p };
            q.expenses = Array.isArray(p.expenses) ? p.expenses.map((x, i) => ({ id: x.id || i + 1, name: String(x.name || ''), amount: Number(x.amount) || 0, paid: !!x.paid, due: Math.min(31, Math.max(0, parseInt(x.due, 10) || 0)) })) : [];
            q.incomes = Array.isArray(p.incomes) ? p.incomes.map((x, i) => ({ id: x.id || i + 1, name: String(x.name || ''), amount: Number(x.amount) || 0, received: !!x.received })) : [];
            d.periods[k] = q;
        }
    }
    return d;
}
function loadData() {
    try {
        const raw = localStorage.getItem(dataKey());
        if (raw) return normalizeData(JSON.parse(raw));
    } catch (e) { console.error('No se pudo leer lo guardado', e); }
    return emptyData();
}
function saveData() {
    try { localStorage.setItem(dataKey(), JSON.stringify(data)); localStorage.setItem(tsKey(), String(Date.now())); }
    catch (e) { console.error(e); showToast('No se pudo guardar en este dispositivo'); }
    cloudQueuePush();
}
function nextId(list) { return list.reduce((m, x) => Math.max(m, x.id || 0), 0) + 1; }

// ============================================================
//  PERÍODOS: del 26 al 25. Se identifican por el mes en que se cobran.
//  Ej.: "2026-12" = extras del 26/10 al 25/11, a cobrar en diciembre.
// ============================================================
function periodKeyOf(ds) {
    const [y, m, d] = ds.split('-').map(Number);
    const idx = y * 12 + (m - 1) + (d > CIERRE_DIA ? 1 : 0) + 1;
    return `${Math.floor(idx / 12)}-${String(idx % 12 + 1).padStart(2, '0')}`;
}
function parseKey(key) { const [y, m] = key.split('-').map(Number); return { year: y, month: m - 1 }; }
function shiftKey(key, delta) {
    const { year, month } = parseKey(key);
    const idx = year * 12 + month + delta;
    return `${Math.floor(idx / 12)}-${String(idx % 12 + 1).padStart(2, '0')}`;
}
function periodRange(key) {
    const { year, month } = parseKey(key);
    const startDate = new Date(year, month - 2, CIERRE_DIA + 1);
    const endDate = new Date(year, month - 1, CIERRE_DIA);
    return { startDate, endDate, start: formatDate(startDate), end: formatDate(endDate) };
}
function currentKey() { return periodKeyOf(todayStr()); }
function getPeriod(key) { return data.periods[key] || { expenses: [], incomes: [] }; }
function ensurePeriod(key) {
    if (!data.periods[key]) data.periods[key] = { expenses: [], incomes: [] };
    const p = data.periods[key];
    if (!p.expenses) p.expenses = [];
    if (!p.incomes) p.incomes = [];
    return p;
}
function byDateTime(a, b) { return (a.date + a.start).localeCompare(b.date + b.start); }
function sumBy(list, fn) { return list.reduce((s, x) => s + fn(x), 0); }

// ============================================================
//  AGUINALDO (Uruguay): dos medios aguinaldos por año.
//  Junio: remuneraciones de dic–may, se paga hasta el 30/6.
//  Diciembre: remuneraciones de jun–nov, se paga hasta el 20/12.
//  Medio aguinaldo = suma de lo ganado en el semestre ÷ 12.
//  Acá: los 6 períodos que se cobran de ene–jun (o jul–dic), cada uno = base + extras hechas + nocturnas + finde.
// ============================================================
// Ajuste empírico: la estimación parte de sueldos LÍQUIDOS (sin recibos nominales). Se multiplica por 1,15 para compensar
// que el aguinaldo se cobra con menos retenciones que el sueldo. El salario vacacional / licencia no entra (no genera aguinaldo).
const AGUINALDO_AJUSTE = 1.15;
const AGUINALDO_DUE = { 5: { day: 30, text: '30 de junio' }, 11: { day: 20, text: '20 de diciembre' } };
// Horas con plus: pasadas las 6 h hechas en un mismo día, cada hora se paga 25 % más
const PLUS_AFTER_H = 6, PLUS_PCT = 0.25;
function plusHours(entries) {
    const byDay = {};
    entries.filter(e => e.done).forEach(e => { byDay[e.date] = (byDay[e.date] || 0) + entryHours(e); });
    return sumBy(Object.keys(byDay), d => Math.max(0, byDay[d] - PLUS_AFTER_H));
}
function periodTotal(key) {
    const p = getPeriod(key), s = data.settings, r = periodRange(key);
    if (p.cobroReal > 0) return p.cobroReal; // lo que realmente cobró manda
    const eff = f => effField(p, f, s);
    const doneList = data.entries.filter(e => e.done && e.date >= r.start && e.date <= r.end);
    const hDone = sumBy(doneList, entryHours);
    return eff('base') + hDone * eff('rate') + plusHours(doneList) * eff('rate') * PLUS_PCT + (p.night || 0) * eff('nightRate') + (p.weekend || 0) * eff('weekendRate');
}
function aguinaldoInfo(key) {
    const { year, month } = parseKey(key);
    const due = AGUINALDO_DUE[month];
    if (!due) return null;
    const ws = data.settings.workStart || '';
    const keys = [-5, -4, -3, -2, -1, 0].map(d => shiftKey(key, d));
    const sum = sumBy(keys, k => (ws && k < ws) ? 0 : periodTotal(k));
    const dueDate = new Date(year, month, due.day);
    const manual = (getPeriod(key).incomes || []).some(x => /aguinaldo/i.test(x.name));
    return { key, amount: Math.round(sum / 12 * AGUINALDO_AJUSTE * 100) / 100, sum, keys, dueDate, dueText: due.text, manual,
        daysLeft: Math.round((dueDate - hoyDate()) / 86400000) };
}
function nextAguinaldoKey(fromKey) {
    for (let d = 0; d <= 6; d++) { const k = shiftKey(fromKey, d); if (AGUINALDO_DUE[parseKey(k).month]) return k; }
    return null;
}
function daysText(n) { return n === 0 ? 'hoy' : n === 1 ? 'mañana' : n > 0 ? `en ${n} días` : `hace ${-n} ${n === -1 ? 'día' : 'días'}`; }

function calc(key) {
    const p = getPeriod(key), s = data.settings;
    const eff = f => effField(p, f, s); // período cobrado = conserva su valor; si no, vale lo de Ajustes
    const r = periodRange(key);
    const list = data.entries.filter(e => e.date >= r.start && e.date <= r.end).sort(byDateTime);
    const hoursAll = sumBy(list, entryHours);
    const hoursDone = sumBy(list.filter(e => e.done), entryHours);
    const rate = eff('rate'), base = eff('base');
    const extrasWorked = hoursDone * rate;
    // horas hechas en este período que me pagan el mes siguiente (y las que llegan del período anterior)
    const defer = Math.min(p.hDefer || 0, hoursDone), carry = getPeriod(shiftKey(key, -1)).hDefer || 0;
    const deferPay = defer * rate, carryPay = carry * rate;
    const extras = extrasWorked - deferPay + carryPay;
    const extrasPending = (hoursAll - hoursDone) * rate;
    const night = p.night || 0, weekend = p.weekend || 0;
    const nightPay = night * eff('nightRate'), weekendPay = weekend * eff('weekendRate');
    const bonusHours = plusHours(list), bonusPay = bonusHours * rate * PLUS_PCT;
    const totalCalc = base + extras + nightPay + weekendPay + bonusPay; // lo que calcula la app
    const devol = p.devol || 0, cobroReal = p.cobroReal > 0 ? p.cobroReal : 0; // lo que realmente cobró (si lo cargó)
    const total = cobroReal || totalCalc;
    const cobro = cobroReal || (total + devol); // sueldo = base + extras pagas (+ nocturnas/finde)
    let goal = p.goal != null ? p.goal : s.goal;
    let min = p.min != null ? p.min : s.min;
    let goalTarget = 0;
    const expenses = p.expenses || [], incomes = p.incomes || [];
    const ag = aguinaldoInfo(key), agAmount = ag && !ag.manual ? ag.amount : 0;
    const expTotal = sumBy(expenses, x => x.amount), incTotal = sumBy(incomes, x => x.amount) + agAmount;
    const advance = sumBy(expenses.filter(x => /adelanto/i.test(x.name)), x => x.amount);
    // Mínimo y objetivo automáticos según la plata
    if (rate > 0) {
        const leftNow = cobro + incTotal - expTotal;
        const left0 = leftNow - (cobroReal ? 0 : extras); // cómo estarías sin ninguna extra
        goalTarget = left0 < 0 ? 5000 : 10000;
        const toH = money => Math.max(0, Math.ceil((hoursDone + money / rate) * 2) / 2);
        min = toH(-leftNow);
        goal = Math.max(min, toH(goalTarget - leftNow));
    }
    return {
        key, range: r, list, hoursAll, hoursDone, hoursPending: hoursAll - hoursDone,
        rate, base, extras, extrasWorked, defer, carry, deferPay, carryPay, extrasPending, night, weekend, nightPay, weekendPay, bonusHours, bonusPay, total, totalCalc, cobro, cobroReal, devol,
        goalTarget, goal, min, remaining: Math.max(0, goal - hoursAll), remainingMin: Math.max(0, min - hoursAll),
        expenses, incomes, expTotal, incTotal, ag, agAmount, advance, net: cobroReal ? total : total - advance,
        left: cobro + incTotal - expTotal, salaryReceived: !!p.salaryReceived,
        haveNow: (p.salaryReceived ? cobro : 0) + sumBy(incomes.filter(x => x.received), x => x.amount) - sumBy(expenses.filter(x => x.paid), x => x.amount),
        expPending: sumBy(expenses.filter(x => !x.paid), x => x.amount)
    };
}

// ============================================================
//  EXTRAS: alta, edición, baja
// ============================================================
function overlapping(date, start, end, exceptId) {
    const a = timeToMin(start); let b = timeToMin(end); if (b < a) b += 1440;
    return data.entries.some(e => {
        if (e.id === exceptId || e.date !== date) return false;
        const c = timeToMin(e.start); let d = timeToMin(e.end); if (d < c) d += 1440;
        return c < b && a < d;
    });
}
function addEntry(date, start, end, comment, done) {
    data.entries.push({ id: nextId(data.entries), date, start, end, done: !!done, comment: (comment || '').trim() });
    saveData(); renderAll();
}
function toggleDone(id) {
    const e = data.entries.find(x => x.id === id);
    if (e) { e.done = !e.done; saveData(); renderAll(); }
}
function deleteEntry(id) {
    snapshot();
    data.entries = data.entries.filter(e => e.id !== id);
    saveData(); renderAll(); showUndoToast('Extra eliminada');
}
async function confirmDeleteEntry(id) {
    const ok = await showConfirm({ title: '¿Eliminar esta extra?', message: 'Después podés deshacerlo.', okText: 'Eliminar', danger: true });
    if (ok) deleteEntry(id);
}

let editingEntryId = null;
function openEditModal(id) {
    const e = data.entries.find(x => x.id === id);
    if (!e) return;
    editingEntryId = id;
    $('editDate').value = e.date; $('editStart').value = e.start; $('editEnd').value = e.end;
    $('editComment').value = e.comment || '';
    $('editModal').style.display = 'flex';
}
function closeEditModal() { editingEntryId = null; $('editModal').style.display = 'none'; }
async function saveEditFromModal() {
    const e = data.entries.find(x => x.id === editingEntryId);
    if (!e) return;
    const date = $('editDate').value, start = $('editStart').value, end = $('editEnd').value;
    if (!date || !start || !end) { showToast('Completá fecha y horario'); return; }
    if (start === end) { showToast('El inicio y el final no pueden ser iguales'); return; }
    if (overlapping(date, start, end, e.id)) {
        const ok = await showConfirm({ title: 'Se pisa con otra extra', message: 'Ya tenés una extra en ese horario. ¿Guardar igual?', okText: 'Guardar igual', warn: true });
        if (!ok) return;
    }
    e.date = date; e.start = start; e.end = end; e.comment = $('editComment').value.trim();
    selectedDate = date;
    saveData(); closeEditModal(); renderAll(); showToast('Extra actualizada');
}

// ============================================================
//  CALENDARIO
// ============================================================
let currentYear = hoyMVD().year;
let currentMonth = hoyMVD().month;
let selectedDate = todayStr();
let currentTab = 'tabCalendar';

function rateFor(ds) { const p = getPeriod(periodKeyOf(ds)); return effField(p, 'rate', data.settings); }
function entriesOn(ds) { return data.entries.filter(e => e.date === ds).sort(byDateTime); }
function dayStatus(ds) {
    const l = entriesOn(ds);
    if (!l.length) return 'none';
    return l.every(e => e.done) ? 'done' : 'pending';
}

function renderCalendar() {
    const grid = $('calendarGrid');
    $('monthLabel').innerHTML = `${monthName(currentMonth)} <small>${currentYear}</small>`;
    const firstDay = new Date(currentYear, currentMonth, 1).getDay();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const daysInPrev = new Date(currentYear, currentMonth, 0).getDate();
    const today = todayStr();
    const withOT = new Set(data.entries.map(e => e.date));
    const sp = periodRange(periodKeyOf(selectedDate || today));
    const cellCls = (ds, extra) => {
        let c = 'day-cell' + (extra || '');
        c += (ds >= sp.start && ds <= sp.end) ? ' in-cycle' : ' out-cycle';
        if (ds === sp.start) c += ' p-start';
        if (ds === sp.end) c += ' p-end';
        if (withOT.has(ds)) { c += ' has-overtime ' + dayStatus(ds); }
        if (ds === today) c += ' today';
        if (ds === selectedDate) c += ' selected';
        return c;
    };
    let html = '';
    for (const n of ['L', 'M', 'M', 'J', 'V', 'S', 'D']) html += `<div class="day-name">${n}</div>`;
    const startOffset = firstDay === 0 ? 6 : firstDay - 1;
    for (let i = startOffset - 1; i >= 0; i--) {
        const day = daysInPrev - i, ds = formatDate(new Date(currentYear, currentMonth - 1, day));
        html += `<button class="${cellCls(ds, ' other-month')}" data-date="${ds}">${day}</button>`;
    }
    for (let d = 1; d <= daysInMonth; d++) {
        const ds = formatDate(new Date(currentYear, currentMonth, d));
        html += `<button class="${cellCls(ds)}" data-date="${ds}"><span class="day-number">${d}</span></button>`;
    }
    const remaining = (7 - ((startOffset + daysInMonth) % 7)) % 7;
    for (let d = 1; d <= remaining; d++) {
        const ds = formatDate(new Date(currentYear, currentMonth + 1, d));
        html += `<button class="${cellCls(ds, ' other-month')}" data-date="${ds}">${d}</button>`;
    }
    grid.innerHTML = html;

    // El mes en pantalla cae en parte en dos períodos: se avisa cuál es el que corre hoy
    const cur = sp, isCur = periodKeyOf(selectedDate || today) === currentKey();
    const toClose = Math.round((cur.endDate - hoyDate()) / 86400000);
    $('calLegend').innerHTML = `<span class="lg"><i class="lg-dot pending"></i>Pendiente</span><span class="lg"><i class="lg-dot done"></i>Hecha</span>`
        + `<span class="lg"><i class="lg-dot cyc"></i>Período del ${fmtDayMonth(cur.startDate)} al ${fmtDayMonth(cur.endDate)}${isCur && toClose >= 0 ? ' · cierra ' + daysText(toClose) : ''}</span>`;
    const isThisMonth = currentYear === hoyMVD().year && currentMonth === hoyMVD().month;
    $('todayBarCal').style.display = isThisMonth ? 'none' : 'flex';
    renderDayDetail(selectedDate);
}

function renderDayDetail(ds) {
    const content = $('dayDetailContent');
    if (!ds) {
        $('detailDayName').textContent = 'Seleccioná un día'; $('detailDateBadge').textContent = '—'; content.innerHTML = '';
        return;
    }
    $('detailDayName').textContent = capitalize(parseDate(ds).toLocaleDateString('es-ES', { weekday: 'long' }));
    $('detailDateBadge').textContent = formatDateDisplay(ds);
    const list = entriesOn(ds);
    if (!list.length) {
        content.innerHTML = `<div class="empty-state"><i class="fas fa-clock"></i><p>Sin extras este día</p></div>`;
        return;
    }
    content.innerHTML = list.map(e => {
        const h = entryHours(e);
        return `<div class="ot-item ${e.done ? 'done' : ''}" data-id="${e.id}">
            <div class="ot-check ${e.done ? 'checked' : ''}" data-act="toggle" data-id="${e.id}">${e.done ? '<i class="fas fa-check"></i>' : ''}</div>
            <div class="ot-info">
                <div class="ot-person">${e.start} – ${e.end}</div>
                <div class="ot-time">${fmtHours(h)} h${rateFor(e.date) ? ' · ' + fmtMoney(h * rateFor(e.date)) : ''}</div>
                ${e.comment ? `<div class="ot-comment"><i class="fas fa-comment-dots"></i> ${escapeHtml(e.comment)}</div>` : ''}
            </div>
            <button class="ot-edit" data-act="edit" data-id="${e.id}" aria-label="Editar"><i class="fas fa-pen"></i></button>
            <button class="ot-edit" data-act="dup" data-id="${e.id}" aria-label="Duplicar"><i class="fas fa-copy"></i></button>
            <button class="ot-delete" data-act="delete" data-id="${e.id}" aria-label="Eliminar"><i class="fas fa-trash-alt"></i></button>
        </div>`;
    }).join('');
}

function handleEntryAction(act, id) {
    if (act === 'dup') { const e = data.entries.find(x => x.id === id); if (e) { switchTab('tabAdd'); $('addStart').value = e.start; $('addEnd').value = e.end; $('addComment').value = e.comment || ''; updateHoursPreview(); showToast('Elegí la fecha y guardá'); } return; }
    if (act === 'toggle') toggleDone(id);
    else if (act === 'edit') openEditModal(id);
    else if (act === 'delete') confirmDeleteEntry(id);
}

// ============================================================
//  NAVEGACIÓN DE PERÍODO (Resumen y Plata comparten el mismo)
// ============================================================
let periodKey = currentKey();

function renderPeriodNav() {
    const { year, month } = parseKey(periodKey);
    const r = periodRange(periodKey);
    const html = `<button data-pshift="-1" aria-label="Período anterior"><i class="fas fa-chevron-left"></i></button>
        <span class="month-label range">${fmtDayMonth(r.startDate)} → ${fmtDayMonth(r.endDate)}<small>se cobra en ${monthName(month).toLowerCase()} ${year}</small></span>
        <button data-pshift="1" aria-label="Período siguiente"><i class="fas fa-chevron-right"></i></button>`;
    $('navSummary').innerHTML = html; $('navMoney').innerHTML = html;
    const cmp = periodKey === currentKey() ? 0 : (periodKey < currentKey() ? -1 : 1);
    const left = Math.round((r.endDate - hoyDate()) / 86400000);
    const sub = cmp === 0 ? `Período en curso · cierra el ${fmtDayMonth(r.endDate)} (${left === 0 ? 'hoy' : left === 1 ? 'mañana' : 'faltan ' + left + ' días'})`
        : cmp < 0 ? 'Período cerrado' : 'Todavía no empieza';
    $('subSummary').textContent = sub; $('subMoney').textContent = sub;
    const away = periodKey !== currentKey();
    $('todayBarSum').style.display = away ? 'flex' : 'none';
    $('todayBarMoney').style.display = away ? 'flex' : 'none';
}

// ============================================================
//  RESUMEN
// ============================================================
function renderSummary() {
    renderPeriodNav();
    const c = calc(periodKey);
    const box = $('summaryContainer');
    const noValues = !c.rate && !c.base;

    // --- cuánto se cobra
    let lines = '';
    lines += `<div class="hero-line"><span>Sueldo base</span><b>${fmtMoney(c.base)}</b></div>`;
    lines += `<div class="hero-line"><span>Extras hechas (${fmtHours(c.hoursDone)} h)</span><b>${fmtMoney(c.extrasWorked)}</b></div>`;
    if (c.defer > 0) lines += `<div class="hero-line"><span>− ${fmtHours(c.defer)} h que pagan el mes que viene</span><b>− ${fmtMoney(c.deferPay)}</b></div>`;
    if (c.carry > 0) lines += `<div class="hero-line"><span>+ ${fmtHours(c.carry)} h del período anterior</span><b>+ ${fmtMoney(c.carryPay)}</b></div>`;
    if (c.bonusHours > 0) lines += `<div class="hero-line"><span>Plus por pasar de ${PLUS_AFTER_H} h en un día (${fmtHours(c.bonusHours)} h)</span><b>${fmtMoney(c.bonusPay)}</b></div>`;
    if (c.night) lines += `<div class="hero-line"><span>Nocturnas (${fmtHours(c.night)} h)</span><b>${fmtMoney(c.nightPay)}</b></div>`;
    if (c.weekend) lines += `<div class="hero-line"><span>Fin de semana (${fmtHours(c.weekend)} h)</span><b>${fmtMoney(c.weekendPay)}</b></div>`;
    if (c.cobroReal) lines += `<div class="hero-line"><span>Cálculo de la app</span><b>${fmtMoney(c.totalCalc)}</b></div><div class="hero-line strong"><span>Ajuste al cobro real</span><b>${fmtMoney(c.cobroReal - c.totalCalc)}</b></div>`;
    else if (c.advance > 0) lines += `<div class="hero-line"><span>Subtotal antes del adelanto</span><b>${fmtMoney(c.total)}</b></div><div class="hero-line strong"><span>− Adelanto que ya cobraste</span><b>− ${fmtMoney(c.advance)}</b></div>`;
    // Lo que falta por hacer NO suma en el total: se muestra aparte, como proyección
    const proj = (c.hoursPending > 0 && c.rate)
        ? `<div class="hero-proj"><span>Si hacés las ${fmtHours(c.hoursPending)} h que faltan</span><b>${fmtMoney((c.advance > 0 && !c.cobroReal ? c.net : c.total) + c.extrasPending)}</b></div>
           <div class="hero-proj-sub">Las pendientes no suman hasta que las marques como hechas.</div>` : '';
    const hero = `<div class="hero-card">
        <div class="hero-label">${c.cobroReal ? 'Lo que cobraste (monto real que cargaste)' : c.advance > 0 ? 'Total del mes · solo hechas, sin el adelanto' : 'Total del mes · solo extras hechas'}</div>
        <div class="hero-amount">${fmtMoney(c.advance > 0 && !c.cobroReal ? c.net : c.total)}</div>
        <div class="hero-lines">${lines}</div>
        ${proj}
        ${noValues ? `<div class="hero-hint"><i class="fas fa-circle-info"></i> Cargá tu valor hora y sueldo base en Ajustes (tocá tu perfil, arriba a la izquierda).</div>` : ''}
    </div>`;

    // --- horas
    const scale = Math.max(c.goal, c.hoursAll, c.min, 1);
    const pct = h => Math.min(100, (h / scale) * 100);
    const minOk = c.hoursAll >= c.min, goalOk = c.hoursAll >= c.goal;
    const dias3 = Math.ceil(c.remaining / 3), dias6 = Math.ceil(c.remaining / 6);
    const hoursCard = `<div class="card">
        <div class="card-head"><h3>Horas del período</h3><button class="mini-btn" data-act="period-settings"><i class="fas fa-sliders"></i> Ajustar mes</button></div>
        <div class="prog-top"><div class="prog-big">${fmtHours(c.hoursAll)} <small>de ${fmtHours(c.goal)} h</small></div></div>
        <div class="prog-bar">
            <div class="prog-seg pend" style="width:${pct(c.hoursAll)}%"></div>
            <div class="prog-seg done" style="width:${pct(c.hoursDone)}%"></div>
            ${c.min > 0 ? `<div class="prog-mark" style="left:calc(${pct(c.min)}% - 1px)" title="Mínimo"></div>` : ''}
        </div>
        <div class="prog-legend">
            <span class="lg"><i class="lg-dot done"></i>${fmtHours(c.hoursDone)} h hechas</span>
            <span class="lg"><i class="lg-dot pend"></i>${fmtHours(c.hoursPending)} h por hacer</span>
            <span class="lg"><i class="lg-dot min"></i>Mínimo</span>
        </div>
        <div class="goal-rows">
            <div class="goal-row"><span>Mínimo · ${fmtHours(c.min)} h${c.goalTarget ? ` <small>(para no quedar en rojo)</small>` : (c.rate ? ` <small>(${fmtMoney(c.min * c.rate)})</small>` : '')}</span><span class="pill ${minOk ? 'ok' : 'go'}">${minOk ? 'COMPLETO' : 'FALTAN ' + fmtHours(c.remainingMin) + ' H'}</span></div>
            <div class="goal-row"><span>Objetivo · ${fmtHours(c.goal)} h${c.goalTarget ? ` <small>(que te queden ${fmtMoney(c.goalTarget)})</small>` : (c.rate ? ` <small>(${fmtMoney(c.goal * c.rate)})</small>` : '')}</span><span class="pill ${goalOk ? 'ok' : 'go'}">${goalOk ? 'COMPLETO' : 'EN PROGRESO'}</span></div>
        </div>
        ${c.remaining > 0 ? `<div class="faltan">Para llegar al objetivo faltan <b>${fmtHours(c.remaining)} h</b>: son <b>${dias3}</b> ${dias3 === 1 ? 'día' : 'días'} de 3 h o <b>${dias6}</b> ${dias6 === 1 ? 'día' : 'días'} de 6 h.</div>`
            : `<div class="faltan">¡Objetivo cumplido! Ya pasaste las ${fmtHours(c.goal)} h.</div>`}
    </div>`;

    // --- lista de extras
    let listHtml;
    if (!c.list.length) {
        listHtml = `<div class="empty-state"><i class="fas fa-calendar-plus"></i><p>No hay extras en este período</p><p class="empty-hint">Agregalas desde la pestaña “Agregar”.</p></div>`;
    } else {
        listHtml = c.list.map(e => {
            const h = entryHours(e);
            const d = parseDate(e.date);
            return `<div class="sum-detail-item ${e.done ? 'done' : ''}">
                <div class="sd-day"><b>${d.getDate()}</b><small>${weekdayShort(e.date)}</small></div>
                <div class="sd-info"><span class="sd-time">${e.start} – ${e.end}</span><span class="sd-note">${e.comment ? escapeHtml(e.comment) : capitalize(d.toLocaleDateString('es-ES', { month: 'long' }))}</span></div>
                <div class="sd-right"><span class="sd-h">${fmtHours(h)} h</span>${c.rate ? `<span class="sd-money">${fmtMoney(h * c.rate)}</span>` : ''}</div>
                <button class="sd-btn sd-check ${e.done ? 'checked' : ''}" data-act="toggle" data-id="${e.id}" aria-label="${e.done ? 'Marcar como pendiente' : 'Marcar como hecha'}"><i class="fas fa-check"></i></button>
                <button class="sd-btn sd-edit" data-act="edit" data-id="${e.id}" aria-label="Editar"><i class="fas fa-pen"></i></button>
                <button class="sd-btn sd-delete" data-act="delete" data-id="${e.id}" aria-label="Eliminar"><i class="fas fa-trash-alt"></i></button>
            </div>`;
        }).join('');
    }
    const listCard = `<div class="card extras-list-card">
        <div class="card-head"><h3>Extras (${c.list.length})</h3><span class="card-aside">${fmtHours(c.hoursAll)} h</span></div>
        ${listHtml}
        ${c.hoursPending > 0 ? `<button type="button" class="sum-markall" data-act="mark-all"><i class="fas fa-check-double"></i> Marcar todas como hechas</button>` : ''}
    </div>`;

    box.innerHTML = hero + hoursCard + listCard
        + `<div class="export-row"><button class="btn-secondary" data-act="export-pdf"><i class="fas fa-file-pdf"></i> Compartir PDF</button><button class="btn-secondary" data-act="export-csv"><i class="fas fa-file-excel"></i> Bajar Excel</button></div>
           <div class="summary-footer"></div>`;
}

async function markAllDone() {
    const c = calc(periodKey);
    const pend = c.list.filter(e => !e.done);
    if (!pend.length) return;
    const ok = await showConfirm({ title: '¿Marcar todas como hechas?', message: `Se marcan ${pend.length} ${pend.length === 1 ? 'extra' : 'extras'} de este período.`, okText: 'Marcar todas', warn: true });
    if (!ok) return;
    snapshot();
    pend.forEach(e => { e.done = true; });
    saveData(); renderAll(); showUndoToast('Listo, quedaron como hechas');
}

// ============================================================
//  AJUSTAR PERÍODO (objetivo, mínimo, nocturnas, fin de semana)
// ============================================================
function openPeriodModal() {
    const c = calc(periodKey), { year, month } = parseKey(periodKey);
    $('periodModalTitle').textContent = `Ajustar ${monthName(month).toLowerCase()} ${year}`;
    $('perGoal').value = numToInput(c.goal); $('perMin').value = numToInput(c.min);
    $('perNight').value = numToInput(c.night); $('perWeekend').value = numToInput(c.weekend);
    $('perDefer').value = numToInput(getPeriod(periodKey).hDefer); $('perCobro').value = numToInput(c.cobroReal); $('perDevol').value = numToInput(c.devol);
    $('periodModal').style.display = 'flex';
}
function closePeriodModal() { $('periodModal').style.display = 'none'; }
function savePeriodModal() {
    const goal = parseNum($('perGoal').value), min = parseNum($('perMin').value);
    const night = parseNum($('perNight').value), weekend = parseNum($('perWeekend').value);
    const cobroReal = parseNum($('perCobro').value), devol = parseNum($('perDevol').value), hDefer = parseNum($('perDefer').value);
    if ([goal, min, night, weekend, cobroReal, devol, hDefer].some(v => Number.isNaN(v) || (v != null && v < 0))) { showToast('Revisá los números'); return; }
    const p = ensurePeriod(periodKey);
    p.goal = goal == null ? data.settings.goal : goal;
    p.min = min == null ? data.settings.min : min;
    p.night = night || 0; p.weekend = weekend || 0; p.cobroReal = cobroReal || 0; p.devol = devol || 0; p.hDefer = hDefer || 0; delete p.haberes;
    saveData(); closePeriodModal(); renderAll(); showToast('Mes actualizado');
}

// ============================================================
//  PLATA: gastos e ingresos del período
// ============================================================
let moneyMoreOpen = false;
function renderMoney() {
    renderPeriodNav();
    const c = calc(periodKey);
    const box = $('moneyContainer');
    const item = (x, kind) => `<div class="fin-item ${kind === 'exp' && x.paid ? 'paid' : ''}">
        ${kind === 'exp' ? `<button class="sd-btn sd-check ${x.paid ? 'checked' : ''}" data-act="pay" data-id="${x.id}" aria-label="${x.paid ? 'Marcar como no pagado' : 'Marcar como pagado'}"><i class="fas fa-check"></i></button>` : `<button class="sd-btn sd-check ${x.received ? 'checked' : ''}" data-act="recv" data-id="${x.id}" aria-label="Marcar como cobrado"><i class="fas fa-check"></i></button>`}
        <span class="fin-name">${escapeHtml(x.name || 'Sin nombre')}${kind === 'exp' && x.due ? ` <small class="due ${dueState(x)}">vence el ${x.due}</small>` : ''}</span>
        <span class="fin-amt">${fmtMoney(x.amount)}</span>
        <button class="sd-btn sd-edit" data-act="item-edit" data-kind="${kind}" data-id="${x.id}" aria-label="Editar"><i class="fas fa-pen"></i></button>
        <button class="sd-btn sd-delete" data-act="item-del" data-kind="${kind}" data-id="${x.id}" aria-label="Eliminar"><i class="fas fa-trash-alt"></i></button>
    </div>`;

    const money = c.cobro + sumBy(c.incomes.filter(x => x.received), x => x.amount), paidAmt = c.expTotal - c.expPending;
    const pct = money > 0 ? paidAmt / money : 0, barCol = paidAmt === 0 ? '#9aa3af' : pct > 0.6 ? '#e06666' : pct >= 0.4 ? '#2b5c8f' : '#b6d7a8'; // mismos colores que CONSUMO del Excel
    let left = `<div class="card">
        <div class="card-head"><h3>Me quedan</h3><span class="card-aside">${c.left < 0 ? 'Te falta plata' : 'Después de pagar todo'}</span></div>
        <div class="fin-big ${c.left < 0 ? 'neg' : ''}">${fmtMoney(c.left)}</div>
        <div class="fin-lines">
            <div class="fin-line"><span>Sueldo${c.devol ? ' + devoluciones' : ''}</span><b>${fmtMoney(c.cobro)}</b></div>
            <div class="fin-line"><span>Ingresos</span><b>+ ${fmtMoney(c.incTotal)}</b></div>
            <div class="fin-line"><span>Gastos</span><b>− ${fmtMoney(c.expTotal)}</b></div>
        </div>
        <div class="fin-lines soft">
            <div class="fin-line"><span>Falta pagar</span><b>${fmtMoney(c.expPending)}</b></div>
            <div class="fin-line"><span>Tengo ahora</span><b>${fmtMoney(c.haveNow)}</b></div>
        </div>
        <div class="fin-actions"><button class="mini-btn ${c.salaryReceived ? 'primary' : ''}" data-act="salary-toggle"><i class="fas fa-check"></i> ${c.salaryReceived ? 'Sueldo cobrado' : 'Ya cobré el sueldo'}</button> <button class="mini-btn" data-act="period-settings"><i class="fas fa-pen"></i> Ajustar cobro</button></div>
    </div>`;

    const agCard = (() => {
        const fmtMes = k => monthName(parseKey(k).month).toLowerCase();
        const ag = c.ag || aguinaldoInfo(nextAguinaldoKey(periodKey));
        if (!ag) return '';
        const here = !!c.ag;
        const manualAmt = here && ag.manual ? sumBy(c.incomes.filter(x => /aguinaldo/i.test(x.name)), x => x.amount) : null;
        const note = here && ag.manual ? `Se usa el que cargaste. La app estima ${fmtMoney(ag.amount)} (diferencia ${fmtMoney((manualAmt || 0) - ag.amount)}).`
            : `Suma de los 6 cobros de ${fmtMes(ag.keys[0])} a ${fmtMes(ag.keys[5])} (${fmtMoney(ag.sum)}) ÷ 12, más 15% porque el aguinaldo se cobra con menos descuentos. Es un valor estimado con lo que tenés cargado: el real puede ser distinto.`;
        return `<div class="card">
            <div class="card-head"><h3>${here ? 'Aguinaldo' : 'Próximo aguinaldo'} <small style="font-weight:600;color:var(--text-light);">(estimado)</small></h3><span class="card-aside">${ag.dueText}</span></div>
            <div class="fin-big">${fmtMoney(manualAmt != null ? manualAmt : ag.amount)}</div>
            <div class="fin-eq">${note}</div>
            <div class="fin-sub"><span>Fecha límite</span><span>${fmtDayMonth(ag.dueDate)} ${ag.dueDate.getFullYear()}</span></div>
            <div class="fin-sub"><span>${ag.daysLeft >= 0 ? 'Faltan' : 'Pasó hace'}</span><span>${Math.abs(ag.daysLeft)} ${Math.abs(ag.daysLeft) === 1 ? 'día' : 'días'}</span></div>
            ${here ? '' : `<div class="fin-sub"><span>Entra en el período de</span><span>${fmtMes(ag.key)}</span></div>`}
        </div>`;
    })();

    const exp = `<div class="card">
        <div class="card-head"><h3>Gastos</h3><button class="mini-btn primary" data-act="item-add" data-kind="exp"><i class="fas fa-plus"></i> Agregar</button></div>
        ${c.expenses.length ? [...c.expenses].sort((a, b) => (a.paid - b.paid) || ((a.due || 99) - (b.due || 99))).map(x => item(x, 'exp')).join('') : `<div class="fin-empty">Todavía no cargaste gastos en este período.</div>`}
        ${c.expenses.length ? `<div class="fin-total"><span>Total gastos</span><span>${fmtMoney(c.expTotal)}</span></div>` : ''}
        <div class="fin-actions"><button class="mini-btn" data-act="copy-prev"><i class="fas fa-copy"></i> Copiar gastos de otro período</button></div>
    </div>`;

    const inc = `<div class="card">
        <div class="card-head"><h3>Ingresos</h3><button class="mini-btn primary" data-act="item-add" data-kind="inc"><i class="fas fa-plus"></i> Agregar</button></div>
        ${c.agAmount ? `<div class="fin-item"><span class="fin-name">Aguinaldo <small>(estimado)</small></span><span class="fin-amt">${fmtMoney(c.agAmount)}</span></div>` : ''}
        ${c.incomes.length ? c.incomes.filter(x => x.amount > 0).map(x => item(x, 'inc')).join('') + (c.incomes.some(x => !(x.amount > 0)) ? `<div class="fin-actions">${c.incomes.filter(x => !(x.amount > 0)).map(x => `<button class="mini-btn" data-act="item-edit" data-kind="inc" data-id="${x.id}">${escapeHtml(x.name || 'Sin nombre')} · $0</button>`).join('')}</div>` : '') : (c.agAmount ? '' : `<div class="fin-empty">Sin otros ingresos en este período.</div>`)}
        ${c.incomes.length || c.agAmount ? `<div class="fin-total"><span>Total ingresos</span><span>${fmtMoney(c.incTotal)}</span></div>` : ''}
    </div>`;

    const pnet = sumBy(data.people, x => x.amount);
    const ppl = `<div class="card">
        <div class="card-head"><h3>Cuentas con personas</h3><button class="mini-btn primary" data-act="item-add" data-kind="ppl"><i class="fas fa-plus"></i> Agregar</button></div>
        ${data.people.length ? data.people.map(x => `<div class="fin-item"><span class="fin-name">${escapeHtml(x.name || 'Sin nombre')} <small>${x.amount < 0 ? 'se lo debo' : 'me debe'}</small></span><span class="fin-amt">${fmtMoney(Math.abs(x.amount))}</span>
            <button class="sd-btn sd-edit" data-act="item-edit" data-kind="ppl" data-id="${x.id}" aria-label="Editar"><i class="fas fa-pen"></i></button>
            <button class="sd-btn sd-delete" data-act="item-del" data-kind="ppl" data-id="${x.id}" aria-label="Eliminar"><i class="fas fa-trash-alt"></i></button></div>`).join('') : `<div class="fin-empty">Nadie te debe ni le debés. Ej: Juan · 1500</div>`}
        ${data.people.length ? `<div class="fin-total"><span>${pnet < 0 ? 'En total debés' : 'En total te deben'}</span><span>${fmtMoney(Math.abs(pnet))}</span></div>` : ''}
    </div>`;
    const more = `<details class="more-details" id="moreDetails" ${moneyMoreOpen ? 'open' : ''}><summary>Más detalle <small>cuotas, aguinaldo, cuentas con personas</small></summary>
        ${cuotasCard(c)}${agCard}${ppl}
</details>`;
    box.innerHTML = left + exp + inc + more + `<div class="summary-footer"></div>`;
    const md = $('moreDetails'); if (md) md.addEventListener('toggle', () => { moneyMoreOpen = md.open; });
}

let editingItem = null; // { kind, id|null }
function openItemModal(kind, id) {
    const p = getPeriod(periodKey);
    const list = kind === 'ppl' ? data.people : kind === 'exp' ? p.expenses : p.incomes;
    const it = id != null ? (list || []).find(x => x.id === id) : null;
    editingItem = { kind, id: it ? it.id : null };
    $('itemModalTitle').textContent = (it ? 'Editar ' : 'Agregar ') + (kind === 'exp' ? 'gasto' : kind === 'ppl' ? 'cuenta con una persona' : 'ingreso');
    $('itemAmount').placeholder = kind === 'ppl' ? 'Positivo: me debe · Negativo: le debo' : '0';
    $('itemName').value = it ? it.name : '';
    $('itemAmount').value = it ? numToInput(it.amount) : '';
    $('itemDue').value = it && it.due ? it.due : ''; $('itemDueGroup').style.display = kind === 'exp' ? '' : 'none';
    $('itemError').style.display = 'none';
    // sugerencias con los nombres que ya usaste
    const names = new Set();
    Object.values(data.periods).forEach(pp => (kind === 'exp' ? pp.expenses : pp.incomes).forEach(x => x.name && names.add(x.name.replace(/\s*\d+\s+de\s+\d+\s*$/i, '').trim())));
    $('itemNames').innerHTML = Array.from(names).sort((a, b) => a.localeCompare(b, 'es')).map(n => `<option value="${escapeHtml(n)}">`).join('');
    $('itemModal').style.display = 'flex';
    setTimeout(() => $('itemName').focus(), 120);
}
function closeItemModal() { editingItem = null; $('itemModal').style.display = 'none'; }
async function saveItemModal() {
    if (!editingItem) return;
    const name = $('itemName').value.trim();
    const amount = parseNum($('itemAmount').value);
    const err = $('itemError');
    if (!name) { err.textContent = 'Poné de qué se trata.'; err.style.display = 'block'; return; }
    if (amount == null || Number.isNaN(amount) || (amount < 0 && editingItem.kind !== 'ppl')) { err.textContent = 'Escribí un valor válido (por ejemplo 1500).'; err.style.display = 'block'; return; }
    const p = ensurePeriod(periodKey);
    const list = editingItem.kind === 'ppl' ? data.people : editingItem.kind === 'exp' ? p.expenses : p.incomes;
    const due = Math.min(31, Math.max(0, parseInt($('itemDue').value, 10) || 0));
    if (editingItem.id != null) {
        const it = list.find(x => x.id === editingItem.id);
        if (it) { it.name = name; it.amount = amount; if (editingItem.kind === 'exp') it.due = due; }
    } else {
        const it = { id: nextId(list), name, amount };
        if (editingItem.kind === 'exp') { it.paid = false; it.due = due; }
        list.push(it);
    }
    const isAdv = editingItem.kind === 'inc' && editingItem.id == null && /adelanto/i.test(name) && amount > 0;
    saveData(); closeItemModal(); renderAll(); showToast('Guardado');
    if (isAdv) await chainAdvance(amount);
}
async function deleteItem(kind, id) {
    const ok = await showConfirm({ title: kind === 'exp' ? '¿Eliminar este gasto?' : kind === 'ppl' ? '¿Eliminar esta cuenta?' : '¿Eliminar este ingreso?', message: 'Después podés deshacerlo.', okText: 'Eliminar', danger: true });
    if (!ok) return;
    snapshot();
    const p = ensurePeriod(periodKey);
    if (kind === 'ppl') data.people = data.people.filter(x => x.id !== id);
    else if (kind === 'exp') p.expenses = p.expenses.filter(x => x.id !== id);
    else p.incomes = p.incomes.filter(x => x.id !== id);
    saveData(); renderAll(); showUndoToast('Eliminado');
}
function toggleReceived(id) {
    const x = ensurePeriod(periodKey).incomes.find(y => y.id === id);
    if (x) { x.received = !x.received; saveData(); renderAll(); }
}
function toggleSalary() {
    const p = ensurePeriod(periodKey), s = data.settings;
    p.salaryReceived = !p.salaryReceived;
    // al cobrar se traba el período con los valores de ese momento; al destildar vuelve a seguir a Ajustes
    FROZEN_FIELDS.forEach(f => { if (p.salaryReceived) { if (s[f] > 0) p[f] = s[f]; } else delete p[f]; });
    saveData(); renderAll();
}
function togglePaid(id) {
    const x = ensurePeriod(periodKey).expenses.find(y => y.id === id);
    if (x) { x.paid = !x.paid; saveData(); renderAll(); }
}

// "CELU 16 de 18" → "CELU 17 de 18"; si ya era la última cuota, no se copia
function dueState(x) {
    if (!x.due || x.paid) return '';
    const { year, month } = parseKey(periodKey), d = new Date(year, month, Math.min(x.due, new Date(year, month + 1, 0).getDate())), t = new Date(); t.setHours(0, 0, 0, 0);
    const diff = Math.round((d - t) / 864e5); return diff < 0 ? 'late' : diff <= 3 ? 'soon' : '';
}
function cuotasCard(c) {
    const rows = [];
    c.expenses.forEach(x => { const m = (x.name || '').match(/^(.*?)(\d+)\s+de\s+(\d+)\s*$/i); if (m) rows.push({ name: m[1].trim() || x.name, cur: +m[2], tot: +m[3], amt: x.amount, left: +m[3] - +m[2] }); });
    if (!rows.length) return '';
    const { year, month } = parseKey(c.key), debt = rows.reduce((s, r) => s + r.left * r.amt, 0), free = {};
    rows.forEach(r => { free[r.left] = (free[r.left] || 0) + r.amt; });
    let acc = 0;
    const frees = Object.keys(free).map(Number).sort((a, b) => a - b).map(k => { acc += free[k]; const d = new Date(year, month + k + 1, 1); return `<div class="fin-sub"><span>Desde ${monthName(d.getMonth()).toLowerCase()} ${d.getFullYear()} liberás</span><span>+ ${fmtMoney(acc)} por mes</span></div>`; }).join('');
    return `<div class="card"><div class="card-head"><h3>Cuotas</h3><span class="card-aside">${rows.length} activas</span></div>
        ${rows.map(r => `<div class="fin-sub"><span>${escapeHtml(r.name)} ${r.cur}/${r.tot} · ${r.left ? 'faltan ' + r.left : 'es la última'}</span><span>${fmtMoney(r.left * r.amt)}</span></div>`).join('')}
        <div class="fin-total"><span>Falta en cuotas después de este mes</span><span>${fmtMoney(debt)}</span></div>${frees}</div>`;
}
async function chainAdvance(amount) {
    const nk = shiftKey(periodKey, 1);
    const ok = await showConfirm({ title: '¿Descontarlo del próximo cobro?', message: `Se agrega un gasto "ADELANTO ${fmtMoney(amount)}" en el período que se cobra en ${monthName(parseKey(nk).month).toLowerCase()}, para que se descuente.`, okText: 'Agregar', cancelText: 'No' });
    if (!ok) return;
    const np = ensurePeriod(nk); np.expenses.push({ id: nextId(np.expenses), name: 'ADELANTO', amount, paid: false, due: 0 });
    saveData(); renderAll(); showToast('Descuento agregado al próximo período');
}
// ---- Copiar gastos de un período a otro ----
// Las cuotas viajan con el calendario: "CELU 15 de 18" en diciembre era la 9 de 18 en junio.
// Se recalcula según la distancia en meses entre el período de origen y el de destino.
function keyIdx(k) { const { year, month } = parseKey(k); return year * 12 + month; }
function periodLabel(k) { const { year, month } = parseKey(k); return `${monthName(month)} ${year}`; }
function planCopy(from, to) {
    const delta = keyIdx(to) - keyIdx(from);
    const target = (getPeriod(to).expenses || []).map(e => (e.name || '').trim().toLowerCase());
    return (getPeriod(from).expenses || []).map(x => {
        const it = { x, name: x.name, ok: true, note: '', dup: false };
        if (/adelanto/i.test(x.name)) return { ...it, ok: false, note: 'Es un adelanto: no se copia' };
        const m = (x.name || '').match(/^(.*?)(\d+)\s+de\s+(\d+)\s*$/i);
        if (m) {
            const cur = +m[2], tot = +m[3], n = cur + delta;
            if (n < 1) return { ...it, ok: false, note: `Todavía no existía: la cuota 1 arranca en ${periodLabel(shiftKey(from, 1 - cur))}` };
            if (n > tot) return { ...it, ok: false, note: `Ya terminó: la última cuota fue en ${periodLabel(shiftKey(from, tot - cur))}` };
            it.name = `${m[1]}${n} de ${tot}`;
            it.note = `Cuota ${n} de ${tot} · ${n === tot ? 'es la última' : 'faltan ' + (tot - n)}`;
        }
        if (target.includes(it.name.trim().toLowerCase())) { it.dup = true; it.note = (it.note ? it.note + ' · ' : '') + 'Ya está en el período de destino'; }
        return it;
    });
}
let copyState = null;
function copyPeriodKeys() {
    const set = new Set(Object.keys(data.periods));
    for (let i = -36; i <= 24; i++) set.add(shiftKey(currentKey(), i));
    set.add(periodKey);
    return Array.from(set).sort();
}
function openCopyModal() {
    let from = shiftKey(periodKey, -1);
    if (!(getPeriod(from).expenses || []).length) {
        const earlier = Object.keys(data.periods).filter(k => k < periodKey && (data.periods[k].expenses || []).length).sort();
        if (earlier.length) from = earlier[earlier.length - 1];
    }
    copyState = { from, to: periodKey, plan: [] };
    const keys = copyPeriodKeys();
    const opt = (k, sel) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${periodLabel(k)}${(getPeriod(k).expenses || []).length ? ` · ${getPeriod(k).expenses.length} gastos` : ''}</option>`;
    $('copyFrom').innerHTML = keys.map(k => opt(k, from)).join('');
    $('copyTo').innerHTML = keys.map(k => opt(k, periodKey)).join('');
    refreshCopyPlan();
    $('copyModal').style.display = 'flex';
}
function closeCopyModal() { copyState = null; $('copyModal').style.display = 'none'; }
function refreshCopyPlan() {
    if (!copyState) return;
    copyState.from = $('copyFrom').value; copyState.to = $('copyTo').value;
    const box = $('copyPreview');
    if (copyState.from === copyState.to) {
        copyState.plan = []; box.innerHTML = '<div class="fin-empty">Elegí dos períodos distintos.</div>'; updateCopyBtn(); return;
    }
    const plan = copyState.plan = planCopy(copyState.from, copyState.to);
    if (!plan.length) { box.innerHTML = `<div class="fin-empty">${periodLabel(copyState.from)} no tiene gastos.</div>`; updateCopyBtn(); return; }
    box.innerHTML = plan.map((it, i) => `<label class="copy-row ${it.ok ? '' : 'off'}">
        <input type="checkbox" data-i="${i}" ${it.ok && !it.dup ? 'checked' : ''} ${it.ok ? '' : 'disabled'} />
        <span class="copy-main"><b>${escapeHtml(it.name)}</b>${it.note ? `<small>${escapeHtml(it.note)}</small>` : ''}</span>
        <span class="copy-amt">${fmtMoney(it.x.amount)}</span></label>`).join('');
    updateCopyBtn();
}
function updateCopyBtn() {
    const n = $('copyPreview').querySelectorAll('input:checked').length;
    const btn = $('copySaveBtn');
    btn.disabled = n === 0;
    btn.innerHTML = `<i class="fas fa-paste"></i> Copiar ${n} ${n === 1 ? 'gasto' : 'gastos'}`;
}
function saveCopyModal() {
    if (!copyState) return;
    const picked = Array.from($('copyPreview').querySelectorAll('input:checked')).map(c => copyState.plan[+c.dataset.i]);
    if (!picked.length) return;
    const to = copyState.to;
    snapshot();
    const p = ensurePeriod(to);
    picked.forEach(it => p.expenses.push({ id: nextId(p.expenses), name: it.name, amount: it.x.amount, paid: false, due: it.x.due || 0 }));
    periodKey = to;
    closeCopyModal(); saveData(); renderAll();
    showUndoToast(`Copiados ${picked.length} ${picked.length === 1 ? 'gasto' : 'gastos'} a ${periodLabel(to)}`);
}

// ============================================================
//  AGREGAR
// ============================================================
let addDone = false, addDoneManual = false;
function syncAddDone() {
    if (!addDoneManual) addDone = ($('addDate').value || todayStr()) <= todayStr();
    const sw = $('addDoneToggle');
    sw.classList.toggle('on', addDone);
    sw.setAttribute('aria-checked', addDone ? 'true' : 'false');
}
function updateHoursPreview() {
    const s = $('addStart').value, e = $('addEnd').value, el = $('hoursPreview');
    if (!s || !e) { el.innerHTML = ''; return; }
    if (s === e) { el.innerHTML = '<span style="color:#EF4444;">El inicio y el final no pueden ser iguales</span>'; return; }
    const h = entryHours({ start: s, end: e });
    const key = periodKeyOf($('addDate').value || todayStr());
    const rate = calc(key).rate;
    el.innerHTML = `Son <b>${fmtHours(h)} h</b>${rate ? ` · <b>${fmtMoney(h * rate)}</b>` : ''} <span style="color:var(--text-light)">(período de ${monthName(parseKey(key).month).toLowerCase()})</span>${e < s ? ' · <b>termina al día siguiente</b>' : ''}`;
}
function renderShiftChips() {
    const counts = new Map();
    data.entries.forEach(e => { const k = e.start + '|' + e.end; counts.set(k, (counts.get(k) || 0) + 1); });
    const top = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const box = $('shiftChips');
    box.style.display = top.length ? 'flex' : 'none';
    box.innerHTML = top.map(([k]) => { const [s, e] = k.split('|'); return `<button type="button" class="person-chip" data-start="${s}" data-end="${e}">${s} – ${e}</button>`; }).join('');
}
async function submitAdd() {
    const date = $('addDate').value, start = $('addStart').value, end = $('addEnd').value;
    if (!date || !start || !end) { showToast('Completá fecha y horario'); return; }
    if (start === end) { showToast('El inicio y el final no pueden ser iguales'); return; }
    if (overlapping(date, start, end)) {
        const ok = await showConfirm({ title: 'Se pisa con otra extra', message: 'Ya tenés una extra en ese horario. ¿Guardar igual?', okText: 'Guardar igual', warn: true });
        if (!ok) return;
    }
    const rep = parseInt($('addRepeat').value, 10) || 0, dates = [date];
    if (rep) { const last = periodRange(periodKeyOf(date)).endDate; let d = parseDate(date); for (;;) { d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + rep); if (d > last) break; dates.push(formatDate(d)); } }
    if (dates.length > 1) {
        const hh = entryHours({ start, end }), clash = dates.slice(1).filter(ds => overlapping(ds, start, end)).length;
        const ok = await showConfirm({ title: `Se crean ${dates.length} extras`, message: `Del ${fmtDayMonth(parseDate(dates[0]))} al ${fmtDayMonth(parseDate(dates[dates.length - 1]))}: ${fmtHours(hh)} h cada una, ${fmtHours(hh * dates.length)} h en total (${fmtMoney(hh * dates.length * rateFor(date))}). Las repetidas quedan pendientes.${clash ? ` ${clash} se pisan con otras extras.` : ''}`, okText: 'Crear todas', warn: true });
        if (!ok) return;
    }
    const cm = $('addComment').value.trim();
    dates.forEach((ds, i) => data.entries.push({ id: nextId(data.entries), date: ds, start, end, done: i === 0 && !!addDone, comment: cm }));
    saveData(); renderAll(); $('addRepeat').value = '0';
    $('addComment').value = '';
    addDoneManual = false;
    const d = parseDate(date);
    currentYear = d.getFullYear(); currentMonth = d.getMonth(); selectedDate = date;
    periodKey = periodKeyOf(date);
    showToast(dates.length > 1 ? `${dates.length} extras agregadas` : `Extra agregada · ${fmtHours(entryHours({ start, end }))} h`);
    switchTab('tabCalendar');
}

// ============================================================
//  EXPORTAR / COPIA DE SEGURIDAD
// ============================================================
function csvCell(v) {
    const s = String(v == null ? '' : v);
    return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
async function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    try {
        const file = new File([blob], filename, { type: mime });
        if (navigator.canShare && navigator.canShare({ files: [file] }) && /iPhone|iPad|Android/i.test(navigator.userAgent)) {
            await navigator.share({ files: [file], title: filename });
            return;
        }
    } catch (err) { if (err && err.name === 'AbortError') return; }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function exportCsv() {
    const c = calc(periodKey), { year, month } = parseKey(periodKey), t = exportTable(c);
    const num = n => String(n).replace('.', ',');
    const rows = [[t.title], ['DIA', 'DESDE', 'HASTA', 'CANTIDAD', '¿LAS HICE?']];
    t.rows.forEach(r => rows.push([r.dia, r.desde, r.hasta, num(r.cant), r.hecha ? 'SÍ' : 'NO']));
    rows.push(['TOTAL', '', '', num(t.totalHoras), '']);
    const csv = '﻿' + rows.map(r => r.map(csvCell).join(';')).join('\r\n');
    downloadFile(`extras-${year}-${String(month + 1).padStart(2, '0')}.csv`, csv, 'text/csv;charset=utf-8');
}
// ============================================================
//  EXPORTAR (Excel y PDF): solo la planilla de extras, igual que la planilla original (celeste = títulos, gris = datos, rosa = horas, verde = plata)
// ============================================================
const EXP_BLUE = 'A7C4E4', EXP_GRAY = 'F3F3F3', EXP_TITLE = '7EA6D9', EXP_PINK = 'F4CCCC', EXP_GREEN = 'B6D7A8';
const EXP_ROWS = 18; // filas fijas de la planilla (las que sobran quedan vacías)
function expDM(d) { return `${+d.slice(8)}/${+d.slice(5, 7)}`; }
function r2(n) { return Math.round(n * 100) / 100; }
// Lo único que llevan el Excel y el PDF: la planilla de extras (día, desde, hasta, cantidad, valor, ¿las hice?) y el total
function exportTable(c) {
    const { month } = parseKey(c.key);
    return {
        title: `A COBRAR EN ${monthName(month).toUpperCase()}`,
        rows: c.list.map(e => ({ dia: expDM(e.date), desde: e.start, hasta: e.end, cant: r2(entryHours(e)), hecha: !!e.done })),
        totalHoras: r2(c.hoursAll)
    };
}
let exljsPromise = null;
function loadExcelJs() {
    if (window.ExcelJS) return Promise.resolve(true);
    if (!exljsPromise) exljsPromise = loadScript('https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js').then(ok => { if (!ok) exljsPromise = null; return ok; });
    return exljsPromise;
}
function buildSheet(wb, c) {
    const t = exportTable(c), { year, month } = parseKey(c.key);
    const ws = wb.addWorksheet(`${monthName(month)} ${year}`.slice(0, 31), { views: [{ showGridLines: false }] });
    ws.columns = [{ width: 13 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 14 }];
    ws.pageSetup = { orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
    const thin = { style: 'thin', color: { argb: 'FF595959' } }, border = { top: thin, left: thin, bottom: thin, right: thin };
    const fill = rgb => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + rgb } });
    const money = '"$"#,##0.00';
    // cada celda: [valor, color de fondo, formato, columnas que ocupa]
    const addRow = (cells, h) => {
        const row = ws.addRow([]); row.height = h || 21;
        let col = 1;
        cells.forEach(([val, rgb, fmt, span]) => {
            const n = span || 1;
            for (let i = 0; i < n; i++) {
                const cell = row.getCell(col + i);
                cell.fill = fill(rgb); cell.border = border;
                cell.font = { bold: true, size: 12 };
                cell.alignment = { horizontal: 'center', vertical: 'middle' };
            }
            const cell = row.getCell(col);
            cell.value = val;
            if (fmt && typeof val === 'number') cell.numFmt = fmt;
            if (val === '☑' || val === '☐') cell.font = { bold: true, size: 16 };
            if (n > 1) ws.mergeCells(row.number, col, row.number, col + n - 1);
            col += n;
        });
    };
    const B = EXP_BLUE, G = EXP_GRAY;
    addRow([[t.title, EXP_TITLE, null, 5]], 25);
    addRow([['DIA', B], ['DESDE', B], ['HASTA', B], ['CANTIDAD', B], ['¿LAS HICE?', B]], 22);
    t.rows.forEach(r => addRow([[r.dia, B], [r.desde, G], [r.hasta, G], [r.cant, G], [r.hecha ? '☑' : '☐', r.hecha ? B : G]]));
    for (let i = t.rows.length; i < EXP_ROWS; i++) addRow([['', B], ['', G], ['', G], ['', G], ['☐', G]]);
    addRow([['TOTAL', B], ['', B, null, 2], [t.totalHoras, EXP_PINK], ['', B]], 22);
    return ws;
}
async function exportXlsx() {
    const c = calc(periodKey), { year, month } = parseKey(periodKey);
    if (!(await loadExcelJs())) { showToast('Sin conexión: se baja en formato simple (CSV)'); exportCsv(); return; }
    try {
        const wb = new window.ExcelJS.Workbook();
        buildSheet(wb, c);
        const buf = await wb.xlsx.writeBuffer();
        const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
        await downloadFile(`extras-${year}-${String(month + 1).padStart(2, '0')}.xlsx`, new Blob([buf], { type: mime }), mime);
        showToast('Excel listo');
    } catch (e) { console.error(e); showToast('No se pudo armar el Excel'); }
}
function backupNow() {
    const payload = { app: 'horax-mis-extras', version: 1, exportedAt: new Date().toISOString(), data };
    downloadFile(`mis-extras-copia-${todayStr()}.json`, JSON.stringify(payload, null, 2), 'application/json');
}
async function restoreFromFile(file) {
    if (!file) return;
    let parsed;
    try { parsed = JSON.parse(await file.text()); } catch (_) { showToast('Ese archivo no se puede leer'); return; }
    const raw = parsed && parsed.data ? parsed.data : parsed;
    if (!raw || !Array.isArray(raw.entries)) { showToast('Ese archivo no parece una copia de Mis extras'); return; }
    const incoming = normalizeData(raw);
    const ok = await showConfirm({
        title: '¿Cargar esta copia?',
        message: `Trae ${incoming.entries.length} extras. Reemplaza todo lo que hay ahora en este dispositivo (${data.entries.length} extras).`,
        okText: 'Cargar copia', warn: true
    });
    if (!ok) return;
    snapshot();
    data = incoming;
    saveData();
    applyTheme(data.settings.theme);
    periodKey = currentKey();
    applyProfileToHeader();
    closeSettings(true);
    renderAll();
    showUndoToast('Copia cargada');
}
async function wipeAll() {
    const ok = await showConfirm({ title: '¿Borrar todo?', message: 'Se borran todas las extras, gastos, ingresos y ajustes de este dispositivo.' + (cloud.user ? ' La copia en la nube también se borra.' : '') + ' Si te arrepentís, tenés unos segundos para deshacer.', okText: 'Borrar todo', danger: true });
    if (!ok) return;
    snapshot();
    data = emptyData();
    saveData();
    applyTheme(THEME_DEFAULT);
    periodKey = currentKey();
    applyProfileToHeader();
    closeSettings(true);
    renderAll();
    showUndoToast('Todo borrado');
}

// ============================================================
//  AJUSTES
// ============================================================
let pendingTheme = THEME_DEFAULT;
function renderThemeSwatches() {
    const box = $('themeSwatches');
    box.innerHTML = THEME_COLORS.map(c => {
        const sel = c.hex.toLowerCase() === pendingTheme.toLowerCase();
        return `<button type="button" class="theme-swatch ${sel ? 'sel' : ''}" data-hex="${c.hex}" style="background:${c.hex};" title="${c.name}" aria-label="${c.name}" aria-pressed="${sel}">${sel ? `<i class="fas fa-check" style="color:${onColorFor(c.hex)};"></i>` : ''}</button>`;
    }).join('');
}
function applyProfileToHeader() {
    const s = data.settings;
    applyTheme(s.theme);
    const name = (s.name || '').trim();
    $('headerTitle').textContent = name || 'Mis extras';
    $('headerSubtitle').textContent = name ? 'HORAX · mis extras' : 'Tocá para poner tu nombre';
    const ini = name ? name.split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() : '';
    $('profileIcon').innerHTML = ini ? escapeHtml(ini) : '<i class="fas fa-clock"></i>';
}
function openSettings() {
    const s = data.settings;
    $('setName').value = s.name || '';
    $('setRate').value = numToInput(s.rate); $('setBase').value = numToInput(s.base);
    $('setNight').value = numToInput(s.nightRate); $('setWeekend').value = numToInput(s.weekendRate);
    $('setGoal').value = numToInput(s.goal); $('setMin').value = numToInput(s.min);
    pendingTheme = s.theme || THEME_DEFAULT;
    renderThemeSwatches(); renderModeSeg(); updateSettingsAvatar(); renderCloud(); refreshPushUi();
    $('settingsError').style.display = 'none';
    $('settingsBody').scrollTop = 0;
    $('settingsModal').style.display = 'flex';
}
function closeSettings(force) {
    $('settingsModal').style.display = 'none';
    applyTheme(data.settings.theme); // deshace la vista previa si no se guardó
}
function updateSettingsAvatar() {
    const n = $('setName').value.trim();
    const ini = n ? n.split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() : '';
    $('profileAvatar').innerHTML = ini ? escapeHtml(ini) : '<i class="fas fa-clock"></i>';
}
function saveSettings() {
    const err = $('settingsError');
    const vals = {
        rate: parseNum($('setRate').value), base: parseNum($('setBase').value),
        nightRate: parseNum($('setNight').value), weekendRate: parseNum($('setWeekend').value),
        goal: parseNum($('setGoal').value), min: parseNum($('setMin').value)
    };
    if (Object.values(vals).some(v => Number.isNaN(v) || (v != null && v < 0))) {
        err.textContent = 'Revisá los números: tienen que ser valores como 333 o 35,99.';
        err.style.display = 'block'; return;
    }
    const s = data.settings;
    const next = {
        rate: vals.rate || 0, base: vals.base || 0, nightRate: vals.nightRate || 0, weekendRate: vals.weekendRate || 0,
        goal: vals.goal == null ? DEFAULT_SETTINGS.goal : vals.goal, min: vals.min == null ? DEFAULT_SETTINGS.min : vals.min
    };
    // los períodos anteriores al actual que ya marcaste como cobrados conservan los valores que tenían antes del cambio
    const changed = FROZEN_FIELDS.filter(f => (s[f] || 0) > 0 && (s[f] || 0) !== next[f]); // solo si ya había un valor cargado
    if (changed.length) {
        const cur = currentKey();
        const keys = new Set(Object.keys(data.periods));
        data.entries.forEach(e => keys.add(periodKeyOf(e.date)));
        keys.forEach(k => {
            if (k >= cur) return;
            const p = ensurePeriod(k);
            if (!p.salaryReceived) return; // sin "cobré" no se traba: toma el valor nuevo
            changed.forEach(f => { if (p[f] == null) p[f] = s[f] || 0; });
        });
    }
    ['goal', 'min'].forEach(f => {
        if (s[f] !== next[f]) {
            const cur = currentKey();
            const keys = new Set(Object.keys(data.periods));
            data.entries.forEach(e => keys.add(periodKeyOf(e.date)));
            keys.forEach(k => { if (k < cur) { const p = ensurePeriod(k); if (p[f] == null) p[f] = s[f]; } });
        }
    });
    Object.assign(s, next);
    s.name = $('setName').value.trim();
    s.theme = pendingTheme;
    saveData();
    applyProfileToHeader();
    $('settingsModal').style.display = 'none';
    renderAll();
    showToast('Ajustes guardados');
}

// ============================================================
//  DESHACER (guarda una foto de todo antes de una acción grande)
// ============================================================
let undoSnap = null;
function snapshot() { try { undoSnap = JSON.stringify(data); } catch (_) { undoSnap = null; } }
function showUndoToast(msg, ms = 6000) {
    const el = $('toast'); if (!el) return;
    el.innerHTML = `<span>${escapeHtml(msg)}</span><button type="button" class="toast-undo" id="toastUndo">Deshacer</button>`;
    el.classList.add('show', 'has-action');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => { el.classList.remove('show', 'has-action'); undoSnap = null; }, ms);
}
function undoLast() {
    if (!undoSnap) return;
    data = normalizeData(JSON.parse(undoSnap)); undoSnap = null;
    saveData(); applyTheme(data.settings.theme); applyProfileToHeader(); renderAll();
    showToast('Deshecho');
}

// ============================================================
//  PDF DEL PERÍODO (se arma en el celu y se comparte con el menú del sistema)
// ============================================================
let h2pPromise = null;
function loadScript(src) {
    return new Promise(res => {
        const s = document.createElement('script'); s.src = src; s.async = true;
        s.onload = () => res(true); s.onerror = () => { s.remove(); res(false); };
        document.head.appendChild(s);
    });
}
async function loadHtml2pdf() {
    if (window.html2pdf) return true;
    if (!h2pPromise) h2pPromise = loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js').then(ok => { if (!ok) h2pPromise = null; return ok; });
    return h2pPromise;
}
function pdfHtml(c) {
    const t = exportTable(c), E = escapeHtml;
    const bd = 'border:1px solid #595959;';
    const td = (inner, bg, extra) => `<td style="${bd}background:#${bg};text-align:center;vertical-align:middle;height:29px;padding:0 4px;font-weight:700;font-size:14px;${extra || ''}">${inner}</td>`;
    const box = on => on
        ? `<div style="width:18px;height:18px;margin:0 auto;border-radius:3px;background:#3F6FB5;position:relative;"><div style="position:absolute;left:6px;top:2px;width:5px;height:10px;border:solid #fff;border-width:0 2px 2px 0;transform:rotate(45deg);"></div></div>`
        : `<div style="width:18px;height:18px;margin:0 auto;border-radius:3px;border:2px solid #777;background:#fff;box-sizing:border-box;"></div>`;
    const head = ['DIA', 'DESDE', 'HASTA', 'CANTIDAD', '¿LAS HICE?'].map(h => td(h, EXP_BLUE, 'height:30px;')).join('');
    const rows = t.rows.map(r => `<tr style="page-break-inside:avoid;">${td(r.dia, EXP_BLUE)}${td(E(r.desde), EXP_GRAY)}${td(E(r.hasta), EXP_GRAY)}${td(fmtHours(r.cant), EXP_GRAY)}${td(box(r.hecha), r.hecha ? EXP_BLUE : EXP_GRAY)}</tr>`).join('');
    let blanks = '';
    for (let i = t.rows.length; i < EXP_ROWS; i++) blanks += `<tr style="page-break-inside:avoid;">${td('', EXP_BLUE)}${td('', EXP_GRAY)}${td('', EXP_GRAY)}${td('', EXP_GRAY)}${td(box(false), EXP_GRAY)}</tr>`;
    const total = `<tr style="page-break-inside:avoid;">${td('TOTAL', EXP_BLUE)}<td colspan="2" style="${bd}background:#${EXP_BLUE};"></td>${td(fmtHours(t.totalHoras), EXP_PINK)}<td style="${bd}background:#${EXP_BLUE};"></td></tr>`;
    return `<div style="font-family:Arial,Helvetica,sans-serif;color:#000;background:#fff;">
        <table style="width:100%;border-collapse:collapse;table-layout:fixed;">
            <colgroup><col style="width:18%"><col style="width:20%"><col style="width:20%"><col style="width:22%"><col style="width:20%"></colgroup>
            <tr><td colspan="5" style="${bd}background:#${EXP_TITLE};text-align:center;vertical-align:middle;height:34px;font-weight:700;font-size:20px;">${E(t.title)}</td></tr>
            <tr>${head}</tr>${rows}${blanks}${total}
        </table></div>`;
}
async function exportPdf() {
    const c = calc(periodKey), { year, month } = parseKey(periodKey);
    showToast('Armando el PDF…', 6000);
    if (!(await loadHtml2pdf())) { showToast('No se pudo cargar el generador de PDF. Revisá la conexión.', 3500); return; }
    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:fixed;left:0;top:0;width:700px;background:#fff;z-index:-1;';
    wrap.innerHTML = pdfHtml(c); document.body.appendChild(wrap);
    try {
        const blob = await window.html2pdf().set({
            margin: 10, image: { type: 'jpeg', quality: 0.95 }, html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }, pagebreak: { mode: ['css', 'legacy'] }
        }).from(wrap.firstElementChild).outputPdf('blob');
        await downloadFile(`extras-${year}-${String(month + 1).padStart(2, '0')}.pdf`, blob, 'application/pdf');
        showToast('PDF listo');
    } catch (e) { console.error(e); showToast('No se pudo armar el PDF'); }
    finally { wrap.remove(); }
}

// ============================================================
//  CARGAR RECIBOS ANTERIORES (PDF o foto)
//  Lee el "Total neto" de cada recibo de sueldo y lo guarda como "lo que cobré realmente" del mes en que se cobra.
//  Un recibo de "Octubre 2026" se cobra en noviembre → período 2026-11. Los meses que ya tienen un cobro cargado no se tocan.
//  Las licencias (salario vacacional) no se cargan: no cuentan para el aguinaldo.
// ============================================================
const REC_MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const REC_MES_RE = /(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)\s*,?\s*[-–]?\s*(20\d\d)/gi;
function recMesIdx(name) { const n = name.toLowerCase(); return n === 'setiembre' ? 8 : REC_MESES.indexOf(n); }
function recNum(str) { // '34.609,40' o '34,609.40' → 34609.4
    const s = String(str).replace(/[^\d.,]/g, '');
    const m = s.match(/^(.*?)[.,](\d{2})$/);
    return m ? Number(m[1].replace(/[.,]/g, '') + '.' + m[2]) : Number(s.replace(/[.,]/g, ''));
}
function recKey(mi, y) { return shiftKey(`${y}-${String(mi + 1).padStart(2, '0')}`, 1); }
function recTipo(t) {
    const x = String(t || '').toLowerCase();
    if (!x) return 'mensualidad';
    if (/licen|vacac/.test(x)) return 'licencia';
    if (/aguin/.test(x)) return 'aguinaldo';
    if (/mensual/.test(x)) return 'mensualidad';
    return 'otro';
}
function parseReceiptText(raw) {
    const t = String(raw || '').replace(/ /g, ' ');
    const out = [];
    const isReceipt = /total\s+neto/i.test(t) || (/haberes/i.test(t) && /descuentos/i.test(t));
    const amountOk = n => Number.isFinite(n) && n >= 1000 && n <= 2000000;
    if (isReceipt) {
        REC_MES_RE.lastIndex = 0;
        const mm = REC_MES_RE.exec(t);
        let key = null, mi = null, y = null;
        if (mm) { mi = recMesIdx(mm[1]); y = +mm[2]; key = recKey(mi, y); }
        else { const pd = t.match(/Fecha\s+de\s+Pago\s*:?\s*(\d{1,2})\/(\d{1,2})\/(20\d\d)/i); if (pd) { key = `${pd[3]}-${pd[2].padStart(2, '0')}`; const k0 = shiftKey(key, -1), q = parseKey(k0); mi = q.month; y = q.year; } }
        const tp = t.match(/Liquidaci[oó]n\s*:\s*([A-Za-zÁÉÍÓÚáéíóúñ]+)/i);
        let amount = NaN;
        const tn = t.match(/Total\s+neto\s*:?\s*\$?\s*(\d[\d.,]*\d)/i);
        if (tn) amount = recNum(tn[1]);
        if (!amountOk(amount)) {
            const h = t.match(/Total\s+de\s+Haberes\s*:?\s*\$?\s*(\d[\d.,]*\d)/i), d = t.match(/Total\s+de\s+Descuentos\s*:?\s*\$?\s*(\d[\d.,]*\d)/i);
            if (h && d) amount = Math.round((recNum(h[1]) - recNum(d[1])) * 100) / 100;
        }
        if (!key) out.push({ bad: true, reason: 'No encontré de qué mes es el recibo' });
        else if (!amountOk(amount)) out.push({ bad: true, mi, y, key, reason: 'No pude leer el monto' });
        else out.push({ mi, y, key, tipo: recTipo(tp && tp[1]), amount });
        return out;
    }
    // Lista de recibos (captura de la app de la empresa): "Octubre, 2026 · MENSUALIDAD · LÍQUIDO $ 34.609,40"
    const heads = []; let m;
    REC_MES_RE.lastIndex = 0;
    while ((m = REC_MES_RE.exec(t))) heads.push({ at: m.index, mi: recMesIdx(m[1]), y: +m[2] });
    heads.forEach((h, k) => {
        const seg = t.slice(h.at, k + 1 < heads.length ? heads[k + 1].at : t.length);
        const am = seg.match(/L[IÍl1]QU[IÍl1]DO[^\d\n]{0,8}(\d[\d.,]*\d)/i);
        const tp = seg.match(/mensualidad|licencia|aguinaldo|vacacional/i);
        const key = recKey(h.mi, h.y), amount = am ? recNum(am[1]) : NaN;
        if (!amountOk(amount)) out.push({ bad: true, mi: h.mi, y: h.y, key, reason: 'No pude leer el monto' });
        else out.push({ mi: h.mi, y: h.y, key, tipo: recTipo(tp && tp[0]), amount });
    });
    return out;
}
// Junta lo leído de todos los archivos y decide qué hacer con cada mes
function resolveReceipts(found) {
    const rows = [], byKey = new Map();
    for (const r of found) {
        if (r.bad) { rows.push({ ...r, st: 'bad' }); continue; }
        if (r.tipo !== 'mensualidad') { rows.push({ ...r, st: 'skip', reason: r.tipo === 'licencia' ? 'Licencia: no cuenta para el aguinaldo' : 'Solo se cargan las mensualidades' }); continue; }
        const prev = byKey.get(r.key);
        if (!prev || (!prev.fromPdf && r.fromPdf)) { if (prev) rows.push({ ...prev, st: 'skip', reason: 'Repetido' }); byKey.set(r.key, r); }
        else rows.push({ ...r, st: 'skip', reason: 'Repetido' });
    }
    for (const r of byKey.values()) {
        const have = getPeriod(r.key).cobroReal;
        rows.push(have > 0 ? { ...r, st: 'exists', have } : { ...r, st: 'new' });
    }
    const order = { new: 0, exists: 1, skip: 2, bad: 3 };
    return rows.sort((a, b) => order[a.st] - order[b.st] || String(b.key || '').localeCompare(String(a.key || '')));
}
let pdfjsPromise = null, ocrPromise = null, ocrWorker = null;
function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(true);
    if (!pdfjsPromise) pdfjsPromise = loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js').then(ok => {
        if (ok && window.pdfjsLib) { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; return true; }
        pdfjsPromise = null; return false;
    });
    return pdfjsPromise;
}
function loadTesseract() {
    if (window.Tesseract) return Promise.resolve(true);
    if (!ocrPromise) ocrPromise = loadScript('https://cdnjs.cloudflare.com/ajax/libs/tesseract.js/5.1.1/tesseract.min.js').then(ok => { if (!ok) ocrPromise = null; return ok; });
    return ocrPromise;
}
async function ocrCanvas(canvas) {
    if (!(await loadTesseract())) throw new Error('offline');
    if (!ocrWorker) ocrWorker = await window.Tesseract.createWorker('spa');
    const r = await ocrWorker.recognize(canvas);
    return r.data.text || '';
}
async function imageToCanvas(file, maxSide = 2400) {
    const url = URL.createObjectURL(file);
    try {
        const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
        const k = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        return c;
    } finally { URL.revokeObjectURL(url); }
}
// Arma el texto del PDF renglón por renglón (ordenado por posición), así "Total neto:" queda junto a su monto
function pdfItemsToText(items) {
    const rows = [];
    items.forEach(i => {
        if (!i.str || !i.str.trim()) return;
        const x = i.transform[4], y = i.transform[5];
        let r = rows.find(q => Math.abs(q.y - y) < 3);
        if (!r) rows.push(r = { y, it: [] });
        r.it.push({ x, s: i.str.trim() });
    });
    rows.sort((a, b) => b.y - a.y);
    return rows.map(r => r.it.sort((a, b) => a.x - b.x).map(o => o.s).join('   ')).join('\n');
}
async function pdfPagesText(file) {
    if (!(await loadPdfJs())) throw new Error('offline');
    const pdf = await window.pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
    const texts = [];
    for (let n = 1; n <= Math.min(pdf.numPages, 12); n++) {
        const page = await pdf.getPage(n);
        let text = pdfItemsToText((await page.getTextContent()).items);
        if (text.replace(/\s/g, '').length < 40) { // PDF escaneado: sin texto, se lee como foto
            const vp = page.getViewport({ scale: 2 });
            const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
            await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
            text = await ocrCanvas(c);
        }
        texts.push(text);
    }
    return texts;
}
let receiptBusy = false;
async function importReceipts(files) {
    if (!files.length || receiptBusy) return;
    receiptBusy = true;
    const found = [];
    try {
        for (let i = 0; i < files.length; i++) {
            const f = files[i], isPdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
            showToast(`Leyendo recibo ${i + 1} de ${files.length}… (la primera vez puede tardar)`, 120000);
            let texts;
            try { texts = isPdf ? await pdfPagesText(f) : [await ocrCanvas(await imageToCanvas(f))]; }
            catch (e) {
                if (e && e.message === 'offline') { showToast('Sin conexión: hace falta internet para leer los recibos', 3500); return; }
                console.error(e); found.push({ bad: true, reason: `No se pudo leer ${f.name}` }); continue;
            }
            let any = false;
            texts.forEach(tx => parseReceiptText(tx).forEach(r => { any = true; found.push({ ...r, fromPdf: isPdf }); }));
            if (!any) found.push({ bad: true, reason: `No encontré ningún recibo en ${f.name}` });
        }
    } finally {
        receiptBusy = false;
        if (ocrWorker) { try { ocrWorker.terminate(); } catch (_) {} ocrWorker = null; }
    }
    showToast('Listo, revisalos', 1200);
    openReceiptModal(resolveReceipts(found));
}
function openReceiptModal(rows) {
    const nNew = rows.filter(r => r.st === 'new').length;
    $('receiptHint').textContent = nNew ? 'Revisá los montos. Lo que ya tenés cargado no se cambia.' : 'No hay nada nuevo para cargar.';
    $('receiptList').innerHTML = rows.map(r => {
        const when = r.key ? `${monthName(parseKey(r.key).month)} ${parseKey(r.key).year}` : '';
        const title = r.mi != null ? `Recibo de ${monthName(r.mi)} ${r.y}` : 'Recibo';
        if (r.st === 'new') return `<div class="copy-row rc-row" data-key="${r.key}"><input type="checkbox" class="rc-chk" checked /><span class="copy-main">${escapeHtml(title)}<small>Se carga en ${escapeHtml(when)}</small></span><input type="text" inputmode="decimal" class="rc-amt" value="${numToInput(r.amount)}" style="width:112px;height:auto;padding:8px 10px;border:1.5px solid var(--border);border-radius:10px;background:var(--bg);color:var(--text);font:600 14px inherit;font-family:inherit;text-align:right;margin:0;" /></div>`;
        const why = r.st === 'exists' ? `Ya tenés ${fmtMoney(r.have)} cargado en ${when}. Se deja como está.` : r.reason;
        return `<div class="copy-row off"><span class="copy-main">${escapeHtml(title)}<small>${escapeHtml(why)}</small></span>${r.amount ? `<span class="copy-amt">${fmtMoney(r.amount)}</span>` : ''}</div>`;
    }).join('') || '<div class="fin-empty">No encontré nada.</div>';
    $('receiptSaveBtn').disabled = !nNew; $('receiptSaveBtn').style.opacity = nNew ? '' : '.5';
    $('receiptModal').style.display = 'flex';
}
function closeReceiptModal() { $('receiptModal').style.display = 'none'; }
function saveReceipts() {
    snapshot();
    let n = 0, bad = false;
    document.querySelectorAll('#receiptList .rc-row').forEach(el => {
        if (!el.querySelector('.rc-chk').checked) return;
        const amt = parseNum(el.querySelector('.rc-amt').value);
        if (!(amt > 0)) { bad = true; return; }
        const p = ensurePeriod(el.dataset.key);
        if (p.cobroReal > 0) return; // por las dudas: nunca se pisa un mes ya cargado
        p.cobroReal = amt; n++;
    });
    if (bad) { showToast('Revisá los montos'); return; }
    if (!n) { showToast('No se cargó ninguno'); return; }
    saveData(); renderAll(); closeReceiptModal();
    showUndoToast(n === 1 ? 'Recibo cargado' : `${n} recibos cargados`);
}

// ============================================================
//  COPIA EN LA NUBE (opcional): Google + Firestore. Un documento por persona: extras/{uid}
//  Sin configurar (firebase-config.js vacío) la app funciona igual, solo en este dispositivo.
// ============================================================
const FB_VER = '10.13.2';
const cloud = { ready: false, user: null, db: null, auth: null, status: 'ok', timer: null, busy: false, lastJson: null, backupAt: 0, backupN: 0 };
const lsNum = k => Number(localStorage.getItem(k)) || 0;
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
function cloudConfigured() { const c = window.MIS_EXTRAS_FIREBASE; return !!(c && c.apiKey && c.projectId && c.appId); }
function hasLocalData() { const s = data.settings; return data.entries.length > 0 || Object.keys(data.periods).length > 0 || data.people.length > 0 || Object.keys(DEFAULT_SETTINGS).some(k => s[k] !== DEFAULT_SETTINGS[k]); }
function cloudOn() { return !!(cloud.user && cloud.db && cloud.user.uid === activeUid); } // nube lista Y mostrando los datos de esa misma cuenta
// Carga en pantalla los datos de otra cuenta (o los sueltos, si uid es ''). Lo de cada cuenta queda guardado aparte.
function loadNamespace(uid) {
    activeUid = uid || '';
    try { if (activeUid) localStorage.setItem(ACTIVE_UID_KEY, activeUid); else localStorage.removeItem(ACTIVE_UID_KEY); } catch (_) {}
    clearTimeout(cloud.timer);
    cloud.lastJson = null; cloud.backupAt = 0; cloud.backupN = 0; undoSnap = null;
    data = loadData();
    applyTheme(data.settings.theme); periodKey = currentKey(); applyProfileToHeader();
    $('settingsModal').style.display = 'none'; // el formulario de Ajustes tenía valores de la cuenta anterior
    renderAll();
}
// Al entrar con una cuenta: si es la primera vez en este celu y hay datos sueltos (de antes de que existieran las cuentas), pregunta si son de esa persona.
async function adoptAccount(uid) {
    if (uid === activeUid) return;
    if (uid && localStorage.getItem(nsKey(STORAGE_KEY, uid)) === null && activeUid === '') {
        let raw = null, n = 0;
        try { raw = localStorage.getItem(STORAGE_KEY); if (raw) { const d = normalizeData(JSON.parse(raw)); n = d.entries.length; if (!n && !Object.keys(d.periods).length) raw = null; } } catch (_) { raw = null; }
        if (raw) {
            const mine = await showConfirm({ title: 'Datos guardados en este celu', message: `Hay ${n} extras guardadas acá, de antes de usar cuentas.\n¿Son tuyas? Si no lo son, empezás de cero y no se tocan.`, okText: 'Sí, son mías', cancelText: 'No, empezar de cero' });
            if (mine) {
                localStorage.setItem(nsKey(STORAGE_KEY, uid), raw);
                for (const b of ['hxyo_cloud_ts', 'hxyo_cloud_synced']) { const v = localStorage.getItem(b); if (v !== null) localStorage.setItem(nsKey(b, uid), v); localStorage.removeItem(b); }
                localStorage.removeItem(STORAGE_KEY);
            }
        }
    }
    loadNamespace(uid);
}
function cloudRef() { return cloud.db.collection('extras').doc(cloud.user.uid); }
function cloudStatus(s) { cloud.status = s; renderCloud(); }
function renderCloud() {
    const t = $('cloudTitle'); if (!t) return;
    const rb = $('cloudRestoreBtn'); if (rb) rb.style.display = cloud.user ? '' : 'none';
    const sub = $('cloudSub'), hint = $('cloudHint');
    if (!cloudConfigured()) { t.textContent = 'Copia en la nube'; sub.textContent = 'Falta configurar Firebase (archivo firebase-config.js).'; hint.textContent = ''; return; }
    if (!cloud.user) { t.textContent = 'Entrar con Google'; sub.textContent = cloud.ready ? 'Guarda tus datos y los pasa de un celu a otro.' : 'Cargando… (necesita internet)'; hint.textContent = 'Sin entrar, todo sigue funcionando solo en este dispositivo.'; return; }
    const st = { ok: 'al día', syncing: 'sincronizando…', offline: 'sin conexión, se sube cuando vuelva', error: 'no se pudo sincronizar' }[cloud.status] || '';
    t.textContent = 'Nube activada'; sub.textContent = `${cloud.user.email} · ${st}`;
    hint.textContent = 'Se guarda sola cada vez que cambiás algo. Tocá para cerrar sesión.';
}
async function cloudInit() {
    renderCloud();
    if (!cloudConfigured()) return;
    try {
        for (const f of ['app', 'auth', 'firestore', 'messaging']) if (!(await loadScript(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-${f}-compat.js`))) throw new Error('sin internet');
        firebase.initializeApp(window.MIS_EXTRAS_FIREBASE);
        cloud.auth = firebase.auth(); cloud.db = firebase.firestore(); cloud.ready = true;
        cloud.auth.onAuthStateChanged(async u => {
            if (!u) { cloud.user = null; renderCloud(); refreshPushUi(); return; } // sin sesión: se sigue viendo lo de este celu, sin sincronizar
            cloud.user = null; await adoptAccount(u.uid); cloud.user = u;
            renderCloud(); refreshPushUi();
            const checked = cloudCheck(); syncPushToken();
            if (isWelcomeOpen()) welcomeAfterLogin(checked); else maybeShowPushPrompt();
        });
    } catch (e) { console.warn('Nube no disponible', e); }
    renderCloud();
}
// Abre el selector de cuentas de Google (siempre pregunta cuál, así sirve también si comparten el celu)
async function googleSignIn() {
    if (!cloudConfigured()) { showToast('Primero hay que configurar Firebase', 3000); return; }
    if (!cloud.ready) { showToast('Todavía cargando, probá en un momento'); return; }
    const p = new firebase.auth.GoogleAuthProvider();
    p.setCustomParameters({ prompt: 'select_account' });
    try { await cloud.auth.signInWithPopup(p); }
    catch (e) {
        if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') { try { await cloud.auth.signInWithRedirect(p); } catch (_) {} }
        else if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') showToast('No se pudo entrar: ' + (e.code || 'error'), 3500);
    }
}
async function cloudButton() {
    if (!cloudConfigured()) { showToast('Primero hay que configurar Firebase', 3000); return; }
    if (!cloud.ready) { showToast('Todavía cargando, probá en un momento'); return; }
    if (!cloud.user) { await googleSignIn(); return; }
    const ok = await showConfirm({ title: '¿Cerrar sesión?', message: 'Tus datos quedan guardados en la nube. Cuando vuelvas a entrar con tu cuenta los ves de nuevo.', okText: 'Cerrar sesión', cancelText: 'Volver', warn: true });
    if (ok) { await cloud.auth.signOut(); cloud.user = null; loadNamespace(''); renderCloud(); refreshPushUi(); }
}
// Respaldo automático en la nube: guarda la versión anterior (como mucho cada 6 horas)
// y no la reemplaza si la versión nueva quedó con menos de la mitad de extras (por ejemplo, si borraste todo).
const BACKUP_EVERY = 6 * 3600 * 1000;
function entriesIn(json) { try { return (JSON.parse(json).entries || []).length; } catch (_) { return 0; } }
async function cloudPushNow(prevJson) {
    let ts = lsNum(tsKey()); if (!ts) { ts = Date.now(); localStorage.setItem(tsKey(), String(ts)); }
    cloudStatus('syncing');
    const nowJson = JSON.stringify(data);
    const doc = { json: nowJson, ts, updatedAt: firebase.firestore.FieldValue.serverTimestamp() };
    if (prevJson) doc.prev = prevJson; // si pisás lo que había en la nube, queda la versión anterior guardada
    const old = prevJson || cloud.lastJson;
    if (old && old !== nowJson) {
        const n = entriesIn(old), now = Date.now();
        const toca = !cloud.backupAt || now - cloud.backupAt > BACKUP_EVERY;
        if (n > 0 && toca && n >= cloud.backupN * 0.5) { doc.backup = old; doc.backupAt = now; doc.backupN = n; }
    }
    await withTimeout(cloudRef().set(doc, { merge: true }), 10000);
    if (doc.backup) { cloud.backupAt = doc.backupAt; cloud.backupN = doc.backupN; }
    cloud.lastJson = nowJson;
    localStorage.setItem(syncedKey(), String(ts));
    cloudStatus('ok');
}
function cloudQueuePush() {
    if (!cloudOn()) return;
    clearTimeout(cloud.timer);
    cloud.timer = setTimeout(async () => {
        if (cloud.busy) { cloudQueuePush(); return; }
        cloud.busy = true;
        try { await cloudPushNow(); } catch (e) { cloudStatus(navigator.onLine ? 'error' : 'offline'); }
        finally { cloud.busy = false; }
    }, 1500);
}
function cloudApply(c) {
    data = normalizeData(JSON.parse(c.json));
    localStorage.setItem(dataKey(), JSON.stringify(data));
    localStorage.setItem(tsKey(), String(c.ts)); localStorage.setItem(syncedKey(), String(c.ts));
    applyTheme(data.settings.theme); periodKey = currentKey(); applyProfileToHeader(); renderAll();
}
async function cloudRestoreBackup() {
    if (!cloud.user || !cloud.db) { showToast('Primero entrá con Google'); return; }
    let c;
    try { c = (await withTimeout(cloudRef().get({ source: 'server' }), 10000)).data(); }
    catch (_) { showToast('No se pudo leer la nube. Probá de nuevo.', 3000); return; }
    const json = c && (c.backup || c.prev);
    if (!json) { showToast('Todavía no hay una versión anterior guardada', 3000); return; }
    let old;
    try { old = normalizeData(JSON.parse(json)); } catch (_) { showToast('La versión guardada no se puede leer'); return; }
    let when = 'una versión anterior';
    if (c.backup && c.backupAt) { try { when = new Date(c.backupAt).toLocaleString('es-UY', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (_) {} }
    const ok = await showConfirm({ title: '¿Recuperar la versión anterior?', message: `Guardada: ${when}. Trae ${old.entries.length} extras y ahora tenés ${data.entries.length}. Reemplaza lo que hay ahora, pero podés deshacerlo.`, okText: 'Recuperar', warn: true });
    if (!ok) return;
    snapshot();
    data = old;
    saveData();
    applyTheme(data.settings.theme);
    periodKey = currentKey();
    applyProfileToHeader();
    closeSettings(true);
    renderAll();
    showUndoToast('Versión anterior recuperada');
}
async function cloudCheck() {
    if (!cloudOn() || cloud.busy) return;
    cloud.busy = true; cloudStatus('syncing');
    cloud.lastJson = null; cloud.backupAt = 0; cloud.backupN = 0;
    try {
        const snap = await withTimeout(cloudRef().get({ source: 'server' }), 10000);
        const ts = lsNum(tsKey()), sy = lsNum(syncedKey());
        const dirty = ts > sy || (sy === 0 && hasLocalData());
        if (!snap.exists) { if (hasLocalData()) await cloudPushNow(); else cloudStatus('ok'); return; }
        const c = snap.data();
        cloud.lastJson = c.json || null; cloud.backupAt = c.backupAt || 0; cloud.backupN = c.backupN || 0;
        if (c.ts === sy) { if (dirty) await cloudPushNow(); else cloudStatus('ok'); return; } // la nube no cambió
        if (!dirty) { cloudApply(c); cloudStatus('ok'); showToast('Datos al día desde la nube'); return; } // solo cambió la nube
        const useCloud = await showConfirm({ title: 'Hay datos distintos en la nube', message: 'Este celu y la nube tienen cambios distintos. ¿Cuáles dejo? Los otros se reemplazan (la versión anterior de la nube queda guardada).', okText: 'Usar los de la nube', cancelText: 'Usar los de este celu', warn: true });
        if (useCloud) { snapshot(); cloudApply(c); showUndoToast('Datos cargados desde la nube'); }
        else await cloudPushNow(c.json);
        cloudStatus('ok');
    } catch (e) { cloudStatus(navigator.onLine ? 'error' : 'offline'); }
    finally { cloud.busy = false; }
}

// ============================================================
//  AVISOS (notificaciones push) — Firebase Cloud Messaging
//  La Cloud Function (carpeta /functions) avisa: (1) la noche anterior si hay extras al otro día
//  y (2) 2 horas antes de cada extra, el mismo día. El token de cada dispositivo se guarda
//  en avisos/{uid}.fcmTokens (aparte de extras/{uid}, para que la copia en la nube no lo pise).
// ============================================================
const PUSH_TOKEN_KEY = 'hxyo_push_token_';
function pushSupported() {
    return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window &&
        !!(window.firebase && firebase.messaging && firebase.messaging.isSupported && firebase.messaging.isSupported());
}
function pushConfigured() { const v = window.MIS_EXTRAS_VAPID; return !!v && !String(v).startsWith('PEGAR'); }
function getSavedPushToken() { try { return cloud.user ? localStorage.getItem(PUSH_TOKEN_KEY + cloud.user.uid) : null; } catch (_) { return null; } }
function pushOn() { return !!(cloud.user && pushSupported() && pushConfigured() && Notification.permission === 'granted' && getSavedPushToken()); }
function avisosRef() { return cloud.db.collection('avisos').doc(cloud.user.uid); }
async function fetchPushToken() {
    const reg = await navigator.serviceWorker.ready;
    return firebase.messaging().getToken({ vapidKey: window.MIS_EXTRAS_VAPID, serviceWorkerRegistration: reg });
}
async function savePushToken(token) {
    await avisosRef().set({ fcmTokens: firebase.firestore.FieldValue.arrayUnion(token) }, { merge: true });
    try { localStorage.setItem(PUSH_TOKEN_KEY + cloud.user.uid, token); } catch (_) {}
}
async function enablePush() {
    if (!cloudConfigured()) { showToast('Primero hay que configurar Firebase', 3000); return; }
    if (!cloud.user) { showToast('Primero entrá con Google en “Copia en la nube”', 3500); return; }
    if (!pushSupported()) { showToast('Este navegador no soporta avisos. En iPhone, primero agregá la app a la pantalla de inicio.', 5000); return; }
    if (!pushConfigured()) { showToast('Falta pegar la clave VAPID en firebase-config.js', 4000); return; }
    try {
        const perm = await Notification.requestPermission();
        if (perm !== 'granted') { showToast('No diste permiso para los avisos. Podés activarlo desde los ajustes del navegador.', 4500); refreshPushUi(); return; }
        const token = await fetchPushToken();
        if (!token) throw new Error('sin token');
        await savePushToken(token);
        showToast('Avisos activados en este dispositivo');
    } catch (err) { console.error('Error activando avisos', err); showToast('No se pudieron activar los avisos'); }
    refreshPushUi();
}
async function disablePush() {
    if (!cloud.user) return;
    const token = getSavedPushToken();
    try {
        if (token) await avisosRef().set({ fcmTokens: firebase.firestore.FieldValue.arrayRemove(token) }, { merge: true });
        try { await firebase.messaging().deleteToken(); } catch (_) {}
        try { localStorage.removeItem(PUSH_TOKEN_KEY + cloud.user.uid); } catch (_) {}
        showToast('Avisos desactivados en este dispositivo');
    } catch (err) { console.error('Error desactivando avisos', err); showToast('No se pudieron desactivar los avisos'); }
    refreshPushUi();
}
// Los tokens pueden cambiar con el tiempo: si ya estaban activados, se vuelven a guardar solos.
async function syncPushToken() {
    try {
        if (!cloud.user || !pushSupported() || !pushConfigured()) return;
        if (Notification.permission !== 'granted' || !getSavedPushToken()) return;
        const token = await fetchPushToken();
        if (token) await savePushToken(token);
    } catch (err) { console.warn('No se pudo actualizar el token de avisos', err); }
    refreshPushUi();
}
function refreshPushUi() {
    const btn = $('pushToggleBtn'), hint = $('pushHint');
    if (!btn || !hint) return;
    const on = pushOn();
    btn.classList.toggle('on', on);
    btn.classList.toggle('is-unavailable', !cloudConfigured() || !cloud.user || !pushSupported() || (window.Notification && Notification.permission === 'denied'));
    btn.setAttribute('aria-checked', on ? 'true' : 'false');
    if (!cloudConfigured()) hint.textContent = 'Falta configurar Firebase.';
    else if (!cloud.user) hint.textContent = 'Primero entrá con Google (Copia en la nube).';
    else if (!pushSupported()) hint.textContent = 'Este navegador no permite avisos. En iPhone, primero instalá la app en la pantalla de inicio.';
    else if (!pushConfigured()) hint.textContent = 'Falta pegar la clave VAPID en firebase-config.js.';
    else if (Notification.permission === 'denied') hint.textContent = 'Están bloqueados. Activalos desde los ajustes del navegador.';
    else hint.textContent = 'Te aviso la noche anterior y 2 horas antes de cada extra.';
}

// ============================================================
//  INSTALAR LA APP (tutorial paso a paso, un paso por pantalla)
// ============================================================
const APP_NAME = 'Mis extras';
let installOS = 'ios', installIOSVer = '26', installIdx = 0;
let deferredInstall = null;
function isStandalone() {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true ||
        (document.referrer && document.referrer.startsWith('android-app://'));
}
function detectPlatform() {
    const ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
    if (/Android/i.test(ua)) return 'android';
    return 'desktop';
}
// Íconos dibujados (no dependen de Font Awesome)
const IC = {
    share: '<path d="M12 14V3m0 0L8 7m4-4 4 4M8 10H7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1"/>',
    dots: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    dotsV: '<circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/>',
    plus: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>',
    down: '<path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/>',
    book: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/>',
    tabs: '<rect x="4" y="7" width="13" height="13" rx="2"/><path d="M8 4h11a1 1 0 0 1 1 1v11"/>',
    back: '<path d="m15 5-7 7 7 7"/>', fwd: '<path d="m9 5 7 7-7 7"/>'
};
const ic = n => `<svg class="sc-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC[n]}</svg>`;
// Piezas para dibujar las pantallas del celu
const scBrand = name => `<div class="sc-brand">${name}</div>`;
const scBar = icon => `<div class="sc-bar"><span class="sc-url">🔒 ${escapeHtml(location.hostname || 'tu-app')}</span><span class="hl-wrap"><span class="sc-btn">${ic(icon)}</span></span></div>`;
const scTabbar = () => `<div class="sc-tabbar"><span class="sc-btn dim">${ic('back')}</span><span class="sc-btn dim">${ic('fwd')}</span><span class="hl-wrap"><span class="sc-btn">${ic('share')}</span></span><span class="sc-btn dim">${ic('book')}</span><span class="sc-btn dim">${ic('tabs')}</span></div>`;
const skel = w => `<div class="sc-row skel"><span style="width:${w}%"></span></div>`;
const scList = rows => `<div class="sc-list">${rows.join('')}</div>`;
const scRow = (icon, label, h) => `<div class="sc-row${h ? ' hl' : ''}"><span>${label}</span>${ic(icon)}</div>`;
const scDialog = btn => `<div class="sc-dialog"><div class="sc-dhead"><span>Cancelar</span><b>Agregar a inicio</b><span class="sc-primary hl">${btn}</span></div><div class="sc-field"><span class="sc-appicon">M</span><span>${APP_NAME}</span></div><div class="sc-row"><span>Abrir como app web</span><span class="sc-switch"></span></div></div>`;
const scHome = () => `<div class="sc-home"><img class="sc-homeimg" src="./icons/icon-192.png" alt=""><span>${APP_NAME}</span></div>`;
const scInstallDlg = () => `<div class="sc-dialog"><div class="sc-field"><span class="sc-appicon">M</span><span>Instalar ${APP_NAME}</span></div><div class="sc-dfoot"><span>Cancelar</span><span class="sc-primary hl">Instalar</span></div></div>`;
const IOS_SHARE_SHEET = () => scList([skel(60), skel(75), scRow('plus', 'Agregar a pantalla de inicio', true), skel(50)]);
const IOS_OPEN = { t: 'Abrí el link de la app en <b>Safari</b>.<br><small>Si llegaste desde WhatsApp, tocá <b>Abrir en Safari</b>.</small>', s: () => scBrand('Safari') };
const IOS_ADD = [
    { t: 'Tocá <b>Agregar a Inicio</b> (o <b>Agregar a pantalla de inicio</b>).<br><small>No la confundas con "Agregar marcador". Si no la ves, tocá <b>Ver más</b> o deslizá la lista hacia arriba.</small>', s: IOS_SHARE_SHEET },
    { t: 'Dejá activado <b>Abrir como app web</b> y tocá <b>Agregar</b>, arriba a la derecha.<br><small>Si no ves ese interruptor, no pasa nada.</small>', s: () => scDialog('Agregar') },
    { t: `¡Listo! Abrí ${APP_NAME} desde el <b>ícono nuevo</b> de tu pantalla de inicio, no desde Safari.`, s: scHome }
];
const INSTALL_STEPS = {
    ios26: [
        IOS_OPEN,
        { t: 'Tocá los <b>tres puntitos</b>, a la derecha de la barra de direcciones.', s: () => scBar('dots') },
        { t: 'Tocá <b>Compartir</b>. Es la primera opción del menú.', s: () => scList([skel(55), scRow('share', 'Compartir', true), skel(70)]) },
        ...IOS_ADD
    ],
    ios18: [
        IOS_OPEN,
        { t: 'Tocá el botón <b>Compartir</b> (un cuadradito con una flecha hacia arriba), abajo en el centro.', s: scTabbar },
        ...IOS_ADD
    ],
    android: [
        { t: `Abrí el link de ${APP_NAME} en <b>Chrome</b>.`, s: () => scBrand('Chrome') },
        { t: 'Tocá los <b>tres puntitos</b> arriba a la derecha.', s: () => scBar('dotsV') },
        { t: 'Tocá <b>Instalar app</b> (o <b>Agregar a la pantalla principal</b>).<br><small>Si te deja elegir, tocá <b>Instalar</b>, no "acceso directo".</small>', s: () => scList([skel(60), scRow('down', 'Instalar app', true), skel(70)]) },
        { t: 'Confirmá tocando <b>Instalar</b>.', s: scInstallDlg },
        { t: `¡Listo! ${APP_NAME} queda en tu pantalla de inicio, como cualquier app.`, s: scHome }
    ],
    desktop: [
        { t: `Abrí ${APP_NAME} en <b>Chrome</b> o <b>Edge</b>.`, s: () => scBrand('Chrome · Edge') },
        { t: 'A la derecha de la barra de direcciones, hacé clic en el <b>ícono de instalar</b>.<br><small>Si no aparece: menú ⋮ → <b>Guardar y compartir</b> → <b>Instalar página como app</b>. En Edge: menú ⋯ → <b>Aplicaciones</b> → <b>Instalar este sitio como aplicación</b>.</small>', s: () => scBar('down') },
        { t: 'Confirmá con <b>Instalar</b>.', s: scInstallDlg },
        { t: '¡Listo! Se abre en su propia ventana, como cualquier programa.', s: scHome }
    ]
};
const INSTALL_NOTES = {
    ios: '<b>Avisos:</b> solo llegan si abrís la app desde el ícono nuevo (necesita iOS 16.4 o más nuevo). Si tu iPhone es de los últimos, usá la opción "iOS 26".',
    android: '¿Samsung Internet? Menú ☰ → <b>Agregar página a</b> → <b>Pantalla de inicio</b>. ¿Firefox? Menú ⋮ → <b>Instalar</b>.',
    desktop: '<b>Safari en Mac:</b> menú Archivo → <b>Agregar al Dock</b>. Firefox en compu no permite instalar apps.'
};
const INSTALL_HEAD = {
    ios: { banner: `Instalá ${APP_NAME} en tu iPhone`, sub: 'Desde Safari, en menos de un minuto. Así también te llegan los avisos.', modal: 'Instalar en tu iPhone (Safari)' },
    android: { banner: `Instalá ${APP_NAME} en tu Android`, sub: 'Un toque y queda en tu pantalla de inicio.', modal: 'Instalar en tu Android (Chrome)' },
    desktop: { banner: `Instalá ${APP_NAME} en tu compu`, sub: 'Se abre en su propia ventana, sin buscarla en el navegador.', modal: 'Instalar en tu compu (Chrome o Edge)' }
};
function currentInstallKey() { return installOS === 'ios' ? 'ios' + installIOSVer : installOS; }
function renderInstall(dir) {
    const steps = INSTALL_STEPS[currentInstallKey()], st = steps[installIdx];
    $('installStage').innerHTML = st.s();
    $('installText').innerHTML = st.t;
    $('installDots').innerHTML = steps.map((_, i) => `<i class="${i === installIdx ? 'on' : (i < installIdx ? 'past' : '')}"></i>`).join('');
    $('installPrev').style.visibility = installIdx === 0 ? 'hidden' : 'visible';
    $('installNext').textContent = installIdx === steps.length - 1 ? 'Cerrar' : 'Siguiente';
    $('installCounter').textContent = `Paso ${installIdx + 1} de ${steps.length}`;
    const sl = $('installSlide');
    if (dir) { sl.classList.remove('slide-in-r', 'slide-in-l'); void sl.offsetWidth; sl.classList.add(dir > 0 ? 'slide-in-r' : 'slide-in-l'); }
}
function installGo(delta) {
    const n = INSTALL_STEPS[currentInstallKey()].length, ni = installIdx + delta;
    if (ni < 0 || ni >= n) return;
    installIdx = ni; renderInstall(delta);
}
function setInstallOS(os) {
    installOS = os; installIdx = 0;
    document.querySelectorAll('#installTabs .install-tab').forEach(t => t.classList.toggle('active', t.dataset.os === os));
    const sub = $('installSub');
    sub.style.display = os === 'ios' ? 'flex' : 'none';
    sub.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.ver === installIOSVer));
    $('installNote').innerHTML = INSTALL_NOTES[os] || '';
    const ua = navigator.userAgent || '', here = detectPlatform() === os, warn = $('installWarn');
    let w = '';
    if (here && /FBAN|FBAV|Instagram|TikTok|Snapchat|Line\/|Twitter|GSA\//.test(ua)) w = 'Estás dentro de otra app. Abrí este link en <b>' + (os === 'ios' ? 'Safari' : 'Chrome') + '</b> para poder instalarla.';
    else if (here && os === 'ios' && /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua)) w = 'Este no es Safari. Para que se instale bien y lleguen los avisos, abrí el link en <b>Safari</b>.';
    warn.innerHTML = w; warn.style.display = w ? 'block' : 'none';
    const h = INSTALL_HEAD[os]; if (h) $('installTitle').textContent = h.modal;
    renderInstall(); refreshInstallUI();
}
function refreshInstallUI() {
    const nowBtn = $('installNowBtn');
    if (nowBtn) nowBtn.style.display = (deferredInstall && installOS === detectPlatform() && installOS !== 'ios') ? 'flex' : 'none';
    const b = $('installBannerBtn'); if (b) b.textContent = deferredInstall ? 'Instalar' : 'Ver cómo';
    const hb = $('openInstallHelpBtn');
    if (hb) {
        hb.style.display = isStandalone() ? 'none' : ''; // ya la tiene instalada: no hace falta mostrar cómo
        const t = hb.querySelector('.pf-row-title');
        if (t) t.textContent = deferredInstall ? 'Instalar la app ahora' : '¿Cómo instalar la app?';
    }
}
// Manda el link de la app (WhatsApp, mensajes, mail…) para que un compañero la instale
async function shareAppLink() {
    const url = new URL('./', location.href).href; // link limpio, sin # ni ?
    const msg = { title: APP_NAME, text: `Mirá esta app para llevar la cuenta de tus horas extras y lo que vas a cobrar (${APP_NAME}):`, url };
    if (navigator.share) {
        try { await navigator.share(msg); return; }
        catch (err) { if (err && err.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(url); showToast('Link copiado. Pegalo en WhatsApp', 3500); }
    catch (_) { window.prompt('Copiá este link y mandalo:', url); }
}
async function triggerNativeInstall() {
    const ev = deferredInstall; if (!ev) return;
    deferredInstall = null;
    try { ev.prompt(); const c = await ev.userChoice; if (c && c.outcome === 'accepted') { try { localStorage.setItem(INSTALL_KEY, '1'); } catch (_) {} hideInstallBanner(); } }
    catch (err) { console.warn('Instalador nativo no disponible', err); }
    refreshInstallUI();
}
function openInstallModal() {
    setInstallOS(detectPlatform());
    const s = $('installStatus');
    s.style.display = isStandalone() ? 'block' : 'none';
    if (isStandalone()) s.textContent = `Ya estás usando ${APP_NAME} como app. Esto sirve para instalarla en otro dispositivo.`;
    $('installModal').style.display = 'flex';
}
function closeInstallModal() { $('installModal').style.display = 'none'; }
function showInstallBanner() {
    const h = INSTALL_HEAD[detectPlatform()];
    $('installBanner').querySelector('strong').textContent = h.banner;
    $('installBanner').querySelector('small').textContent = h.sub;
    refreshInstallUI();
    $('installBanner').style.display = 'flex';
}
function hideInstallBanner() { $('installBanner').style.display = 'none'; }
function maybeShowInstallBanner() {
    if (isStandalone()) return;
    try { if (localStorage.getItem(INSTALL_KEY)) return; } catch (_) {}
    setTimeout(() => { if (!isStandalone() && !isWelcomeOpen()) showInstallBanner(); }, 2500);
}
function dismissInstallBanner() {
    hideInstallBanner();
    try { localStorage.setItem(INSTALL_KEY, '1'); } catch (_) {}
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; refreshInstallUI(); });
window.addEventListener('appinstalled', () => { deferredInstall = null; dismissInstallBanner(); closeInstallModal(); showToast(`¡${APP_NAME} instalada! Abrila desde el ícono`, 4500); });

// Con la app instalada y sesión iniciada: si los avisos no están activados, se ofrece activarlos.
// El permiso del navegador solo se puede pedir desde un toque (iPhone lo exige): se pide al tocar "Activar".
let pushPromptClosed = false;
function hidePushPrompt() { const b = $('pushPrompt'); if (b) b.remove(); }
function maybeShowPushPrompt() {
    if (!isStandalone() || !cloud.user || pushPromptClosed || isWelcomeOpen()) return;
    setTimeout(() => {
        if ($('pushPrompt') || pushPromptClosed || !cloud.user || isWelcomeOpen()) return;
        if (!pushSupported() || !pushConfigured() || getSavedPushToken() || Notification.permission === 'denied') return;
        const b = document.createElement('div');
        b.id = 'pushPrompt'; b.className = 'install-banner';
        b.innerHTML = `<div class="install-banner-icon"><i class="fas fa-bell"></i></div>
            <div class="install-banner-text"><strong>¿Activamos los avisos?</strong><small>Te avisamos la noche antes y 2 horas antes de cada extra.</small></div>
            <button class="install-banner-cta" id="pushPromptYes">Activar</button>
            <button class="install-banner-close" id="pushPromptNo" title="Ahora no"><i class="fas fa-xmark"></i></button>`;
        document.body.appendChild(b);
        $('pushPromptYes').addEventListener('click', () => { hidePushPrompt(); enablePush(); });
        $('pushPromptNo').addEventListener('click', () => { pushPromptClosed = true; hidePushPrompt(); });
    }, 2500);
}

// ============================================================
//  BIENVENIDA (solo la primera vez, para quien arranca de cero)
// ============================================================
const WELCOME_KEY = 'hxyo_welcomed';
let wlStep = 0;
function isWelcomeOpen() { const m = $('welcomeModal'); return !!m && m.style.display !== 'none'; }
function markWelcomed() { try { localStorage.setItem(WELCOME_KEY, '1'); } catch (_) {} }
function maybeShowWelcome() {
    let seen = false; try { seen = !!localStorage.getItem(WELCOME_KEY); } catch (_) { seen = true; }
    if (seen) return false;
    if (hasLocalData()) { markWelcomed(); return false; } // ya usaba la app: no hace falta
    wlStep = 0; renderWelcome(); $('welcomeModal').style.display = 'flex';
    return true;
}
function closeWelcome() {
    markWelcomed();
    $('welcomeModal').style.display = 'none';
    maybeShowInstallBanner(); maybeShowPushPrompt();
}
function wlDots() { return `<div class="wl-dots">${[0, 1, 2].map(i => `<i class="${i === wlStep ? 'on' : ''}"></i>`).join('')}</div>`; }
function renderWelcome() {
    const box = $('wlBody'), s = data.settings;
    if (wlStep === 0) {
        box.innerHTML = `<h2 id="wlTitle">¡Bienvenido a ${APP_NAME}!</h2>
            <p class="wl-lead">Llevá la cuenta de tus horas extras y de cuánto vas a cobrar. Lo tuyo es solo tuyo: nadie más lo ve.</p>
            <ul class="wl-points">
                <li><i class="fas fa-calendar-check"></i><span>Cargá tus extras<small>Marcá las que ya hiciste y mirá cuánto sumás.</small></span></li>
                <li><i class="fas fa-wallet"></i><span>Sabé cuánto vas a cobrar<small>Ya vienen cargados los valores de la empresa.</small></span></li>
                <li><i class="fas fa-bell"></i><span>Recibí avisos<small>La noche anterior y 2 horas antes de cada extra.</small></span></li>
            </ul>
            ${wlDots()}
            ${cloudConfigured() ? `<button type="button" class="btn-google-w" data-wl="google"><i class="fab fa-google"></i> Entrar con Google</button>
            <p class="field-hint" style="text-align:center;margin:6px 0 0;">Recomendado: guarda tus datos y es lo que permite los avisos.</p>
            <button type="button" class="wl-skip" data-wl="next">Seguir sin cuenta por ahora</button>` : `<div class="modal-actions"><button class="btn-submit" data-wl="next">Empezar</button></div>`}`;
    } else if (wlStep === 1) {
        box.innerHTML = `<h2 id="wlTitle">Tus datos</h2>
            <p class="wl-lead">Ya están los valores de la empresa. El sueldo base es el líquido (después de descuentos) y puede variar por antigüedad: mirá tu recibo y corregilo si es distinto.</p>
            <div class="form-group"><label for="wlName">¿Cómo te llamás? <span class="label-opt">(opcional)</span></label>
                <input type="text" id="wlName" placeholder="Ej: Ana" autocomplete="given-name" autocapitalize="words" value="${escapeHtml(s.name || '')}" /></div>
            <div class="form-row">
                <div class="form-group"><label for="wlRate">Valor hora extra ($)</label><input type="text" inputmode="decimal" id="wlRate" value="${numToInput(s.rate)}" /></div>
                <div class="form-group"><label for="wlBase">Sueldo base líquido ($)</label><input type="text" inputmode="decimal" id="wlBase" value="${numToInput(s.base)}" /></div>
            </div>
            <div class="form-row">
                <div class="form-group"><label for="wlNight">Hora nocturna ($)</label><input type="text" inputmode="decimal" id="wlNight" value="${numToInput(s.nightRate)}" /></div>
                <div class="form-group"><label for="wlWeekend">Hora fin de semana ($)</label><input type="text" inputmode="decimal" id="wlWeekend" value="${numToInput(s.weekendRate)}" /></div>
            </div>
            <div class="form-row">
                <div class="form-group"><label for="wlGoal">Objetivo (hs por mes)</label><input type="text" inputmode="decimal" id="wlGoal" value="${numToInput(s.goal)}" /></div>
                <div class="form-group"><label for="wlMin">Mínimo (hs por mes)</label><input type="text" inputmode="decimal" id="wlMin" value="${numToInput(s.min)}" /></div>
            </div>
            <p id="wlError" class="login-error" style="display:none;"></p>
            ${wlDots()}
            <div class="modal-actions"><button class="btn-submit" data-wl="save">Siguiente</button></div>`;
    } else {
        const inApp = isStandalone(), canPush = cloud.user && pushSupported() && pushConfigured();
        box.innerHTML = `<h2 id="wlTitle">¡Casi listo!</h2>
            <p class="wl-lead">${cloud.user ? 'Entraste con ' + escapeHtml(cloud.user.email) + '. Tus datos se guardan solos en la nube.' : 'Sin cuenta, tus datos quedan solo en este celu.'}</p>
            <div class="pf-list" style="margin-bottom:14px;">
                ${inApp ? '' : `<button type="button" class="pf-row" data-wl="install"><span class="pf-row-ic"><i class="fas fa-mobile-screen-button"></i></span><span class="pf-row-text"><span class="pf-row-title">Instalar la app</span><small class="pf-row-sub">Queda en tu pantalla de inicio. En iPhone es necesario para recibir avisos.</small></span><i class="fas fa-chevron-right pf-row-end" aria-hidden="true"></i></button>`}
                ${cloud.user ? '' : (cloudConfigured() ? `<button type="button" class="pf-row" data-wl="google"><span class="pf-row-ic"><i class="fab fa-google"></i></span><span class="pf-row-text"><span class="pf-row-title">Entrar con Google</span><small class="pf-row-sub">Guarda tus datos y habilita los avisos.</small></span><i class="fas fa-chevron-right pf-row-end" aria-hidden="true"></i></button>` : '')}
                ${canPush && !pushOn() ? `<button type="button" class="pf-row" data-wl="push"><span class="pf-row-ic"><i class="fas fa-bell"></i></span><span class="pf-row-text"><span class="pf-row-title">Activar avisos</span><small class="pf-row-sub">La noche anterior y 2 horas antes de cada extra.</small></span><i class="fas fa-chevron-right pf-row-end" aria-hidden="true"></i></button>` : ''}
                ${pushOn() ? `<div class="pf-row"><span class="pf-row-ic"><i class="fas fa-bell"></i></span><span class="pf-row-text"><span class="pf-row-title">Avisos activados</span></span><i class="fas fa-check pf-row-end" aria-hidden="true"></i></div>` : ''}
            </div>
            ${wlDots()}
            <div class="modal-actions"><button class="btn-submit" data-wl="done">Empezar</button></div>`;
    }
    if (wlStep > 0) box.insertAdjacentHTML('beforeend', '<button type="button" class="wl-skip" data-wl="skip">Saltar</button>');
}
function wlSaveStep() {
    const v = { rate: parseNum($('wlRate').value), base: parseNum($('wlBase').value), nightRate: parseNum($('wlNight').value), weekendRate: parseNum($('wlWeekend').value), goal: parseNum($('wlGoal').value), min: parseNum($('wlMin').value) };
    if (Object.values(v).some(x => Number.isNaN(x) || (x != null && x < 0))) {
        const e = $('wlError'); e.textContent = 'Revisá los números: tienen que ser valores como 333 o 35,99.'; e.style.display = 'block'; return false;
    }
    const s = data.settings;
    s.name = $('wlName').value.trim();
    s.rate = v.rate || 0; s.base = v.base || 0; s.nightRate = v.nightRate || 0; s.weekendRate = v.weekendRate || 0;
    s.goal = v.goal == null ? DEFAULT_SETTINGS.goal : v.goal; s.min = v.min == null ? DEFAULT_SETTINGS.min : v.min;
    saveData(); applyProfileToHeader(); renderAll();
    return true;
}
async function welcomeAction(act) {
    if (act === 'next') { wlStep = 1; renderWelcome(); }
    else if (act === 'google') await googleSignIn();
    else if (act === 'save') { if (wlSaveStep()) { wlStep = 2; renderWelcome(); } }
    else if (act === 'install') { openInstallModal(); }
    else if (act === 'push') { await enablePush(); renderWelcome(); }
    else if (act === 'done' || act === 'skip') closeWelcome();
}
// Se llama cuando termina de entrar con Google estando abierta la bienvenida
async function welcomeAfterLogin(cloudDone) {
    await cloudDone;
    if (!isWelcomeOpen()) return;
    if (hasLocalData()) { closeWelcome(); showToast('¡Hola de nuevo! Cargué tus datos'); return; } // ya tenía cuenta con datos
    wlStep = Math.max(wlStep, 1); renderWelcome();
}

// ============================================================
//  PANTALLAS Y EVENTOS
// ============================================================
function updateBadge() {
    const pend = calc(currentKey()).list.filter(e => !e.done && endedAt(e)).length; // solo las que ya terminaron y falta confirmar
    const b = $('summaryBadge');
    b.textContent = pend;
    b.style.display = pend > 0 ? 'flex' : 'none';
}
function renderAll() {
    renderCalendar();
    renderSummary();
    renderMoney();
    renderShiftChips();
    updateHoursPreview();
    updateBadge();
}
function switchTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    $(tabId).classList.add('active');
    document.querySelectorAll('.tab-btn').forEach(el => el.classList.toggle('active', el.dataset.tab === tabId));
    currentTab = tabId;
    if (tabId === 'tabAdd') {
        $('addDate').value = selectedDate || todayStr();
        addDoneManual = false; syncAddDone(); updateHoursPreview(); renderShiftChips();
    }
    renderAll();
    $('mainContent').scrollTop = 0;
}

function init() {
    applyProfileToHeader();

    // Tabs
    document.querySelectorAll('.tab-btn').forEach(btn => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));

    // Calendario
    $('prevMonth').addEventListener('click', () => { currentMonth--; if (currentMonth < 0) { currentMonth = 11; currentYear--; } renderCalendar(); });
    $('nextMonth').addEventListener('click', () => { currentMonth++; if (currentMonth > 11) { currentMonth = 0; currentYear++; } renderCalendar(); });
    $('todayBarCal').addEventListener('click', () => { const h = hoyMVD(); currentYear = h.year; currentMonth = h.month; selectedDate = todayStr(); renderCalendar(); });
    $('calendarGrid').addEventListener('click', ev => {
        const cell = ev.target.closest('.day-cell');
        if (!cell || !cell.dataset.date) return;
        // Tocar de nuevo el día que ya estaba seleccionado abre "Agregar" con esa fecha
        if (cell.dataset.date === selectedDate && !cell.classList.contains('other-month')) { switchTab('tabAdd'); return; }
        selectedDate = cell.dataset.date;
        if (cell.classList.contains('other-month')) { const d = parseDate(selectedDate); currentYear = d.getFullYear(); currentMonth = d.getMonth(); }
        renderCalendar();
    });
    $('dayAddBtn').addEventListener('click', () => switchTab('tabAdd'));
    $('dayDetailContent').addEventListener('click', ev => {
        const el = ev.target.closest('[data-act]');
        if (el) handleEntryAction(el.dataset.act, parseInt(el.dataset.id, 10));
    });

    // Período (Resumen / Plata)
    document.addEventListener('click', ev => {
        const b = ev.target.closest('[data-pshift]');
        if (b) { periodKey = shiftKey(periodKey, parseInt(b.dataset.pshift, 10)); renderSummary(); renderMoney(); }
    });
    const backToNow = () => { periodKey = currentKey(); renderSummary(); renderMoney(); };
    $('todayBarSum').addEventListener('click', backToNow);
    $('todayBarMoney').addEventListener('click', backToNow);

    // Resumen
    $('summaryContainer').addEventListener('click', ev => {
        const el = ev.target.closest('[data-act]');
        if (!el) return;
        const act = el.dataset.act;
        if (act === 'mark-all') markAllDone();
        else if (act === 'period-settings') openPeriodModal();
        else if (act === 'export-csv') exportXlsx();
        else if (act === 'export-pdf') exportPdf();
        else handleEntryAction(act, parseInt(el.dataset.id, 10));
    });
    $('periodCancelBtn').addEventListener('click', closePeriodModal);
    $('periodSaveBtn').addEventListener('click', savePeriodModal);
    $('periodModal').addEventListener('click', ev => { if (ev.target.id === 'periodModal') closePeriodModal(); });

    // Plata
    $('moneyContainer').addEventListener('click', ev => {
        const el = ev.target.closest('[data-act]');
        if (!el) return;
        const act = el.dataset.act, id = parseInt(el.dataset.id, 10);
        if (act === 'item-add') openItemModal(el.dataset.kind, null);
        else if (act === 'item-edit') openItemModal(el.dataset.kind, id);
        else if (act === 'item-del') deleteItem(el.dataset.kind, id);
        else if (act === 'pay') togglePaid(id);
        else if (act === 'recv') toggleReceived(id);
        else if (act === 'salary-toggle') toggleSalary();
        else if (act === 'copy-prev') openCopyModal();
        else if (act === 'period-settings') openPeriodModal();
    });
    $('copyFrom').addEventListener('change', refreshCopyPlan);
    $('copyTo').addEventListener('change', refreshCopyPlan);
    $('copyPreview').addEventListener('change', updateCopyBtn);
    $('copyCancelBtn').addEventListener('click', closeCopyModal);
    $('copySaveBtn').addEventListener('click', saveCopyModal);
    $('copyModal').addEventListener('click', ev => { if (ev.target.id === 'copyModal') closeCopyModal(); });
    $('itemCancelBtn').addEventListener('click', closeItemModal);
    $('itemSaveBtn').addEventListener('click', saveItemModal);
    $('itemModal').addEventListener('click', ev => { if (ev.target.id === 'itemModal') closeItemModal(); });
    ['itemName', 'itemAmount'].forEach(id => $(id).addEventListener('keydown', ev => { if (ev.key === 'Enter') saveItemModal(); }));

    // Agregar
    ['addDate', 'addStart', 'addEnd'].forEach(id => $(id).addEventListener('input', () => { syncAddDone(); updateHoursPreview(); }));
    $('addDoneToggle').addEventListener('click', () => { addDoneManual = true; addDone = !addDone; syncAddDone(); });
    $('shiftChips').addEventListener('click', ev => {
        const b = ev.target.closest('[data-start]');
        if (!b) return;
        $('addStart').value = b.dataset.start; $('addEnd').value = b.dataset.end; updateHoursPreview();
    });
    $('addSubmitBtn').addEventListener('click', submitAdd);

    // Editar extra
    $('editCancelBtn').addEventListener('click', closeEditModal);
    $('editSaveBtn').addEventListener('click', saveEditFromModal);
    $('editModal').addEventListener('click', ev => { if (ev.target.id === 'editModal') closeEditModal(); });

    // Ajustes
    $('profileChip').addEventListener('click', openSettings);
    $('profileChip').addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openSettings(); } });
    $('settingsCancelBtn').addEventListener('click', () => closeSettings());
    $('settingsSaveBtn').addEventListener('click', saveSettings);
    $('settingsModal').addEventListener('click', ev => { if (ev.target.id === 'settingsModal') closeSettings(); });
    $('setName').addEventListener('input', updateSettingsAvatar);
    $('themeSwatches').addEventListener('click', ev => {
        const b = ev.target.closest('.theme-swatch');
        if (!b) return;
        pendingTheme = b.dataset.hex; applyTheme(pendingTheme); renderThemeSwatches();
    });
    $('modeSeg').addEventListener('click', ev => { const b = ev.target.closest('[data-mode]'); if (b) setModePref(b.dataset.mode); });
    $('backupBtn').addEventListener('click', backupNow);
    $('restoreBtn').addEventListener('click', () => $('restoreFile').click());
    $('restoreFile').addEventListener('change', ev => { restoreFromFile(ev.target.files[0]); ev.target.value = ''; });
    $('receiptsBtn').addEventListener('click', () => $('receiptFile').click());
    $('receiptFile').addEventListener('change', ev => { const fs = [...ev.target.files]; ev.target.value = ''; importReceipts(fs); });
    $('receiptCancelBtn').addEventListener('click', closeReceiptModal);
    $('receiptSaveBtn').addEventListener('click', saveReceipts);
    $('wipeBtn').addEventListener('click', wipeAll);

    // Deshacer + nube
    $('toast').addEventListener('click', ev => { if (ev.target.closest('#toastUndo')) undoLast(); else if (ev.target.closest('#toastReload')) location.reload(); });
    if ('serviceWorker' in navigator) { const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) return; const el = $('toast'); el.innerHTML = '<span>Hay una versión nueva</span><button type="button" class="toast-undo" id="toastReload">Actualizar</button>'; el.classList.add('show', 'has-action'); clearTimeout(toastTimeout); }); }
    $('cloudBtn').addEventListener('click', cloudButton);
    $('cloudRestoreBtn').addEventListener('click', cloudRestoreBackup);
    $('pushToggleBtn').addEventListener('click', () => { if (pushOn()) disablePush(); else enablePush(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) cloudCheck(); });
    window.addEventListener('online', cloudCheck);
    cloudInit();

    // Instalar y compartir
    $('openInstallHelpBtn').addEventListener('click', () => { closeSettings(); if (deferredInstall) triggerNativeInstall(); else openInstallModal(); });
    $('shareAppBtn').addEventListener('click', shareAppLink);
    $('installBannerBtn').addEventListener('click', () => { dismissInstallBanner(); if (deferredInstall) triggerNativeInstall(); else openInstallModal(); });
    $('installBannerClose').addEventListener('click', dismissInstallBanner);
    $('installCloseBtn').addEventListener('click', closeInstallModal);
    $('installModal').addEventListener('click', ev => { if (ev.target.id === 'installModal') closeInstallModal(); });
    $('installTabs').addEventListener('click', ev => { const b = ev.target.closest('[data-os]'); if (b) setInstallOS(b.dataset.os); });
    $('installSub').addEventListener('click', ev => { const b = ev.target.closest('[data-ver]'); if (b) { installIOSVer = b.dataset.ver; setInstallOS('ios'); } });
    $('installNowBtn').addEventListener('click', triggerNativeInstall);
    $('installPrev').addEventListener('click', () => installGo(-1));
    $('installNext').addEventListener('click', () => { if (installIdx < INSTALL_STEPS[currentInstallKey()].length - 1) installGo(1); else closeInstallModal(); });
    { // deslizar con el dedo entre pasos: izquierda = siguiente, derecha = anterior
        const area = $('installBody'); let sx = 0, sy = 0, swiping = false;
        area.addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; swiping = e.touches.length === 1; }, { passive: true });
        area.addEventListener('touchend', e => {
            if (!swiping) return; swiping = false;
            const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) installGo(dx < 0 ? 1 : -1);
        }, { passive: true });
    }
    refreshInstallUI();

    // Bienvenida
    $('wlBody').addEventListener('click', ev => { const b = ev.target.closest('[data-wl]'); if (b) welcomeAction(b.dataset.wl); });
    $('wlBody').addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.tagName === 'INPUT') { ev.preventDefault(); welcomeAction('save'); } });

    // Pedir a Chrome/Safari que no borre los datos de la app
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (_) {}

    // Atajos del manifest (#add, #calendar, #summary, #money)
    const hashTab = { '#add': 'tabAdd', '#calendar': 'tabCalendar', '#summary': 'tabSummary', '#money': 'tabMoney' }[location.hash];
    renderAll();
    if (hashTab) switchTab(hashTab);
    if (!maybeShowWelcome()) maybeShowInstallBanner();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
