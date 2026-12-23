'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import { KINDS, RESETS, HARDER } from '@/lib/rescue';
import { STYLES, STYLE_KEYS, styleKey, styleLine } from '@/lib/styles';
import { LINES, HEAT, AUDIT, clean, fromBook } from '@/lib/lines';
import { STEPS, SIGNS, POCKET, DICE, SEALED, stepOf, rollDice, newMystery, funProgress, funLine } from '@/lib/play';
import { DAY_START, MAX_TASK, TERMS, toMin, fitBlocks, newGoal, syncGoalTasks, nextGoalTasks, goalBlock } from '@/lib/goals';

const TZ = 'Asia/Kolkata';
const uid = () => Math.random().toString(36).slice(2, 9);
// A day runs 4 AM to 4 AM, so 1 AM still belongs to the day before (same rule as the server).
const fromMin = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
function clock() {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
  const p = Object.fromEntries(f.formatToParts(new Date()).map((x) => [x.type, x.value]));
  const h = p.hour === '24' ? '00' : p.hour;
  const real = `${p.year}-${p.month}-${p.day}`, mins = +h * 60 + +p.minute, late = mins < DAY_START;
  return { date: late ? addDays(real, -1) : real, hm: `${h}:${p.minute}`, mins: late ? mins + 1440 : mins };
}
function addDays(date, n) { const d = new Date(date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
const wday = (date) => new Date(date + 'T12:00:00Z').getUTCDay();
const dateLabel = (date) => new Date(date + 'T12:00:00Z').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
// 12-hour time: "9:00 PM"
function nice(hm) { if (!hm) return ''; let [h, m] = hm.split(':').map(Number); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return `${h}:${String(m).padStart(2, '0')} ${ap}`; }
const range = (b) => `${nice(b.start)} – ${nice(b.end)}`;
const sortBlocks = (bs) => (bs || []).slice().sort((a, b) => toMin(a.start) - toMin(b.start));
const emptyDay = (date) => ({ date, blocks: [], bigThree: [], briefing: '' });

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
// Follow the iPhone's silent slider. "ambient" sound is muted by the slider; the default for a page playing audio is not.
function followSlider(on = true) {
  try { if (navigator.audioSession) navigator.audioSession.type = on ? 'ambient' : 'auto'; } catch {}
}
function unlockAudio() {
  followSlider();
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
      followSlider();
      player.src = url;
      player.playbackRate = p.rate || 1; // speed slider: applied on the phone
      await player.play();
      return;
    } catch { if (id !== speakId) return; /* fall back to the phone's voice below */ }
  }
  speakDevice(text, p);
}
// Private lines: only ever the phone's own voice, never sent anywhere.
function speakPrivate(text) { followSlider(); ++speakId; stopSpeaking(); speakDevice(text, { rate: 0.95, pitch: 1, ...voicePrefs() }); }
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
    r.onend = () => { setOn(false); followSlider(); };
    rec.current = r;
    followSlider(false); // the mic needs the normal sound mode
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
const focusMins = (f, at = Date.now()) => Math.max(0, Math.min(MAX_TASK, Math.round((at - f.startedAt) / 60000)));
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
  const [showTomorrow, setShowTomorrow] = useState(null); // null = open by itself in the evening
  const [rescue, setRescue] = useState(false);
  const [toast, setToast] = useState(''); // text, or { text, undo }
  const [morning, setMorning] = useState(null); // what the server logged when you opened the app after sleeping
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
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), toast.undo ? 6000 : 3500); return () => clearTimeout(t); }, [toast]);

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

  // Opening the app: if you were asleep (or it's the first open this morning) the server logs your wake-up time.
  const opened = useCallback(async () => {
    try { const r = await api('/api/sleep', { method: 'POST', body: JSON.stringify({ action: 'open' }) }); if (r.woke) setMorning(r); } catch {}
    load();
  }, [api, load]);
  useEffect(() => {
    if (!key) return;
    const t = new URLSearchParams(window.location.search).get('tab');
    if (t) { setTab(t === 'courage' ? 'play' : t); window.history.replaceState(null, '', '/'); }
    opened();
  }, [key, opened]);
  useEffect(() => {
    if (!key) return;
    const t = setInterval(load, 60000);
    const v = () => document.visibilityState === 'visible' && opened();
    document.addEventListener('visibilitychange', v);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', v); };
  }, [key, load, opened]);

  const state = data?.state;
  const today = tick.date;
  const tomorrow = addDays(today, 1);
  const dayOf = (date) => ({ ...emptyDay(date), ...(state?.days?.[date] || {}) });
  const todayBlocks = sortBlocks(state?.days?.[today]?.blocks);
  const current = todayBlocks.find((b) => toMin(b.start) <= tick.mins && tick.mins < toMin(b.end));
  const asleep = !!state?.sleeping?.at; // everything off until you open the app after sleeping
  const silent = asleep || silentOn(state?.settings);
  const coach = styleKey(state?.profile?.style, today); // today's coach
  const line = (kind, t) => styleLine(coach, kind, { t });
  const say = (t) => { if (!silent) speak(t); };

  useEffect(() => {
    if (!voice || !current || silent || state?.days?.[today]?.fun?.on) return;
    if (lastSpoken.current === current.id) return;
    lastSpoken.current = current.id;
    speak(`It's ${nice(tick.hm)}. ${line('open', current.title)} ${current.detail ? `Start with: ${current.detail}.` : ''}`);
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
      if (patch.goals) st.goals = patch.goals;
      if (patch.goalTasks) st.goalTasks = patch.goalTasks;
      if (patch.days || patch.goalTasks) st.goalTasks = syncGoalTasks(st.goalTasks, st.days);
      if (patch.ideas) st.ideas = patch.ideas;
      if (patch.settings) st.settings = { ...st.settings, ...patch.settings };
      if (patch.profile) st.profile = { ...st.profile, ...patch.profile };
      if (typeof patch.playStep === 'number') st.playStep = patch.playStep;
      if (patch.audit) st.audit = { ...st.audit, ...patch.audit };
      if (patch.favs) st.favs = patch.favs;
      if ('mystery' in patch) st.mystery = patch.mystery;
      if (patch.courageLog) st.courageLog = patch.courageLog;
      return { ...x, state: st };
    });
    await api('/api/state', { method: 'PUT', body: JSON.stringify(patch) }).catch((e) => setErr(e.message));
  }

  const patchDay = (date, p) => commit({ days: [{ ...dayOf(date), ...p }] });
  const setBlock = (date, id, p) => { const d = dayOf(date); commit({ days: [{ ...d, blocks: d.blocks.map((b) => (b.id === id ? { ...b, ...p } : b)) }] }); };
  const setInbox = (id, p) => commit({ inbox: state.inbox.map((t) => (t.id === id ? { ...t, ...p } : t)) });
  // Ticking the box = finished. Undo stays on screen for a few seconds.
  const tickBlock = (date, b) => {
    setBlock(date, b.id, { done: !b.done });
    if (!b.done) setToast({ text: `Finished: ${b.title}`, undo: () => setBlock(date, b.id, { done: false }) });
  };
  // Goal tasks: tick one from the list, or drop it into the next free slot of a day.
  const tickGoalTask = (t) => {
    const b = todayBlocks.find((x) => x.goalTaskId === t.id && !x.done);
    if (b) return tickBlock(today, b);
    const before = state.goalTasks;
    commit({ goalTasks: before.map((x) => (x.id !== t.id ? x : t.perWeek ? { ...x, doneBy: `list:${today}`, doneDates: [...(x.doneDates || []), today] } : { ...x, done: true, doneBy: 'list' })) });
    setToast({ text: `Finished: ${t.text}`, undo: () => commit({ goalTasks: before }) });
  };
  const addGoalTask = (t, date) => {
    const d = dayOf(date);
    const from = date === today ? Math.ceil((tick.mins + 5) / 15) * 15 : 10 * 60;
    const goalText = t.goalText || (state.goals || []).find((g) => g.id === t.goalId)?.text;
    const { placed } = fitBlocks(d.blocks, [goalBlock({ ...t, goalText }, uid(), from)], from, 27 * 60);
    if (!placed.length) return setToast('No free slot left on that day.');
    commit({ days: [{ ...d, blocks: sortBlocks([...d.blocks, ...placed]) }] });
    setToast(`Added to ${date === today ? 'today' : 'tomorrow'} at ${nice(placed[0].start)}`);
  };
  // Work done for the day: Coach says so once and offers Play mode.
  const playing = !!state?.days?.[today]?.fun?.on;
  const prog = funProgress(state?.days?.[today]);
  const earned = prog.earned && !state?.days?.[today]?.fun?.told && !state?.days?.[today]?.focus && !asleep && tick.mins >= 12 * 60;
  const setFun = (on) => { patchDay(today, { fun: { ...(dayOf(today).fun || {}), told: true, on } }); setTab(on ? 'play' : 'now'); };
  const [party, setParty] = useState(false);
  useEffect(() => { if (earned) { setParty(true); say(funLine(coach, prog)); } }, [earned]); // eslint-disable-line react-hooks/exhaustive-deps
  const wentPlay = useRef(false);
  useEffect(() => { if (playing && !wentPlay.current) { wentPlay.current = true; setTab('play'); } }, [playing]);
  const sleepCall = async (action, extra = {}) => {
    try {
      const r = await api('/api/sleep', { method: 'POST', body: JSON.stringify({ action, ...extra }) });
      if (r.woke) setMorning(r);
      await load();
      return r;
    } catch (e) { setErr(e.message); }
  };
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
  const shared = { state, today, tomorrow, dayOf, tick, current, setBlock, setInbox, setTask, dropTask, removeBlock, editBlock, openNew, editRoutine, commit, patchDay, api, load, setErr, setTab, startTask, setRescue, say, setToast, line, coach, tickBlock, sleepCall, tickGoalTask, addGoalTask, playing, setFun, prog };

  return (
    <>
      {asleep && !morning ? (
        <SleepScreen at={state.sleeping.at} sleepCall={sleepCall} />
      ) : focus ? (
        <FocusScreen {...shared} focus={focus} endFocus={endFocus} />
      ) : rescue ? (
        <RescueScreen {...shared} onClose={() => setRescue(false)} />
      ) : (
        <>
          <div className="wrap">
            {err && <p className="err" onClick={() => setErr('')}>{err} ✕</p>}
            {tab === 'now' && morning && <MorningCard m={morning} onClose={() => setMorning(null)} />}
            {tab === 'now' && <NowTab {...shared} />}
            {tab === 'plan' && <PlanTab {...shared} {...{ setEditing, showTomorrow, setShowTomorrow }} />}
            {tab === 'play' && <PlayTab {...shared} />}
            {tab === 'review' && <ReviewView {...shared} goTomorrow={() => { setShowTomorrow(true); setTab('plan'); }} onBack={() => setTab('now')} />}
            {tab === 'you' && <YouTab {...shared} keyVal={key} {...{ voice, toggleVoice }} />}
          </div>
          <nav className="tabs">
            {[['now', 'Now', <><circle key="a" cx="12" cy="12" r="9" /><circle key="b" cx="12" cy="12" r="3" /></>],
              ['plan', 'Plan', <path key="a" d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />],
              ['play', 'Play', <><path key="a" d="M4 5h16l-8 8z" /><path key="b" d="M12 13v7M8 20h8M8 9h8" /></>],
              ['you', 'You', <><circle key="a" cx="12" cy="8" r="4" /><path key="b" d="M4 21a8 8 0 0 1 16 0" /></>]].map(([id, l, icon]) => (
              <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">{icon}</svg>{l}
              </button>
            ))}
          </nav>
        </>
      )}
      {party && !focus && (
        <div className="party">
          <div className="party-in">
            <div style={{ fontSize: 64 }}>🎉</div>
            <h1 className="focus-title">You earned it. Time for fun.</h1>
            <p className="sub" style={{ lineHeight: 1.5 }}>{funLine(coach, prog)}</p>
            <button className="btn gold start" onClick={() => { setParty(false); setFun(true); }}>Switch to Play mode</button>
            <button className="btn ghost" style={{ width: '100%', marginTop: 10 }} onClick={() => { setParty(false); setFun(false); }}>Keep working a bit</button>
          </div>
        </div>
      )}
      {editing && <TaskEditor key={editing.block.id || 'new'} editing={editing} onSave={saveEdit} onDelete={deleteEdit} onClose={() => setEditing(null)} />}
      {toast && <div className="toast" onClick={() => setToast('')}><span>{toast.text || toast}</span>{toast.undo && <button className="undo" onClick={() => { toast.undo(); setToast(''); }}>{toast.label || 'Undo'}</button>}</div>}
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
function NowTab({ state, today, dayOf, tick, current, setTask, dropTask, editBlock, commit, patchDay, startTask, setRescue, setTab, setToast, line, sleepCall, playing, setFun }) {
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
  const dare = stepOf(state);
  function notNow(t) {
    if (t.src === 'block') setTask(t, { skipped: true, skips: (t.block?.skips || 0) + 1 });
    else setTask(t, { snooze: today, skips: (t.task?.skips || 0) + 1 });
  }
  function doneNow(t) {
    if (t.src === 'block') setTask(t, { done: true });
    else { setTask(t, { done: true }); patchDay(today, { extraDone: (day.extraDone || 0) + 1 }); }
    setToast(line('done'));
  }
  function saveSmaller(t) {
    if (!step.trim()) return;
    const p = t.src === 'block' ? { detail: step.trim(), skips: 0, skipped: false } : { step: step.trim(), skips: 0, snooze: null };
    setTask(t, p);
    setSmaller(null); setStep('');
    startTask({ ...t, detail: step.trim() });
  }
  const bed = tick.mins >= 21 * 60 && (
        <button className="card tapcard night" onClick={() => sleepCall('sleep')}><div><b>🌙 Going to sleep, phone down</b><div className="hint">Everything goes quiet until you open Coach again.</div></div></button>
  );

  return (
    <>
      <div className="row-between">
        <SilentSwitch settings={state.settings} commit={commit} />
        <button className={`chip-btn ${day.mvd ? 'gold' : ''}`} onClick={() => patchDay(today, { mvd: !day.mvd })}>{day.mvd ? '🔋 Low-energy day · on' : '🔋 Low-energy day'}</button>
      </div>

      {playing && <button className="banner calm playbar" onClick={() => setFun(false)}><span>🎉 Play mode is on. Tasks are quiet.</span><b>Back to work</b></button>}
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

      {tick.mins >= 22 * 60 + 30 && bed}
      <Swiper>
      {hero ? (
        <div className="hero">
          <div className="hero-top">
            <span className="hero-k">{isCur ? 'RIGHT NOW' : 'DO THIS NEXT'}{hero.important && <span className="imp-tag">★ MUST DO</span>}</span>
            <button className="speak" aria-label="Read it out" onClick={() => speak(`${line('open', hero.title)} ${hero.detail ? `Start with: ${hero.detail}.` : ''} ${line('push')}`)}>🔊</button>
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
          {hero.block && <p className="hero-finish">{range(hero.block)}{hero.block.goal ? ` · 🎯 ${hero.block.goal}` : ''}</p>}
        </div>
      ) : (
        <div className="hero">
          <span className="hero-k">NOTHING OPEN</span>
          <h2 className="hero-title">Add one thing you've been putting off.</h2>
          <button className="btn primary start" onClick={() => setTab('plan')}>Add a task →</button>
        </div>
      )}
      <DareSlide step={dare} dare={day.dare} line={line} open={() => setTab('play')} />
      </Swiper>

      {day.mvd ? (
        <div className="card">
          <p className="lbl">Low-energy day · just these 3</p>
          <div className="mvd"><span>1</span>{hero ? hero.title : 'One important task'}</div>
          <div className="mvd"><span>2</span>Eat, shower, 20-minute walk</div>
          <div className="mvd"><span>3</span>{dare.private ? 'Your next Play step' : dare.text}</div>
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

      {tick.mins >= 18 * 60 && !day.review && (
        <button className="card tapcard" onClick={() => setTab('review')}><div><b>Day's done? 2-minute review</b><div className="hint">Say your wins, then set tomorrow.</div></div><span className="chev">›</span></button>
      )}
      {tick.mins < 22 * 60 + 30 && bed}
    </>
  );
}

// Two cards side by side: the task, then your dare. Shows the second one by itself once, until you touch it.
let swipedOnce = false;
function Swiper({ children }) {
  const box = useRef(null);
  const [at, setAt] = useState(0);
  const slides = [].concat(children).filter(Boolean);
  const go = (i) => box.current?.scrollTo({ left: i * box.current.clientWidth, behavior: 'smooth' });
  const timers = useRef([]);
  const stop = () => { swipedOnce = true; timers.current.forEach(clearTimeout); };
  useEffect(() => {
    if (swipedOnce || slides.length < 2 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    timers.current = [setTimeout(() => go(1), 5000), setTimeout(() => { go(0); swipedOnce = true; }, 11000)];
    return () => timers.current.forEach(clearTimeout);
  }, [slides.length]);
  return (
    <div onPointerDown={stop}>
      <div className="swiper" ref={box} onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {slides.map((c, i) => <div className="slide" key={i}>{c}</div>)}
      </div>
      {slides.length > 1 && <div className="dots">{['Task', 'Play'].map((l, i) => <button key={l} className={at === i ? 'on' : ''} onClick={() => go(i)}>{l}</button>)}</div>}
    </div>
  );
}
function DareSlide({ step, dare = {}, line, open }) {
  return (
    <div className="hero brave">
      <div className="hero-top"><span className="hero-k">{dare.done ? 'DARE DONE ✓' : 'TODAY\'S DARE'}</span>{!step.private && <button className="speak" aria-label="Read it out" onClick={() => speak(`${line('courage')} ${step.text}`)}>🔊</button>}</div>
      <h2 className="hero-title">{step.private ? 'Your next step is waiting in Play.' : step.text}</h2>
      {step.say && !step.private && <p className="hero-detail"><span>Say:</span> {step.say}</p>}
      <button className="btn gold start" onClick={open}>{dare.done ? 'One more? Open Play' : dare.at ? `Set for ${nice(dare.at)} · open` : "I'm in →"}</button>
    </div>
  );
}

// ---------- SLEEP ----------
const hoursText = (m) => (m == null ? '' : `${Math.floor(m / 60)}h ${m % 60}m`);
function SleepScreen({ at, sleepCall }) {
  return (
    <div className="focus night-bg">
      <div className="focus-mid">
        <div style={{ fontSize: 56 }}>🌙</div>
        <h1 className="focus-title">Phone down. Good night.</h1>
        <p className="sub">Asleep since {timeOf(at)}. 8 hours is <b>{timeOf(at + 8 * 3600000)}</b>.</p>
        <p className="hint">Voice, notifications and all tasks are off until you open Coach again. Then everything goes back to how it was.</p>
      </div>
      <button className="btn primary big" onClick={() => sleepCall('wake')}>☀️ I'm awake now</button>
      <button className="btn ghost" style={{ width: '100%', marginTop: 8 }} onClick={() => sleepCall('cancel')}>Not sleeping yet, go back</button>
    </div>
  );
}
function MorningCard({ m, onClose }) {
  const mins = m.entry?.mins;
  return (
    <div className="hero sun" style={{ margin: '0 0 16px' }}>
      <div className="hero-top"><span className="hero-k">GOOD MORNING</span><button className="x" aria-label="Close" onClick={onClose}>✕</button></div>
      <h2 className="hero-title">{m.goal || 'A fresh day. One thing first.'}</h2>
      <p className="hero-detail">{m.goal && <span>That's today's goal. </span>}{mins ? <>You slept <b>{hoursText(mins)}</b>.</> : null}</p>
      <button className="btn primary start" style={{ marginTop: 14 }} onClick={() => speak(m.say)}>🔊 Hear my morning</button>
    </div>
  );
}

// ---------- FOCUS (after Start): keeps counting until you stop ----------
function FocusScreen({ state, today, dayOf, focus, endFocus, setTask, setRescue, tick, say, commit, patchDay, line, setToast }) {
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
    if (past && !spokeTen.current) { spokeTen.current = true; say(`Ten minutes done. ${line('push')}`); }
  }, [past]); // eslint-disable-line react-hooks/exhaustive-deps
  // One hour is the limit: the timer stops and logs itself.
  const over = now - focus.startedAt >= MAX_TASK * 60000;
  useEffect(() => {
    if (!over) return;
    endFocus();
    say(`One hour on ${focus.title}. ${line('done')} Take a break.`);
    setToast({ text: `1 hour logged on ${focus.title}.`, label: 'Mark finished', undo: () => setTask({ src: focus.src, id: focus.id }, { done: true }) });
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps
  const t = { src: focus.src, id: focus.id };
  function finished() {
    const d = closeFocusDay(dayOf(today));
    if (focus.src === 'block') {
      commit({ days: [{ ...d, blocks: d.blocks.map((b) => (b.id === focus.id ? { ...b, done: true, skipped: false } : b)) }] });
    } else {
      commit({ inbox: state.inbox.map((x) => (x.id === focus.id ? { ...x, done: true } : x)), days: [{ ...d, extraDone: (d.extraDone || 0) + 1 }] });
    }
    say(`Done. ${worked} minutes. ${line('done')}`);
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
        <p className="hint center">{past ? "10 minutes done. I'll stop by myself at 1 hour." : "Phone face down. Only this. I'll keep counting after 10 minutes."}</p>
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
function Timeline({ date, blocks: all, tick, isToday, setBlock, removeBlock, editBlock, tickBlock }) {
  const [showDone, setShowDone] = useState(false);
  const doneN = all.filter((b) => b.done).length;
  const blocks = showDone ? all : all.filter((b) => !b.done);
  if (!all.length) return <p className="hint">Nothing yet. Add tasks yourself, or tell the AI below what you want to do.</p>;
  return <>{blocks.map((b) => {
    const isCur = isToday && toMin(b.start) <= tick.mins && tick.mins < toMin(b.end);
    const late = isToday && !b.done && toMin(b.end) <= tick.mins;
    return (
      <div key={b.id} className={`blk ${isCur ? 'cur' : ''} ${b.done ? 'done' : ''}`}>
        <Box on={b.done} onClick={() => tickBlock(date, b)} />
        <div className="blk-time">{nice(b.start)}<br />{nice(b.end)}</div>
        <div className="blk-body" onClick={() => editBlock(date, b)}>
          {isCur && <div className="now-k">NOW</div>}
          <div className="ti">{b.important && <span className="star-ic">★ </span>}{b.title}</div>
          <div className="de">{b.routineId ? `↻ Routine${b.detail ? ' · ' + b.detail : ''}` : late ? (b.skips ? `Pushed ${b.skips}× · still to do` : 'Missed · still to do') : b.detail}</div>
          {b.goal && <div className="goalchip">🎯 {b.goal}</div>}
        </div>
        <Star on={b.important} onClick={() => setBlock(date, b.id, { important: !b.important })} />
        <button className="x" aria-label="Delete" onClick={() => confirm(`Delete "${b.title}"?`) && removeBlock(date, b)}>✕</button>
      </div>
    );
  })}
  {doneN > 0 && <button className="link" onClick={() => setShowDone(!showDone)}>{showDone ? 'Hide' : 'Show'} {doneN} finished ✓</button>}</>;
}

function AiPlanBox({ which, day, api, load, say, setTab, setToast }) {
  const [extra, setExtra] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null); // { ok, text } right under the button, so you always see what happened
  const plans = day.plans || 0;
  const replan = plans >= 1;
  const full = plans >= 3;
  async function plan(simple) {
    setBusy(true); setMsg(null);
    try {
      const r = await api('/api/plan', { method: 'POST', body: JSON.stringify({ extra, which, simple }) });
      await load();
      const text = r.added ? `Added ${r.added} task${r.added > 1 ? 's' : ''} to ${dateLabel(r.date)}${r.goalTasks ? `, ${r.goalTasks} for your goals` : ''} ✓` : 'Nothing new to add: it was all there already.';
      setMsg({ ok: true, text }); setToast(text); setExtra('');
      if (which === 'today' && !simple) say(r.day.briefing);
    } catch (e) {
      setMsg({ ok: false, text: /^Error 50|^Gemini|fetch|abort|JSON/i.test(e.message) ? 'The AI didn\'t answer this time. Your words are still here: try again, or add them without AI.' : e.message });
    }
    setBusy(false);
  }
  return (
    <div className="aibox">
      <div className="row-between"><b className="ai-k">{which === 'today' ? 'What do you want to do today?' : 'What do you want to do tomorrow?'}</b><Tag ai /></div>
      <p className="hint" style={{ margin: '6px 0 8px' }}>Say it in your own words. Each thing becomes a task. {replan ? 'Planning again replaces the AI tasks you haven\'t done. Your own tasks and routine stay.' : 'If the day has room, 1 or 2 goal tasks are added too.'}</p>
      <Field area value={extra} onChange={(v) => { setExtra(v); setMsg(null); }} placeholder={replan ? 'What changed? e.g. gym moved to evening' : 'e.g. finish the login page, call the bank, gym at 6 PM'} />
      {full ? <p className="hint">Planned 3 times with AI already. You can still add tasks without it.</p> : (
        <button className="btn ai" style={{ width: '100%', marginTop: 8 }} disabled={busy || (replan && !extra.trim())} onClick={() => plan(false)}>
          {busy ? 'Planning… about 20 seconds' : replan ? `Plan again with AI (${3 - plans} left)` : `✦ Plan ${which} with AI`}
        </button>
      )}
      {extra.trim() && !busy && <button className="btn ghost" style={{ width: '100%', marginTop: 8 }} onClick={() => plan(true)}>Just add these as tasks (no AI)</button>}
      {full && which === 'today' && <button className="btn primary" style={{ width: '100%', marginTop: 8 }} onClick={() => setTab('now')}>Go to Now and start →</button>}
      {msg && <p className={msg.ok ? 'okmsg' : 'err'} style={{ margin: '10px 0 0' }}>{msg.text}</p>}
    </div>
  );
}

// One goal for tomorrow. Filled in by the AI plan; you can change it. Read out when you wake up.
function DayGoal({ day, commit }) {
  const [text, setText] = useState(day.goal || '');
  useEffect(() => { setText(day.goal || ''); }, [day.goal]);
  const changed = text.trim() !== (day.goal || '');
  return (
    <div style={{ marginBottom: 12 }}>
      <label style={{ marginTop: 6 }}>🎯 Tomorrow's one goal</label>
      <Field value={text} onChange={setText} placeholder="Fills in by itself when you plan" onEnter={() => commit({ days: [{ ...day, goal: text.trim() }] })} />
      {changed ? <button className="btn primary" style={{ width: '100%', marginTop: 8 }} onClick={() => commit({ days: [{ ...day, goal: text.trim() }] })}>Save goal</button>
        : <p className="hint">This is your morning message: you'll hear it when you wake up.</p>}
    </div>
  );
}

function PlanTab({ state, today, tomorrow, dayOf, tick, setBlock, removeBlock, editBlock, openNew, commit, api, load, setErr, say, setTab, setEditing, showTomorrow, setShowTomorrow, tickBlock, setToast, tickGoalTask, addGoalTask }) {
  const night = tick.mins >= 20 * 60; // from 8 PM the plan is about tomorrow
  const openTom = showTomorrow ?? night;
  const [task, setTask] = useState('');
  const tDay = dayOf(today);
  const mDay = dayOf(tomorrow);
  const tBlocks = sortBlocks(tDay.blocks);
  const mBlocks = sortBlocks(mDay.blocks);
  const open = state.inbox.filter((t) => !t.done);
  const addTask = () => {
    if (!task.trim()) return;
    commit({ inbox: [...state.inbox, { id: uid(), text: task.trim(), done: false, created: Date.now() }] });
    setTask('');
  };
  const setInbox = (id, patch) => commit({ inbox: state.inbox.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
  const moveTo = (t, when) => {
    const s = when === 'today' ? Math.ceil((tick.mins + 1) / 15) * 15 : 10 * 60;
    setEditing({ isNew: true, when, block: { title: t.text, detail: t.step || '', important: !!t.important, skips: t.skips || 0, start: fromMin(s), end: fromMin(s + 60), fromInbox: t.id } });
  };
  const tl = { tick, setBlock, removeBlock, editBlock, tickBlock };

  return (
    <>
      <h1 className="h1">Plan</h1>

      <section className="card">
        <div className="row-between"><h2 className="h2">Today <span className="h2-sub">· {dateLabel(today)}</span></h2><button className="btn primary xs" onClick={() => openNew('today')}>+ Add</button></div>
        <Timeline date={today} blocks={tBlocks} isToday {...tl} />
        {tick.mins < 21 * 60 && <Suggest {...{ state, date: today, addGoalTask }} />}
        {tick.mins < 23 * 60 && <AiPlanBox which="today" day={tDay} {...{ api, load, say, setTab, setToast }} />}
      </section>

      <section className="card">
        <button className="row-between plain" onClick={() => setShowTomorrow(!openTom)}>
          <h2 className="h2">Tomorrow <span className="h2-sub">· {dateLabel(tomorrow)}{mBlocks.length ? ` · ${mBlocks.length} task${mBlocks.length > 1 ? 's' : ''}` : ''}</span></h2><span className="chev">{openTom ? '▾' : '›'}</span>
        </button>
        {openTom && (
          <div style={{ marginTop: 10 }}>
            <DayGoal day={mDay} commit={commit} />
            <div className="row" style={{ justifyContent: 'flex-end', marginBottom: 6 }}><button className="btn primary xs" onClick={() => openNew('tomorrow')}>+ Add</button></div>
            <Timeline date={tomorrow} blocks={mBlocks} {...tl} />
            <Suggest {...{ state, date: tomorrow, addGoalTask }} />
            <AiPlanBox which="tomorrow" day={mDay} {...{ api, load, say, setTab, setToast }} />
          </div>
        )}
      </section>

      <GoalTasks {...{ state, today, tomorrow, commit, setTab, tickGoalTask, addGoalTask }} />

      <section className="card">
        <div className="row-between"><h2 className="h2">Other tasks <span className="h2-sub">· {open.length}</span></h2>{open.length > 1 && <button className="link" style={{ margin: 0 }} onClick={() => { const old = state.inbox; commit({ inbox: old.filter((t) => t.done) }); setToast({ text: `Cleared ${open.length} tasks`, undo: () => commit({ inbox: old }) }); }}>Clear all</button>}</div>
        <p className="hint" style={{ marginTop: 4 }}>Quick things you add, and must-dos you didn't finish on earlier days.</p>
        <Field value={task} onChange={setTask} placeholder="Add a task…" onEnter={addTask} />
        {task.trim() && <button className="btn primary" style={{ width: '100%', marginTop: 8 }} onClick={addTask}>Add task</button>}
        {open.map((t) => (
          <div key={t.id} className="task">
            <div className="task-top">
              <Box on={false} onClick={() => { setInbox(t.id, { done: true }); setToast({ text: `Finished: ${t.text}`, undo: () => setInbox(t.id, { done: false }) }); }} />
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

    </>
  );
}

// Goal tasks that would fit this day but aren't on it yet. One tap adds them.
function Suggest({ state, date, addGoalTask }) {
  const list = nextGoalTasks(state, date, 3);
  if (!list.length) return null;
  return (
    <div className="suggest">
      <p className="lbl" style={{ margin: '0 0 8px' }}>🎯 You could add, for your goals</p>
      {list.map((t) => <button key={t.id} className="sug" onClick={() => addGoalTask(t, date)}><span>{t.text}<em>{t.goalText}</em></span><b>+ Add</b></button>)}
    </div>
  );
}

// Every step of every goal, short-term first.
function GoalTasks({ state, today, tomorrow, commit, setTab, tickGoalTask, addGoalTask }) {
  const [more, setMore] = useState({});
  const goals = (state.goals || []).filter((g) => !g.done);
  const all = state.goalTasks || [];
  const on = (date, t) => (state.days?.[date]?.blocks || []).some((b) => b.goalTaskId === t.id);
  return (
    <section className="card">
      <h2 className="h2">Goal tasks</h2>
      {!goals.length || !all.length ? (
        <>
          <p className="hint" style={{ marginTop: 4 }}>{goals.length ? 'Your goals have no steps yet.' : 'Write your goals first, and Coach breaks them into small steps.'}</p>
          <button className="btn primary" style={{ width: '100%', marginTop: 6 }} onClick={() => setTab('you')}>{goals.length ? 'Make steps in You →' : 'Add goals in You →'}</button>
        </>
      ) : ['short', 'long'].map((term) => {
        const gs = goals.filter((g) => g.term === term && all.some((t) => t.goalId === g.id));
        return gs.length > 0 && (
          <div key={term}>
            <p className="lbl" style={{ margin: '18px 0 0' }}>{TERMS[term].name} · {TERMS[term].hint}</p>
            {gs.map((g) => {
              const mine = all.filter((t) => t.goalId === g.id);
              const steps = mine.filter((t) => !t.perWeek);
              const open = [...mine.filter((t) => t.perWeek), ...steps.filter((t) => !t.done)];
              const shown = more[g.id] ? open : open.slice(0, 3);
              return (
                <div key={g.id} className="goalgroup">
                  <div className="row-between"><b>🎯 {g.text}</b><span className="hint" style={{ margin: 0, flex: 'none' }}>{steps.filter((t) => t.done).length}/{steps.length}</span></div>
                  {shown.map((t) => {
                    const didToday = t.perWeek && (t.doneDates || []).includes(today);
                    return (
                      <div key={t.id} className="task">
                        <div className="task-top">
                          <Box on={didToday} onClick={() => !didToday && tickGoalTask(t)} />
                          <div className="task-text">{t.text}{t.perWeek ? <span className="pushed blue">{t.perWeek >= 7 ? 'daily' : `${t.perWeek}× a week`}</span> : null}<div className="hint" style={{ margin: '3px 0 0' }}>{t.mins} min{t.step ? ` · ${t.step}` : ''}</div></div>
                        </div>
                        <div className="acts">
                          {on(today, t) ? <span className="act gold">In today ✓</span> : <button className="act" onClick={() => addGoalTask(t, today)}>Today</button>}
                          {on(tomorrow, t) ? <span className="act gold">In tomorrow ✓</span> : <button className="act" onClick={() => addGoalTask(t, tomorrow)}>Tomorrow</button>}
                          <button className="act dim" onClick={() => commit({ goalTasks: all.filter((x) => x.id !== t.id) })}>Delete</button>
                        </div>
                      </div>
                    );
                  })}
                  {!open.length && <p className="hint">All steps done. Reached it? Tick the goal in You.</p>}
                  {open.length > 3 && <button className="link" onClick={() => setMore({ ...more, [g.id]: !more[g.id] })}>{more[g.id] ? 'Show fewer' : `Show all ${open.length} steps`}</button>}
                </div>
              );
            })}
          </div>
        );
      })}
    </section>
  );
}

// ---------- PLAY ----------
const FEAR = [[1, '😌'], [2, '🙂'], [3, '😬'], [4, '😨'], [5, '😱']];
function FearPick({ value, onPick }) {
  return <div className="moods">{FEAR.map(([v, e]) => <button key={v} className={`mood ${value === v ? 'on' : ''}`} onClick={() => onPick(v)}><span style={{ fontSize: 24 }}>{e}</span>{v}</button>)}</div>;
}
// The path: one small step at a time. Finishing one opens the next.
function PathCard({ state, today, dayOf, tick, commit, say, line, setToast }) {
  const day = dayOf(today);
  const d = day.dare || {};
  const at = Math.min(STEPS.length - 1, state.playStep || 0);
  const m = stepOf(state);
  const mini = !!d.small;
  const [step, setStep] = useState(d.goAt ? 'go' : '');
  const log = state.courageLog || [];
  const setD = (p, more = {}) => commit({ days: [{ ...day, dare: { ...d, ...p } }], ...more });
  const read = (t) => (m.private ? speakPrivate(t) : speak(t));
  const times = [['11:00', 'Morning'], ['14:00', 'Afternoon'], ['19:00', 'Evening']].filter(([t]) => toMin(t) > tick.mins);

  function go(before) {
    setD({ before, goAt: Date.now() });
    setStep('go');
    if (!m.private) say(`${line('courage')} Three. Two. One. Go.`);
  }
  function did(after = null) {
    const last = at >= STEPS.length - 1;
    commit({
      days: [{ ...day, dare: { done: (d.done || 0) + 1 } }],
      courageLog: [...log, { date: today, text: mini ? m.small : m.text, step: at, before: d.before || null, after, did: true }],
      ...(mini || last ? {} : { playStep: at + 1 }),
    });
    setStep('');
    const text = d.before && after && d.before > after ? `You expected ${d.before}, it was ${after}. Remember that.` : mini ? 'Good. Now the real one is easier.' : 'Done. The next chapter is open.';
    setToast(text); say(`${line('done')} ${text}`);
  }
  function froze() {
    commit({ days: [{ ...day, dare: { ...d, goAt: null, before: null, small: true } }], courageLog: [...log, { date: today, text: m.text, step: at, before: d.before || null, did: false }] });
    setStep('');
    setToast('You went there, that counts. Here is a smaller one.');
  }
  const move = (n) => { commit({ playStep: Math.max(0, Math.min(STEPS.length - 1, at + n)), days: [{ ...day, dare: { done: d.done || 0 } }] }); setStep(''); };

  return (
    <div className="hero brave">
      {step === 'before' ? (
        <>
          <span className="hero-k">HOW SCARY DOES IT FEEL?</span>
          <h2 className="hero-title">{mini ? m.small : m.text}</h2>
          <FearPick onPick={go} />
          <p className="hint">Tap a number and move within 3 seconds.</p>
        </>
      ) : step === 'go' ? (
        <>
          <span className="hero-k">GO. PHONE IN POCKET.</span>
          <h2 className="hero-title">{m.say && !mini ? `"${m.say}"` : mini ? m.small : m.text}</h2>
          <p className="hero-detail">{m.say && !mini ? m.text : 'Two minutes. That is all.'}</p>
          <button className="btn gold start" onClick={() => setStep('after')}>I did it</button>
          <button className="btn gold-ghost" style={{ width: '100%', marginTop: 8 }} onClick={froze}>I froze. Give me a smaller one</button>
          <p className="hint">Awkward or a "no" still counts as done.</p>
        </>
      ) : step === 'after' ? (
        <>
          <span className="hero-k">HOW SCARY WAS IT REALLY?</span>
          <h2 className="hero-title">You did it. Be honest.</h2>
          <FearPick onPick={did} />
        </>
      ) : (
        <>
          <div className="hero-top"><span className="hero-k">STEP {at + 1} OF {STEPS.length}</span><button className="speak" aria-label="Read it out" onClick={() => read(`${m.name}. ${m.sum.join(' ')} Your practice: ${mini ? m.small : m.text}`)}>🔊</button></div>
          {d.done > 0 && <p className="okmsg" style={{ margin: '12px 0 0' }}>{d.done} done today ✓ This one can wait till tomorrow.</p>}
          <h2 className="hero-title" style={{ marginBottom: 2 }}>{m.name}</h2>
          <p className="hint" style={{ margin: '0 0 10px' }}>{m.src}</p>
          {m.sum.map((x) => <p key={x} className="sumline">{x}</p>)}
          {m.lines.length > 0 && <div className="lines"><p className="lbl" style={{ margin: '0 0 6px' }}>Lines to use</p>{m.lines.map((x) => <button key={x} onClick={() => speakPrivate(x)}>"{x}"</button>)}</div>}
          <div className="practice"><p className="lbl" style={{ margin: '0 0 4px', color: 'var(--star)' }}>{mini ? 'Smaller practice' : 'Practice'}</p>{mini ? m.small : m.text}</div>
          <button className="btn gold start" onClick={() => (m.home ? did() : setStep('before'))}>{m.home ? 'Done ✓' : "I'm going now"}</button>
          {!m.home && (
            <>
              <p className="lbl" style={{ margin: '16px 0 8px' }}>Not now? Pick when</p>
              <div className="row">
                {times.map(([t, l]) => <button key={t} className={`pill ${d.at === t ? 'gold' : ''}`} onClick={() => { setD({ at: t }); setToast(`Set. I'll remind you at ${nice(t)}.`); }}>{l} · {nice(t)}</button>)}
                <input type="time" className="timepill" aria-label="Other time" value={d.at || ''} onChange={(e) => setD({ at: e.target.value || null })} />
              </div>
            </>
          )}
          <div className="row-between"><button className="link" disabled={!at} onClick={() => move(-1)}>← Back one</button><button className="link" disabled={at >= STEPS.length - 1} onClick={() => move(1)}>Skip this step →</button></div>
        </>
      )}
    </div>
  );
}

function PlayTab(props) {
  const { state, today, dayOf, tick, commit, setToast, playing, setFun, prog, patchDay } = props;
  const day = dayOf(today);
  const log = state.courageLog || [];
  const at = Math.min(STEPS.length - 1, state.playStep || 0);
  const [map, setMap] = useState(false);
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const both = log.filter((e) => e.did && e.before && e.after);
  const avg = (k) => (both.reduce((x, e) => x + e[k], 0) / both.length).toFixed(1);
  const total = log.filter((e) => e.did).length;
  return (
    <>
      <div className="row-between"><h1 className="h1">Play</h1>
        <button className={`chip-btn ${playing ? 'gold' : ''}`} onClick={() => setFun(!playing)}>{playing ? '🎉 Play mode · on' : 'Play mode · off'}</button>
      </div>
      {!playing && (
        <p className="sub">{prog.earned ? 'You earned your fun today. Switch it on.' : prog.must ? `${prog.must} must-do${prog.must > 1 ? 's' : ''} left, then the evening is yours.` : `${Math.min(3, prog.done)} of 3 tasks done, then the evening is yours.`}</p>
      )}
      {playing && <p className="sub">Tasks are quiet. Go be with people.</p>}

      <PathCard key={at} {...props} />

      <div className="card">
        <div className="week">
          {week.map((d) => { const e = log.filter((x) => x.date === d); const ok = e.some((x) => x.did); return <div key={d} className={ok ? 'yes' : e.length ? 'half' : ''}><i>{ok ? '✓' : ''}</i><span>{DAY_NAMES[wday(d)][0]}</span></div>; })}
        </div>
        <p style={{ margin: '12px 0 0' }}><b>{total}</b> social thing{total === 1 ? '' : 's'} done.{both.length >= 3 ? <> You expect fear of <b>{avg('before')}</b>, it turns out <b>{avg('after')}</b>.</> : null}</p>
        <button className="link" onClick={() => setMap(!map)}>{map ? 'Hide chapters' : `See all ${STEPS.length} chapters`}</button>
        {map && STEPS.map((c, ci) => (
          <button key={c.name} className={`chap ${ci === at ? 'on' : ''}`} onClick={() => { commit({ playStep: ci, days: [{ ...day, dare: { done: day.dare?.done || 0 } }] }); setToast(`Now at: ${c.name}`); }}>
            <i>{ci < at ? '✓' : ci + 1}</i><span>{c.name}<em>{c.src}</em></span>
          </button>
        ))}
      </div>

      <TalkCard state={state} commit={commit} />
      <HeatCard state={state} commit={commit} />
      <SignsCard />
      <StoriesCard state={state} commit={commit} setToast={setToast} />
      <DiceCard day={day} patch={(p) => patchDay(today, p)} setToast={setToast} />
      <SealedCard {...props} day={day} />
      <MysteryCard state={state} today={today} tick={tick} commit={commit} />
    </>
  );
}

function DiceCard({ day, patch, setToast }) {
  const [f, setF] = useState({ e: 0, m: null, p: null });
  const [spin, setSpin] = useState(false);
  const r = day.dice; // { i, rolls, go }
  function roll() {
    setSpin(true);
    setTimeout(() => { patch({ dice: { i: rollDice(f, r?.i), rolls: (r?.rolls || 0) + 1 } }); setSpin(false); }, 700);
  }
  const Chip = ({ on, set, children }) => <button className={`pill ${on ? 'gold' : ''}`} onClick={set}>{children}</button>;
  return (
    <div className="card">
      <h2 className="h2">Roll the dice</h2>
      {r?.i === undefined ? (
        <>
          <p className="hint" style={{ marginTop: 4 }}>Can't decide what to do? Pick your mood and roll. Only one re-roll, so no overthinking.</p>
          <div className="row" style={{ marginTop: 8 }}>
            <Chip on={f.e === 1} set={() => setF({ ...f, e: f.e === 1 ? 0 : 1 })}>Easy energy</Chip><Chip on={f.e === 2} set={() => setF({ ...f, e: f.e === 2 ? 0 : 2 })}>High energy</Chip>
            <Chip on={f.m === 0} set={() => setF({ ...f, m: f.m === 0 ? null : 0 })}>Free only</Chip>
            <Chip on={f.p === 0} set={() => setF({ ...f, p: f.p === 0 ? null : 0 })}>I'm alone</Chip><Chip on={f.p === 1} set={() => setF({ ...f, p: f.p === 1 ? null : 1 })}>With someone</Chip>
          </div>
          <button className="btn gold start" disabled={spin} onClick={roll}><span className={spin ? 'spin' : ''}>🎲</span>&nbsp; {spin ? 'Rolling…' : 'Roll'}</button>
        </>
      ) : (
        <>
          <p className="big-text" style={{ fontSize: 20, fontWeight: 600 }}>{spin ? <span className="spin">🎲</span> : DICE[r.i][0]}</p>
          {r.go ? <p className="okmsg" style={{ margin: 0 }}>It's on. Have fun. No re-rolls now.</p> : (
            <div className="row">
              <button className="btn gold" onClick={() => { patch({ dice: { ...r, go: true } }); setToast("It's on. Shoes on, go."); }}>I'm doing it</button>
              {r.rolls < 2 && <button className="btn ghost" disabled={spin} onClick={roll}>One re-roll</button>}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function SealedCard({ day, today, state, commit, setToast }) {
  const s = day.sealed; // { i, done }
  const open = () => commit({ days: [{ ...day, sealed: { i: Math.floor(Math.random() * SEALED.length) } }] });
  const done = () => { commit({ days: [{ ...day, sealed: { ...s, done: true } }], courageLog: [...(state.courageLog || []), { date: today, text: SEALED[s.i].text, did: true }] }); setToast('Legend. That one is yours.'); };
  return (
    <div className="card">
      <h2 className="h2">Sealed dare</h2>
      {!s ? (
        <>
          <p className="hint" style={{ marginTop: 4 }}>Don't open this at home. Go outside first, then tap.</p>
          <button className="envelope" onClick={() => confirm('Are you really outside?') && open()}>✉️<b>I'm outside. Open it.</b></button>
        </>
      ) : (
        <>
          <p className="big-text" style={{ fontSize: 20, fontWeight: 600 }}>{SEALED[s.i].text}</p>
          <p className="hero-detail"><span>Say:</span> "{SEALED[s.i].say}"</p>
          {s.done ? <p className="okmsg">Done ✓ A new one comes tomorrow.</p> : <button className="btn gold" style={{ width: '100%', marginTop: 12 }} onClick={done}>I did it</button>}
        </>
      )}
    </div>
  );
}

function MysteryCard({ state, today, tick, commit }) {
  const m = state.mystery?.date === today ? state.mystery : null;
  const sat = wday(today) === 6;
  const start = () => commit({ mystery: newMystery(today) });
  const next = () => commit({ mystery: { ...m, at: m.at + 1 } });
  return (
    <div className="card">
      <h2 className="h2">Mystery Saturday</h2>
      {!m ? (
        <>
          <p className="hint" style={{ marginTop: 4 }}>Five envelopes, one evening out. You only see the next step after you finish the last one.</p>
          {sat && tick.mins >= 15 * 60
            ? <button className="envelope" onClick={start}>✉️<b>Open the first envelope</b></button>
            : <><div className="envelope off">✉️<b>{sat ? 'Opens today at 3 PM' : 'Opens on Saturday at 3 PM'}</b></div><button className="link" onClick={start}>Can't wait? Do it tonight →</button></>}
        </>
      ) : (
        <>
          {m.steps.map((t, i) => (i > m.at ? <div key={i} className="mstep off"><i>✉️</i><span>Sealed</span></div>
            : <div key={i} className={`mstep ${i < m.at ? 'old' : ''}`}><i>{i < m.at ? '✓' : i + 1}</i><span>{t}</span></div>))}
          {m.at < m.steps.length ? <button className="btn gold" style={{ width: '100%', marginTop: 12 }} onClick={next}>{m.at === m.steps.length - 1 ? 'Done. What a night' : 'Done. Open the next one'}</button> : <p className="okmsg">That was your Mystery Saturday 🎉</p>}
        </>
      )}
    </div>
  );
}

// One moment, one line at a time, or the whole list. Starred lines come first.
function LineBox({ groups, state, commit }) {
  const favs = state.favs || [];
  const all = groups.flatMap((g) => g[2]);
  const mine = favs.filter((f) => all.some((l) => clean(l) === f));
  const tabs = [...(mine.length ? [['fav', '★ My best', mine]] : []), ...groups];
  const [k, setK] = useState(groups[0][0]);
  const [n, setN] = useState(0);
  const [list, setList] = useState(false);
  const cur = tabs.find((t) => t[0] === k) || tabs[0];
  const rank = (x) => { const f = favs.indexOf(clean(x)); return f < 0 ? 999 : f; };
  const lines = [...cur[2]].sort((a, b) => rank(a) - rank(b));
  const l = lines[n % lines.length];
  const star = (x) => { const c = clean(x); commit({ favs: favs.includes(c) ? favs.filter((f) => f !== c) : [c, ...favs] }); if (!favs.includes(c)) setN(0); };
  return (
    <>
      <select value={cur[0]} aria-label="Moment" onChange={(e) => { setK(e.target.value); setN(0); }} style={{ marginTop: 10 }}>
        {tabs.map(([id, name, ls]) => <option key={id} value={id}>{name} ({ls.length})</option>)}
      </select>
      <div className="pillrow">{tabs.map(([id, name]) => <button key={id} className={`pill ${cur[0] === id ? 'gold' : ''}`} onClick={() => { setK(id); setN(0); }}>{name}</button>)}</div>
      {list ? (
        <div className="linelist">{lines.map((x) => <div key={x}><button className="star" onClick={() => star(x)} aria-label="Works for me">{favs.includes(clean(x)) ? '★' : '☆'}</button><button onClick={() => speakPrivate(clean(x))}>{clean(x)}{fromBook(x) && <em>from your book</em>}</button></div>)}</div>
      ) : (
        <>
          <p className="quote">"{clean(l)}"</p>
          {fromBook(l) && <p className="hint" style={{ marginTop: -8 }}>From your book</p>}
          <div className="row nowrap"><button className="btn ghost sm" onClick={() => speakPrivate(clean(l))}>🔊 Hear</button><button className="btn ghost sm" onClick={() => star(l)}>{favs.includes(clean(l)) ? '★ Saved' : '☆ Works'}</button><button className="btn gold-soft sm" onClick={() => setN((n + 1) % lines.length)}>Next line</button></div>
        </>
      )}
      <button className="link" onClick={() => setList(!list)}>{list ? 'One at a time' : `See all ${lines.length} lines`}</button>
    </>
  );
}
function TalkCard({ state, commit }) {
  return (
    <div className="card">
      <h2 className="h2">What do I say?</h2>
      <p className="hint" style={{ marginTop: 4 }}>Pick the moment you're in. Star the ones that work, they move to the top.</p>
      <LineBox groups={LINES} state={state} commit={commit} />
    </div>
  );
}

// Sensual talk. Closed by default, read only by the phone's own voice.
function HeatCard({ state, commit }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="card heat">
      <button className="row-between plain" onClick={() => setOpen(!open)}><h2 className="h2">After dark</h2><span className="chev">{open ? '▾' : '🔒'}</span></button>
      {open && (
        <>
          <p className="hint">For a woman who is already flirting back. Low voice, slow, close.</p>
          <LineBox groups={HEAT} state={state} commit={commit} />
          <p className="hint">Say one, then wait. If she answers with more, go on. If she goes quiet, use "If she slows down". <Tag /></p>
        </>
      )}
    </div>
  );
}
// Self-audit from the handbook: your own stories, ready when you go blank.
function StoriesCard({ state, commit, setToast }) {
  const a = state.audit || {};
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(-1);
  const [text, setText] = useState('');
  const done = AUDIT.filter((_, k) => a[k]?.trim()).length;
  return (
    <div className="card">
      <button className="row-between plain" onClick={() => setOpen(!open)}><h2 className="h2">My stories <span className="h2-sub">· {done} of {AUDIT.length}</span></h2><span className="chev">{open ? '▾' : '›'}</span></button>
      <p className="hint" style={{ marginBottom: 0 }}>Your own material, from chapter 9. Nothing beats real stories when you go blank.</p>
      {open && <><p style={{ margin: '10px 0 0' }}><Tag /></p>{AUDIT.map((q, k) => (
        <div key={q} className="task">
          <button className="plain" style={{ textAlign: 'left', padding: 0, width: '100%' }} onClick={() => { setI(i === k ? -1 : k); setText(a[k] || ''); }}><b style={{ fontSize: 15 }}>{a[k] ? '✓ ' : ''}{q}</b>{a[k] && i !== k && <div className="de" style={{ fontSize: 14 }}>{a[k]}</div>}</button>
          {i === k && <div style={{ marginTop: 8 }}><Field area value={text} onChange={setText} placeholder="Say it like you would tell a friend" /><button className="btn primary" style={{ width: '100%', marginTop: 8 }} onClick={() => { commit({ audit: { [k]: text.trim() } }); setI(-1); setToast('Saved. That one is ready to tell.'); }}>Save</button></div>}
        </div>
      ))}</>}
    </div>
  );
}
function SignsCard() {
  const [more, setMore] = useState(false);
  return (
    <div className="card">
      <h2 className="h2">Is she into it?</h2>
      <div className="signs">
        <div><b className="g">Go on</b><ul>{SIGNS.go.map((x) => <li key={x}>{x}</li>)}</ul></div>
        <div><b className="b">Ease off</b><ul>{SIGNS.stop.map((x) => <li key={x}>{x}</li>)}</ul></div>
      </div>
      <p className="hint" style={{ marginBottom: 0 }}>Signs are only hints. Before a kiss, or anything more, ask. A clear yes is the sexy part.</p>
      <button className="link" onClick={() => setMore(!more)}>{more ? 'Hide' : 'Questions to ask myself, moment by moment'}</button>
      {more && <div className="pocket">{POCKET.map(([a, b]) => <div key={a}><b>{a}</b><span>{b}</span></div>)}</div>}
    </div>
  );
}

function Bars({ rows, max, text }) {
  return <div className="bars">{rows.map(([d, v]) => <div key={d}><em>{v ? text(v) : ''}</em><i style={{ height: v ? Math.max(4, Math.round((v / max) * 64)) : 2 }} /><span>{DAY_NAMES[wday(d)][0]}</span></div>)}</div>;
}
function SleepCard({ state, tick, today, sleepCall }) {
  const log = state.sleepLog || [];
  const last = log.find((e) => e.date === today);
  const [edit, setEdit] = useState(false);
  const [slept, setSlept] = useState('');
  const [woke, setWoke] = useState('');
  const rows = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((d) => [d, log.find((e) => e.date === d)?.mins || 0]);
  const have = rows.filter((x) => x[1]);
  return (
    <div className="card">
      <div className="row-between"><h2 className="h2">Sleep</h2><button className="link" style={{ margin: 0 }} onClick={() => { setSlept(last?.slept || ''); setWoke(last?.woke || ''); setEdit(!edit); }}>{edit ? 'Close' : 'Fix last night'}</button></div>
      <p style={{ margin: '8px 0 0', lineHeight: 1.5 }}>{last ? (last.mins ? <>Last night <b>{hoursText(last.mins)}</b> · {nice(last.slept)} to {nice(last.woke)}</> : <>Woke at <b>{nice(last.woke)}</b></>) : 'Tap the button when you put the phone down. The rest is automatic, 8 hours at most.'}</p>
      {edit && (
        <>
          <div className="row">
            <div style={{ flex: 1 }}><label>Slept at</label><input type="time" value={slept} onChange={(e) => setSlept(e.target.value)} /></div>
            <div style={{ flex: 1 }}><label>Woke at</label><input type="time" value={woke} onChange={(e) => setWoke(e.target.value)} /></div>
          </div>
          <button className="btn primary" style={{ width: '100%', marginTop: 10 }} disabled={!woke} onClick={async () => { await sleepCall('edit', { slept, woke }); setEdit(false); }}>Save</button>
        </>
      )}
      {have.length > 0 && <Bars rows={rows} max={480} text={(v) => `${Math.floor(v / 60)}h${v % 60 ? String(v % 60).padStart(2, '0') : ''}`} />}
      {have.length > 1 && <p className="hint">Average {hoursText(Math.round(have.reduce((a, x) => a + x[1], 0) / have.length))} this week.</p>}
      <button className="btn ghost" style={{ width: '100%', marginTop: 12 }} onClick={() => sleepCall('sleep')}>🌙 Going to sleep now · {nice(tick.hm)}</button>
    </div>
  );
}
const MOODS = [[1, '#FF6B6B', 'Rough'], [2, '#FFA94D', 'Meh'], [3, '#8A92A0', 'Okay'], [4, '#8B9CFF', 'Good'], [5, '#3ECF8E', 'Great']];
function ReviewView({ today, dayOf, api, load, setErr, say, goTomorrow, onBack }) {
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
      <button className="link" style={{ marginTop: 0 }} onClick={onBack}>← Now</button>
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
  const chosen = pickVoice(voices, prefs.name);
  const useMs = (prefs.engine || 'cloud') !== 'device';
  return (
    <div className="card">
      <h2 className="h2">Voice</h2>
      <p className="hint" style={{ marginTop: 4 }}>Used in the app and in your Hourly shortcut.</p>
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
            {ms.voices.filter((v) => !v[2]).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            {[...new Set(ms.voices.map((v) => v[2]).filter(Boolean))].map((g) => <optgroup key={g} label={g}>{ms.voices.filter((v) => v[2] === g).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</optgroup>)}
          </select>
          <p className="hint"><span className="tag ai">✦ Sent to Cloudflare</span> Only the sentence being spoken. Your name and mission are taken out first. When the free daily allowance runs out, the phone's own voice takes over.</p>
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
      <p className="hint" style={{ marginTop: 4 }}>Task starts, the 1-hour timer stop, missed must-dos, dares and fun time. The app's Silent button stops the voice only, these banners still come. While you sleep, nothing comes.</p>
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

function Settings({ state, commit, keyVal, voice, toggleVoice, onClose, api }) {
  const [links, setLinks] = useState(false);
  const [ai, setAi] = useState(false);
  const saved = state.profile.style === 'mix' ? 'mix' : styleKey(state.profile.style);
  const todays = styleKey(state.profile.style, clock().date);
  const pickStyle = (id) => { commit({ profile: { style: id } }); const k = styleKey(id, clock().date); speak(`${styleLine(k, 'open', { t: 'one small task' })} ${styleLine(k, 'push')}`); };
  const base = typeof window !== 'undefined' ? window.location.origin : '';
  const urls = [
    ['Start (picks one task, starts 10 min)', `/api/start?k=${keyVal}`],
    ['What now? (spoken check-ins)', `/api/now?k=${keyVal}`],
    ['Hourly voice', `/api/hourly?k=${keyVal}`],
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

        <PushCard api={api} />

        <div className="card">
          <h2 className="h2">Coach style</h2>
          <p className="hint" style={{ marginTop: 4 }}>Every line you hear is spoken this way: tasks, Start, done, dares and mornings. Tap one to hear it.</p>
          <button className={`choice ${saved === 'mix' ? 'on' : ''}`} onClick={() => pickStyle('mix')}>
            <b>🎲 Surprise me: a new coach every day</b><span className="hint">Today it would be {STYLES[styleKey('mix', clock().date)].name}.</span>
          </button>
          {STYLE_KEYS.map((id) => (
            <button key={id} className={`choice ${saved === id ? 'on' : ''}`} onClick={() => pickStyle(id)}>
              <b>{STYLES[id].name}{saved === 'mix' && todays === id ? ' · today' : ''}</b><span className="hint">{STYLES[id].desc}</span>
            </button>
          ))}
        </div>

        <VoiceSettings commit={commit} />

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
            {urls.map(([label, u]) => <CopyLink key={u} label={label} text={base + u} />)}
          </div>}
        </div>

        <div className="card">
          <button className="row-between plain" onClick={() => setAi(!ai)}><h2 className="h2">Privacy: what leaves the app</h2><span className="chev">{ai ? '▾' : '›'}</span></button>
          {ai && <>
            <p style={{ margin: '12px 0 4px' }}><Tag ai /> When you plan: project names, task names, what you type in the plan box, your usual wake and sleep times. When you tap Make steps: those goals. At the end of the day: your wins.</p>
            <p style={{ margin: '8px 0 0' }}><Tag /> Name, mission, notes, ideas, distractions, everything in Play, and sleep log. Never sent to Gemini.</p>
            <p className="hint">Gemini's free tier may use what it gets to improve Google's products.</p>
          </>}
        </div>
      </div>
    </div>
  );
}

function GoalsCard({ state, today, commit, api, load, setToast }) {
  const [text, setText] = useState('');
  const [term, setTerm] = useState('short');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const goals = state.goals || [];
  const tasks = state.goalTasks || [];
  const open = goals.filter((g) => !g.done);
  const bare = open.filter((g) => !tasks.some((t) => t.goalId === g.id));
  const setGoal = (id, p) => commit({ goals: goals.map((g) => (g.id === id ? { ...g, ...p } : g)) });
  const add = () => { if (!text.trim()) return; commit({ goals: [...goals, newGoal(uid(), text.trim(), term, today)] }); setText(''); };
  async function make(ids) {
    setBusy(true); setMsg(null);
    try {
      const r = await api('/api/goals', { method: 'POST', body: JSON.stringify({ ids }) });
      await load();
      setMsg({ ok: true, text: `Made ${r.tasks} small tasks${r.added ? `, ${r.added} already in your days` : ''}. See them in Plan → Goal tasks.` });
    } catch (e) { setMsg({ ok: false, text: /too few|Add a goal/.test(e.message) ? e.message : "The AI didn't answer this time. Your goals are safe. Try again in a minute." }); }
    setBusy(false);
  }
  return (
    <section className="card">
      <div className="row-between"><h2 className="h2">Goals</h2><Tag ai /></div>
      <p className="hint" style={{ marginTop: 4 }}>Coach breaks each goal into small tasks and puts 1 or 2 into your day when there's room. A goal goes to the AI only when you tap Make steps, so keep private details out.</p>
      {['short', 'long'].map((tm) => (
        <div key={tm}>
          <p className="lbl" style={{ margin: '16px 0 0' }}>{TERMS[tm].name} · {TERMS[tm].hint}</p>
          {open.filter((g) => g.term === tm).map((g) => {
            const mine = tasks.filter((t) => t.goalId === g.id && !t.perWeek);
            const has = tasks.some((t) => t.goalId === g.id);
            return (
              <div key={g.id} className="task">
                <div className="task-top">
                  <Box on={false} onClick={() => { setGoal(g.id, { done: true }); setToast({ text: `Goal reached: ${g.text} 🎉`, undo: () => setGoal(g.id, { done: false }) }); }} />
                  <div className="task-text">{g.text}<div className="hint" style={{ margin: '3px 0 0' }}>By {dateLabel(g.due)}{has ? ` · ${mine.filter((t) => t.done).length} of ${mine.length} steps done` : ' · no steps yet'}</div></div>
                </div>
                <div className="acts">
                  <button className={`act ${has ? '' : 'gold'}`} disabled={busy} onClick={() => (!has || confirm('Replace the unfinished steps with new ones?')) && make([g.id])}>✦ {has ? 'New steps' : 'Make steps'}</button>
                  <button className="act" onClick={() => { const to = tm === 'short' ? 'long' : 'short'; setGoal(g.id, { term: to, due: addDays(today, TERMS[to].days) }); }}>{tm === 'short' ? 'To long-term' : 'To short-term'}</button>
                  <button className="act dim" onClick={() => confirm('Delete this goal and its tasks?') && commit({ goals: goals.filter((x) => x.id !== g.id), goalTasks: tasks.filter((t) => t.goalId !== g.id) })}>Delete</button>
                </div>
              </div>
            );
          })}
          {!open.some((g) => g.term === tm) && <p className="hint" style={{ marginLeft: 4 }}>None yet.</p>}
        </div>
      ))}
      {bare.length > 1 && <button className="btn ai" style={{ width: '100%', marginTop: 12 }} disabled={busy} onClick={() => make(bare.slice(0, 6).map((g) => g.id))}>{busy ? 'Thinking… about 20 seconds' : `✦ Make steps for ${bare.length > 6 ? 'the first 6' : `all ${bare.length}`} goals`}</button>}
      {busy && bare.length <= 1 && <p className="hint">Thinking… about 20 seconds.</p>}
      {msg && <p className={msg.ok ? 'okmsg' : 'err'} style={{ margin: '10px 0 0' }}>{msg.text}</p>}
      <label>Add a goal</label>
      <div className="seg" style={{ marginBottom: 8 }}>
        {['short', 'long'].map((tm) => <button key={tm} className={term === tm ? 'on' : ''} onClick={() => setTerm(tm)}>{TERMS[tm].name} ({TERMS[tm].hint})</button>)}
      </div>
      <Field value={text} onChange={setText} placeholder={term === 'short' ? 'e.g. Get 10 people to try my app' : 'e.g. 3 paying customers'} onEnter={add} />
      {text.trim() && <button className="btn primary" style={{ width: '100%', marginTop: 8 }} onClick={add}>Add goal</button>}
    </section>
  );
}

function IdeasCard({ state, commit, setToast }) {
  const [idea, setIdea] = useState('');
  const ideas = state.ideas || [];
  const park = () => { if (!idea.trim()) return; commit({ ideas: [{ id: uid(), text: idea.trim(), created: Date.now() }, ...ideas] }); setIdea(''); };
  return (
    <section className="card">
      <div className="row-between"><h2 className="h2">Ideas</h2><Tag /></div>
      <p className="hint" style={{ marginTop: 4 }}>Park new ideas here so they don't pull you off your goals.</p>
      <Field value={idea} onChange={setIdea} placeholder="Park an idea…" onEnter={park} />
      {idea.trim() && <button className="btn ghost" style={{ width: '100%', marginTop: 8 }} onClick={park}>Park it</button>}
      {ideas.map((i) => (
        <div key={i.id} className="task">
          <div className="task-text">{i.text}</div>
          <div className="acts" style={{ paddingLeft: 0 }}>
            <button className="act" onClick={() => { commit({ ideas: ideas.filter((x) => x.id !== i.id), inbox: [...state.inbox, { id: uid(), text: i.text, done: false, created: Date.now() }] }); setToast('Moved to Plan → Other tasks'); }}>Make it a task</button>
            <button className="act dim" onClick={() => commit({ ideas: ideas.filter((x) => x.id !== i.id) })}>Delete</button>
          </div>
        </div>
      ))}
    </section>
  );
}

function YouTab({ state, today, tick, sleepCall, load, setToast, commit, editRoutine, keyVal, voice, toggleVoice, api }) {
  const [p, setP] = useState({ ...state.profile, projects: [0, 1, 2].map((i) => state.profile.projects?.[i] || '') });
  const [saved, setSaved] = useState(false);
  const [settings, setSettings] = useState(false);
  const set = (k) => (v) => { setP({ ...p, [k]: typeof v === 'string' ? v : v.target.value }); setSaved(false); };
  const setProj = (i) => (e) => { const projects = p.projects.slice(); projects[i] = e.target.value; setP({ ...p, projects }); setSaved(false); };
  const routines = (state.routines || []).slice().sort((a, b) => toMin(a.start) - toMin(b.start));
  return (
    <>
      <div className="row-between"><h1 className="h1">You</h1><button className="btn ghost xs" onClick={() => setSettings(true)}>⚙ Settings</button></div>

      <GoalsCard {...{ state, today, commit, api, load, setToast }} />

      <section className="card">
        <label>Name</label><input value={p.name} onChange={set('name')} />

        <LabelRow ai>Active projects (max 3)</LabelRow>
        <p className="hint" style={{ marginTop: 0 }}>Only these names go to the AI, so it knows what matters. New ideas go to Ideas below.</p>
        <div className="stack">
          {[0, 1, 2].map((i) => <input key={i} value={p.projects[i]} onChange={setProj(i)} placeholder={`Project ${i + 1}${i ? ' (optional)' : ''}`} />)}
        </div>

        <LabelRow pv>Mission</LabelRow>
        <p className="hint" style={{ marginTop: 0 }}>Your reason why. It shows on the "urge" screen, and the voice reminds you of it now and then. Never sent to the AI.</p>
        <Field area value={p.mission} onChange={set('mission')} tall={150} />
        <div className="toggle" style={{ marginTop: 10 }}>
          <div><b>Let the natural voice say it</b><div className="hint">{p.missionVoice ? 'On. The sentence is sent to Cloudflare to be spoken.' : "Off. Only the phone's own voice says it, so you'll rarely hear it."}</div></div>
          <button className={`sw ${p.missionVoice ? 'on' : ''}`} aria-label="Let the natural voice say my mission" onClick={() => { const v = !p.missionVoice; setP({ ...p, missionVoice: v }); commit({ profile: { missionVoice: v } }); }} />
        </div>

        <LabelRow pv>Notes for yourself</LabelRow>
        <Field area value={p.idealDay} onChange={set('idealDay')} placeholder="e.g. I focus best in the morning. Evenings are for going out." />
        <button className="btn primary big" style={{ marginTop: 16 }} onClick={() => { commit({ profile: { name: p.name, mission: p.mission, idealDay: p.idealDay, projects: p.projects.map((x) => x.trim()).filter(Boolean).slice(0, 3) } }); setSaved(true); }}>{saved ? 'Saved ✓' : 'Save'}</button>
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

      <IdeasCard {...{ state, commit, setToast }} />

      <SleepCard state={state} tick={tick} today={today} sleepCall={sleepCall} />

      {settings && <Settings {...{ state, commit, keyVal, voice, toggleVoice, api }} onClose={() => setSettings(false)} />}
    </>
  );
}
