'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import { KINDS, RESETS, HARDER } from '@/lib/rescue';

const TZ = 'Asia/Kolkata';
const uid = () => Math.random().toString(36).slice(2, 9);
const toMin = (hm) => { const [h, m] = (hm || '0:0').split(':').map(Number); return h * 60 + m; };
const fromMin = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
function clock() {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
  const p = Object.fromEntries(f.formatToParts(new Date()).map((x) => [x.type, x.value]));
  const h = p.hour === '24' ? '00' : p.hour;
  return { date: `${p.year}-${p.month}-${p.day}`, hm: `${h}:${p.minute}`, mins: +h * 60 + +p.minute };
}
function addDays(date, n) { const d = new Date(date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
const wday = (date) => new Date(date + 'T12:00:00Z').getUTCDay();
const dateLabel = (date) => new Date(date + 'T12:00:00Z').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
// 12-hour time: "9:00 PM"
function nice(hm) { if (!hm) return ''; let [h, m] = hm.split(':').map(Number); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return `${h}:${String(m).padStart(2, '0')} ${ap}`; }
const range = (b) => `${nice(b.start)} – ${nice(b.end)}`;
const sortBlocks = (bs) => (bs || []).slice().sort((a, b) => toMin(a.start) - toMin(b.start));
const emptyDay = (date) => ({ date, blocks: [], courage: [], bigThree: [], briefing: '' });

const DAY_BTNS = [[1, 'M'], [2, 'T'], [3, 'W'], [4, 'T'], [5, 'F'], [6, 'S'], [0, 'S']];
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS = [1, 2, 3, 4, 5];
const ALL_DAYS = [1, 2, 3, 4, 5, 6, 0];
const sameSet = (a, b) => a.length === b.length && b.every((d) => a.includes(d));
function daysText(ds = []) {
  if (sameSet(ds, ALL_DAYS)) return 'Every day';
  if (sameSet(ds, WEEKDAYS)) return 'Weekdays';
  if (sameSet(ds, [6, 0])) return 'Weekends';
  if (sameSet(ds, [1, 2, 3, 4, 5, 6])) return 'Mon–Sat';
  return ALL_DAYS.filter((d) => ds.includes(d)).map((d) => DAY_NAMES[d]).join(', ');
}
const silentOn = (s) => !!s?.quiet && (!s.quietUntil || Date.now() < s.quietUntil);

// ---------- Voice (in-app) ----------
function voicePrefs() {
  if (typeof window === 'undefined') return {};
  try { return JSON.parse(localStorage.getItem('coachVoice') || '{}'); } catch { return {}; }
}
function pickVoice(voices, name) {
  if (name) { const v = voices.find((x) => x.name === name); if (v) return v; }
  const en = voices.filter((v) => v.lang?.startsWith('en'));
  return en.find((v) => /premium|enhanced|neural|natural/i.test(v.name)) || en.find((v) => v.lang === 'en-IN') || en[0] || null;
}
// Natural voice (Cloudflare Workers AI, free). iPhone only lets a page play sound after a tap,
// so the first tap anywhere "unlocks" one audio player that is reused for every line.
let player = null;
let cloudOff = false; // set when the voice service isn't set up or fails, so we stop trying until reload
let speakId = 0;
const clips = new Map(); // text -> audio URL, so repeated lines don't use the free quota again
function silentWav() {
  const n = 240, b = new DataView(new ArrayBuffer(44 + n));
  const w = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); b.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true);
  b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 24000, true); b.setUint32(28, 24000, true);
  b.setUint16(32, 1, true); b.setUint16(34, 8, true); w(36, 'data'); b.setUint32(40, n, true);
  for (let i = 0; i < n; i++) b.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}
function unlockAudio() {
  if (player || typeof Audio === 'undefined') return;
  player = new Audio();
  player.playsInline = true;
  player.src = silentWav();
  player.play().catch(() => {});
}
function stopSpeaking() {
  try { player?.pause(); } catch {}
  window.speechSynthesis?.cancel();
}
async function speak(text) {
  if (!text || typeof window === 'undefined') return;
  const p = { rate: 1, pitch: 1.05, engine: 'cloud', ...voicePrefs() };
  const id = ++speakId;
  stopSpeaking();
  if (p.engine !== 'device' && !cloudOff) {
    try {
      const k = `${p.cloudVoice || ''}|${text}`;
      let url = clips.get(k);
      if (!url) {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-coach-key': localStorage.getItem('coachKey') || '' },
          body: JSON.stringify({ text, voice: p.cloudVoice }),
        });
        if (!res.ok) {
          if (res.status === 503 || res.status === 401) cloudOff = true;
          throw new Error(`tts ${res.status}`);
        }
        url = URL.createObjectURL(await res.blob());
        clips.set(k, url);
      }
      if (id !== speakId) return; // a newer line started meanwhile
      if (!player) { player = new Audio(); player.playsInline = true; }
      player.src = url;
      player.playbackRate = p.rate || 1; // speed slider: applied on the phone
      await player.play();
      return;
    } catch { if (id !== speakId) return; /* fall back to the phone's voice below */ }
  }
  speakDevice(text, p);
}
function speakDevice(text, p) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = pickVoice(window.speechSynthesis.getVoices(), p.name);
  u.rate = p.rate;
  u.pitch = p.pitch;
  window.speechSynthesis.speak(u);
}

// ---------- Small parts ----------
// Mic sits inside the bottom-right corner of its box.
function Mic({ value, onChange, onMsg }) {
  const [on, setOn] = useState(false);
  const rec = useRef(null);
  const base = useRef('');
  const hint = 'Tip: tap the 🎤 key on your iPhone keyboard instead.';
  function toggle() {
    if (on) { rec.current?.stop(); return; }
    const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SR) { onMsg(`Voice typing isn't available here. ${hint}`); return; }
    const r = new SR();
    r.lang = 'en-IN'; r.interimResults = true; r.continuous = true;
    base.current = value ? value.trim() + ' ' : '';
    r.onresult = (e) => { let t = ''; for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; onChange(base.current + t); };
    r.onerror = (e) => { setOn(false); onMsg(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? `Microphone is blocked for this app. ${hint}` : `Voice didn't work. ${hint}`); };
    r.onend = () => setOn(false);
    rec.current = r;
    try { r.start(); setOn(true); onMsg(''); } catch { onMsg(hint); }
  }
  return (
    <button type="button" className={`mic ${on ? 'rec' : ''}`} onClick={toggle} aria-label={on ? 'Stop' : 'Speak'}>
      {on ? <span className="recdot" /> : (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
      )}
    </button>
  );
}
// A text box (or text area with `area`) with the mic inside it.
function Field({ value, onChange, placeholder, area, tall, onEnter }) {
  const [msg, setMsg] = useState('');
  return (
    <div className="field-wrap">
      <div className={`field ${area ? 'is-area' : ''}`}>
        {area
          ? <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} style={tall ? { minHeight: tall } : undefined} />
          : <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} onKeyDown={(e) => e.key === 'Enter' && onEnter?.()} />}
        <Mic value={value} onChange={onChange} onMsg={setMsg} />
      </div>
      {msg && <div className="hint" style={{ marginTop: 6 }}>{msg}</div>}
    </div>
  );
}
// Shows whether a box is sent to Gemini or stays private.
function Tag({ ai }) {
  return ai ? <span className="tag ai">✦ Sent to AI</span> : <span className="tag pv">🔒 Private</span>;
}
function LabelRow({ children, ai, pv }) {
  return <div className="label-row"><label>{children}</label>{ai && <Tag ai />}{pv && <Tag />}</div>;
}
function Star({ on, onClick }) {
  return <button type="button" className={`star ${on ? 'on' : ''}`} onClick={onClick} aria-label="Must do">{on ? '★' : '☆'}</button>;
}
function Box({ on, onClick }) {
  return <button type="button" className={`box ${on ? 'on' : ''}`} onClick={onClick} aria-label="Done">{on ? '✓' : ''}</button>;
}
function DayPicker({ days, onChange }) {
  const toggle = (d) => onChange(days.includes(d) ? days.filter((x) => x !== d) : [...days, d]);
  return (
    <div className="daybtns">
      {DAY_BTNS.map(([d, l]) => <button type="button" key={d} className={`daybtn ${days.includes(d) ? 'on' : ''}`} onClick={() => toggle(d)}>{l}</button>)}
    </div>
  );
}

// Pick ONE thing to start (same rules as the server's /api/start). No AI.
const SKIP_TYPES = ['break', 'meal', 'review'];
function pickTask(state, day, date, mins) {
  const open = sortBlocks(day.blocks).filter((b) => !b.done && !b.skipped && !SKIP_TYPES.includes(b.type));
  const inbox = (state.inbox || []).filter((t) => !t.done && t.snooze !== date);
  const asBlock = (b) => b && { src: 'block', id: b.id, title: b.title, detail: b.detail || '', important: !!b.important, block: b };
  const asTask = (t) => t && { src: 'inbox', id: t.id, title: t.text, detail: t.step || '', important: !!t.important, task: t };
  return asBlock(open.find((b) => b.important && toMin(b.end) <= mins))
    || asBlock(open.find((b) => toMin(b.start) <= mins && mins < toMin(b.end)))
    || asTask(inbox.find((t) => t.important))
    || asBlock(open.find((b) => toMin(b.end) <= mins && b.type === 'work'))
    || asBlock(open.find((b) => toMin(b.start) > mins && toMin(b.start) - mins <= 60))
    || asTask(inbox.slice().sort((a, b) => (a.created || 0) - (b.created || 0))[0])
    || asBlock(open.find((b) => toMin(b.start) > mins))
    || null;
}
// Focus runs until you stop it. Minutes are capped at 3 hours in case you forget.
const focusMins = (f, at = Date.now()) => Math.max(0, Math.min(180, Math.round((at - f.startedAt) / 60000)));
function closeFocusDay(d) {
  const f = d.focus;
  if (!f) return d;
  const mins = focusMins(f);
  return { ...d, focus: null, focusMins: (d.focusMins || 0) + mins, sessions: [...(d.sessions || []), { title: f.title, mins, at: f.startedAt }].slice(-30) };
}
const minsText = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ""}` : `${m} min`);
const timeOf = (ms) => new Date(ms).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: TZ }).toUpperCase();

function CopyLink({ label, text }) {
  const [state, setState] = useState('');
  async function copy() {
    try { await navigator.clipboard.writeText(text); setState('ok'); }
    catch {
      try {
        const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0';
        document.body.appendChild(t); t.focus(); t.select(); const ok = document.execCommand('copy'); t.remove();
        setState(ok ? 'ok' : 'fail');
      } catch { setState('fail'); }
    }
    setTimeout(() => setState(''), 2500);
  }
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ fontSize: 14, fontWeight: 600 }}>{label}</div>
      <div className="code" style={{ userSelect: 'all', WebkitUserSelect: 'all' }}>{text}</div>
      <button className={`btn ${state === 'ok' ? 'good' : 'ghost'}`} style={{ width: '100%', padding: '10px 14px' }} onClick={copy}>
        {state === 'ok' ? 'Copied ✓' : state === 'fail' ? "Couldn't copy: press and hold the link above, then choose Copy" : 'Copy link'}
      </button>
    </div>
  );
}

// Add / edit a task or a fixed-routine task (pops up from the bottom)
function TaskEditor({ editing, onSave, onDelete, onClose }) {
  const b = editing.block;
  const isRoutine = editing.mode === 'routine';
  const [title, setTitle] = useState(b.title || '');
  const [detail, setDetail] = useState(b.detail || '');
  const [start, setStart] = useState(b.start || '');
  const [end, setEnd] = useState(b.end || '');
  const [important, setImportant] = useState(!!b.important);
  const [when, setWhen] = useState(editing.when || 'today');
  const [days, setDays] = useState(b.days || []);
  const [err, setErr] = useState('');
  const noTime = when === 'list' && !isRoutine;
  function save() {
    if (!title.trim()) return setErr('Give the task a name.');
    if (!noTime) {
      if (!start || !end) return setErr('Pick a start and end time.');
      if (toMin(end) <= toMin(start)) return setErr('End time must be after the start time.');
    }
    if (isRoutine && !days.length) return setErr('Pick at least one day.');
    onSave({ title: title.trim(), detail: detail.trim(), start, end, important, when, days });
  }
  function setStartKeepLength(v) {
    if (start && end && v) setEnd(fromMin(toMin(v) + (toMin(end) - toMin(start))));
    setStart(v);
  }
  const heading = isRoutine ? (editing.isNew ? 'Add to fixed routine' : 'Edit fixed routine') : editing.isNew ? 'Add a task' : 'Edit task';
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head"><b>{heading}</b><button className="x" onClick={onClose}>✕</button></div>
        <label>What</label>
        <Field value={title} onChange={setTitle} placeholder="e.g. Film reel for the dating app" />

        {!isRoutine && (
          <>
            <label>When</label>
            <div className="seg">
              {[['today', 'Today'], ['tomorrow', 'Tomorrow'], ...(editing.isNew ? [['list', 'No time yet']] : [])].map(([id, l]) => (
                <button type="button" key={id} className={when === id ? 'on' : ''} onClick={() => setWhen(id)}>{l}</button>
              ))}
            </div>
          </>
        )}

        {!noTime && (
          <div className="row">
            <div style={{ flex: 1 }}><label>From</label><input type="time" value={start} onChange={(e) => setStartKeepLength(e.target.value)} /></div>
            <div style={{ flex: 1 }}><label>To</label><input type="time" value={end} onChange={(e) => setEnd(e.target.value)} /></div>
          </div>
        )}
        {noTime && <p className="muted" style={{ marginTop: 8 }}>Goes to your task list. The AI fits it in when it plans, or you can give it a time later.</p>}

        {(isRoutine || (editing.isNew && !noTime)) && (
          <>
            <label>Repeat</label>
            <div className="seg">
              {(isRoutine ? [] : [['once', 'Once']]).concat([['daily', 'Every day'], ['week', 'Weekdays']]).map(([id, l]) => {
                const on = id === 'once' ? !days.length : id === 'daily' ? sameSet(days, ALL_DAYS) : sameSet(days, WEEKDAYS);
                return <button type="button" key={id} className={on ? 'on' : ''} onClick={() => setDays(id === 'once' ? [] : id === 'daily' ? ALL_DAYS : WEEKDAYS)}>{l}</button>;
              })}
            </div>
            <DayPicker days={days} onChange={setDays} />
            {days.length > 0 && !isRoutine && <p className="muted" style={{ marginTop: 6 }}>Repeats {daysText(days)}. You'll find it under You → Fixed routine.</p>}
          </>
        )}
        {!isRoutine && !editing.isNew && b.routineId && <p className="muted" style={{ marginTop: 8 }}>This comes from your fixed routine. Changes here only affect this day. To change every week, go to You → Fixed routine.</p>}

        <label>First tiny step (optional, makes starting easier)</label>
        <input value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="e.g. Write the hook line in Notes" />

        <button type="button" className={`mustdo ${important ? 'on' : ''}`} onClick={() => setImportant(!important)}>
          <span>{important ? '★' : '☆'}</span>
          <div><b>Must do</b><div className="muted">If you skip it, Coach keeps reminding you and moves it to the next day.</div></div>
        </button>
        {err && <p className="err">{err}</p>}
        <button className="btn primary big" style={{ marginTop: 14 }} onClick={save}>{editing.isNew ? 'Add' : 'Save'}</button>
        {!editing.isNew && <button className="btn ghost danger" style={{ width: '100%', marginTop: 8 }} onClick={() => confirm(isRoutine ? 'Remove this from your fixed routine?' : 'Delete this task?') && onDelete()}>{isRoutine ? 'Remove from routine' : 'Delete task'}</button>}
      </div>
    </div>
  );
}

// ---------- App ----------
export default function App() {
  const [key, setKey] = useState(null);
  const [keyInput, setKeyInput] = useState('');
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('now');
  const [err, setErr] = useState('');
  const [tick, setTick] = useState(clock());
  const [voice, setVoice] = useState(false);
  const [editing, setEditing] = useState(null);
  const [showTomorrow, setShowTomorrow] = useState(false);
  const [rescue, setRescue] = useState(false);
  const [toast, setToast] = useState('');
  const lastSpoken = useRef('');
  const wake = useRef(null);

  useEffect(() => { setKey(localStorage.getItem('coachKey') || ''); }, []);
  useEffect(() => { const t = setInterval(() => setTick(clock()), 10000); return () => clearInterval(t); }, []);
  useEffect(() => { window.speechSynthesis?.getVoices(); }, []);
  useEffect(() => {
    const u = () => unlockAudio();
    window.addEventListener('pointerdown', u, { once: true });
    window.addEventListener('keydown', u, { once: true });
    return () => { window.removeEventListener('pointerdown', u); window.removeEventListener('keydown', u); };
  }, []);
  useEffect(() => { if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {}); }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 3500); return () => clearTimeout(t); }, [toast]);

  const api = useCallback(async (path, opts = {}) => {
    const res = await fetch(path, { ...opts, headers: { 'Content-Type': 'application/json', 'x-coach-key': key || '', ...(opts.headers || {}) } });
    const json = await res.json().catch(() => ({}));
    if (res.status === 401) { localStorage.removeItem('coachKey'); setKey(''); throw new Error('Wrong key'); }
    if (!res.ok) throw new Error(json.error || `Error ${res.status}`);
    return json;
  }, [key]);

  const load = useCallback(async () => {
    try { setData(await api('/api/state')); setErr(''); } catch (e) { setErr(e.message); }
  }, [api]);

  useEffect(() => { if (key) load(); }, [key, load]);
  useEffect(() => {
    if (!key) return;
    const t = setInterval(load, 60000);
    const v = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', v);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', v); };
  }, [key, load]);

  const state = data?.state;
  const today = tick.date;
  const tomorrow = addDays(today, 1);
  const dayOf = (date) => ({ ...emptyDay(date), ...(state?.days?.[date] || {}) });
  const todayBlocks = sortBlocks(state?.days?.[today]?.blocks);
  const current = todayBlocks.find((b) => toMin(b.start) <= tick.mins && tick.mins < toMin(b.end));
  const silent = silentOn(state?.settings);
  const say = (t) => { if (!silent) speak(t); };

  useEffect(() => {
    if (!voice || !current || silent) return;
    if (lastSpoken.current === current.id) return;
    lastSpoken.current = current.id;
    speak(`It's ${nice(tick.hm)}. Time for ${current.title}. ${current.detail || ''}`);
  }, [voice, current, tick.hm, silent]);

  async function toggleVoice() {
    const on = !voice;
    setVoice(on);
    if (on) {
      speak("Okay. I'll talk you through the day while this screen is open.");
      lastSpoken.current = current?.id || '';
      try { wake.current = await navigator.wakeLock?.request('screen'); } catch {}
    } else { try { await wake.current?.release(); } catch {} }
  }

  // One save path for everything: updates the screen at once, then the database.
  async function commit(patch) {
    setData((x) => {
      const st = { ...x.state };
      if (patch.days) { st.days = { ...st.days }; for (const d of patch.days) st.days[d.date] = d; }
      if (patch.routines) st.routines = patch.routines;
      if (patch.inbox) st.inbox = patch.inbox;
      if (patch.ideas) st.ideas = patch.ideas;
      if (patch.settings) st.settings = { ...st.settings, ...patch.settings };
      if (patch.profile) st.profile = { ...st.profile, ...patch.profile };
      if (typeof patch.courageLevel === 'number') st.courageLevel = Math.min(10, Math.max(1, patch.courageLevel));
      if (typeof patch.courageTries === 'number') st.courageTries = patch.courageTries;
      return { ...x, state: st };
    });
    await api('/api/state', { method: 'PUT', body: JSON.stringify(patch) }).catch((e) => setErr(e.message));
  }

  const patchDay = (date, p) => commit({ days: [{ ...dayOf(date), ...p }] });
  const setBlock = (date, id, p) => { const d = dayOf(date); commit({ days: [{ ...d, blocks: d.blocks.map((b) => (b.id === id ? { ...b, ...p } : b)) }] }); };
  const setInbox = (id, p) => commit({ inbox: state.inbox.map((t) => (t.id === id ? { ...t, ...p } : t)) });
  const removeBlock = (date, b) => {
    const d = dayOf(date);
    commit({ days: [{ ...d, blocks: d.blocks.filter((x) => x.id !== b.id), skipRoutines: b.routineId ? [...(d.skipRoutines || []), b.routineId] : d.skipRoutines || [] }] });
  };
  // Change a task wherever it lives (today's plan or the task list).
  const setTask = (t, p) => (t.src === 'inbox' ? setInbox(t.id, p) : setBlock(today, t.id, p));
  const dropTask = (t) => (t.src === 'inbox' ? commit({ inbox: state.inbox.filter((x) => x.id !== t.id) }) : removeBlock(today, t.block || { id: t.id }));

  // Start a 10-minute focus on one task (or let the server pick). Counts as "started".
  async function startTask(t, mins = 10) {
    setRescue(false);
    try {
      const r = await api('/api/start', { method: 'POST', body: JSON.stringify(t ? { src: t.src, id: t.id, mins } : { mins }) });
      await load();
      say(r.say);
      if (!r.focus) setToast(r.say);
    } catch (e) { setErr(e.message); }
  }
  const endFocus = (p = {}) => commit({ days: [{ ...closeFocusDay(dayOf(today)), ...p }] });

  // Put a routine's tasks into today and tomorrow (replacing any unfinished copies).
  function routineDays(routines) {
    return [today, tomorrow].map((date) => {
      const d = dayOf(date);
      let blocks = d.blocks.filter((b) => !b.routineId || b.done || routines.some((r) => r.id === b.routineId));
      for (const r of routines) {
        const doneCopy = blocks.some((b) => b.routineId === r.id && b.done);
        blocks = blocks.filter((b) => b.routineId !== r.id || b.done);
        if (doneCopy || !r.days.includes(wday(date)) || (d.skipRoutines || []).includes(r.id)) continue;
        if (date === today && toMin(r.end) <= tick.mins) continue;
        blocks.push({ id: `r-${r.id}-${date}`, routineId: r.id, title: r.title, detail: r.detail || '', start: r.start, end: r.end, important: !!r.important, type: 'personal', done: false, source: 'routine' });
      }
      return { ...d, blocks: sortBlocks(blocks) };
    });
  }
  function saveRoutine(r, extra = {}) {
    const list = state.routines || [];
    const routines = list.some((x) => x.id === r.id) ? list.map((x) => (x.id === r.id ? r : x)) : [...list, r];
    commit({ routines, days: routineDays(routines), ...extra });
  }
  function deleteRoutine(r) {
    const routines = (state.routines || []).filter((x) => x.id !== r.id);
    commit({ routines, days: routineDays(routines) });
  }

  function openNew(when = 'today', prefill = {}) {
    const s = when === 'today' ? Math.ceil((tick.mins + 1) / 15) * 15 : 9 * 60;
    setEditing({ isNew: true, when, block: { start: fromMin(s), end: fromMin(s + 30), ...prefill } });
  }
  const editBlock = (date, b) => setEditing({ isNew: false, when: date === tomorrow ? 'tomorrow' : 'today', date, block: b });
  const editRoutine = (r) => setEditing({ mode: 'routine', isNew: !r, block: r || { start: '07:00', end: '08:00', days: WEEKDAYS } });

  function saveEdit(r) {
    const ed = editing;
    const inboxAfter = ed.block.fromInbox ? state.inbox.filter((t) => t.id !== ed.block.fromInbox) : null;
    const extra = inboxAfter ? { inbox: inboxAfter } : {};
    if (ed.mode === 'routine') {
      saveRoutine({ id: ed.block.id || uid(), title: r.title, detail: r.detail, start: r.start, end: r.end, important: r.important, days: r.days });
    } else if (r.when === 'list') {
      commit({ inbox: [...(inboxAfter || state.inbox), { id: uid(), text: r.title, step: r.detail, important: r.important, done: false, created: Date.now() }] });
    } else if (ed.isNew && r.days.length) {
      saveRoutine({ id: uid(), title: r.title, detail: r.detail, start: r.start, end: r.end, important: r.important, days: r.days }, extra);
    } else {
      const date = r.when === 'tomorrow' ? tomorrow : today;
      const blk = { type: 'work', done: false, source: 'manual', ...ed.block, title: r.title, detail: r.detail, start: r.start, end: r.end, important: r.important, id: ed.block.id || uid() };
      // Moving a task from today to tomorrow counts as putting it off.
      if (ed.date === today && date === tomorrow) { blk.skips = (blk.skips || 0) + 1; blk.skipped = false; }
      delete blk.fromInbox;
      const days = [];
      if (ed.date && ed.date !== date) { const old = dayOf(ed.date); days.push({ ...old, blocks: old.blocks.filter((x) => x.id !== blk.id) }); }
      const d = dayOf(date);
      days.push({ ...d, blocks: sortBlocks([...d.blocks.filter((x) => x.id !== blk.id), blk]) });
      commit({ days, ...extra });
    }
    setEditing(null);
  }
  function deleteEdit() {
    const ed = editing;
    if (ed.mode === 'routine') deleteRoutine(ed.block);
    else removeBlock(ed.date, ed.block);
    setEditing(null);
  }

  if (key === null) return null;
  if (!key) {
    return (
      <div className="wrap" style={{ paddingTop: 60 }}>
        <h1 className="h1">Coach</h1>
        <p className="sub">Your personal coach and co-founder. Enter the APP_SECRET you set on Vercel.</p>
        <input type="password" value={keyInput} onChange={(e) => setKeyInput(e.target.value)} placeholder="Secret" style={{ marginTop: 16 }} />
        <button className="btn primary big" style={{ marginTop: 12 }} onClick={() => { localStorage.setItem('coachKey', keyInput); setKey(keyInput); }}>Unlock</button>
      </div>
    );
  }
  if (!state) return <div className="wrap center" style={{ paddingTop: 80 }}>{err ? <p className="err">{err}</p> : <span className="spin">◐</span>}</div>;

  const tDay = dayOf(today);
  const focus = tDay.focus;
  const shared = { state, today, tomorrow, dayOf, tick, current, setBlock, setInbox, setTask, dropTask, removeBlock, editBlock, openNew, editRoutine, commit, patchDay, api, load, setErr, setTab, startTask, setRescue, say, setToast };

  return (
    <>
      {focus ? (
        <FocusScreen {...shared} focus={focus} endFocus={endFocus} />
      ) : rescue ? (
        <RescueScreen {...shared} onClose={() => setRescue(false)} />
      ) : (
        <>
          <div className="wrap">
            {err && <p className="err" onClick={() => setErr('')}>{err} ✕</p>}
            {tab === 'now' && <NowTab {...shared} />}
            {tab === 'plan' && <PlanTab {...shared} {...{ setEditing, showTomorrow, setShowTomorrow }} />}
            {tab === 'coach' && <CoachTab {...shared} goTomorrow={() => { setShowTomorrow(true); setTab('plan'); }} />}
            {tab === 'you' && <YouTab {...shared} keyVal={key} ladder={data.ladder || []} {...{ voice, toggleVoice }} />}
          </div>
          <nav className="tabs">
            {[['now', 'Now', <><circle key="a" cx="12" cy="12" r="9" /><circle key="b" cx="12" cy="12" r="3" /></>],
              ['plan', 'Plan', <path key="a" d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />],
              ['coach', 'Coach', <path key="a" d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />],
              ['you', 'You', <><circle key="a" cx="12" cy="8" r="4" /><path key="b" d="M4 21a8 8 0 0 1 16 0" /></>]].map(([id, l, icon]) => (
              <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">{icon}</svg>{l}
              </button>
            ))}
          </nav>
        </>
      )}
      {editing && <TaskEditor key={editing.block.id || 'new'} editing={editing} onSave={saveEdit} onDelete={deleteEdit} onClose={() => setEditing(null)} />}
      {toast && <div className="toast" onClick={() => setToast('')}>{toast}</div>}
    </>
  );
}

// Silent switch: also stops the spoken Shortcuts
function SilentSwitch({ settings, commit }) {
  const [open, setOpen] = useState(false);
  const on = silentOn(settings);
  const set = (hours) => { commit({ settings: { quiet: true, quietUntil: hours ? Date.now() + hours * 3600000 : null } }); setOpen(false); };
  const until = settings.quietUntil ? timeOf(settings.quietUntil) : '';
  return (
    <div className="silent">
      <button className={`chip-btn ${on ? 'on' : ''}`} onClick={() => (on ? commit({ settings: { quiet: false, quietUntil: null } }) : setOpen(!open))}>
        <span className={`dot ${on ? 'off' : ''}`} />{on ? `Silent${until ? ` until ${until}` : ''}` : 'Voice on'}
      </button>
      {open && !on && (
        <div className="silent-opts">
          <span className="hint">Go silent for</span>
          <button className="pill" onClick={() => set(1)}>1 hour</button>
          <button className="pill" onClick={() => set(3)}>3 hours</button>
          <button className="pill" onClick={() => set(0)}>Until I turn it off</button>
        </div>
      )}
    </div>
  );
}

// ---------- NOW ----------
function NowTab({ state, today, dayOf, tick, current, setTask, dropTask, editBlock, commit, patchDay, startTask, setRescue, setTab, setToast }) {
  const day = dayOf(today);
  const blocks = sortBlocks(day.blocks);
  const [smaller, setSmaller] = useState(null);
  const [step, setStep] = useState('');
  const greet = tick.mins < 720 ? 'Good morning' : tick.mins < 1020 ? 'Good afternoon' : 'Good evening';
  const picked = pickTask(state, day, today, tick.mins);
  const isCur = current && !current.done && !current.skipped && !SKIP_TYPES.includes(current.type);
  const hero = isCur ? { src: 'block', id: current.id, title: current.title, detail: current.detail || '', important: !!current.important, block: current } : picked;
  const next = blocks.find((b) => toMin(b.start) > tick.mins && !b.done && b.id !== hero?.id);
  const missed = blocks.filter((b) => !b.done && toMin(b.end) <= tick.mins && !SKIP_TYPES.includes(b.type) && b.id !== hero?.id);
  const avoided = [
    ...blocks.filter((b) => !b.done && (b.skips || 0) >= 3).map((b) => ({ src: 'block', id: b.id, title: b.title, skips: b.skips, block: b })),
    ...state.inbox.filter((t) => !t.done && (t.skips || 0) >= 3).map((t) => ({ src: 'inbox', id: t.id, title: t.text, skips: t.skips, task: t })),
  ][0];
  const finished = blocks.filter((b) => b.done).length + (day.extraDone || 0);
  const onBreak = day.breakUntil && day.breakUntil > Date.now();
  const courage = day.courage?.[0];
  const lvl = state.courageLevel || 1;
  const tries = state.courageTries || 0;

  function notNow(t) {
    if (t.src === 'block') setTask(t, { skipped: true, skips: (t.block?.skips || 0) + 1 });
    else setTask(t, { snooze: today, skips: (t.task?.skips || 0) + 1 });
  }
  function doneNow(t) {
    if (t.src === 'block') setTask(t, { done: true });
    else { setTask(t, { done: true }); patchDay(today, { extraDone: (day.extraDone || 0) + 1 }); }
  }
  function saveSmaller(t) {
    if (!step.trim()) return;
    const p = t.src === 'block' ? { detail: step.trim(), skips: 0, skipped: false } : { step: step.trim(), skips: 0, snooze: null };
    setTask(t, p);
    setSmaller(null); setStep('');
    startTask({ ...t, detail: step.trim() });
  }
  function tried() {
    const n = tries + 1;
    const d = { ...day, courage: day.courage.map((c, i) => (i === 0 ? { ...c, done: true } : c)), courageTries: (day.courageTries || 0) + 1 };
    if (n >= 5 && lvl < 10) {
      commit({ days: [d], courageTries: 0, courageLevel: lvl + 1 });
      setToast(`Level up! You're on courage level ${lvl + 1} from tomorrow.`);
    } else {
      commit({ days: [d], courageTries: n });
      setToast('That counts. Trying is the rep.');
    }
  }

  return (
    <>
      <div className="row-between">
        <SilentSwitch settings={state.settings} commit={commit} />
        <button className={`chip-btn ${day.mvd ? 'gold' : ''}`} onClick={() => patchDay(today, { mvd: !day.mvd })}>{day.mvd ? '🔋 Low-energy day · on' : '🔋 Low-energy day'}</button>
      </div>

      <h1 className="h1" style={{ marginTop: 14 }}>{greet}, {state.profile.name}</h1>
      <div className="stats">
        <div className="stat"><b style={{ color: 'var(--accent)' }}>{day.started || 0}</b><span>started today</span></div>
        <div className="stat"><b style={{ color: 'var(--star)' }}>{minsText((day.focusMins || 0) + (day.focus ? focusMins(day.focus) : 0))}</b><span>focused</span></div>
        <div className="stat"><b style={{ color: 'var(--good)' }}>{finished}</b><span>finished</span></div>
      </div>

      {day.urgeUntil && day.urgeUntil > Date.now() - 30 * 60000 && (
        <div className="banner calm" onClick={() => patchDay(today, { urgeUntil: null })}>
          {day.urgeUntil > Date.now() ? `Urge check at ${timeOf(day.urgeUntil)}. Do something else till then.` : 'Urge check: still want it? Usually it has passed. Tap to clear.'}
        </div>
      )}
      {onBreak && <div className="banner calm">Planned break until {timeOf(day.breakUntil)}. Guilt-free. Then tap Start.</div>}

      {avoided && !day.mvd && (
        <div className="avoid">
          <div className="avoid-k">You've pushed this {avoided.skips} times</div>
          <div className="avoid-t">{avoided.title}</div>
          {smaller === avoided.id ? (
            <div style={{ marginTop: 10 }}>
              <Field value={step} onChange={setStep} placeholder="Tiniest first step? e.g. open Canva" onEnter={() => saveSmaller(avoided)} />
              <button className="btn gold" style={{ width: '100%', marginTop: 8 }} onClick={() => saveSmaller(avoided)}>Save and start 10 min</button>
            </div>
          ) : (
            <div className="row" style={{ marginTop: 10 }}>
              <button className="btn gold sm" onClick={() => startTask(avoided)}>10 min now</button>
              <button className="btn gold-ghost sm" onClick={() => { setSmaller(avoided.id); setStep(''); }}>Make smaller</button>
              <button className="btn gold-ghost sm" onClick={() => confirm(`Drop "${avoided.title}" for good?`) && dropTask(avoided)}>Drop it</button>
            </div>
          )}
        </div>
      )}

      {hero ? (
        <div className="hero">
          <div className="hero-top">
            <span className="hero-k">{isCur ? 'RIGHT NOW' : 'DO THIS NEXT'}{hero.important && <span className="imp-tag">★ MUST DO</span>}</span>
            {hero.block && <span className="hero-time">{range(hero.block)}</span>}
          </div>
          <h2 className="hero-title">{hero.title}</h2>
          {hero.detail && <p className="hero-detail"><span>First step:</span> {hero.detail}</p>}
          {smaller === hero.id ? (
            <div style={{ marginTop: 14 }}>
              <Field value={step} onChange={setStep} placeholder="Tiniest first step?" onEnter={() => saveSmaller(hero)} />
              <button className="btn primary" style={{ width: '100%', marginTop: 8 }} onClick={() => saveSmaller(hero)}>Save and start 10 min</button>
            </div>
          ) : (
            <>
              <button className="btn primary start" onClick={() => startTask(hero)}>▶&nbsp; Start · just 10 minutes</button>
              <div className="row" style={{ marginTop: 8 }}>
                <button className="btn good-ghost sm" onClick={() => doneNow(hero)}>✓ Already done</button>
                <button className="btn ghost sm" onClick={() => notNow(hero)}>Not now</button>
              </div>
              {!hero.detail && <button className="link" onClick={() => { setSmaller(hero.id); setStep(''); }}>Feels too big? Make it smaller →</button>}
            </>
          )}
          {hero.block && isCur && <p className="hero-finish">Finish by {nice(hero.block.end)}</p>}
        </div>
      ) : (
        <div className="hero">
          <span className="hero-k">NOTHING OPEN</span>
          <h2 className="hero-title">Add one thing you've been putting off.</h2>
          <button className="btn primary start" onClick={() => setTab('plan')}>Add a task →</button>
        </div>
      )}

      {day.mvd ? (
        <div className="card">
          <p className="lbl">Low-energy day · just these 3</p>
          <div className="mvd"><span>1</span>{hero ? hero.title : 'One important task'}</div>
          <div className="mvd"><span>2</span>Eat, shower, 20-minute walk</div>
          <div className="mvd"><span>3</span>{courage ? courage.text : 'One small courage rep'}</div>
          <p className="hint" style={{ marginTop: 10 }}>Done these three? The day counts. Everything else is a bonus.</p>
        </div>
      ) : (
        <>
          {next && (
            <div className="section">
              <p className="lbl">Up next</p>
              <div className="mini" onClick={() => editBlock(today, next)}>
                <span className="mini-when">{nice(next.start)}</span>
                <div className="mini-body">
                  <div className="mini-title">{next.important && <span className="star-ic">★ </span>}{next.title}</div>
                  <div className="mini-sub">{next.routineId ? '↻ Routine' : next.detail || range(next)}</div>
                </div>
              </div>
            </div>
          )}
          {missed.length > 0 && (
            <div className="section">
              <p className="lbl">Still open from earlier</p>
              {missed.slice(0, 4).map((b) => (
                <div key={b.id} className={`mini ${b.important ? 'imp' : ''}`}>
                  <Box on={false} onClick={() => setTask({ src: 'block', id: b.id }, { done: true })} />
                  <div className="mini-body" onClick={() => editBlock(today, b)}>
                    <div className="mini-title">{b.important && <span className="star-ic">★ </span>}{b.title}</div>
                    <div className={`mini-sub ${b.important ? 'gold' : ''}`}>{b.skipped ? 'You said not now' : b.important ? "Must do. Don't skip this one." : `Was ${range(b)}`}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <button className="btn danger-soft big" onClick={() => setRescue(true)}>I'm getting distracted</button>

      {courage && (
        <div className="card">
          <div className="row-between"><p className="lbl" style={{ margin: 0 }}>Courage rep · level {lvl}</p><span className="hint">{tries} of 5 tries</span></div>
          <p className="big-text">{courage.text}</p>
          <button className="btn gold-soft" style={{ width: '100%' }} onClick={tried}>{courage.done ? 'Tried ✓ · tried again?' : 'I tried it'}</button>
          <p className="hint" style={{ marginTop: 8 }}>Awkward or ignored still counts. Trying is the rep. 5 tries moves you up a level.</p>
        </div>
      )}
    </>
  );
}

// ---------- FOCUS (after Start): keeps counting until you stop ----------
function FocusScreen({ state, today, dayOf, focus, endFocus, setTask, setRescue, tick, say, commit, patchDay }) {
  const [smaller, setSmaller] = useState(false);
  const [step, setStep] = useState('');
  const spokeTen = useRef(false);
  void tick; // re-renders every few seconds
  const now = Date.now();
  const worked = focusMins(focus, now);
  const past = now >= focus.endsAt; // first 10 minutes done
  const pct = past ? 1 : Math.min(1, (now - focus.startedAt) / Math.max(1, focus.endsAt - focus.startedAt));
  const C = 2 * Math.PI * 86;
  useEffect(() => {
    if (past && !spokeTen.current) { spokeTen.current = true; say("Ten minutes done. That's a start. Keep going, I'm counting."); }
  }, [past]); // eslint-disable-line react-hooks/exhaustive-deps
  const t = { src: focus.src, id: focus.id };
  function finished() {
    const d = closeFocusDay(dayOf(today));
    if (focus.src === 'block') {
      commit({ days: [{ ...d, blocks: d.blocks.map((b) => (b.id === focus.id ? { ...b, done: true, skipped: false } : b)) }] });
    } else {
      commit({ inbox: state.inbox.map((x) => (x.id === focus.id ? { ...x, done: true } : x)), days: [{ ...d, extraDone: (d.extraDone || 0) + 1 }] });
    }
    say(`Done. ${worked} minutes of real work.`);
  }
  function saveSmaller() {
    if (!step.trim()) return;
    setTask(t, focus.src === 'block' ? { detail: step.trim() } : { step: step.trim() });
    // Keep counting from the same start; give the new step a fresh 10 minutes.
    patchDay(today, { focus: { ...focus, detail: step.trim(), endsAt: Date.now() + 10 * 60000 } });
    spokeTen.current = false;
    setSmaller(false);
  }
  return (
    <div className="focus">
      <div className="row-between">
        <span className="hero-k">FOCUS · ONE THING</span>
        <button className="link" style={{ marginTop: 0, color: 'var(--t3)' }} onClick={() => endFocus()}>■ Stop</button>
      </div>
      <div className="focus-mid">
        <svg width="200" height="200" viewBox="0 0 200 200" aria-hidden="true">
          <circle cx="100" cy="100" r="86" fill="none" stroke="#232838" strokeWidth="10" />
          <circle cx="100" cy="100" r="86" fill="none" stroke={past ? '#3ECF8E' : '#8B9CFF'} strokeWidth="10" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} transform="rotate(-90 100 100)" />
          <text x="100" y="92" textAnchor="middle" fill="#B4BAC6" fontFamily="Inter, sans-serif" fontWeight="600" fontSize="15">{past ? 'Working' : 'First 10 min'}</text>
          <text x="100" y="128" textAnchor="middle" fill="#F3F4F6" fontFamily="Space Grotesk, sans-serif" fontWeight="700" fontSize="34">{past ? minsText(worked) : `till ${timeOf(focus.endsAt).replace(' AM', '').replace(' PM', '')}`}</text>
        </svg>
        <h1 className="focus-title">{focus.title}</h1>
        {focus.detail && <p className="hero-detail" style={{ textAlign: 'center' }}><span>Start with:</span> {focus.detail}</p>}
        <p className="hint center">{past ? "10 minutes done. I'll keep counting until you tap a button." : "Phone face down. Only this. I'll keep counting after 10 minutes."}</p>
      </div>

      {smaller ? (
        <div style={{ marginTop: 12 }}>
          <Field value={step} onChange={setStep} placeholder="Tiniest next step? e.g. write one line" onEnter={saveSmaller} />
          <button className="btn primary" style={{ width: '100%', marginTop: 8 }} onClick={saveSmaller}>Save, keep going</button>
        </div>
      ) : (
        <div style={{ marginTop: 12 }}>
          <button className="btn good big" onClick={finished}>✓ Finished the task</button>
          <button className="btn ghost" style={{ width: '100%', marginTop: 8 }} onClick={() => { endFocus(); say(`Paused. ${worked} minutes logged.`); }}>Done for now · log {minsText(worked)}</button>
          <div className="row" style={{ marginTop: 8 }}>
            <button className="btn ghost sm" onClick={() => { setSmaller(true); setStep(''); }}>I'm stuck: make it smaller</button>
            <button className="btn danger-soft sm" onClick={() => { endFocus(); setRescue(true); }}>Distracted</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- I'M DISTRACTED (no AI) ----------
// Resets rotate so the same one doesn't come back until you've seen them all.
function nextReset(kind) {
  const all = RESETS[kind].map((_, i) => i);
  let seen = {};
  try { seen = JSON.parse(localStorage.getItem('coachResets') || '{}'); } catch {}
  let used = (seen[kind] || []).filter((i) => i < all.length);
  if (used.length >= all.length) used = [];
  const left = all.filter((i) => !used.includes(i));
  const pick = left[Math.floor(Math.random() * left.length)];
  seen[kind] = [...used, pick];
  try { localStorage.setItem('coachResets', JSON.stringify(seen)); } catch {}
  return pick;
}
function RescueScreen({ state, today, dayOf, tick, api, load, startTask, patchDay, onClose, say, setErr }) {
  const [kind, setKind] = useState('');
  const [idx, setIdx] = useState(0);
  const [tip] = useState(() => Math.floor(Math.random() * 100));
  const [task] = useState(() => pickTask(state, dayOf(today), today, tick.mins));
  const steps = kind ? RESETS[kind][idx] : [];
  async function choose(k) {
    const i = nextReset(k);
    setKind(k); setIdx(i);
    say(RESETS[k][i].join(' '));
    try { await api('/api/distracted', { method: 'POST', body: JSON.stringify({ kind: k }) }); load(); }
    catch (e) { setErr(e.message); }
  }
  function another() { const i = nextReset(kind); setIdx(i); say(RESETS[kind][i].join(' ')); }
  // Pattern over the last 7 days: how many slips, when, and what kind.
  const week = Object.entries(state.days || {}).filter(([d]) => d > addDays(today, -7)).flatMap(([, d]) => d.slips || []);
  const bucket = (hm) => { const h = +hm.slice(0, 2); return h < 12 ? 'mornings' : h < 15 ? '12–3 PM' : h < 18 ? '3–6 PM' : h < 21 ? '6–9 PM' : 'late night'; };
  const top = (arr) => Object.entries(arr.reduce((m, x) => ((m[x] = (m[x] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1])[0]?.[0];
  const when = top(week.map((s) => bucket(s.hm)));
  const what = KINDS.find((k) => k[0] === top(week.map((s) => s.kind)))?.[2]?.toLowerCase();
  const tips = kind ? HARDER[kind] : [];
  return (
    <div className="wrap">
      <button className="link" style={{ marginTop: 0 }} onClick={onClose}>‹ Back</button>
      <h1 className="h1" style={{ marginTop: 12 }}>Good catch.</h1>
      <p className="sub">Noticing it is the hard part. What's pulling you?</p>
      <div className="kinds">
        {KINDS.map(([k, e, l]) => <button key={k} className={`kind ${kind === k ? 'on' : ''}`} onClick={() => choose(k)}><span>{e}</span>{l}</button>)}
      </div>
      {kind && (
        <div className="hero">
          <div className="row-between"><span className="hero-k">2-MINUTE RESET</span><button className="link" style={{ marginTop: 0 }} onClick={another}>↻ Another idea</button></div>
          <ol className="steps">{steps.map((x) => <li key={x}>{x}</li>)}</ol>
          {kind === 'urge' && state.profile.mission && (
            <div className="why"><span>Remember why</span>{state.profile.mission}</div>
          )}
          {kind === 'tired' ? (
            <>
              <button className="btn primary start" onClick={() => { patchDay(today, { mvd: true }); onClose(); }}>Switch to a low-energy day</button>
              {task && <button className="btn ghost" style={{ width: '100%', marginTop: 8 }} onClick={() => startTask(task)}>Just 10 min on {task.title}</button>}
            </>
          ) : (
            <>
              {task
                ? <button className="btn primary start" onClick={() => startTask(task)}>▶ Back to: {task.title}</button>
                : <button className="btn primary start" onClick={onClose}>Back to Now</button>}
              {['urge', 'scroll', 'tv'].includes(kind) && (
                <button className="btn ghost" style={{ width: '100%', marginTop: 8 }} onClick={() => { patchDay(today, { urgeUntil: Date.now() + 10 * 60000 }); onClose(); }}>Wait 10 minutes first, then decide</button>
              )}
              {kind !== 'urge' && (
                <button className="btn ghost" style={{ width: '100%', marginTop: 8 }} onClick={() => { patchDay(today, { breakUntil: Date.now() + 20 * 60000 }); onClose(); }}>Planned break: 20 min, guilt-free</button>
              )}
            </>
          )}
        </div>
      )}
      {kind && tips.length > 0 && (
        <div className="card">
          <p className="lbl" style={{ marginLeft: 0 }}>Make it harder next time</p>
          <p style={{ margin: 0, lineHeight: 1.5 }}>{tips[tip % tips.length]}</p>
        </div>
      )}
      {week.length > 0 && (
        <div className="card">
          <p className="lbl" style={{ marginLeft: 0 }}>This week</p>
          <p style={{ margin: 0, lineHeight: 1.5 }}>{week.length} slip{week.length > 1 ? 's' : ''}, mostly <b>{when}</b>{what ? <>, mostly <b>{what}</b></> : null}. Plan something active for that time.</p>
        </div>
      )}
      <p className="tagline"><Tag /><span>What you pick here is never sent to the AI.</span></p>
    </div>
  );
}

// ---------- PLAN ----------
function Timeline({ date, blocks, tick, isToday, setBlock, removeBlock, editBlock }) {
  if (!blocks.length) return <p className="hint">Nothing yet. Add tasks yourself, or let the AI plan it once.</p>;
  return blocks.map((b) => {
    const isCur = isToday && toMin(b.start) <= tick.mins && tick.mins < toMin(b.end);
    const late = isToday && !b.done && toMin(b.end) <= tick.mins;
    return (
      <div key={b.id} className={`blk ${isCur ? 'cur' : ''} ${b.done ? 'done' : ''}`}>
        <Box on={b.done} onClick={() => setBlock(date, b.id, { done: !b.done })} />
        <div className="blk-time">{nice(b.start)}<br />{nice(b.end)}</div>
        <div className="blk-body" onClick={() => editBlock(date, b)}>
          {isCur && <div className="now-k">NOW</div>}
          <div className="ti">{b.important && <span className="star-ic">★ </span>}{b.title}</div>
          <div className="de">{b.routineId ? `↻ Routine${b.detail ? ' · ' + b.detail : ''}` : late ? (b.skips ? `Pushed ${b.skips}× · still to do` : 'Missed · still to do') : b.detail}</div>
        </div>
        <Star on={b.important} onClick={() => setBlock(date, b.id, { important: !b.important })} />
        <button className="x" aria-label="Delete" onClick={() => confirm(`Delete "${b.title}"?`) && removeBlock(date, b)}>✕</button>
      </div>
    );
  });
}

function AiPlanBox({ which, day, hasTasks, api, load, setErr, say, setTab }) {
  const [extra, setExtra] = useState('');
  const [busy, setBusy] = useState(false);
  const plans = day.plans || 0;
  const replan = plans >= 1;
  if (plans >= 3) {
    return (
      <div className="aibox">
        <p style={{ margin: 0, fontWeight: 600 }}>Planned 3 times already. No more planning today.</p>
        <p className="hint">The plan is good enough. Doing beats re-planning.</p>
        <button className="btn primary" style={{ width: '100%' }} onClick={() => setTab('now')}>Go to Now and start →</button>
      </div>
    );
  }
  async function plan() {
    if (replan && !extra.trim()) return setErr('Write what changed first.');
    setBusy(true);
    try { const r = await api('/api/plan', { method: 'POST', body: JSON.stringify({ extra, which }) }); await load(); if (which === 'today') say(r.day.briefing); setExtra(''); }
    catch (e) { setErr(`Planning failed: ${e.message}`); }
    setBusy(false);
  }
  return (
    <div className="aibox">
      <div className="row-between"><b className="ai-k">✦ {replan ? 'Re-plan with AI' : 'Plan with AI'}</b><Tag ai /></div>
      <p className="hint" style={{ margin: '6px 0 8px' }}>{replan ? 'Already planned once. Tell the coach what changed.' : 'Optional. Plans once, around your routine and tasks.'} Task names, project names and this note go to the AI.</p>
      <Field area value={extra} onChange={setExtra} placeholder={replan ? 'What changed? e.g. Gym moved to evening' : which === 'today' ? "Anything about today? What's urgent…" : 'Anything about tomorrow? Meetings, plans…'} />
      <button className="btn ai" style={{ width: '100%', marginTop: 8 }} disabled={busy || (replan && !extra.trim())} onClick={plan}>
        {busy ? 'Planning…' : replan ? `Re-plan ${which === 'today' ? 'rest of today' : 'tomorrow'} (${3 - plans} of 3 left)` : `Plan ${which} with AI`}
      </button>
      {!hasTasks && which === 'today' && <p className="hint" style={{ marginBottom: 0 }}>You don't need a plan to start. Now → Start works with just your task list.</p>}
    </div>
  );
}

function MorningMessage({ day, commit, say }) {
  const [text, setText] = useState(day.briefing || '');
  const [saved, setSaved] = useState(false);
  useEffect(() => { setText(day.briefing || ''); }, [day.briefing]);
  return (
    <div style={{ marginTop: 16 }}>
      <LabelRow pv>Morning message</LabelRow>
      <p className="hint" style={{ marginTop: 0 }}>Your phone reads this out with the morning shortcut.</p>
      <Field area value={text} onChange={(v) => { setText(v); setSaved(false); }} placeholder="Plan tomorrow with AI to get a message, or write your own." />
      <div className="row" style={{ marginTop: 8 }}>
        <button className="btn ghost" onClick={() => speak(text)}>🔊 Play</button>
        <button className="btn primary" onClick={() => { commit({ days: [{ ...day, briefing: text }] }); setSaved(true); }}>{saved ? 'Saved ✓' : 'Save message'}</button>
      </div>
    </div>
  );
}

function PlanTab({ state, today, tomorrow, dayOf, tick, setBlock, removeBlock, editBlock, openNew, commit, api, load, setErr, say, setTab, setEditing, showTomorrow, setShowTomorrow }) {
  const [task, setTask] = useState('');
  const [warn, setWarn] = useState(false);
  const [idea, setIdea] = useState('');
  const tDay = dayOf(today);
  const mDay = dayOf(tomorrow);
  const tBlocks = sortBlocks(tDay.blocks);
  const mBlocks = sortBlocks(mDay.blocks);
  const open = state.inbox.filter((t) => !t.done);
  const ideas = state.ideas || [];
  const addTask = (force) => {
    if (!task.trim()) return;
    if (!force && open.length >= 5) { setWarn(true); return; }
    commit({ inbox: [...state.inbox, { id: uid(), text: task.trim(), done: false, created: Date.now() }] });
    setTask(''); setWarn(false);
  };
  const parkIdea = (text) => { if (!text.trim()) return; commit({ ideas: [{ id: uid(), text: text.trim(), created: Date.now() }, ...ideas] }); };
  const setInbox = (id, patch) => commit({ inbox: state.inbox.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
  const moveTo = (t, when) => {
    const s = when === 'today' ? Math.ceil((tick.mins + 1) / 15) * 15 : 10 * 60;
    setEditing({ isNew: true, when, block: { title: t.text, detail: t.step || '', important: !!t.important, skips: t.skips || 0, start: fromMin(s), end: fromMin(s + 60), fromInbox: t.id } });
  };
  const tl = { tick, setBlock, removeBlock, editBlock };

  return (
    <>
      <h1 className="h1">Plan</h1>

      <section className="card">
        <div className="row-between"><h2 className="h2">Today <span className="h2-sub">· {dateLabel(today)}</span></h2><button className="btn primary xs" onClick={() => openNew('today')}>+ Add</button></div>
        <Timeline date={today} blocks={tBlocks} isToday {...tl} />
        <AiPlanBox which="today" day={tDay} hasTasks={tBlocks.length > 0} {...{ api, load, setErr, say, setTab }} />
      </section>

      <section className="card">
        <button className="row-between plain" onClick={() => setShowTomorrow(!showTomorrow)}>
          <h2 className="h2">Tomorrow <span className="h2-sub">· {dateLabel(tomorrow)}{mBlocks.length ? ` · ${mBlocks.length} task${mBlocks.length > 1 ? 's' : ''}` : ''}</span></h2><span className="chev">{showTomorrow ? '▾' : '›'}</span>
        </button>
        {showTomorrow && (
          <div style={{ marginTop: 10 }}>
            <div className="row" style={{ justifyContent: 'flex-end', marginBottom: 6 }}><button className="btn primary xs" onClick={() => openNew('tomorrow')}>+ Add</button></div>
            <Timeline date={tomorrow} blocks={mBlocks} {...tl} />
            <AiPlanBox which="tomorrow" day={mDay} hasTasks={mBlocks.length > 0} {...{ api, load, setErr, say, setTab }} />
            <MorningMessage day={mDay} commit={commit} say={say} />
          </div>
        )}
      </section>

      <section className="card">
        <h2 className="h2">All tasks <span className="h2-sub">· {open.length}</span></h2>
        <p className="hint" style={{ marginTop: 4 }}>Things to do sometime. Start picks from here. Task names go to the AI only when you plan with AI.</p>
        <Field value={task} onChange={(v) => { setTask(v); setWarn(false); }} placeholder="Add a task…" onEnter={() => addTask(false)} />
        {warn ? (
          <div className="warn">
            <b>You already have {open.length} open tasks.</b>
            <div>Is this a real task or an idea?</div>
            <div className="row" style={{ marginTop: 10 }}>
              <button className="act" onClick={() => addTask(true)}>Add as task</button>
              <button className="act gold" onClick={() => { parkIdea(task); setTask(''); setWarn(false); }}>Park as idea</button>
            </div>
          </div>
        ) : task.trim() && <button className="btn primary" style={{ width: '100%', marginTop: 8 }} onClick={() => addTask(false)}>Add task</button>}
        {open.map((t) => (
          <div key={t.id} className="task">
            <div className="task-top">
              <Box on={false} onClick={() => setInbox(t.id, { done: true })} />
              <div className="task-text">{t.text}{(t.skips || 0) >= 2 && <span className="pushed">pushed {t.skips}×</span>}</div>
            </div>
            <div className="acts">
              <button className={`act ${t.important ? 'gold' : ''}`} onClick={() => setInbox(t.id, { important: !t.important })}>{t.important ? '★' : '☆'} Must do</button>
              <button className="act" onClick={() => moveTo(t, 'today')}>Today</button>
              <button className="act" onClick={() => moveTo(t, 'tomorrow')}>Tomorrow</button>
              <button className="act dim" onClick={() => commit({ inbox: state.inbox.filter((x) => x.id !== t.id) })}>Delete</button>
            </div>
          </div>
        ))}
        {!open.length && <p className="hint">Empty.</p>}
      </section>

      <section className="card">
        <div className="row-between"><h2 className="h2">Ideas</h2><Tag /></div>
        <p className="hint" style={{ marginTop: 4 }}>New ideas park here, not in your tasks. Make one a task only when you decide to do it.</p>
        <Field value={idea} onChange={setIdea} placeholder="Park an idea…" onEnter={() => { parkIdea(idea); setIdea(''); }} />
        {idea.trim() && <button className="btn ghost" style={{ width: '100%', marginTop: 8 }} onClick={() => { parkIdea(idea); setIdea(''); }}>Park it</button>}
        {ideas.map((i) => (
          <div key={i.id} className="task">
            <div className="task-text" style={{ paddingLeft: 0 }}>{i.text}</div>
            <div className="acts" style={{ paddingLeft: 0 }}>
              <button className="act" onClick={() => commit({ ideas: ideas.filter((x) => x.id !== i.id), inbox: [...state.inbox, { id: uid(), text: i.text, done: false, created: Date.now() }] })}>Make it a task</button>
              <button className="act dim" onClick={() => commit({ ideas: ideas.filter((x) => x.id !== i.id) })}>Delete</button>
            </div>
          </div>
        ))}
      </section>
    </>
  );
}

// ---------- COACH ----------
const MOODS = [[1, '#FF6B6B', 'Rough'], [2, '#FFA94D', 'Meh'], [3, '#8A92A0', 'Okay'], [4, '#8B9CFF', 'Good'], [5, '#3ECF8E', 'Great']];
function CoachTab({ state, today, dayOf, api, load, setErr, say, goTomorrow }) {
  const [msg, setMsg] = useState('');
  const [chat, setChat] = useState(state.chat || []);
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState(false);
  const endRef = useRef(null);
  const style = { sensei: 'Sensei', lasso: 'Ted Lasso', miyagi: 'Mr. Miyagi', gentle: 'Gentle' }[styleKey(state.profile.style)];
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [chat]);

  async function send() {
    const m = msg.trim(); if (!m) return;
    setChat((c) => [...c, { role: 'user', text: m }]); setMsg(''); setBusy(true);
    try { const r = await api('/api/coach', { method: 'POST', body: JSON.stringify({ message: m }) }); setChat((c) => [...c, { role: 'coach', text: r.reply }]); say(r.reply); }
    catch (e) { setErr(e.message); }
    setBusy(false);
  }
  if (review) return <ReviewView {...{ state, today, dayOf, api, load, setErr, say, goTomorrow }} onBack={() => setReview(false)} />;
  return (
    <>
      <div className="row-between">
        <div><h1 className="h1">Coach</h1><p className="sub" style={{ marginTop: 2 }}>{style} style · talk when you're stuck</p></div>
        <button className="btn ghost xs" onClick={() => setReview(true)}>Day review</button>
      </div>
      <div className="chat">
        {!chat.length && <p className="hint">Tell me what's in your head. I'll give you one small step, not a plan.</p>}
        {chat.map((m, i) => (
          <div key={i} className={`msg ${m.role}`}>{m.text}{m.role === 'coach' && <button className="listen" onClick={() => speak(m.text)}>▶ Listen</button>}</div>
        ))}
        {busy && <div className="msg coach"><span className="spin">◐</span></div>}
        <div ref={endRef} />
      </div>
      <div className="composer">
        <p className="tagline" style={{ margin: '0 0 6px' }}><Tag ai /><span>Messages go to Gemini. Keep private details out.</span></p>
        <div className="row nowrap" style={{ alignItems: 'flex-end' }}>
          <div style={{ flex: 1 }}><Field area value={msg} onChange={setMsg} placeholder="Message your coach…" tall={48} /></div>
          <button className="send" disabled={busy} onClick={send} aria-label="Send">→</button>
        </div>
      </div>
    </>
  );
}

function ReviewView({ state, today, dayOf, api, load, setErr, say, goTomorrow, onBack }) {
  const [wins, setWins] = useState('');
  const [score, setScore] = useState(0);
  const [rev, setRev] = useState('');
  const [busy, setBusy] = useState(false);
  const day = dayOf(today);
  const blocks = day.blocks || [];
  const mustLeft = blocks.filter((b) => b.important && !b.done).length;
  async function doReview() {
    if (!score) return setErr('Pick how the day felt first.');
    setBusy(true);
    try { const r = await api('/api/review', { method: 'POST', body: JSON.stringify({ wins, score }) }); setRev(r.say); say(r.say); load(); }
    catch (e) { setErr(e.message); }
    setBusy(false);
  }
  return (
    <>
      <button className="link" style={{ marginTop: 0 }} onClick={onBack}>← Coach</button>
      <h1 className="h1" style={{ marginTop: 10 }}>End-of-day review</h1>
      <p className="sub">Two minutes before bed. Unfinished must-dos move to your task list.</p>
      <div className="stats">
        <div className="stat"><b style={{ color: 'var(--accent)' }}>{minsText(day.focusMins || 0)}</b><span>focused</span></div>
        <div className="stat"><b style={{ color: 'var(--good)' }}>{blocks.filter((b) => b.done).length + (day.extraDone || 0)}</b><span>finished</span></div>
        <div className="stat"><b style={{ color: 'var(--star)' }}>{mustLeft}</b><span>must-do left</span></div>
      </div>
      <label>How did today feel?</label>
      <div className="moods">
        {MOODS.map(([v, c, l]) => <button key={v} className={`mood ${score === v ? 'on' : ''}`} onClick={() => setScore(v)}><i style={{ background: c }} />{l}</button>)}
      </div>
      <LabelRow ai>What did you get done? Any win counts.</LabelRow>
      <Field area value={wins} onChange={setWins} placeholder="e.g. Filmed reel draft, gym, said hi to the café guy" tall={120} />
      <button className="btn primary big" style={{ marginTop: 14 }} disabled={busy} onClick={doReview}>{busy ? '…' : 'Review my day'}</button>
      {rev && (
        <>
          <div className="card" style={{ marginTop: 14 }}><p className="lbl" style={{ marginLeft: 0, color: 'var(--accent)' }}>Your coach</p><p style={{ margin: 0, lineHeight: 1.5 }}>{rev}</p></div>
          <button className="btn ghost big" onClick={goTomorrow}>Now plan tomorrow →</button>
        </>
      )}
    </>
  );
}

// ---------- YOU ----------
const STYLE_OPTIONS = [
  ['sensei', 'Sensei (Cobra Kai)', 'Tough, short, no excuses. Pushes you hard.'],
  ['lasso', 'Ted Lasso', 'Warm, funny, believes in you. Still makes you do it.'],
  ['miyagi', 'Mr. Miyagi', 'Calm wisdom and short stories, then one clear action.'],
  ['gentle', 'Gentle', 'Soft and encouraging.'],
];
const styleKey = (s) => ({ firm: 'sensei', balanced: 'lasso' }[s] || s || 'sensei');

function VoiceSettings({ commit }) {
  const [voices, setVoices] = useState([]);
  const [prefs, setPrefs] = useState({ rate: 1, pitch: 1.05, ...voicePrefs() });
  useEffect(() => {
    const get = () => setVoices((window.speechSynthesis?.getVoices() || []).filter((v) => v.lang?.startsWith('en')));
    get();
    window.speechSynthesis?.addEventListener?.('voiceschanged', get);
    return () => window.speechSynthesis?.removeEventListener?.('voiceschanged', get);
  }, []);
  const [ms, setMs] = useState(null); // { ready, voices, defaultVoice } from /api/tts
  useEffect(() => {
    fetch('/api/tts', { headers: { 'x-coach-key': localStorage.getItem('coachKey') || '' } })
      .then((r) => r.json()).then(setMs).catch(() => setMs({ ready: false, voices: [] }));
  }, []);
  const update = (p) => {
    const n = { ...prefs, ...p }; setPrefs(n); localStorage.setItem('coachVoice', JSON.stringify(n)); cloudOff = false;
    // Shortcuts use the same voice, so save it to the server too.
    if (p.cloudVoice) commit?.({ settings: { cloudVoice: n.cloudVoice } });
  };
  const ttsUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/api/tts?k=${typeof window !== 'undefined' ? localStorage.getItem('coachKey') || '' : ''}`;
  const chosen = pickVoice(voices, prefs.name);
  const useMs = (prefs.engine || 'cloud') !== 'device';
  return (
    <div className="card">
      <h2 className="h2">Voice</h2>
      <div className="hintbox">
        <b>Same natural voice in your Shortcuts:</b>
        <ol>
          <li>In <b>What Now</b>, remove <b>Speak Text</b>. Keep <b>Get Dictionary Value</b> (key <b>say</b>).</li>
          <li>Add <b>Get Contents of URL</b> with this address. Method <b>POST</b>, Request Body <b>JSON</b>, add a Text field named <b>text</b> and set it to the <b>Dictionary Value</b>.</li>
          <li>Add <b>Play Sound</b> (it plays the result). Keep <b>Show Notification</b> after it.</li>
          <li>Do the same in your other shortcuts. They use the voice and speed you pick below.</li>
        </ol>
        <div><code style={{ wordBreak: 'break-all', fontSize: 12 }}>{ttsUrl}</code></div>
        <button className="btn ghost" style={{ width: '100%', marginTop: 8 }} onClick={() => navigator.clipboard?.writeText(ttsUrl)}>Copy address</button>
        <p className="hint" style={{ marginTop: 6 }}>If the natural voice isn't set up yet, keep Speak Text with Voice <b>Zoe (Enhanced)</b> instead. Speed settings only apply inside the app.</p>
      </div>
      <label>Voice inside this app</label>
      <button className={`choice ${useMs ? 'on' : ''}`} onClick={() => update({ engine: 'cloud' })}>
        <b>Natural voice (free, Cloudflare)</b>
        <span className="hint">Sounds like a person. Free every day, no card needed.</span>
      </button>
      <button className={`choice ${!useMs ? 'on' : ''}`} onClick={() => update({ engine: 'device' })}>
        <b>iPhone basic voice</b>
        <span className="hint">Works offline, nothing leaves the phone. Sounds robotic.</span>
      </button>

      {useMs && ms && !ms.ready && (
        <p className="hint" style={{ color: 'var(--star)' }}>Not set up yet: add CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in Vercel, then redeploy. Until then the iPhone voice is used.</p>
      )}
      {useMs && ms?.ready && (
        <>
          <select value={prefs.cloudVoice || ms.defaultVoice} onChange={(e) => update({ cloudVoice: e.target.value })}>
            {ms.voices.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
          <p className="hint"><span className="tag ai">✦ Sent to Cloudflare</span> Only the sentence being spoken (for example a task name or a coach reply). Your mission, goals and notes are never spoken, so never sent.</p>
        </>
      )}
      {!useMs && (
        <>
          <select value={chosen?.name || ''} onChange={(e) => update({ name: e.target.value })}>
            {voices.map((v) => <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>)}
          </select>
          <p className="hint">iPhone doesn't let web apps use downloaded voices like Zoe, so only basic voices appear here.</p>
        </>
      )}
      <div className="row">
        <div style={{ flex: 1 }}><label>Speed {prefs.rate.toFixed(2)}</label><input type="range" min="0.8" max="1.3" step="0.05" value={prefs.rate} onChange={(e) => update({ rate: +e.target.value })} style={{ padding: 0 }} /></div>
        {!useMs && <div style={{ flex: 1 }}><label>Pitch {prefs.pitch.toFixed(2)}</label><input type="range" min="0.8" max="1.4" step="0.05" value={prefs.pitch} onChange={(e) => update({ pitch: +e.target.value })} style={{ padding: 0 }} /></div>}
      </div>
      <button className="btn ghost" style={{ width: '100%', marginTop: 12 }} onClick={() => speak("Let's go! Ten minutes on the task, and the rest takes care of itself.")}>🔊 Test voice</button>
    </div>
  );
}

// Push notifications, like Will You: needs the app on the Home Screen (iOS 16.4+).
function b64ToBytes(b64) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}
function PushCard({ api }) {
  const [info, setInfo] = useState(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const supported = typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const perm = supported ? Notification.permission : 'unsupported';
  useEffect(() => { api('/api/push').then(setInfo).catch(() => {}); }, [api]);
  async function enable() {
    setBusy(true); setMsg('');
    try {
      if (!info?.ready) throw new Error('Not set up on the server yet: add the VAPID keys in Vercel (see the setup guide).');
      const p = await Notification.requestPermission();
      if (p !== 'granted') throw new Error('Notifications were not allowed. Turn them on in iPhone Settings → Notifications → Coach.');
      const reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(info.publicKey) });
      const r = await api('/api/push', { method: 'POST', body: JSON.stringify({ subscription: sub.toJSON() }) });
      setInfo({ ...info, devices: r.devices });
      setMsg('On ✓ You should get a test notification now.');
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  }
  async function test() {
    setBusy(true);
    try { const r = await api('/api/push', { method: 'POST', body: JSON.stringify({ test: true }) }); setMsg(r.sent ? 'Sent ✓' : 'Nothing was delivered. Tap Turn on again.'); }
    catch (e) { setMsg(e.message); }
    setBusy(false);
  }
  return (
    <div className="card">
      <h2 className="h2">Notifications</h2>
      <p className="hint" style={{ marginTop: 4 }}>Nudges on your lock screen: when a task starts, at 10 minutes and every 30 minutes while you focus, missed must-dos, urge checks and break ends. They come even in silent mode.</p>
      {!supported ? (
        <p className="hint">Open Coach from its Home Screen icon (not Safari) to turn these on. Needs iOS 16.4 or newer.</p>
      ) : (
        <div className="row" style={{ marginTop: 8 }}>
          <button className="btn primary" disabled={busy} onClick={enable}>{perm === 'granted' && info?.devices ? 'Turn on again' : 'Turn on notifications'}</button>
          {info?.devices > 0 && <button className="btn ghost" disabled={busy} onClick={test}>Send test</button>}
        </div>
      )}
      {msg && <p className="hint">{msg}</p>}
    </div>
  );
}

function Settings({ state, commit, ladder, keyVal, voice, toggleVoice, onClose, api }) {
  const [links, setLinks] = useState(false);
  const style = styleKey(state.profile.style);
  const lvl = state.courageLevel || 1;
  const base = typeof window !== 'undefined' ? window.location.origin : '';
  const urls = [
    ['Start (picks one task, starts 10 min)', `/api/start?k=${keyVal}`],
    ['What now? (spoken check-ins)', `/api/now?k=${keyVal}`],
    ['Hourly voice (plays the voice; silent if no task now)', `/api/hourly?k=${keyVal}`],
    ['Morning briefing', `/api/plan?k=${keyVal}`],
    ['Done (marks current task done)', `/api/done?k=${keyVal}`],
    ["I'm distracted", `/api/distracted?k=${keyVal}`],
    ['Add task (POST JSON {"text": "…"})', `/api/add?k=${keyVal}`],
    ['Lock-screen widget (for Scriptable)', `/api/widget?k=${keyVal}`],
  ];
  return (
    <div className="overlay">
      <div className="wrap">
        <div className="row-between"><h1 className="h1">Settings</h1><button className="btn ghost xs" onClick={onClose}>Done</button></div>

        <div className="card">
          <h2 className="h2">What the AI sees</h2>
          <p className="hint" style={{ marginTop: 4 }}>Gemini's free tier may use what it gets to improve Google's products, so Coach sends as little as possible.</p>
          <p style={{ margin: '8px 0 4px' }}><Tag ai /> Active project names, task names, wake/sleep times, your chat messages, and your end-of-day wins.</p>
          <p style={{ margin: '8px 0 0' }}><Tag /> Your name, mission, goals, notes, ideas, distraction log and courage progress. Never sent.</p>
          <p style={{ margin: '8px 0 0' }} className="hint">With the natural voice on, each sentence Coach speaks inside the app goes to Cloudflare to be turned into audio.</p>
        </div>

        <PushCard api={api} />

        <div className="card">
          <h2 className="h2">Coach style</h2>
          {STYLE_OPTIONS.map(([id, name, desc]) => (
            <button key={id} className={`choice ${style === id ? 'on' : ''}`} onClick={() => commit({ profile: { style: id } })}>
              <b>{name}</b><span className="hint">{desc}</span>
            </button>
          ))}
        </div>

        <VoiceSettings commit={commit} />

        <div className="card">
          <h2 className="h2">Courage level</h2>
          <p className="hint" style={{ marginTop: 4 }}>Each day you get one small social challenge. Every try counts, even if it's awkward. 5 tries moves you up a level.</p>
          <div className="level"><b>Level {lvl} of {ladder.length || 10}</b><div>{ladder[lvl - 1] || ''}</div></div>
          <div className="row" style={{ marginTop: 10 }}>
            <button className="btn ghost" disabled={lvl <= 1} onClick={() => commit({ courageLevel: lvl - 1, courageTries: 0 })}>← Easier</button>
            <button className="btn ghost" disabled={lvl >= (ladder.length || 10)} onClick={() => commit({ courageLevel: lvl + 1, courageTries: 0 })}>Harder →</button>
          </div>
        </div>

        <div className="card">
          <div className="toggle">
            <div><b>Speak while the app is open</b><div className="hint">Reads each task as it starts, only while Coach is open. Shortcuts already do this, so you can leave it off.</div></div>
            <button className={`sw ${voice ? 'on' : ''}`} onClick={toggleVoice} aria-label="Speak while open" />
          </div>
        </div>

        <div className="card">
          <button className="row-between plain" onClick={() => setLinks(!links)}><h2 className="h2">Shortcut links</h2><span className="chev">{links ? '▾' : '›'}</span></button>
          {links && <div style={{ marginTop: 10 }}>
            <p className="hint" style={{ marginTop: 0 }}>Only needed when setting up a shortcut. They contain your password, so don't share them.</p>
            <div className="hintbox" style={{ marginBottom: 10 }}>
              <b>Want a phone banner too (works in silent mode)?</b>
              <ol>
                <li>In a shortcut, after <b>Speak Text</b>, add <b>Get Dictionary Value</b>, key <b>note</b>, from <b>Contents of URL</b>.</li>
                <li>Then add <b>Show Notification</b> with that value.</li>
              </ol>
            </div>
            {urls.map(([label, u]) => <CopyLink key={u} label={label} text={base + u} />)}
          </div>}
        </div>
      </div>
    </div>
  );
}

function YouTab({ state, commit, editRoutine, ladder, keyVal, voice, toggleVoice, api }) {
  const [p, setP] = useState({ ...state.profile, projects: [0, 1, 2].map((i) => state.profile.projects?.[i] || '') });
  const [saved, setSaved] = useState(false);
  const [settings, setSettings] = useState(false);
  const set = (k) => (v) => { setP({ ...p, [k]: typeof v === 'string' ? v : v.target.value }); setSaved(false); };
  const setProj = (i) => (e) => { const projects = p.projects.slice(); projects[i] = e.target.value; setP({ ...p, projects }); setSaved(false); };
  const routines = (state.routines || []).slice().sort((a, b) => toMin(a.start) - toMin(b.start));
  return (
    <>
      <div className="row-between"><h1 className="h1">You</h1><button className="btn ghost xs" onClick={() => setSettings(true)}>⚙ Settings</button></div>

      <section className="card">
        <label>Name</label><input value={p.name} onChange={set('name')} />

        <LabelRow ai>Active projects (max 3)</LabelRow>
        <p className="hint" style={{ marginTop: 0 }}>Only these names go to the AI, so it knows what matters. New ideas go to Plan → Ideas.</p>
        <div className="stack">
          {[0, 1, 2].map((i) => <input key={i} value={p.projects[i]} onChange={setProj(i)} placeholder={`Project ${i + 1}${i ? ' (optional)' : ''}`} />)}
        </div>

        <LabelRow pv>Mission</LabelRow>
        <p className="hint" style={{ marginTop: 0 }}>Why you're doing all this. Coach reads it back to you sometimes. The AI never sees it.</p>
        <Field area value={p.mission} onChange={set('mission')} tall={150} />

        <LabelRow pv>Goals</LabelRow>
        <p className="hint" style={{ marginTop: 0 }}>Big things for the next few months, most important first. Just for you.</p>
        <Field area value={p.goals} onChange={set('goals')} tall={230} />

        <div className="row">
          <div style={{ flex: 1 }}><label>Wake up</label><input type="time" value={p.wake} onChange={set('wake')} /></div>
          <div style={{ flex: 1 }}><label>Sleep</label><input type="time" value={p.sleep} onChange={set('sleep')} /></div>
        </div>

        <LabelRow pv>Notes for yourself</LabelRow>
        <Field area value={p.idealDay} onChange={set('idealDay')} placeholder="e.g. I focus best in the morning. Evenings are for going out." />
        <button className="btn primary big" style={{ marginTop: 16 }} onClick={() => { commit({ profile: { ...p, projects: p.projects.map((x) => x.trim()).filter(Boolean).slice(0, 3) } }); setSaved(true); }}>{saved ? 'Saved ✓' : 'Save'}</button>
      </section>

      <section className="card">
        <div className="row-between"><h2 className="h2">Fixed routine</h2><button className="btn primary xs" onClick={() => editRoutine(null)}>+ Add</button></div>
        <p className="hint" style={{ marginTop: 4 }}>Repeats on the days you pick and shows up in each day's plan by itself.</p>
        {routines.map((r) => (
          <div key={r.id} className="routine" onClick={() => editRoutine(r)}>
            <div className="routine-time">{nice(r.start)}</div>
            <div style={{ flex: 1 }}>
              <div className="ti">{r.important && <span className="star-ic">★ </span>}{r.title}</div>
              <span className="daychip">{daysText(r.days)}</span>
            </div>
            <span className="chev">›</span>
          </div>
        ))}
        {!routines.length && <p className="hint">Nothing yet. Tap + Add, e.g. "Gym, 11 AM, Mon–Sat".</p>}
      </section>

      {settings && <Settings {...{ state, commit, ladder, keyVal, voice, toggleVoice, api }} onClose={() => setSettings(false)} />}
    </>
  );
}
