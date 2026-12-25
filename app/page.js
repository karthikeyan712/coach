'use client';
import { hubCoach, pageCoach, nowCoach, tapHer, warmth, planCoach, focusCoach, rescueCoach, reviewCoach, weekCoach, cheer, HER_VOICE, COACHES } from '@/lib/women';
import { useEffect, useRef, useState, useCallback } from 'react';
import { KINDS, RESETS, HARDER } from '@/lib/rescue';
import { STYLES, STYLE_KEYS, styleKey, styleLine, hostOf } from '@/lib/styles';
import { LINES, HEAT, AUDIT, TIPS, clean, fromBook, isJoke, mixed } from '@/lib/lines';
import { STAGES, APPROACHES, HER, BLANK, PREP, PLAY, READING, apAt, fearChange, approachScript, isPlayBlock, nextApproach, doneToday, playSay, readSay, STUCK, tripMins } from '@/lib/approach';
import { RUNGS, RUNG_NAME, SCENES, GROUPS, sceneOf, IFS, WARM, DRILLS, LADDER, sparkPlan, quickLook, cardsOf } from '@/lib/spark';
import { CHAPTERS } from '@/lib/chapters';
import { lineTabs, cleanLine } from '@/lib/approachlines';
import { DATES, weekLook } from '@/lib/outside';
import { STEPS, SIGNS, POCKET, DICE, SEALED, stepOf, rollDice, newMystery, funProgress, funLine, LENGTHS, WORKED, WEEK_TARGET, bestThing, COACH_VOICES, coachScript, COACH_BACK } from '@/lib/play';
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
let earOn = false; // Spark is in your ear: nothing else may speak or change the sound mode
function followSlider(on = true) {
  if (earOn) return;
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
  talking(''); if (player) player.onended = null;
  try { player?.pause(); } catch {}
  window.speechSynthesis?.cancel();
}
async function speak(text, as) { // as: a coach's voice for this one line
  if (!text || typeof window === 'undefined' || earOn) return;
  const p = { rate: 1, pitch: 1.05, engine: 'cloud', ...voicePrefs() };
  const id = ++speakId;
  stopSpeaking();
  if (p.engine !== 'device' && !cloudOff) {
    try {
      const cv = as || p.cloudVoice, k = `${cv || ''}|${text}`;
      let url = clips.get(k);
      if (!url) {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-coach-key': localStorage.getItem('coachKey') || '' },
          body: JSON.stringify({ text, voice: cv }),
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
// ---- The four women talk. Their ready-made lines are saved on the phone after the first time.
let hush = false; // Silent is on, or you're asleep
const talking = (who) => { if (typeof document !== 'undefined') document.documentElement.dataset.talk = who; };
const herVoice = (who) => { try { return JSON.parse(localStorage.getItem('herVoices') || '{}')[who] || HER_VOICE[who][0]; } catch { return HER_VOICE[who][0]; } };
async function speakHer(her, asked) { // asked: you tapped the words yourself, so it plays in Silent too
  if (!her?.say || typeof window === 'undefined' || earOn || (hush && !asked)) return;
  const [, rate, pitch] = HER_VOICE[her.who], p = voicePrefs(), id = ++speakId, end = () => { if (id === speakId) talking(''); };
  stopSpeaking();
  if (p.engine !== 'device' && !cloudOff) {
    try {
      const url = await coachClip(her.say, herVoice(her.who));
      if (id !== speakId) return;
      if (!player) { player = new Audio(); player.playsInline = true; }
      followSlider();
      player.src = url; player.playbackRate = rate * (p.rate || 1); player.onended = end;
      talking(her.who);
      await player.play();
      return;
    } catch { if (id !== speakId) return; talking(''); }
  }
  talking(her.who); speakDevice(her.say, { name: p.name, rate, pitch }, end);
}
// Said by itself once a day per place, so she greets you but doesn't nag.
function greetOnce(place, date, her) {
  try { const k = `greet:${place}`; if (localStorage.getItem(k) === date) return; localStorage.setItem(k, date); } catch { return; }
  speakHer(her);
}
// Private lines: only ever the phone's own voice, never sent anywhere.
function speakPrivate(text) { followSlider(); ++speakId; stopSpeaking(); speakDevice(text, { rate: 0.95, pitch: 1, ...voicePrefs() }); }
function speakDevice(text, p, end) {
  if (!window.speechSynthesis) return end?.();
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = pickVoice(window.speechSynthesis.getVoices(), p.name);
  u.rate = p.rate;
  u.pitch = p.pitch;
  if (end) { u.onend = end; u.onerror = end; }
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
  const open = sortBlocks(day.blocks).filter((b) => !isPlayBlock(b) && !b.done && !b.skipped && !SKIP_TYPES.includes(b.type));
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
  useEffect(() => { const f = () => {}; document.addEventListener('touchstart', f, { passive: true }); return () => document.removeEventListener('touchstart', f); }, []); // iPhone shows the button press only when the page listens for touches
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
    const q = new URLSearchParams(window.location.search), t = q.get('tab');
    if (t) { playOpen = q.get('open') || ''; setTab(t === 'courage' ? 'play' : t); window.history.replaceState(null, '', '/'); }
    opened();
  }, [key, opened]);
  useEffect(() => { if (key) keepPush(api); }, [key, api]); // the iPhone sometimes drops the connection: check it on every open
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
  const isOn = (b) => toMin(b.start) <= tick.mins && tick.mins < toMin(b.end);
  const current = todayBlocks.find((b) => isPlayBlock(b) && !b.done && isOn(b)) || todayBlocks.find((b) => !isPlayBlock(b) && isOn(b));
  const asleep = !!state?.sleeping?.at; // everything off until you open the app after sleeping
  const silent = asleep || silentOn(state?.settings);
  hush = silent;
  const coach = styleKey(state?.profile?.style, today); // today's coach
  const line = (kind, t) => styleLine(coach, kind, { t });
  const say = (t) => { if (!silent) speak(t); };

  useEffect(() => {
    if (!voice || !current || silent || state?.days?.[today]?.fun?.on) return;
    if (lastSpoken.current === current.id) return;
    lastSpoken.current = current.id;
    if (isPlayBlock(current)) return speak(current.routineId === PLAY ? playSay(state, today) : readSay);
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
      if (patch.chatLog) st.chatLog = patch.chatLog;
      if (patch.approach) st.approach = patch.approach;
      if (patch.spark) { const s = { ...(st.spark || {}) }; for (const k of Object.keys(patch.spark)) s[k] = ['known', 'mine', 'drills'].includes(k) ? { ...(s[k] || {}), ...patch.spark[k] } : patch.spark[k]; st.spark = s; }
      if ('out' in patch) st.out = patch.out;
      if (patch.favs) st.favs = patch.favs;
      if ('mystery' in patch) st.mystery = patch.mystery;
      if (patch.courageLog) st.courageLog = patch.courageLog;
      return { ...x, state: st };
    });
    // One save at a time, so two quick taps never overwrite each other.
    saving = saving.then(() => api('/api/state', { method: 'PUT', body: JSON.stringify(patch) })).catch((e) => setErr(e.message));
    await saving;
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
  const setFun = (on) => { patchDay(today, { fun: { ...(dayOf(today).fun || {}), told: true, on } }); setTab(on ? 'play' : 'now'); setToast(on ? 'Play mode is on. Tasks are quiet.' : 'Play mode is off. Tasks are back.'); if (on && !silent) sayApproach(state, today); };
  const [party, setParty] = useState(false);
  const [pop, setPop] = useState(null); // a coach slides in
  const seen = useRef(null);
  useEffect(() => {
    if (!state) return;
    const w = warmth(state, today), was = seen.current;
    seen.current = { today, at: Object.fromEntries(w.map((c) => [c.who, c.level])), done: w[0].n };
    if (!was || was.today !== today) return;
    const up = w.find((c) => c.level > was.at[c.who]);
    if (up) { const x = { who: up.who, mood: up.mood, title: `${up.name}: ${up.stage}`, say: up.rise }; setTimeout(() => setPop(x), tab === 'plan' ? 0 : 3400); } // after the one who is talking now
    else if (w[0].n > was.done && tab === 'plan') setPop(cheer(w[0].n));
  }, [data, today]); // eslint-disable-line react-hooks/exhaustive-deps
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
  if (!state) return <div className="wrap center" style={{ paddingTop: 80 }}>{err ? <p className="err">{err}</p> : <div className="pwon"><Woman her={{ who: 'rhea', mood: 'laugh' }} full /></div>}</div>;

  const tDay = dayOf(today);
  const focus = tDay.focus;
  const look = (asleep && !morning) || focus || tab === 'play' ? '' : `day t-${rescue ? 'now t-solid' : tab === 'review' ? 'you' : tab}`;
  const shared = { state, today, tomorrow, dayOf, tick, current, setBlock, setInbox, setTask, dropTask, removeBlock, editBlock, openNew, editRoutine, commit, patchDay, api, load, setErr, setTab, startTask, setRescue, say, setToast, line, coach, tickBlock, sleepCall, tickGoalTask, addGoalTask, playing, setFun, prog };

  return (
    <>
      <Look name={look} />
      {look && <div className="nbar" />}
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
            {tab === 'now' && <NowTab {...shared} morningCard={morning && <MorningCard m={morning} onClose={() => setMorning(null)} />} />}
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
              <button key={id} className={tab === id ? 'on' : ''} aria-label={l} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">{icon}</svg>{tab === id && <span>{l}</span>}
              </button>
            ))}
          </nav>
        </>
      )}
      {party && !focus && (
        <div className="party">
          <div className="party-in">
            <div className="pwon"><Woman her={{ who: 'maya', mood: 'laugh' }} full /></div>
            <h1 className="focus-title">You earned it. Time for fun.</h1>
            <p className="sub" style={{ lineHeight: 1.5 }}>{funLine(coach, prog)}</p>
            <button className="btn gold start" onClick={() => { setParty(false); setFun(true); }}>Switch to Play mode</button>
            <button className="btn ghost" style={{ width: '100%', marginTop: 10 }} onClick={() => { setParty(false); setFun(false); }}>Keep working a bit</button>
          </div>
        </div>
      )}
      {editing && <TaskEditor key={editing.block.id || 'new'} editing={editing} onSave={saveEdit} onDelete={deleteEdit} onClose={() => setEditing(null)} />}
      {pop && !asleep && !party && <Pop pop={pop} onClose={() => setPop(null)} />}
      {toast && <div className="toast" onClick={() => setToast('')}><span>{toast.text || toast}</span>{toast.undo && <button className="undo" onClick={() => { toast.undo(); setToast(''); }}>{toast.label || 'Undo'}</button>}</div>}
    </>
  );
}

// Silent switch: also stops the spoken Shortcuts
// A real switch: the name never changes, the word and the colour say what it is now.
function Flip({ name, on, onClick, sub }) {
  return <button className={`flip ${on ? 'on' : ''}`} role="switch" aria-checked={!!on} aria-label={name} onClick={onClick}><span>{name}{sub && <em>{sub}</em>}</span><i aria-hidden="true"><b>{on ? 'ON' : 'OFF'}</b></i></button>;
}
function SilentSwitch({ settings, commit, setToast }) {
  const [open, setOpen] = useState(false);
  const on = silentOn(settings);
  const set = (hours) => { commit({ settings: { quiet: true, quietUntil: hours ? Date.now() + hours * 3600000 : null } }); setOpen(false); setToast(hours ? `Voice is off for ${hours === 1 ? '1 hour' : `${hours} hours`}` : 'Voice is off until you turn it on'); };
  const until = settings.quietUntil ? timeOf(settings.quietUntil) : '';
  return (
    <div className="silent">
      <Flip name="Voice" on={!on} sub={on && until ? `back at ${until}` : ''} onClick={() => { if (!on) return setOpen(!open); commit({ settings: { quiet: false, quietUntil: null } }); setToast('Voice is on'); }} />
      {open && !on && (
        <div className="silent-opts">
          <span className="hint">Turn the voice off for</span>
          <button className="pill" onClick={() => set(1)}>1 hour</button>
          <button className="pill" onClick={() => set(3)}>3 hours</button>
          <button className="pill" onClick={() => set(0)}>Until I turn it off</button>
        </div>
      )}
    </div>
  );
}

// ---------- NOW ----------
function NowTab({ state, today, dayOf, tick, current, setTask, dropTask, editBlock, commit, patchDay, startTask, setRescue, setTab, setToast, line, sleepCall, playing, setFun, morningCard, api, coach }) {
  const day = dayOf(today);
  const [tapped, setTapped] = useState(''); // what you just did: she reacts for a few seconds
  useEffect(() => { if (!tapped) return; const t = setTimeout(() => setTapped(''), 9000); return () => clearTimeout(t); }, [tapped]);
  const everything = sortBlocks(day.blocks), blocks = everything.filter((b) => !isPlayBlock(b)); // Play has its own card
  const playIsOn = current && isPlayBlock(current) && !playing;
  const [smaller, setSmaller] = useState(null);
  const [step, setStep] = useState('');
  const picked = pickTask(state, day, today, tick.mins);
  const isCur = current && !isPlayBlock(current) && !current.done && !current.skipped && !SKIP_TYPES.includes(current.type);
  const hero = isCur ? { src: 'block', id: current.id, title: current.title, detail: current.detail || '', important: !!current.important, block: current } : picked;
  const missed = blocks.filter((b) => !b.done && toMin(b.end) <= tick.mins && !SKIP_TYPES.includes(b.type) && b.id !== hero?.id);
  const avoided = [
    ...blocks.filter((b) => !b.done && (b.skips || 0) >= 3).map((b) => ({ src: 'block', id: b.id, title: b.title, skips: b.skips, block: b })),
    ...state.inbox.filter((t) => !t.done && (t.skips || 0) >= 3).map((t) => ({ src: 'inbox', id: t.id, title: t.text, skips: t.skips, task: t })),
  ][0];
  const finished = blocks.filter((b) => b.done).length + (day.extraDone || 0);
  const onBreak = day.breakUntil && day.breakUntil > Date.now();
  const ap = nextApproach(state);
  const slide = <ApproachSlide state={state} today={today} block={playIsOn ? current : everything.find((b) => b.routineId === PLAY && !b.done)} now={playIsOn} open={(w) => { playOpen = w; setTab('play'); }} />;
  function notNow(t) {
    setTapped('skip');
    if (t.src === 'block') setTask(t, { skipped: true, skips: (t.block?.skips || 0) + 1 });
    else setTask(t, { snooze: today, skips: (t.task?.skips || 0) + 1 });
  }
  function doneNow(t) {
    if (t.src === 'block') setTask(t, { done: true });
    else { setTask(t, { done: true }); patchDay(today, { extraDone: (day.extraDone || 0) + 1 }); }
    setTapped('done'); setToast(line('done'));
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

  const later = everything.filter((b) => toMin(b.start) > tick.mins && !b.done && b.id !== hero?.id).slice(0, 3);
  const total = blocks.filter((b) => !SKIP_TYPES.includes(b.type)).length;
  const her = nowCoach({ warm: warmth(state, today)[0].level, date: today, mins: tick.mins, tapped, playing, onBreak, style: coach, lowDay: day.mvd, none: !hero, left: total - finished > 0 || !total, pushed: hero ? hero.block?.skips || hero.task?.skips || 0 : 0, missed: missed.length, started: day.started || 0, done: finished });
  useEffect(() => { if (tapped) speakHer(her); }, [tapped]); // eslint-disable-line react-hooks/exhaustive-deps
  const task = (
    <div className="nslide">
      <Scene her={her} onSay={hero ? () => speak(`${line('open', hero.title)} ${hero.detail ? `Start with: ${hero.detail}.` : ''}`, herVoice(her.who)) : undefined}>
        <span className="nk">{hero ? (isCur ? 'Right now' : 'Do this next') : 'Nothing open'}{hero?.important && ' ★ Must do'}</span>
        <h1 className={sizeOf(hero?.title)}>{hero ? hero.title : 'Add one thing you keep putting off'}</h1>
      </Scene>
      <div className="nact">
        {hero ? <button className="ngo" onClick={() => startTask(hero)}>Start 10 minutes</button> : <button className="ngo" onClick={() => setTab('plan')}>Add a task</button>}
        {hero && (smaller === hero.id ? (
          <div className="nsmall"><Field value={step} onChange={setStep} placeholder="Tiniest first step?" onEnter={() => saveSmaller(hero)} /><button className="btn primary" onClick={() => saveSmaller(hero)}>Save and start</button></div>
        ) : (
          <>
            {hero.detail && <p className="nfirst"><b>First step:</b> {hero.detail}</p>}
            <div className="row"><button className="btn good-ghost sm" onClick={() => doneNow(hero)}>✓ Already done</button><button className="btn ghost sm" onClick={() => notNow(hero)}>Not now</button></div>
            {!hero.detail && <button className="link" onClick={() => { setSmaller(hero.id); setStep(''); }}>Too big? Make it smaller</button>}
          </>
        ))}
      </div>
    </div>
  );

  return (
    <div className="nowp">
      <div className="nchips">
        <SilentSwitch settings={state.settings} commit={commit} setToast={setToast} />
        <Flip name="Low energy" on={!!day.mvd} onClick={() => { patchDay(today, { mvd: !day.mvd }); setToast(day.mvd ? 'Low-energy day is off' : 'Low-energy day is on. Just 3 things.'); }} />
      </div>
      <Swiper first={playIsOn ? 'Play' : 'Task'}>{playIsOn && slide}{task}{!playIsOn && slide}</Swiper>
      <PushFix api={api} setToast={setToast} />
      {morningCard}
      {playing && <div className="banner calm playbar"><span>Tasks are quiet</span><Flip name="Play mode" on onClick={() => setFun(false)} /></div>}
      <div className="stats">
        <div className="stat"><b>{day.started || 0}</b><span>started today</span></div>
        <div className="stat"><b>{minsText((day.focusMins || 0) + (day.focus ? focusMins(day.focus) : 0))}</b><span>focused</span></div>
        <div className="stat"><b>{finished}{total ? <small> of {Math.max(total, finished)}</small> : ''}</b><span>finished</span></div>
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
      {day.mvd ? (
        <div className="card">
          <p className="lbl">Low-energy day · just these 3</p>
          <div className="mvd"><span>1</span>{hero ? hero.title : 'One important task'}</div>
          <div className="mvd"><span>2</span>Eat, shower, 20-minute walk</div>
          <div className="mvd"><span>3</span>{ap.private ? 'Your next approach in Play' : `Approach: ${ap.goal}`}</div>
          <p className="hint" style={{ marginTop: 10 }}>Done these three? The day counts. Everything else is a bonus.</p>
        </div>
      ) : (
        <>
          {later.length > 0 && (
            <div className="nlist"><h2 className="h2">Then</h2>
              {later.map((b, i) => (
                <div key={b.id} className={`nrow c${isPlayBlock(b) ? 'p' : i % 2}`}>
                  <button onClick={() => (isPlayBlock(b) ? (playOpen = b.routineId === READING ? 'read' : 'approach', setTab('play')) : editBlock(today, b))}><span>{nice(b.start).replace(':00', '')}</span><b>{b.important && '★ '}{b.title}</b></button>
                  {!isPlayBlock(b) && <Box on={false} onClick={() => { setTask({ src: 'block', id: b.id }, { done: true }); setTapped('done'); }} />}
                </div>
              ))}
            </div>
          )}
          {missed.length > 0 && (
            <div className="section">
              <h2 className="h2">Still waiting for you</h2>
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
    </div>
  );
}

// Two cards side by side: the task and your approach. Shows the second one by itself once, until you touch it.
let swipedOnce = false;
function Swiper({ children, first = 'Task' }) {
  const box = useRef(null);
  const [at, setAt] = useState(0);
  const slides = [].concat(children).filter(Boolean);
  const go = (i) => box.current?.scrollTo({ left: i * box.current.clientWidth, behavior: 'smooth' });
  const timers = useRef([]);
  const stop = () => { swipedOnce = true; timers.current.forEach(clearTimeout); };
  useEffect(() => {
    if (swipedOnce || slides.length < 2 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    timers.current = [setTimeout(() => go(1), 5000), setTimeout(() => { go(0); swipedOnce = true; }, 11000)];
    window.addEventListener('pointerdown', stop, { once: true }); // you're already using the page: no hint
    return () => { timers.current.forEach(clearTimeout); window.removeEventListener('pointerdown', stop); };
  }, [slides.length]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div onPointerDown={stop}>
      <div className="swiper" ref={box} onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {slides.map((c, i) => <div className="slide" key={i}>{c}</div>)}
      </div>
      {slides.length > 1 && <div className="dots">{(first === 'Play' ? ['Play', 'Task'] : ['Task', 'Play']).map((l, i) => <button key={l} className={at === i ? 'on' : ''} onClick={() => go(i)}>{l}</button>)}</div>}
    </div>
  );
}
// Which colours the page wears. Play, focus and sleep are dark; the rest is paper with one strong colour per page.
function Look({ name }) {
  useEffect(() => {
    const h = document.documentElement, on = () => h.classList.toggle('scrolled', window.scrollY > 40);
    const list = name.split(' ').filter(Boolean); h.classList.add(...list); window.scrollTo(0, 0); on();
    window.addEventListener('scroll', on, { passive: true });
    return () => { h.classList.remove(...list, 'scrolled'); window.removeEventListener('scroll', on); };
  }, [name]);
  return null;
}
// The coach's scene: her picture, her words in a bubble, and one title.
const sizeOf = (t = '') => (t.length > 60 ? 'xs' : t.length > 34 ? 's' : t.length > 20 ? 'm' : 'l');
const NAMES = { tara: 'Tara', maya: 'Maya', zoya: 'Zoya', rhea: 'Rhea' };
function Woman({ her, full, onTap }) {
  const El = onTap ? 'button' : 'span';
  return <El className={`her w-${her.who} ${full ? 'full' : ''} ${onTap ? 'tap' : ''}`} onClick={onTap} aria-label={onTap ? `Tap ${NAMES[her.who]}` : undefined}><img key={her.who + her.mood + (her.n || '')} src={`/coach/${her.who}-${her.mood}.svg`} alt={`${NAMES[her.who]}, your coach`} draggable="false" /></El>;
}
// Tap her: she changes face and says something else, then goes back after a few seconds.
let taps = 0;
function useTap(her) {
  const [now, setNow] = useState(null);
  useEffect(() => { if (!now) return; const t = setTimeout(() => setNow(null), 6000); return () => clearTimeout(t); }, [now]);
  useEffect(() => { setNow(null); }, [her?.who, her?.say]); // something real happened: that comes first
  return [now || her, () => { if (her) { taps++; const x = tapHer(her.who, taps); setNow({ ...x, n: taps }); speakHer(x); } }];
}
// A small one for other pages: her face, and what she says.
function Peek({ her: mine, children }) {
  const [her, tap] = useTap(mine);
  return <div className={`peek ${her.who}`}><Woman her={her} onTap={tap} /><div><b key={her.say} role="button" tabIndex={0} onClick={() => speakHer(her, true)}>{her.say}</b>{children}</div></div>;
}
// Slides in from the corner when you finish something, or when one of them starts to like you more.
function Pop({ pop, onClose }) {
  useEffect(() => { speakHer(pop); const t = setTimeout(onClose, pop.title ? 5200 : 2600); return () => clearTimeout(t); }, [pop]); // eslint-disable-line react-hooks/exhaustive-deps
  return <button className={`pop ${pop.who} ${pop.title ? 'big' : ''}`} onClick={onClose}><Woman her={pop} /><span>{pop.title && <em>{pop.title}</em>}<b>{pop.say}</b></span></button>;
}
function CoachesCard({ state, today }) {
  return (
    <section className="card coaches"><h2 className="h2">Your coaches</h2><p className="hint">How they see you, from your last 7 days.</p>
      {warmth(state, today).map((c) => <CoachRow key={c.who} c={c} />)}
    </section>
  );
}
function CoachRow({ c }) {
  const [her, tap] = useTap({ who: c.who, mood: c.mood, say: c.job });
  return <div className={`crow ${c.who}`}><Woman her={her} onTap={tap} /><div><span className="row-between"><b>{c.name}</b><strong>{c.stage}</strong></span><p role="button" tabIndex={0} onClick={() => speakHer(her, true)}>{her.say}</p><i className="hearts" aria-label={`Level ${c.level} of 4`}>{[0, 1, 2, 3].map((i) => <u key={i}><s style={{ width: `${i < c.level ? 100 : i === c.level ? c.part * 100 : 0}%` }} /></u>)}</i><em>{c.next}</em></div></div>;
}
function Scene({ her: mine, children, onSay, kind = '', full }) {
  const [her, tap] = useTap(mine);
  return (
    <div className={`scene ${her.who} ${kind}`}>
      <Woman her={her} full={full} onTap={tap} />
      <div className="scene-in"><button className="bub" key={her.say} onClick={() => speakHer(her, true)} aria-label={`${her.say} Tap to hear it.`}>{her.say}</button>{onSay && <button className="hear" onClick={onSay} aria-label="Read it out"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /></svg></button>}{children}</div>
    </div>
  );
}
function ApproachSlide({ state, today, block, now, open }) {
  const a = nextApproach(state), did = doneToday(state, today), read = now && block?.routineId === READING;
  const her = read ? { who: 'zoya', mood: 'read', say: 'Come read with me. Five minutes.' } : hubCoach({ n: a.n, date: today, did });
  return (
    <div className="nslide">
      <Scene her={her} kind="night" onSay={read || a.private ? undefined : () => sayApproach(state, today)}>
        <span className="nk">{read ? 'Reading time' : did ? 'Approach done ✓' : now ? 'Play time, now' : `Approach ${a.n + 1}${block ? `, ${nice(block.start)}` : ''}`}</span>
        <h1 className={sizeOf(a.name)}>{read ? 'Know what to say tomorrow' : did ? 'You did it today' : a.private ? 'Your next one is waiting' : a.name}</h1>
      </Scene>
      <div className="nact"><button className="ngo play" onClick={() => open(read ? 'read' : 'approach')}>{read ? 'Read now' : did ? `Open approach ${a.n + 1}` : "I'm in"}</button>
        {!read && !did && !a.private && <p className="nfirst"><b>Say:</b> {a.say[0]}</p>}</div>
    </div>
  );
}

// ---------- SLEEP ----------
const hoursText = (m) => (m == null ? '' : `${Math.floor(m / 60)}h ${m % 60}m`);
function SleepScreen({ at, sleepCall }) {
  return (
    <div className="focus night-bg">
      <div className="focus-mid">
        <div className="pwon moon"><Woman her={{ who: 'zoya', mood: 'read' }} full /></div>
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
      <Peek her={{ who: 'zoya', mood: mins && mins < 360 ? 'sad' : 'happy', say: mins && mins < 360 ? 'Too little sleep. Go easy today.' : 'Good, you are up!' }} />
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
    if (past && !spokeTen.current) { spokeTen.current = true; speakHer(focusCoach(10, true)); }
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
        <Peek her={focusCoach(worked, past)} />
        <svg width="200" height="200" viewBox="0 0 200 200" aria-hidden="true">
          <circle cx="100" cy="100" r="86" fill="none" stroke="#24594F" strokeWidth="10" />
          <circle cx="100" cy="100" r="86" fill="none" stroke={past ? '#4FCF98' : '#FFCB52'} strokeWidth="10" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} transform="rotate(-90 100 100)" />
          <text x="100" y="92" textAnchor="middle" fill="#CFE3DB" fontFamily="Bricolage Grotesque, sans-serif" fontWeight="600" fontSize="15">{past ? 'Working' : 'First 10 min'}</text>
          <text x="100" y="128" textAnchor="middle" fill="#FFF8EC" fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="34">{past ? minsText(worked) : `till ${timeOf(focus.endsAt).replace(' AM', '').replace(' PM', '')}`}</text>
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
      <Peek her={rescueCoach(kind)} />
      <p className="sub">What's pulling you?</p>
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


// One goal for tomorrow. Filled in by the AI plan; you can change it. Read out when you wake up.

function PlanTab({ state, today, tomorrow, dayOf, tick, editBlock, openNew, commit, api, load, say, setTab, setEditing, showTomorrow, setShowTomorrow, tickBlock, setToast, tickGoalTask, addGoalTask }) {
  const tom = showTomorrow ?? tick.mins >= 20 * 60; // from 8 PM the plan is about tomorrow
  const date = tom ? tomorrow : today, word = tom ? 'Tomorrow' : 'Today';
  const day = dayOf(date), all = sortBlocks(day.blocks);
  const [view, setView] = useState(''); // '' | goals | list
  const [add, setAdd] = useState(false);
  const [text, setText] = useState('');
  const [open, setOpen] = useState(''); // '' | missed | done | more
  const pick = (t) => { setShowTomorrow(t); setOpen(''); };
  const left = all.filter((b) => !b.done), done = all.filter((b) => b.done);
  const now = tom ? null : left.find((b) => toMin(b.start) <= tick.mins && tick.mins < toMin(b.end));
  const missed = tom ? [] : left.filter((b) => toMin(b.end) <= tick.mins);
  const next = left.filter((b) => b !== now && !missed.includes(b));
  const few = next.length <= 5 || open === 'more' ? next : next.slice(0, 4);
  const goalLeft = (state.goalTasks || []).filter((t) => (t.perWeek || !t.done) && (state.goals || []).some((g) => g.id === t.goalId && !g.done)).length;
  const loose = state.inbox.filter((t) => !t.done);
  const row = { date, tickBlock, editBlock, openPlay: tom ? null : (w) => { playOpen = w; setTab('play'); } };
  if (view === 'goals') return <GoalSteps {...{ state, today, date, word, commit, setTab, tickGoalTask, addGoalTask }} onBack={() => setView('')} />;
  if (view === 'list') return <LooseTasks {...{ state, commit, setToast, setEditing, tick, tom, word }} onBack={() => setView('')} />;
  return (
    <div className="plan">
      <div className="row-between"><h1 className="h1">Plan</h1>
        <div className="pday">{[[false, 'Today'], [true, 'Tomorrow']].map(([t, l]) => <button key={l} className={tom === t ? 'on' : ''} aria-pressed={tom === t} onClick={() => pick(t)}>{l}</button>)}</div>
      </div>
      <Peek her={planCoach({ tom, goal: !!day.goal, total: all.length, done: done.length, missed: missed.length, date })} />
      {tom ? <MainGoal day={day} commit={commit} /> : all.length > 0 && <div className="pprog"><i><u style={{ width: `${(done.length / all.length) * 100}%` }} /></i><span>{done.length} of {all.length} done</span></div>}
      {now && (
        <div className="pnow"><Box on={false} onClick={() => tickBlock(date, now)} />
          <button onClick={() => (isPlayBlock(now) ? row.openPlay(now.routineId === PLAY ? 'approach' : 'read') : editBlock(date, now))}><span>Now, until {nice(now.end).replace(':00', '')}</span><b>{now.important && <i className="star-ic">★ </i>}{now.title}</b>{now.detail && <em>{now.detail}</em>}</button>
        </div>
      )}
      {next.length > 0 && <div className="plist">{few.map((b) => <PlanRow key={b.id} b={b} {...row} />)}
        {next.length > 5 && <button className="pmore" onClick={() => setOpen(open === 'more' ? '' : 'more')}>{open === 'more' ? 'Show less' : `${next.length - 4} more`}</button>}</div>}
      {!left.length && <div className="pempty"><b>{done.length ? 'All done.' : 'Nothing planned.'}</b><button className="btn primary" onClick={() => setAdd(true)}>{done.length ? 'Add one more' : `Plan ${word.toLowerCase()}`}</button></div>}
      {(missed.length > 0 || done.length > 0) && <div className="pchips">
        {missed.length > 0 && <button className="late" aria-expanded={open === 'missed'} onClick={() => setOpen(open === 'missed' ? '' : 'missed')}>{missed.length} missed</button>}
        {done.length > 0 && <button className="ok" aria-expanded={open === 'done'} onClick={() => setOpen(open === 'done' ? '' : 'done')}>{done.length} done</button>}
      </div>}
      {open === 'missed' && missed.length > 0 && <div className="plist">{missed.map((b) => <PlanRow key={b.id} b={b} {...row} />)}</div>}
      {open === 'done' && done.length > 0 && <div className="plist">{done.map((b) => <PlanRow key={b.id} b={b} {...row} />)}</div>}
      <div className="plist links">
        <button onClick={() => setView('goals')}><span>Goal steps</span><em>{goalLeft || ''} ›</em></button>
        <button onClick={() => setView('list')}><span>No time yet</span><em>{loose.length || ''} ›</em></button>
      </div>
      <div className="paddbar"><button onClick={() => setAdd(true)}><span>{text.trim() || 'Add a task, or say your day'}</span><i><Ico n="plus" s={20} /></i></button></div>
      {add && <AddSheet {...{ day, word, text, setText, api, load, say, setToast }} which={tom ? 'tomorrow' : 'today'} onTime={() => { setAdd(false); openNew(tom ? 'tomorrow' : 'today', { title: text.trim() }); setText(''); }} onClose={() => setAdd(false)} />}
    </div>
  );
}
function PlanRow({ b, date, tickBlock, editBlock, openPlay }) {
  return (
    <div className={`prowt ${b.done ? 'done' : ''}`}><Box on={b.done} onClick={() => tickBlock(date, b)} />
      <button className="pt" onClick={() => editBlock(date, b)}><span>{nice(b.start).replace(':00', '')}</span><b>{b.title}</b>{b.important && <i className="star-ic" aria-label="Must do">★</i>}</button>
      {openPlay && isPlayBlock(b) && !b.done && <button className="popen" onClick={() => openPlay(b.routineId === PLAY ? 'approach' : 'read')}>Open</button>}
    </div>
  );
}
// Tomorrow's one goal: also what you hear in the morning.
function MainGoal({ day, commit }) {
  const [edit, setEdit] = useState(false);
  const [text, setText] = useState('');
  const save = () => { commit({ days: [{ ...day, goal: text.trim(), goalMine: !!text.trim() }] }); setEdit(false); };
  if (!edit) return <button className="pgoal" onClick={() => { setText(day.goal || ''); setEdit(true); }}><span>Main goal</span><b className={day.goal ? '' : 'none'}>{day.goal || 'Tap to set one'}</b></button>;
  return <div className="pgoal"><span>Main goal</span><Field value={text} onChange={setText} placeholder="One thing that makes the day a win" onEnter={save} /><button className="btn gold" onClick={save}>Save</button></div>;
}
// One box for everything: add as is, let the AI plan, or set the time yourself.
function AddSheet({ day, which, word, text, setText, api, load, say, setToast, onTime, onClose }) {
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const plans = day.plans || 0, replan = plans >= 1, full = plans >= 3;
  async function go(simple) {
    setBusy(simple ? 'add' : 'ai'); setErr('');
    try {
      const r = await api('/api/plan', { method: 'POST', body: JSON.stringify({ extra: text, which, simple }) });
      await load();
      setToast(r.added ? `Added ${r.added} task${r.added > 1 ? 's' : ''}${r.goalTasks ? `, ${r.goalTasks} for your goals` : ''} ✓` : 'It was all there already.');
      setText(''); onClose();
      if (which === 'today' && !simple) say(r.day.briefing);
    } catch (e) {
      setErr(/^Error 50|^Gemini|fetch|abort|JSON/i.test(e.message) ? "The AI didn't answer. Try again, or tap Add as is." : e.message);
      setBusy('');
    }
  }
  return (
    <div className="sheet-bg" onClick={() => !busy && onClose()}>
      <div className="sheet padd" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head"><b>Add to {word.toLowerCase()}</b><button className="x" aria-label="Close" onClick={onClose}>✕</button></div>
        <Field area value={text} onChange={(v) => { setText(v); setErr(''); }} placeholder="Finish the invoice, gym at 7, call Mom" />
        {err && <p className="err" style={{ margin: 0 }}>{err}</p>}
        <div className="ptwo"><button className="btn ghost" disabled={!!busy || !text.trim()} onClick={() => go(true)}>{busy === 'add' ? 'Adding…' : 'Add as is'}</button>
          <button className="btn primary" disabled={!!busy || full || (replan && !text.trim())} onClick={() => go(false)}>{busy === 'ai' ? 'Planning, 20 sec…' : full ? 'AI used 3 times' : '✦ Plan with AI'}</button></div>
        <p className="hint" style={{ margin: 0, textAlign: 'center' }}>{replan && !full ? 'Plan with AI sends this to Gemini and replaces its unfinished tasks.' : 'Only Plan with AI sends this to Gemini.'}</p>
        <button className="pmore" disabled={!!busy} onClick={onTime}>Set the time myself</button>
      </div>
    </div>
  );
}
function GoalSteps({ state, today, date, word, commit, setTab, tickGoalTask, addGoalTask, onBack }) {
  const [more, setMore] = useState({});
  const [sel, setSel] = useState('');
  const all = state.goalTasks || [];
  const goals = (state.goals || []).filter((g) => !g.done).sort((a, b) => (a.term === 'short' ? 0 : 1) - (b.term === 'short' ? 0 : 1));
  const inDay = (t) => (state.days?.[date]?.blocks || []).some((b) => b.goalTaskId === t.id);
  const bare = goals.filter((g) => !all.some((t) => t.goalId === g.id)).length;
  return (
    <Screen tone="paper blue" title="Goal steps" onBack={onBack}>
      {goals.filter((g) => all.some((t) => t.goalId === g.id)).map((g) => {
        const mine = all.filter((t) => t.goalId === g.id), steps = mine.filter((t) => !t.perWeek);
        const left = [...mine.filter((t) => t.perWeek), ...steps.filter((t) => !t.done)];
        return (
          <div key={g.id} className="plist"><div className="pghead"><b>{g.text}</b><em>{steps.filter((t) => t.done).length} of {steps.length}</em></div>
            {(more[g.id] ? left : left.slice(0, 3)).map((t) => { const did = !!t.perWeek && (t.doneDates || []).includes(today); return (
              <div key={t.id}><div className="prowt"><Box on={did} onClick={() => !did && tickGoalTask(t)} />
                <button className="pt wide" aria-expanded={sel === t.id} onClick={() => setSel(sel === t.id ? '' : t.id)}><b>{t.text}</b></button>
                {inDay(t) ? <span className="pin">{word} ✓</span> : <button className="padd1" onClick={() => addGoalTask(t, date)}>+ {word}</button>}</div>
                {sel === t.id && <div className="pinfo"><span>{t.mins} min{t.perWeek ? `, ${t.perWeek >= 7 ? 'daily' : `${t.perWeek}× a week`}` : ''}{t.step ? `. Start: ${t.step}` : ''}</span><button onClick={() => commit({ goalTasks: all.filter((x) => x.id !== t.id) })}>Delete</button></div>}
              </div>); })}
            {!left.length && <p className="hint">All steps done. Tick the goal in You.</p>}
            {left.length > 3 && <button className="pmore" onClick={() => setMore({ ...more, [g.id]: !more[g.id] })}>{more[g.id] ? 'Show less' : `${left.length - 3} more`}</button>}
          </div>);
      })}
      {(bare > 0 || !goals.length) && <button className="btn primary" onClick={() => setTab('you')}>{goals.length ? `Make steps for ${bare} goal${bare > 1 ? 's' : ''}` : 'Add your first goal'}</button>}
    </Screen>
  );
}
function LooseTasks({ state, commit, setToast, setEditing, tick, tom, word, onBack }) {
  const [sel, setSel] = useState('');
  const [text, setText] = useState('');
  const open = state.inbox.filter((t) => !t.done);
  const set = (id, patch) => commit({ inbox: state.inbox.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
  const add = () => { if (!text.trim()) return; commit({ inbox: [...state.inbox, { id: uid(), text: text.trim(), done: false, created: Date.now() }] }); setText(''); };
  const move = (t) => {
    const s = tom ? 10 * 60 : Math.ceil((tick.mins + 1) / 15) * 15;
    setEditing({ isNew: true, when: tom ? 'tomorrow' : 'today', block: { title: t.text, detail: t.step || '', important: !!t.important, skips: t.skips || 0, start: fromMin(s), end: fromMin(s + 60), fromInbox: t.id } });
  };
  const clear = () => { const old = state.inbox; commit({ inbox: old.filter((t) => t.done) }); setToast({ text: `Cleared ${open.length} tasks`, undo: () => commit({ inbox: old }) }); };
  return (
    <Screen tone="paper blue" title="No time yet" side={open.length > 1 && <button className="plink" onClick={clear}>Clear all</button>} onBack={onBack}>
      <Field value={text} onChange={setText} placeholder="Add a task" onEnter={add} />
      {text.trim() && <button className="btn primary" onClick={add}>Add</button>}
      {open.length ? <div className="plist">{open.map((t) => (
        <div key={t.id}><div className="prowt"><Box on={false} onClick={() => { set(t.id, { done: true }); setToast({ text: `Finished: ${t.text}`, undo: () => set(t.id, { done: false }) }); }} />
          <button className="pt wide" aria-expanded={sel === t.id} onClick={() => setSel(sel === t.id ? '' : t.id)}><b>{t.text}</b>{t.important && <i className="star-ic" aria-label="Must do">★</i>}</button>
          <button className="padd1" onClick={() => move(t)}>+ {word}</button></div>
          {sel === t.id && <div className="pinfo"><button className="gold" onClick={() => set(t.id, { important: !t.important })}>{t.important ? 'Not a must-do' : '★ Must do'}</button><button onClick={() => commit({ inbox: state.inbox.filter((x) => x.id !== t.id) })}>Delete</button></div>}
        </div>))}</div> : <p className="psub">Empty.</p>}
    </Screen>
  );
}

// Goal tasks that would fit this day but aren't on it yet. One tap adds them.

// Every step of every goal, short-term first.

// ---------- PLAY ----------
// Play: one calm hub, everything else opens as its own screen. Design: "Coach: Play page" canvas.
let saving = Promise.resolve();
// Your approach out loud. The flirty ones only ever use the phone's own voice.
function sayApproach(state, today) { const t = playSay(state, today, true); if (nextApproach(state).private) speakPrivate(t); else speak(t); }
let playOpen = ''; // which screen to open first (set by the dare card on Now)
const ICONS = {
  back: <path d="M15 5l-7 7 7 7" />, next: <path d="M9 5l7 7-7 7" />,
  ear: <><path d="M4 14v-2a8 8 0 0 1 16 0v2" /><path d="M4 14a2 2 0 0 1 2-2h1v7H6a2 2 0 0 1-2-2zM20 14a2 2 0 0 0-2-2h-1v7h1a2 2 0 0 0 2-2z" /></>,
  chat: <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />, book: <path d="M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14" />,
  heart: <path d="M12 20s-7.500-4.600-7.500-10A4.300 4.300 0 0 1 12 7.200 4.300 4.300 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z" />,
  plus: <path d="M12 5v14M5 12h14" />, spark: <path d="M12 3c.6 4.600 3.400 7.400 8 8-4.600.6-7.400 3.400-8 8-.6-4.600-3.400-7.400-8-8 4.600-.6 7.400-3.400 8-8z" />,
  bulb: <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />, dice: <><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M9 9h.01M15 15h.01M15 9h.01M9 15h.01M12 12h.01" strokeWidth="2.6" /></>,
  lock: <><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>, mail: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M4 7l8 6 8-6" /></>,
};
const Ico = ({ n, s = 26 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[n]}</svg>;
function Screen({ title, side, onBack, children, fill, her: mine, sub, tone = '' }) {
  const box = useRef(null), [her, tap] = useTap(mine);
  useEffect(() => { box.current?.scrollTo(0, 0); }, [title]); // a new screen always starts at the top
  return (
    <div className={`pscreen ${tone}`} ref={box}><div className={`pscreen-in ${fill ? 'fill' : ''}`}>
      {her ? (
        <div className={`scene ascene ${her.who}`}>
          <Woman her={her} onTap={tap} />
          <div className="phead"><button onClick={onBack} aria-label="Back"><Ico n="back" s={24} /></button>{side}</div>
          <div className="scene-in">{sub && <span className="nk">{sub}</span>}<h1 className={sizeOf(title)}>{title}</h1><button className="bub" onClick={() => speakHer(her, true)} aria-label={`${her.say} Tap to hear it.`}>{her.say}</button></div>
        </div>
      ) : <div className="phead"><button onClick={onBack} aria-label="Back"><Ico n="back" s={24} /></button><h1>{title}</h1>{side}</div>}
      {children}
    </div></div>
  );
}
const weekChats = (state, today) => { const mon = addDays(today, -((wday(today) + 6) % 7)); return (state.chatLog || []).filter((e) => e.date >= mon && e.date <= today).length; };

function PlayTab(props) {
  const { state, today, playing, setFun, prog } = props;
  const [scr, setScr] = useState(() => { const x = playOpen; playOpen = ''; return x; });
  const back = () => setScr('');
  const n = weekChats(state, today);
  const ap = apAt(state);
  const best = bestThing(state.chatLog);
  const slot = (props.dayOf(today).blocks || []).find((b) => b.routineId === PLAY);
  const did = doneToday(state, today);
  const missed = !did && slot && !slot.done && toMin(slot.end) <= props.tick.mins;
  const [her, tapNow] = useTap(hubCoach({ n: Math.min(ap, APPROACHES.length - 1), date: today, did, missed }));
  useEffect(() => { if (!scr) greetOnce('play', today, her); }, [scr]); // eslint-disable-line react-hooks/exhaustive-deps
  const m = stepOf(state);
  const at = Math.min(STEPS.length - 1, state.playStep || 0);
  if (scr === 'spark') return <SparkScreen {...props} onBack={back} onLog={() => setScr('log')} />;
  if (scr === 'out') return <GoOut {...props} onBack={back} />;
  if (scr === 'approach' || scr === 'after') return <ApproachScreen {...props} onBack={back} />;
  if (scr === 'read') return <ReadScreen {...props} onBack={back} onGo={() => setScr('approach')} />;
  if (scr === 'week') return <WeekScreen {...props} onBack={back} />;
  if (scr === 'blank') return <BlankScreen onBack={back} />;
  if (scr === 'log') return <LogScreen {...props} onBack={back} onSaved={back} />;
  if (scr === 'lines') return <LineScreen key="l" {...props} title="What do I say?" sets={TALK_SETS} onBack={back} />;
  if (scr === 'dark') return <LineScreen key="d" {...props} title="After dark" dark sets={[['', HEAT]]} onBack={back} />;
  if (scr === 'learn') return <LearnScreen {...props} onBack={back} />;
  if (scr === 'tips') return <TipsScreen onBack={back} />;
  if (scr === 'fun') return <FunScreen {...props} onBack={back} />;
  const Tile = ({ id, icon, name, sub }) => <button className={`ptile t-${id}`} onClick={() => setScr(id)}><Ico n={icon} /><span><b>{name}</b><em>{sub}</em></span></button>;
  return (
    <div className="phub">
      <div className="city">
        <img className="cityimg" src="/coach/city.svg" alt="" draggable="false" />
        <Woman her={her} full onTap={tapNow} />
        <div className="city-top"><b>{['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][wday(today)]}{props.tick.mins >= 17 * 60 ? ' night' : ''}</b><Flip name="Play mode" on={playing} onClick={() => setFun(!playing)} /></div>
        <button className="bub" onClick={() => speakHer(her, true)} aria-label={`${her.say} Tap to hear it.`}>{her.say}</button>
        <div className="city-in">
          <span>{ap >= APPROACHES.length ? 'All 30 done' : did ? 'Done today ✓' : `Approach ${ap + 1} of ${APPROACHES.length}`}</span>
          <h1 className={sizeOf(APPROACHES[ap]?.name)}>{ap < APPROACHES.length ? APPROACHES[ap].name : 'Pick any one, make it yours'}</h1>
        </div>
      </div>
      <button className="pgoin" onClick={() => setScr('approach')}>{ap >= APPROACHES.length ? 'Open' : `${did ? 'Open' : 'Start'} approach ${ap + 1}`}</button>
      <p className="pwhen">{did ? 'You did one today. More is a bonus.' : slot && !slot.done ? `Play time ${nice(slot.start)}${missed ? ' has passed. It still counts.' : ''}` : 'One a day'}</p>
      <button className="psparkb" onClick={() => setScr('spark')}><Ico n="spark" s={30} /><span><b>Spark</b><em>{goLine(props) || 'Whole conversations, from hello to asking her out'}</em></span><Ico n="next" s={20} /></button>
      <div className="ptwo">
        <button className="phelp ear" onClick={() => setScr('out')}><Ico n="ear" /><b>I'm outside. Coach me.</b></button>
        <button className="phelp" onClick={() => setScr('blank')}><Ico n="chat" /><b>My mind went blank</b></button>
      </div>
      <div className="pcount slim"><button className="pweek" onClick={() => setScr('week')}><span><b>{n}</b> of {WEEK_TARGET} chats this week</span><em>{best ? `Works best: ${best.name.toLowerCase()}` : 'See my week'} ›</em></button><button onClick={() => setScr('log')}>+ Log a chat</button></div>
      <div className="pgrid">
        <Tile id="lines" icon="chat" name="What do I say?" sub="Lines and jokes" />
        <Tile id="learn" icon="book" name="Today's chapter" sub={`${at + 1} of ${STEPS.length} · ${m.name}`} />
        <Tile id="tips" icon="bulb" name="Tips" sub="Signs, voice, body" />
        <Tile id="fun" icon="dice" name="Fun tonight" sub="Dates, dice, dare" />
      </div>
      <button className="pdark" onClick={() => setScr('dark')}>After dark<Ico n="lock" s={20} /></button>
    </div>
  );
}

// ---- Spark: one whole conversation, from hello to asking her out. Rehearse at home, then hear it in your ear.
const nameIn = (t, state) => t.replace(/\bKoach\b/g, state.profile?.name?.trim() || 'Koach');
const withMine = (scene, state, on = true) => ({ ...scene, talk: scene.talk.map((t, i) => ({ ...t, own: on && !!state.spark?.mine?.[`${scene.id}:${i}`], you: (on && state.spark?.mine?.[`${scene.id}:${i}`]) || nameIn(t.you, state), her: nameIn(t.her, state) })) });
const goLine = ({ dayOf, today }) => { const g = dayOf(today).go; return g?.at && !g.done ? `${sceneOf(g.place).name} at ${nice(g.at)}` : ''; };

function SparkScreen(props) {
  const { state, commit, onBack, onLog } = props;
  const [scr, setScr] = useState('');
  const sp = state.spark || {}, scene = sceneOf(sp.place), back = () => setScr('');
  const known = cardsOf(scene).filter((c) => sp.known?.[c.id]).length;
  if (scr === 'where') return (
    <Screen tone="wine" title="Where?" onBack={back}>
      {GROUPS.map((g) => <div key={g} className="spgroup"><span>{g}</span><div className="spchips">{SCENES.filter((s) => s.group === g).map((s) => <button key={s.id} className={s.id === scene.id ? 'on' : ''} onClick={() => { commit({ spark: { place: s.id } }); back(); }}>{s.name}</button>)}</div></div>)}
    </Screen>
  );
  if (scr === 'talk') return <SparkRehearse {...props} scene={scene} onBack={back} onEar={() => setScr('ear')} />;
  if (scr === 'ear') return <SparkEar {...props} scene={scene} onBack={back} onLog={onLog} />;
  if (scr === 'ifs') return (
    <Screen tone="wine" title="If she says..." onBack={back}>
      <div className="pstack">{IFS.map(([a, b, k, tip]) => <div key={a} className={`spif ${k}`}><span>{a}</span><button onClick={() => speakPrivate(nameIn(b, state))}>{nameIn(b, state)}</button><em>{k === 'stop' ? 'Then go. ' : k === 'slow' ? 'One step down. ' : ''}{tip}</em></div>)}</div>
    </Screen>
  );
  if (scr.startsWith('d:')) return <SparkDrill key={scr} {...props} d={DRILLS.find((x) => x.id === scr.slice(2))} onBack={back} />;
  return (
    <Screen tone="wine" title="Spark" sub="Real-life conversations" her={{ who: 'maya', mood: 'talk', say: 'First we rehearse. Then you go and do it for real.' }} onBack={onBack}>
      <button className="spwhere" onClick={() => setScr('where')}><span>Where<b>{scene.name}</b></span><em>Change</em></button>
      <p className="psub">{scene.tip}</p>
      <div className="ptwo">
        <button className="spbig one" onClick={() => setScr('talk')}><Ico n="book" /><b>Rehearse</b><em>{known ? `${known} of ${scene.talk.length} lines known` : 'Read, memorise, write'}</em></button>
        <button className="spbig two" onClick={() => setScr('ear')}><Ico n="ear" /><b>In my ear</b><em>Plays while you are there</em></button>
      </div>
      <SparkGo {...props} scene={scene} onLog={onLog} />
      <button className="spwhere" onClick={() => setScr('ifs')}><span>She says something else?<b>If she says...</b></span><Ico n="next" s={20} /></button>
      <div><h2 className="h2">Practice</h2>
        <div className="splist">{DRILLS.map((d) => { const x = sp.drills?.[d.id]; return <button key={d.id} onClick={() => setScr(`d:${d.id}`)}><i className={x?.done ? 'on' : ''}>{x?.done ? '✓' : ''}</i><span><b>{d.name}</b><em>{d.count ? `${x?.date === props.today ? x.n || 0 : 0} of ${d.count} today` : `${d.mins} min`} · {d.book}</em></span><Ico n="next" s={18} /></button>; })}</div>
      </div>
    </Screen>
  );
}

// You pick the time, she holds you to it (three notifications).
function SparkGo({ state, today, tick, dayOf, patchDay, scene, onLog, setToast }) {
  const g = dayOf(today).go, [pick, setPick] = useState(false), [small, setSmall] = useState(-1);
  const near = Math.min(27 * 60, Math.ceil((tick.mins + 45) / 15) * 15);
  const times = [near, 18 * 60 + 30, 20 * 60].filter((m, i, a) => m > tick.mins + 10 && a.indexOf(m) === i).sort((a, b) => a - b).map(fromMin);
  const [own, setOwn] = useState(fromMin(near));
  const set = (at) => { patchDay(today, { go: { at, place: scene.id } }); setPick(false); setSmall(-1); setToast(`Set for ${nice(at)}. You get a push 20 minutes before.`); };
  if (small >= 0) return <div className="spgo"><b>Then only this:</b><p className="spsmall">{LADDER[small]}</p><div className="popts"><button className="pbtn" onClick={() => setSmall(Math.max(0, small - 1))} disabled={!small}>Even smaller</button><button className="pbtn gold" onClick={() => { setSmall(-1); if (g) patchDay(today, { go: { ...g, done: 'small' } }); setToast('Go now. Phone in your pocket.'); }}>I will do it</button></div></div>;
  if (g?.at && !g.done && !pick) {
    const past = tick.mins >= toMin(g.at) + 20;
    return <div className="spgo"><b>{past ? 'Did you go?' : `${sceneOf(g.place).name} at ${nice(g.at)}`}</b><div className="popts"><button className="pbtn" onClick={() => setSmall(past ? 3 : 2)}>{past ? 'Not yet' : 'I do not feel like it'}</button><button className="pbtn gold" onClick={() => { patchDay(today, { go: { ...g, done: 'yes' } }); onLog(); }}>I went</button></div>{!past && <button className="plink" onClick={() => setPick(true)}>Change the time</button>}</div>;
  }
  return (
    <div className="spgo"><b>{g?.done === 'yes' ? 'You went today. Again?' : 'When will you go today?'}</b>
      <div className="spchips">{times.map((t) => <button key={t} onClick={() => set(t)}>{nice(t)}</button>)}</div>
      <div className="sptime"><input type="time" aria-label="Another time" value={own} onChange={(e) => setOwn(e.target.value)} /><button className="pbtn" onClick={() => own && set(own)}>Set</button></div>
    </div>
  );
}

function SparkRehearse({ state, commit, setToast, scene: raw, onBack, onEar }) {
  const [tab, setTab] = useState('read');
  const scene = withMine(raw, state), sp = state.spark || {};
  const rungs = RUNGS.filter((r) => scene.talk.some((t) => t.r === r.id));
  return (
    <Screen tone="wine" title={scene.name} onBack={onBack}>
      <div className="seg sptabs">{[['read', 'Read'], ['mem', 'Memorise'], ['write', 'Make it mine']].map(([id, l]) => <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{l}</button>)}</div>
      {tab === 'read' && <>
        {scene.short && <p className="psub">A short one on purpose. Here she cannot easily leave, or has no time, so stay light.</p>}
        {rungs.map((r) => (
          <section key={r.id} className="sprung">
            <div className="sphead"><i>{RUNGS.indexOf(r) + 1}</i><span><b>{r.name}</b><em>{r.goal}</em></span></div>
            <ul>{r.how.map((h) => <li key={h}>{h}</li>)}</ul>
            {scene.talk.map((t, i) => t.r === r.id && <div key={i} className="sppair"><button className="me" onClick={() => speakPrivate(t.you)}>{t.own && <u>Your version</u>}{t.you}</button><p className="she">{t.her}</p></div>)}
            <div className="spsign"><p><b>Go on if</b>{r.up}</p><p><b>Ease off if</b>{r.down}</p></div>
          </section>
        ))}
        <button className="pbtn gold tall" onClick={() => setTab('mem')}>Now memorise it</button>
      </>}
      {tab === 'mem' && <SparkCards key={scene.id} scene={scene} known={sp.known || {}} commit={commit} onEar={onEar} />}
      {tab === 'write' && <SparkMine raw={raw} state={state} commit={commit} setToast={setToast} />}
    </Screen>
  );
}
// Fill in the blanks, then from memory.
const gapsOf = (t, n = 3) => { const w = t.split(' '), ok = w.map((x, i) => [x.replace(/[^\w']/g, ''), i]).filter(([x, i]) => x.length > 3 && i > 0); const step = Math.max(1, Math.floor(ok.length / n)); return ok.filter((_, i) => i % step === step - 1).slice(0, n).map(([, i]) => i); };
function SparkCards({ scene, known, commit, onEar }) {
  const cards = cardsOf(scene);
  const [i, setI] = useState(() => Math.max(0, cards.findIndex((c) => !known[c.id])));
  const [hard, setHard] = useState(false);
  const [got, setGot] = useState([]);
  const [bad, setBad] = useState('');
  const [show, setShow] = useState(false);
  const c = cards[i], n = cards.filter((x) => known[x.id]).length;
  const reset = () => { setGot([]); setBad(''); setShow(false); };
  const go = (k) => { setI((k + cards.length) % cards.length); reset(); };
  const ws = c.back.split(' '), gaps = gapsOf(c.back), bare = (x) => x.replace(/[^\w']/g, '');
  const bank = gaps.map((g) => bare(ws[g])).sort((a, b) => a.localeCompare(b));
  const full = hard ? show : got.length >= gaps.length;
  const left = bank.filter((w, k) => bank.slice(0, k + 1).filter((x) => x === w).length > got.filter((x) => x === w).length);
  const tap = (w) => { if (w === bare(ws[gaps[got.length]])) { setGot([...got, w]); setBad(''); } else setBad(w); };
  return (
    <>
      <div className="row-between spcount"><span>{n} of {cards.length} known</span><button className="plink" onClick={() => { setHard(!hard); reset(); }}>{hard ? 'Fill in the blanks' : 'From memory'}</button></div>
      <div className="spcard">
        <span>{RUNG_NAME[c.r]}{i ? ' · she says' : ''}</span><p>{c.front}</p>
        <span>You say</span>
        <b>{hard ? (show ? c.back : 'Say it out loud first.') : ws.map((w, k) => { const g = gaps.indexOf(k); return g < 0 ? `${w} ` : <span key={k} className={`gap ${g < got.length ? 'on' : ''}`}>{g < got.length ? w : ' '}{' '}</span>; })}</b>
      </div>
      {!full && !hard && <><div className="spchips mid">{left.map((w, k) => <button key={w + k} className={bad === w ? 'no' : ''} onClick={() => tap(w)}>{w}</button>)}</div><p className="psub" style={{ textAlign: 'center', minHeight: 22 }}>{bad ? 'Not that one yet.' : 'Tap the missing words in order.'}</p></>}
      {!full && hard && <button className="pbtn gold tall" onClick={() => setShow(true)}>Show the line</button>}
      {full && <><p className="psub" style={{ textAlign: 'center' }}>Now say it out loud, slowly.</p><div className="popts"><button className="pbtn" onClick={() => { if (known[c.id]) commit({ spark: { known: { [c.id]: 0 } } }); go(i + 1); }}>Again later</button><button className="pbtn gold" onClick={() => { commit({ spark: { known: { [c.id]: 1 } } }); go(i + 1); }}>I know it</button></div></>}
      {n >= cards.length && <button className="pbtn blue tall" onClick={onEar}>You know it all. Hear it in your ear</button>}
      <div className="row-between"><button className="plink" onClick={() => go(i - 1)}>Previous</button><span className="psub">{i + 1} / {cards.length}</span><button className="plink" onClick={() => go(i + 1)}>Skip</button></div>
    </>
  );
}
function SparkMine({ raw, state, commit, setToast }) {
  const mine = state.spark?.mine || {}, [open, setOpen] = useState(-1), [text, setText] = useState('');
  return (
    <>
      <p className="psub">Say it your way. Tap a line and write how you would really say it. Saved only in your app.</p>
      <div className="pstack">{raw.talk.map((t, i) => { const id = `${raw.id}:${i}`; return (
        <div key={id} className="spmine">
          <button onClick={() => { setOpen(open === i ? -1 : i); setText(mine[id] || nameIn(t.you, state)); }}><em>{RUNG_NAME[t.r]}{mine[id] ? ' · yours' : ''}</em>{mine[id] || nameIn(t.you, state)}</button>
          {open === i && <><Field area value={text} onChange={setText} placeholder="Your words" /><div className="popts" style={{ marginTop: 8 }}><button className="pbtn" onClick={() => { commit({ spark: { mine: { [id]: '' } } }); setOpen(-1); }}>Use the original</button><button className="pbtn gold" onClick={() => { commit({ spark: { mine: { [id]: text.trim() } } }); setOpen(-1); setToast('Saved.'); }}>Save</button></div></>}
        </div>); })}</div>
      <h2 className="h2">Words she can feel</h2>
      <p className="psub">Slip one into your lines. Pause just before it.</p>
      <div className="pstack">{WARM.map(([w, x]) => <button key={w} className="spword" onClick={() => speakPrivate(x)}><b>{w}</b><span>{x}</span></button>)}</div>
    </>
  );
}

function SparkDrill({ d, state, commit, today, setToast, onBack }) {
  const x = state.spark?.drills?.[d.id] || {}, [a, setA] = useState(() => (d.fields || []).map((_, i) => x.a?.[i] || '')), [w, setW] = useState(0);
  const save = (p) => commit({ spark: { drills: { [d.id]: { ...x, ...p, date: today } } } });
  const n = x.date === today ? x.n || 0 : 0;
  return (
    <Screen tone="wine" title={d.name} side={<span className="pside">{d.book}</span>} onBack={onBack} fill>
      <p className="spwhy">{d.why}</p>
      {d.fields && <><div className="pstack">{d.fields.map(([q, eg], i) => <div key={q} className="spq"><b>{q}</b><em>For example: {eg}</em><Field area value={a[i]} onChange={(v) => setA(a.map((y, k) => (k === i ? v : y)))} placeholder="Your turn" /></div>)}</div><button className="pbtn gold tall" disabled={!a.some((y) => y.trim())} onClick={() => { save({ a: a.map((y) => y.trim()), done: 1 }); setToast('Saved. Now say them out loud.'); onBack(); }}>Save</button></>}
      {d.ways && <><div className="pcoach"><span>{w + 1} of {d.ways.length} · {d.ways[w]}</span><b key={w}>{d.line}</b></div><button className="pbtn gold tall" onClick={() => { if (w + 1 < d.ways.length) return setW(w + 1); save({ done: 1 }); setToast('Good. Your voice is awake now.'); onBack(); }}>{w + 1 < d.ways.length ? 'Said it. Next' : 'Finish'}</button></>}
      {d.count && <><div className="pcoach center"><b className="spn">{n}</b><p>of {d.count} {d.unit} today</p></div><div style={{ flex: 1 }} /><button className="pbtn gold tall" onClick={() => save({ n: n + 1, ...(n + 1 >= d.count ? { done: 1 } : {}) })}>{n >= d.count ? 'One more' : 'Did one'}</button></>}
    </Screen>
  );
}

// ---- In my ear: the whole talk is made into ONE sound file, so it keeps playing with the screen locked,
// and one press on the earphones pauses it, wherever you are.
const EAR_VOICE = { you: 'aura:orion', her: 'aura:asteria', cue: 'aura:luna' };
const earText = (t) => t.replace(/\bKoach\b/g, 'your name');
async function earClip(text, who) { // -> { buf, light }
  const box = await window.caches?.open('coach-ear').catch(() => null), key = (v) => `/ear/${encodeURIComponent(`${v}|${text}`)}`;
  const old = await box?.match(key(EAR_VOICE[who])).catch(() => null);
  if (old) return { buf: await old.arrayBuffer() };
  const res = await fetch('/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-coach-key': localStorage.getItem('coachKey') || '' }, body: JSON.stringify({ text, voice: EAR_VOICE[who], light: true }) }).catch(() => null);
  if (!res?.ok) {
    const l = await box?.match(key('melo')).catch(() => null);
    if (l) return { buf: await l.arrayBuffer(), light: true };
    throw new Error(res ? `voice ${res.status}` : 'offline');
  }
  const light = res.headers.get('x-light') === '1', blob = await res.blob();
  await box?.put(key(light ? 'melo' : EAR_VOICE[who]), new Response(blob, { headers: { 'Content-Type': blob.type } })).catch(() => {});
  return { buf: await blob.arrayBuffer(), light };
}
const EAR_RATE = 24000, EAR_TAIL = 40; // seconds of silence at the end: "paused" plays this quietly, so the iPhone never lets go of the sound
async function buildTrack(plan, onStep, alive) {
  const parts = [], ctx = new OfflineAudioContext(1, 1, EAR_RATE);
  for (let i = 0; i < plan.length; i++) {
    if (!alive()) throw new Error('left');
    onStep(i);
    const { buf, light } = await earClip(earText(plan[i].text), plan[i].kind);
    const d = (await ctx.decodeAudioData(buf.slice(0))).getChannelData(0);
    let a = 0, b = d.length - 1; // cut the silence around the words
    while (a < b && Math.abs(d[a]) < 0.008) a++;
    while (b > a && Math.abs(d[b]) < 0.008) b--;
    a = Math.max(0, a - 1200); b = Math.min(d.length, b + 2400);
    parts.push({ d, a, b, step: light ? { you: 0.86, her: 1.08, cue: 0.98 }[plan[i].kind] : 1 }); // the simple voice is one person: change its height so you can tell them apart
  }
  const lead = EAR_RATE, len = (p) => Math.floor((p.b - p.a) / p.step);
  const total = lead + parts.reduce((n, p, i) => n + len(p) + Math.round(plan[i].gap * EAR_RATE), 0), all = total + EAR_TAIL * EAR_RATE;
  const bytes = new ArrayBuffer(44 + all * 2), v = new DataView(bytes), pcm = new Int16Array(bytes, 44), w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + all * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, EAR_RATE, true); v.setUint32(28, EAR_RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, all * 2, true);
  let o = lead; const at = [];
  parts.forEach((p, i) => {
    at.push(o / EAR_RATE);
    const n = len(p);
    for (let k = 0; k < n; k++) { const x = p.a + k * p.step, j = Math.floor(x), y = p.d[j] + ((p.d[j + 1] ?? p.d[j]) - p.d[j]) * (x - j); pcm[o + k] = Math.max(-1, Math.min(1, y)) * 32000; }
    o += n + Math.round(plan[i].gap * EAR_RATE);
  });
  return { url: URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' })), at, end: total / EAR_RATE };
}
const EAR_MODES = [['live', 'I am there now', 'I whisper your next line, then stay quiet while you say it and she answers.'], ['turn', 'Say it after me', 'Practice alone: hear a line, repeat it, hear her answer.'], ['both', 'Listen to us both', 'The whole talk, like a podcast.']];
const EAR_PACE = [['quick', 'Quick'], ['normal', 'Normal'], ['slow', 'More time']];
function SparkEar({ state, scene: raw, onBack, onLog, commit, today }) {
  const pref = () => { try { return JSON.parse(localStorage.getItem('sparkEar') || '{}'); } catch { return {}; } };
  const [mode, setMode] = useState(() => pref().mode || 'live'), [pace, setPace] = useState(() => pref().pace || 'normal'), [own, setOwn] = useState(() => !!pref().own);
  const [phase, setPhase] = useState('ready'); // ready | making | go (made, tap to start) | play | end
  const [step, setStep] = useState(0), [i, setI] = useState(0), [paused, setPaused] = useState(false), [note, setNote] = useState('');
  const el = useRef(null), tr = useRef(null), hold = useRef(-1), alive = useRef(0), plan = useRef([]), heldAt = useRef(0), dev = useRef(null);
  const scene = withMine(raw, state, own), hasMine = raw.talk.some((_, k) => state.spark?.mine?.[`${raw.id}:${k}`]);
  const keep = (p) => { try { localStorage.setItem('sparkEar', JSON.stringify({ mode, pace, own, ...p })); } catch {} };
  const off = () => { // let go of the sound
    alive.current++; clearTimeout(dev.current?.t); dev.current = null; window.speechSynthesis?.cancel();
    if (el.current) { el.current.ontimeupdate = el.current.onended = el.current.onpause = null; el.current.pause(); el.current.removeAttribute('src'); }
    if (tr.current) URL.revokeObjectURL(tr.current.url);
    tr.current = null; hold.current = -1; earOn = false; followSlider();
    const ms = navigator.mediaSession; try { ['play', 'pause', 'nexttrack', 'previoustrack', 'stop'].forEach((a) => ms?.setActionHandler(a, null)); } catch {}
  };
  useEffect(() => off, []); // eslint-disable-line react-hooks/exhaustive-deps
  async function make() {
    const id = ++alive.current; setPhase('making'); setNote(''); setStep(0);
    const seed = Math.floor(Math.random() * 97);
    plan.current = sparkPlan(scene, mode, pace, seed);
    try {
      const t = await buildTrack(plan.current, setStep, () => alive.current === id);
      if (alive.current !== id) return URL.revokeObjectURL(t.url);
      tr.current = t; setPhase('go');
    } catch (e) {
      if (alive.current !== id) return;
      setNote(e.message === 'offline' ? 'No internet, and this one is not saved yet.' : "Today's voices are used up.");
      setPhase('go');
    }
  }
  function begin() {
    setI(0); setPaused(false); setPhase('play');
    if (!tr.current) return deviceFrom(0); // the iPhone's own voice, only while the screen is on
    stopSpeaking(); ++speakId;
    earOn = true; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    const a = el.current || (el.current = new Audio()); a.playsInline = true; a.src = tr.current.url; hold.current = -1;
    a.ontimeupdate = () => {
      const t = tr.current; if (!t) return;
      if (hold.current >= 0) { if (Date.now() - heldAt.current > 15 * 60000) a.pause(); else if (a.currentTime > t.end + EAR_TAIL - 6) a.currentTime = t.end + 1; return; }
      if (a.currentTime >= t.end) { a.pause(); return setPhase('end'); }
      let k = 0; while (k + 1 < t.at.length && t.at[k + 1] <= a.currentTime + 0.05) k++;
      setI(k);
    };
    a.onended = () => { if (hold.current < 0) setPhase('end'); };
    a.onpause = () => { if (hold.current < 0 && tr.current && a.currentTime < tr.current.end) setPaused(true); }; // a call came in, or you took the earphones out
    a.onplay = () => { if (hold.current < 0) setPaused(false); };
    a.play().catch(() => setPaused(true));
    const ms = navigator.mediaSession;
    try {
      if (window.MediaMetadata) ms.metadata = new window.MediaMetadata({ title: 'Coach', artist: 'Audio', artwork: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }] });
      ms.setActionHandler('play', toggle); ms.setActionHandler('pause', toggle); ms.setActionHandler('nexttrack', () => jump(1)); ms.setActionHandler('previoustrack', () => jump(-1));
    } catch {}
  }
  function toggle() {
    const a = el.current, t = tr.current;
    if (dev.current) { if (dev.current.on) { clearTimeout(dev.current.t); dev.current.on = false; ++dev.current.id; window.speechSynthesis?.cancel(); setPaused(true); } else { setPaused(false); deviceFrom(dev.current.i); } return; }
    if (!a || !t) return;
    if (hold.current >= 0) { a.currentTime = hold.current; hold.current = -1; setPaused(false); if (a.paused) a.play().catch(() => setPaused(true)); }
    else if (a.paused) a.play().catch(() => {});
    else { hold.current = a.currentTime; heldAt.current = Date.now(); a.currentTime = t.end + 1; setPaused(true); }
  }
  function jump(d) {
    const from = dev.current ? dev.current.i : (() => { const t = tr.current, now = hold.current >= 0 ? hold.current : el.current?.currentTime || 0; let k = 0; while (t && k + 1 < t.at.length && t.at[k + 1] <= now + 0.05) k++; return k; })();
    const k = Math.max(0, Math.min(plan.current.length - 1, from + d)); setI(k); setPaused(false);
    if (dev.current) return deviceFrom(k);
    if (!tr.current || !el.current) return;
    hold.current = -1; el.current.currentTime = Math.max(0, tr.current.at[k] - 0.1); if (el.current.paused) el.current.play().catch(() => {});
  }
  function deviceFrom(k) {
    clearTimeout(dev.current?.t); const id = (dev.current?.id || 0) + 1; dev.current = { i: k, on: true, id }; const x = plan.current[k];
    if (!x) { dev.current = null; return setPhase('end'); }
    setI(k); const live = () => dev.current?.id === id && dev.current.on;
    speakDevice(x.text, { rate: 0.98, pitch: { you: 0.85, her: 1.2, cue: 1 }[x.kind], name: voicePrefs().name }, () => { if (live()) dev.current.t = setTimeout(() => { if (live()) deviceFrom(k + 1); }, x.gap * 1000); });
  }
  const stop = () => { off(); setPhase('end'); };
  const cur = plan.current[i], total = plan.current.length;
  if (phase === 'play' && cur) {
    const nxt = plan.current.slice(i + 1).find((x) => x.kind === 'you'), her = mode === 'live' && scene.talk.find((t) => t.you === cur.text)?.her;
    return (
      <Screen tone="wine" title={scene.name} side={<span className="pside">{RUNG_NAME[cur.r]}</span>} onBack={() => { off(); setPhase('ready'); }} fill>
        <div className="splad">{RUNGS.filter((r) => scene.talk.some((t) => t.r === r.id)).map((r) => <i key={r.id} className={r.id === cur.r ? 'on' : ''}>{r.name}</i>)}</div>
        <div className="pcoach"><span>{paused ? 'Paused' : cur.kind === 'you' ? 'You' : cur.kind === 'her' ? 'She' : 'Coach'}</span><b key={i}>{cur.text}</b><p>{her ? `She may say: ${her}` : nxt ? `Next: ${nxt.text}` : ''}</p></div>
        <div className="pbarline"><u style={{ width: `${((i + 1) / total) * 100}%` }} /></div>
        <div className="popts three"><button className="pbtn" onClick={() => jump(-1)}>Back</button><button className="pbtn gold" onClick={toggle}>{paused ? 'Go on' : 'Pause'}</button><button className="pbtn" onClick={() => jump(1)}>Next line</button></div>
        <button className="pbtn line" onClick={stop}>Stop</button>
        <p className="psub" style={{ textAlign: 'center' }}>{dev.current ? 'Using the iPhone voice today. Keep the screen on.' : 'Lock your phone. Press the earphone once: pause. Once more: go on.'}</p>
      </Screen>
    );
  }
  if (phase === 'end') return (
    <Screen tone="wine" title="How was it?" her={{ who: 'rhea', mood: 'laugh', say: mode === 'live' ? 'You were out there. That is the win.' : 'Good practice. Now do it for real.' }} onBack={() => { off(); setPhase('ready'); }}>
      {mode === 'live' && <button className="pbtn gold tall" onClick={() => { commit({ spark: { went: [...(state.spark?.went || []), { date: today, place: raw.id }] } }); onLog(); }}>I talked to someone</button>}
      <button className="pbtn tall" onClick={() => { off(); make(); }}>Play it again</button>
      <button className="pbtn line" onClick={() => { off(); onBack(); }}>Done</button>
    </Screen>
  );
  return (
    <Screen tone="wine" title="In my ear" onBack={onBack}>
      <div className="spsum"><b>{scene.name}: the whole talk</b>{quickLook(scene).map(([a, b]) => <p key={a}><span>{a}</span>{b}</p>)}</div>
      {phase === 'ready' && <>
        <div className="pstack">{EAR_MODES.map(([id, l, d]) => <button key={id} className={`spmode ${mode === id ? 'on' : ''}`} aria-pressed={mode === id} onClick={() => { setMode(id); keep({ mode: id }); }}><b>{l}</b><em>{d}</em></button>)}</div>
        {mode !== 'both' && <div><label>Quiet time between lines</label><div className="seg">{EAR_PACE.map(([id, l]) => <button key={id} className={pace === id ? 'on' : ''} onClick={() => { setPace(id); keep({ pace: id }); }}>{l}</button>)}</div></div>}
        {hasMine && <><Flip name="Use my own lines" on={own} onClick={() => { setOwn(!own); keep({ own: !own }); }} /><p className="psub">The words are sent to Cloudflare to make the voice, so keep names out of them.</p></>}
        <button className="pbtn gold tall" onClick={make}>Get it ready</button>
        <p className="psub">Do this at home once per place. After that it is saved on your phone and works without internet.</p>
      </>}
      {phase === 'making' && <div className="spmaking" role="status"><b>Making the voices</b><div className="pbarline"><u style={{ width: `${((step + 1) / Math.max(1, plan.current.length)) * 100}%` }} /></div><p className="psub">{step + 1} of {plan.current.length}. Only the first time.</p><button className="plink" onClick={() => { off(); setPhase('ready'); }}>Cancel</button></div>}
      {phase === 'go' && <>{note && <p className="spnote">{note} I can use your iPhone's own voice, but then the screen must stay on.</p>}<button className="pbtn gold tall" onClick={begin}>Earphones in. Start</button><p className="psub">She talks longer than the quiet time? Press the earphone once. Press again when you want your next line. One earbud is enough, so you can hear her well.</p></>}
    </Screen>
  );
}

// ---- The 30 approaches: one new skill each time.
function ApproachScreen(props) {
  const { state, today, tick, commit, setToast, onBack, api, load } = props;
  const at = apAt(state);
  const log = state.approach?.log || [];
  const [n, setN] = useState(at < APPROACHES.length ? at : -1); // -1 = the list
  const [mode, setMode] = useState(''); // '' | ear | read | dates | won
  const [tab, setTab] = useState('more');
  const [picks, setPicks] = useState([]); // up to 3 lines for the lock screen
  const [how, setHow] = useState(true); // open by itself
  const [said, setSaid] = useState(false);
  const [more, setMore] = useState(false); // lines for other moments
  const [busy, setBusy] = useState(false);
  const a = APPROACHES[n];
  const open = (i) => { setN(i); setMode(''); setTab('more'); setPicks([]); setHow(true); setSaid(false); setMore(false); };
  if (!a) {
    const went = log.filter((e) => e.did).length;
    return (
      <Screen title="My 30 approaches" onBack={at < APPROACHES.length ? () => open(at) : onBack}>
        <div className="pcard pad">
          <h2 className="h2">{at} of {APPROACHES.length} passed</h2>
          <i className="pbarline"><u style={{ width: `${(at / APPROACHES.length) * 100}%` }} /></i>
          <p className="psum">{went ? `You went up to someone ${went} time${went > 1 ? 's' : ''} here.` : 'Your first one is only "hi".'}</p>
        </div>
        {STAGES.map(([name, can], si) => {
          const list = APPROACHES.map((x, i) => [x, i]).filter(([x]) => x.stage === si);
          return (
            <div key={name}><h2 className="h2">{name}{list.every(([, i]) => i < at) && ' ✓'}</h2><p className="psub">{can}</p>
              {list.map(([x, i]) => <button key={x.name} className={`chap ${i === at ? 'on' : ''}`} onClick={() => open(i)}><i>{i < at ? '✓' : i + 1}</i><span>{x.name}<em>{i < at ? `You can ${x.skill}` : x.goal}</em></span></button>)}
            </div>);
        })}
      </Screen>
    );
  }
  // One tap: it is in your log, your week and your plan.
  const done = () => {
    const day = props.dayOf(today), nx = n === at ? at + 1 : at;
    commit({
      ...((day.blocks || []).some((b) => b.routineId === PLAY && !b.done) ? { days: [{ ...day, blocks: day.blocks.map((b) => (b.routineId === PLAY ? { ...b, done: true } : b)) }] } : {}),
      out: null,
      approach: { ...state.approach, at: nx, log: [...log, { n, date: today, hm: tick.hm, did: true, passed: true }] },
      chatLog: [...(state.chatLog || []), { date: today, hm: tick.hm, long: '', worked: '', note: '' }],
      courageLog: [...(state.courageLog || []), { date: today, text: a.name, did: true }],
    });
    setMode('won'); setTimeout(() => speakHer({ who: 'rhea', say: 'You did it! I saw that. That took guts.' }), 250);
  };
  if (mode === 'ear') return <GoOut {...props} ap={a} picks={picks} her={pageCoach(n, today)} onBack={() => setMode('')} onDid={done} />;
  if (mode === 'read') return <ReadScreen {...props} n={n} onBack={() => setMode('')} onGo={() => setMode('')} />;
  if (mode === 'dates') return <DatesScreen setToast={setToast} onBack={() => setMode('')} />;
  if (mode === 'won') {
    const nx = APPROACHES[n + 1];
    return (
      <Screen title="You did it!" onBack={onBack}>
        <div className="pwon"><i className="confetti" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => <u key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 6) * 0.12}s` }} />)}</i><Woman her={{ who: 'rhea', mood: 'laugh' }} full /></div>
        <div className="pcoach center"><span>{!nx || nx.stage !== a.stage ? `Level complete: ${STAGES[a.stage][0]}` : `Approach ${n + 1} done`}</span><b>Now you can {a.skill}.</b></div>
        {nx && <div className="ppractice"><b>Next: approach {n + 2}</b>{nx.name}. {nx.goal}</div>}
        <div className="pstack">{nx && <button className="pbtn gold tall" onClick={() => open(n + 1)}>See the next one</button>}<button className="pbtn" onClick={onBack}>Enough for today</button></div>
        {said ? <CouldHaveSaid {...props} n={n} /> : <button className="plink" onClick={() => setSaid(true)}>What could I have said?</button>}
      </Screen>
    );
  }
  const tip = TIPS.find((x) => x[0] === PREP[n][1]);
  const tabs = lineTabs(n, state.favs || [], state.approach?.carry);
  const cur = tabs.find((t) => t[0] === tab) || tabs[1];
  const Lines = (groups) => groups.map(([g, list]) => (
    <div key={g}><h3>{g}</h3>{list.map((raw) => { const l = cleanLine(raw), k = picks.indexOf(l); return <button key={l} className={k >= 0 ? 'on' : ''} aria-pressed={k >= 0} onClick={() => toggle(l)}><span>{l}{isJoke(raw) && <em>Joke</em>}</span><i>{k >= 0 ? k + 1 : '+'}</i></button>; })}</div>));
  const toggle = (l) => { if (picks.includes(l)) setPicks(picks.filter((x) => x !== l)); else if (picks.length < 3) setPicks([...picks, l]); else setToast('3 lines are enough. Take one out first.'); };
  async function send() {
    setBusy(true);
    try {
      const r = await api('/api/go', { method: 'POST', body: JSON.stringify({ n, lines: picks }) });
      await load();
      setToast(r.sent ? `On your lock screen: ${picks.length} line${picks.length > 1 ? 's' : ''}. Phone away, go.` : 'Could not reach your lock screen. Check notifications in You → Settings.');
    } catch (e) { setToast(e.message); }
    setBusy(false);
  }
  return (
    <Screen title={a.name} sub={`Approach ${n + 1} of ${APPROACHES.length}`} her={pageCoach(n, today)} side={<button className="plink" onClick={() => setN(-1)}>All 30</button>} onBack={onBack}>
      <p className="psum pgoalline">{a.goal}</p>
      <div className="pcard"><button className="prow first" aria-expanded={how} onClick={() => setHow(!how)}><span>How to do it</span><span className={`pturn ${how ? 'on' : ''}`}><Ico n="next" s={18} /></span></button>
        {how && <div className="papinfo pdate">
          <div><b className="c-gold">You win when</b><p>{a.win}</p></div>
          <div><b className="c-blue">{n < 3 ? 'When they answer' : 'When she answers'}</b><p>{a.then}</p></div>
          <div><b className="c-gold">Focus on</b><p>{a.focus}</p></div>
          <div><b className="c-blue">{tip[2]}</b><ul>{tip[3].slice(0, 3).map((x) => <li key={x}>{x}</li>)}</ul></div>
          <div><b className="c-green">Good sign</b><p>{a.go}</p></div>
          <div><b className="c-red">Ease off</b><p>{a.ease}</p></div>
          <div><b className="c-pink">If you go blank</b><p>{a.stuck}</p></div>
          <div><b className="c-blue">Too scary? Smaller</b><p>{a.small}</p></div>
          <div className="popts"><button className="pbtn" onClick={() => setMode('read')}>Read about it</button><button className="pbtn" onClick={() => setMode('ear')}>Coach me</button></div>
          {n >= 25 && n <= 28 && <button className="pbtn" onClick={() => setMode('dates')}>Date plans</button>}
          {n > at && <button className="plink" onClick={() => { commit({ approach: { ...state.approach, at: n, log } }); setToast(`You are now on approach ${n + 1}.`); }}>Skip to this one</button>}
        </div>}
      </div>
      <h2 className="h2 plhead">Lines for this one</h2>
      <div className="plall one">{Lines(tabs[0][2])}</div>
      <button className={`pmoreln ${more ? 'on' : ''}`} aria-expanded={more} onClick={(e) => { const b = e.currentTarget; setMore(!more); if (!more) setTimeout(() => b.scrollIntoView({ block: 'start', behavior: 'smooth' }), 60); }}><span><b>Lines for other moments</b><em>{tabs.slice(1).map((t) => t[1]).join(', ')}</em></span><span className={`pturn ${more ? 'on' : ''}`}><Ico n="next" s={20} /></span></button>
      {more && <>
        <div className="ptabs"><div className="ppills">{tabs.slice(1).map(([id, name]) => <button key={id} className={`k-${id} ${cur[0] === id ? 'on' : ''}`} aria-pressed={cur[0] === id} onClick={(e) => { setTab(id); e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }}>{name}</button>)}</div></div>
        <div className="plall">{Lines(cur[2])}</div>
      </>}
      <div className="papbar"><button className="pbtn line" onClick={done}>I did it</button><button className="pbtn gold" disabled={!picks.length || busy} onClick={send}>{busy ? 'Sending…' : picks.length ? `Send ${picks.length} to lock screen` : 'Pick up to 3 lines'}</button></div>
    </Screen>
  );
}
// After: where it got stuck -> what you could have said. The AI only if you tap it.
function CouldHaveSaid({ state, api, commit, setToast, n }) {
  const [id, setId] = useState('');
  const [text, setText] = useState('');
  const [ai, setAi] = useState(null);
  const [busy, setBusy] = useState(false);
  const carry = state.approach?.carry;
  const take = (l) => { commit({ approach: { ...state.approach, carry: carry === l ? '' : l } }); if (carry !== l) setToast('Saved. It comes with you next time.'); };
  async function ask() {
    setBusy(true); setAi(null);
    try { setAi(await api('/api/after', { method: 'POST', body: JSON.stringify({ n, text }) })); } catch (e) { setToast(e.message); }
    setBusy(false);
  }
  const b = BLANK.find((x) => x[0] === id);
  const Take = (l, when) => <button key={l} className={carry === l ? 'on' : ''} aria-pressed={carry === l} onClick={() => take(l)}>{when && <i>{when}</i>}{l}</button>;
  return (
    <div className="pcard pad pcould">
      <h2 className="h2">What could I have said?</h2>
      <p className="psub">Where did you get stuck? Tap a line to take it with you next time.</p>
      <div className="ppills wrap">{STUCK.map(([x, l]) => <button key={x} className={id === x ? 'on' : ''} onClick={() => setId(id === x ? '' : x)}>{l}</button>)}</div>
      {b && <div className="plines">{b[3].slice(0, 3).map((l) => Take(l))}</div>}
      <div className="row-between"><b>Or tell me what happened</b><Tag ai /></div>
      <Field area value={text} onChange={setText} placeholder="She said she just moved here, and then I went blank." />
      <p className="psub">Leave out her name and number.</p>
      <button className="pbtn blue" disabled={busy || text.trim().length < 10} onClick={ask}>{busy ? 'Thinking…' : 'Suggest better lines'}</button>
      {ai && <>{ai.good && <p className="psum"><b className="c-green">Good: </b>{ai.good}</p>}<div className="plines">{ai.ideas.map((x) => Take(x.say, x.when))}</div></>}
    </div>
  );
}

// ---- Read for tomorrow: only what the next approach needs. One chapter, one tip, the lines.
function ReadScreen({ state, today, dayOf, commit, setToast, onBack, onGo, n = nextApproach(state).n }) {
  const a = APPROACHES[n], [ci, tip] = PREP[n], c = STEPS[ci], t = TIPS.find((x) => x[0] === tip);
  const day = dayOf(today);
  const done = () => {
    if ((day.blocks || []).some((b) => b.routineId === READING && !b.done)) commit({ days: [{ ...day, blocks: day.blocks.map((b) => (b.routineId === READING ? { ...b, done: true } : b)) }] });
    setToast(`You're ready for approach ${n + 1}.`); onBack();
  };
  return (
    <Screen tone="paper green" title={`Read for approach ${n + 1}`} onBack={onBack}>
      <Peek her={{ who: 'zoya', mood: 'read', say: 'Five minutes together. Then sleep.' }} />
      <div className="ppractice"><b>Next: approach {n + 1}</b>{a.name}<em>{a.goal}</em></div>
      <div className="pcard pad"><p className="pstage" style={{ margin: 0 }}>1. The chapter</p><h2 className="h2">{c.name}</h2><ChapterText i={ci} /></div>
      <div className="pcard pad"><p className="pstage" style={{ margin: 0 }}>2. The tips</p><h2 className="h2">{t[2]}</h2><div className="ptip" style={{ padding: 0 }}><ul>{t[3].map((x) => <li key={x}>{x}</li>)}</ul></div></div>
      <div className="plines"><span>3. Say these out loud, once. Tap to hear.</span>{a.say.map((l) => <button key={l} onClick={() => speakPrivate(l)}>{l}</button>)}</div>
      <div className="pstack"><button className="pbtn gold tall" onClick={done}>Done reading</button><button className="pbtn" onClick={onGo}>Open the approach</button></div>
    </Screen>
  );
}

// ---- After: the week in one look, with one thing to try.
function WeekScreen({ state, today, onBack }) {
  const [ago, setAgo] = useState(0);
  const mon = addDays(today, -((wday(today) + 6) % 7) - ago * 7);
  const w = weekLook(state, mon, addDays(mon, 6), addDays(mon, -7), addDays(mon, -1));
  const diff = w.chats - w.before;
  const Row = ({ name, children }) => <div className="prow still"><span>{name}</span><b>{children}</b></div>;
  return (
    <Screen tone="paper rose" title={ago ? 'Last week' : 'This week'} side={<button className="plink" onClick={() => setAgo(ago ? 0 : 1)}>{ago ? 'This week' : 'Last week'}</button>} onBack={onBack}>
      {!ago && <Peek her={weekCoach(w.chats, w.before)} />}
      <div className="pcount"><div><b>{w.chats}</b><span>of {w.target} chats</span></div><i><u style={{ width: `${Math.min(100, (w.chats / w.target) * 100)}%` }} /></i>
        <p className="psub">{!w.before ? 'Your chats show up here as you log them.' : ago ? `The week before: ${w.before}.` : diff > 0 ? `Already ${diff} more than all of last week.` : diff === 0 ? 'Same as all of last week.' : `Last week you had ${w.before}.`}</p></div>
      <div className="ppractice"><b>{ago ? 'What to try' : 'Try this next'}</b>{w.tip}</div>
      <div className="pcard"><Row name="Days you talked to someone">{w.days} of 7</Row><Row name="Approaches passed">{w.passed}</Row><Row name="Works best">{w.best || 'Not yet'}</Row></div>
      {w.lines.length > 0 && <div className="plines"><span>Your lines this week</span>{w.lines.map((l) => <button key={l} onClick={() => speakPrivate(l)}>{l}</button>)}</div>}
    </Screen>
  );
}

// ---- Ready dates: two places close together, and the text to send.
function DatesScreen({ setToast, onBack }) {
  const [open, setOpen] = useState(0);
  const copy = async (t) => { try { await navigator.clipboard.writeText(t); setToast('Copied. Change the day if you need to, then send it.'); } catch { setToast('Could not copy. Press and hold the text.'); } };
  return (
    <Screen title="Date plans" onBack={onBack}>
      {DATES.map(([name, first, then, say, tip], i) => (
        <div key={name} className="pcard"><button className={`prow first ${open === i ? 'open' : ''}`} aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}><span className="ptw">{name}</span><Ico n="next" s={18} /></button>
          {open === i && <div className="papinfo pdate"><div><b className="c-blue">First</b><p>{first}</p></div><div><b className="c-blue">Then</b><p>{then}</p></div><div><b className="c-gold">Text her</b><p className="psay">{say}</p></div><div><b className="c-green">Why it works</b><p>{tip}</p></div><button className="pbtn blue" onClick={() => copy(say)}>Copy the text</button></div>}
        </div>))}
      <p className="hint" style={{ margin: 0 }}>Check opening times and tickets before you invite her.</p>
    </Screen>
  );
}

// ---- My mind went blank: what is happening -> what to say.
function BlankScreen({ onBack }) {
  const [id, setId] = useState('');
  const [n, setN] = useState(0);
  const b = BLANK.find((x) => x[0] === id);
  if (!b) return (
    <Screen title="What's happening?" her={{ who: 'zoya', mood: 'happy', say: 'Breathe. I am here. Tap what fits.' }} onBack={onBack}>
      <div className="popts">{BLANK.map(([i, name]) => <button key={i} className="popt tall" onClick={() => { setId(i); setN(0); }}>{name}</button>)}</div>
      <div className="ppractice"><b>No phone? Remember this</b>Look, guess, ask. Say what you see, guess something from it, then ask her.</div>
    </Screen>
  );
  return (
    <Screen title={b[1]} onBack={() => setId('')} fill>
      <button className="pline" onClick={() => setN((n + 1) % b[3].length)}>
        <span className="pf"><span className="pk">Say this</span><span>{n + 1} of {b[3].length}</span></span>
        <span className="pl" key={n}>{b[3][n]}</span>
        <span className="pnext">Another line <Ico n="next" s={20} /></span>
      </button>
      <div className="ppractice"><b>How</b>{b[2]}</div>
    </Screen>
  );
}

// ---- Log a chat: how long, what worked, save.
function LogScreen({ state, today, tick, commit, setToast, onBack, onSaved }) {
  const [long, setLong] = useState('');
  const [worked, setWorked] = useState('');
  const [note, setNote] = useState('');
  function save() {
    const line = note.trim();
    commit({
      chatLog: [...(state.chatLog || []), { date: today, hm: tick.hm, long, worked, note: line }],
      courageLog: [...(state.courageLog || []), { date: today, text: 'Chat', did: true }],
      ...(line && !(state.favs || []).includes(line) ? { favs: [line, ...(state.favs || [])] } : {}),
    });
    const n = weekChats(state, today) + 1;
    setToast(n >= WEEK_TARGET ? `${n} chats this week. You hit your target!` : `Logged. ${n} this week.${line ? ' Your line is in My best.' : ''}`);
    onSaved();
  }
  const Opt = ({ on, set, children }) => <button className={`popt ${on ? 'on' : ''}`} aria-pressed={on} onClick={set}>{children}</button>;
  return (
    <Screen tone="paper rose" title="Log a chat" onBack={onBack} fill>
      <h2 className="pq">How long was it?</h2>
      <div className="popts three">{LENGTHS.map(([id, l]) => <Opt key={id} on={long === id} set={() => setLong(id)}>{l}</Opt>)}</div>
      <h2 className="pq">What worked?</h2>
      <div className="popts">{WORKED.map(([id, l]) => <Opt key={id} on={worked === id} set={() => setWorked(id)}>{l}</Opt>)}</div>
      <h2 className="pq">Want to use it again? <em>Optional</em></h2>
      <Field value={note} onChange={setNote} placeholder="The exact line that worked" />
      <div style={{ flex: 1, minHeight: 20 }} />
      <button className="pbtn gold tall" disabled={!long || !worked} onClick={save}>Save this chat</button>
    </Screen>
  );
}

// ---- Lines: big, one at a time. Tap for the next.
const pickSet = (ids) => ids.map((id) => LINES.find((g) => g[0] === id));
const TALK_SETS = [['Start', pickSet(['cafe', 'street', 'bar', 'direct', 'opinion', 'group', 'reel'])], ['Talk', pickSet(['more', 'react', 'deep', 'guess', 'quiet', 'bye'])], ['Flirt', pickSet(['turn', 'tease', 'compliment', 'callback'])], ['Ask', pickSet(['number', 'ask', 'no'])], ['Text', pickSet(['text1', 'text2', 'app'])]];
const catName = (s) => { const t = s.replace(/^[^\p{L}]+/u, '').replace(/^Start: /, ''); return t[0].toUpperCase() + t.slice(1); };
const HEAT_SET = new Set(HEAT.flatMap((g) => g[2].map(clean)));
function LineScreen({ state, commit, title, sets, dark, onBack }) {
  const favs = (state.favs || []).filter((f) => HEAT_SET.has(f) === !!dark);
  const [t, setT] = useState(0);
  const [k, setK] = useState(sets[0][1][0][0]);
  const [n, setN] = useState(0);
  const [all, setAll] = useState(false);
  const groups = sets[t][1];
  const g = groups.find((x) => x[0] === k);
  const base = k === 'fav' ? favs : mixed(g[2]);
  const rank = (x) => { const f = favs.indexOf(clean(x)); return f < 0 ? 999 : f; };
  const lines = [...base].sort((a, b) => rank(a) - rank(b));
  const l = lines.length ? lines[n % lines.length] : '';
  const isFav = (x) => favs.includes(clean(x));
  const star = (x) => { const c = clean(x), old = state.favs || []; commit({ favs: isFav(x) ? old.filter((f) => f !== c) : [c, ...old] }); if (!isFav(x)) setN(0); else if (k === 'fav') setN(0); };
  const kind = (x) => (isJoke(x) ? 'Joke' : fromBook(x) ? 'From your book' : isFav(x) ? 'Works for you' : '');
  const go = (id) => { setK(id); setN(0); };
  return (
    <Screen tone={dark ? 'wine' : 'paper blue'} title={title} onBack={onBack} fill={!all}>
      {sets.length > 1 && <div className="pseg">{sets.map(([name, gs], i) => <button key={name} className={t === i ? 'on' : ''} onClick={() => { setT(i); go(gs[0][0]); }}>{name}</button>)}</div>}
      <div className="ppills">{favs.length > 0 && <button className={k === 'fav' ? 'on' : ''} onClick={() => go('fav')}>★ My best</button>}{groups.map((x) => <button key={x[0]} className={k === x[0] ? 'on' : ''} onClick={() => go(x[0])}>{catName(x[1])}</button>)}</div>
      {all ? (
        <div className="linelist">{lines.map((x) => <div key={x}><button className="star" aria-label="Works for me" onClick={() => star(x)}>{isFav(x) ? '★' : '☆'}</button><button onClick={() => speakPrivate(clean(x))}>{clean(x)}{(isJoke(x) || fromBook(x)) && <em>{kind(x)}</em>}</button></div>)}</div>
      ) : (
        <button className={`pline ${dark ? 'dark' : ''}`} onClick={() => setN((n + 1) % Math.max(1, lines.length))}>
          <span className="pf"><span className={`pk ${l && isJoke(l) ? 'joke' : ''}`}>{(l && kind(l)) || (k === 'fav' ? 'My best' : catName(g[1]))}</span><span>{lines.length ? (n % lines.length) + 1 : 0} of {lines.length}</span></span>
          <span className="pl" key={`${k}${n}`}>{l ? clean(l) : 'Star the lines that work and they wait for you here.'}</span>
          <span className="pnext">Next line <Ico n="next" s={20} /></span>
        </button>
      )}
      {all ? <button className="pbtn pbar" onClick={() => setAll(false)}>One by one</button> : <div className="popts three"><button className="pbtn" onClick={() => speakPrivate(clean(l))}>Hear it</button><button className={`pbtn works ${l && isFav(l) ? 'on' : ''}`} disabled={!l} onClick={() => star(l)}>{l && isFav(l) ? '★ Saved' : 'It works'}</button><button className="pbtn" onClick={() => setAll(true)}>See all</button></div>}
      {dark && <p className="hint" style={{ margin: 0 }}>Say one, then wait. If she goes quiet, open "If she slows down". Private, never sent anywhere.</p>}
    </Screen>
  );
}

// ---- Earphone coach. Lines and quiet gaps are both played as audio, one after the other,
// so it doesn't depend on the screen timers.
function quietWav(sec) {
  const n = Math.round(sec * 8000), b = new Uint8Array(44 + n).fill(128), v = new DataView(b.buffer);
  const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}
async function coachClip(text, voice) {
  const k = `${voice}|${text}`;
  if (clips.has(k)) return clips.get(k);
  // Saved on the phone after the first time, so the same line never uses the free allowance twice.
  const box = await window.caches?.open('coach-ear').catch(() => null);
  const key = `/ear/${encodeURIComponent(k)}`;
  const old = await box?.match(key).catch(() => null);
  if (old) { const u = URL.createObjectURL(await old.blob()); clips.set(k, u); return u; }
  const res = await fetch('/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-coach-key': localStorage.getItem('coachKey') || '' }, body: JSON.stringify({ text, voice }) });
  if (res.status === 503 || res.status === 401) cloudOff = true;
  if (!res.ok) throw new Error(`tts ${res.status}`);
  const blob = await res.blob();
  box?.put(key, new Response(blob, { headers: { 'Content-Type': blob.type } })).catch(() => {});
  const url = URL.createObjectURL(blob);
  clips.set(k, url);
  return url;
}
const PLACES = [['cafe', 'Café, gym or work space'], ['street', 'Street, shop or bookstore'], ['bar', 'Bar, club or party']];
const oneOf = (l) => l[Math.floor(Math.random() * l.length)];
function GoOut(props) {
  const { onBack, ap, onDid, picks, her } = props; // ap: coach one approach instead of the 4 rounds
  const [place, setPlace] = useState('');
  const [round, setRound] = useState(0);
  const [script, setScript] = useState(null); // { name, steps }
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [phase, setPhase] = useState(ap ? 'talk' : 'pick'); // pick | talk | go | log
  const [voice, setVoice] = useState(() => { if (her) return herVoice(her.who); try { return localStorage.getItem('coachEar') || (voicePrefs().cloudVoice === 'aura2:thalia' ? 'aura2:helena' : 'aura2:thalia'); } catch { return 'aura2:thalia'; } });
  const run = useRef({ id: 0, done: null });
  const wake = useRef(null);
  const now = useRef({});
  now.current = { script, i, paused, voice };

  const cancel = () => { run.current.id++; run.current.done?.(); try { player?.pause(); } catch {} window.speechSynthesis?.cancel(); };
  const playUrl = (url) => new Promise((ok) => {
    run.current.done = ok;
    if (!player) { player = new Audio(); player.playsInline = true; }
    player.onended = ok; player.onerror = ok;
    player.src = url; player.playbackRate = 1;
    player.play().catch(ok);
  });
  const deviceSay = (text) => new Promise((ok) => {
    run.current.done = ok;
    if (!window.speechSynthesis) return ok();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = pickVoice(window.speechSynthesis.getVoices(), voicePrefs().name); u.onend = ok; u.onerror = ok;
    window.speechSynthesis.speak(u);
  });
  async function play(steps, from = 0, end = 'go') {
    cancel();
    const id = run.current.id;
    ++speakId; // stop any other line
    setPaused(false);
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} // you pressed Start: play even if the slider is on silent
    for (let k = from; k < steps.length; k++) {
      setI(k);
      if (steps[k + 1]) coachClip(steps[k + 1].say, now.current.voice).catch(() => {});
      let url = null;
      try { url = await coachClip(steps[k].say, now.current.voice); } catch {}
      if (id !== run.current.id) return;
      await (url ? playUrl(url) : deviceSay(steps[k].say));
      if (id !== run.current.id) return;
      if (steps[k].wait) { const q = quietWav(steps[k].wait); await playUrl(q); URL.revokeObjectURL(q); }
      if (id !== run.current.id) return;
    }
    if (end) setPhase(end);
  }
  function start(r, p = place) {
    if (ap) {
      const s = approachScript(ap, picks);
      setScript(s); setPhase('talk');
      navigator.wakeLock?.request('screen').then((w) => { wake.current = w; }).catch(() => {});
      return play(s.steps);
    }
    const cat = r >= 3 ? 'direct' : r === 2 ? 'turn' : p;
    const pool = LINES.find((g) => g[0] === cat)[2].filter((l) => !isJoke(l)).map(clean);
    const line = oneOf(pool), backup = oneOf(pool.filter((l) => l !== line));
    const s = coachScript(r, line, backup);
    setRound(r); setScript(s); setPhase('talk');
    navigator.wakeLock?.request('screen').then((w) => { wake.current = w; }).catch(() => {});
    play(s.steps);
  }
  const pause = () => {
    if (now.current.paused) { setPaused(false); if (window.speechSynthesis?.paused) window.speechSynthesis.resume(); player?.play().catch(() => {}); }
    else { setPaused(true); player?.pause(); window.speechSynthesis?.pause(); }
  };
  const jump = (d) => { const s = now.current.script; if (!s) return; const k = Math.max(0, now.current.i + d); if (k >= s.steps.length) { cancel(); setPhase('go'); } else { setPhase('talk'); play(s.steps, k); } };
  useEffect(() => {
    if (ap) start(0); // you tapped Coach me: it starts by itself
    // Buttons on the earphones and lock screen.
    const ms = navigator.mediaSession;
    try {
      if (ms) { if (window.MediaMetadata) ms.metadata = new window.MediaMetadata({ title: 'Coach', artist: 'Play' }); ms.setActionHandler('nexttrack', () => jump(1)); ms.setActionHandler('previoustrack', () => jump(0)); ms.setActionHandler('play', pause); ms.setActionHandler('pause', pause); }
    } catch {}
    return () => {
      cancel(); followSlider(); wake.current?.release?.().catch?.(() => {});
      if (player) { player.onended = null; player.onerror = null; }
      try { ['nexttrack', 'previoustrack', 'play', 'pause'].forEach((a) => ms?.setActionHandler(a, null)); } catch {}
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (phase === 'pick') {
    return (
      <Screen title="Where are you?" her={{ who: 'rhea', mood: 'smirk', say: 'I am in your ear. Let us go.' }} onBack={onBack} fill>
        <p className="psum" style={{ margin: 0 }}>Put your earphones in. I'll take you from a deep breath to a hello, one step at a time.</p>
        <div className="pstack">{PLACES.map(([id, l]) => <button key={id} className="pbtn tall" onClick={() => { setPlace(id); start(0, id); }}>{l}</button>)}</div>
        <div style={{ flex: 1 }} />
        <label style={{ margin: 0 }}>Coach's voice</label>
        <select value={voice} onChange={(e) => { setVoice(e.target.value); try { localStorage.setItem('coachEar', e.target.value); } catch {} }}>{COACH_VOICES.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select>
        <p className="hint" style={{ margin: 0 }}>Keep the screen on. These ready-made lines go to Cloudflare for the voice, nothing about you. The coach's own lines are saved on your phone after the first round.</p>
      </Screen>
    );
  }
  if (phase === 'log') return <LogScreen {...props} onBack={() => setPhase('go')} onSaved={() => start(Math.min(3, round + 1))} />;
  if (!script) return null;
  const st = script.steps[Math.min(i, script.steps.length - 1)];
  const big = phase === 'froze' ? (ap ? ap.small : 'Ask the next person what time it is.') : phase === 'go' ? script.line : st.line || st.say;
  return (
    <Screen title={script.name} side={<span className="pside">{ap ? `Approach ${APPROACHES.indexOf(ap) + 1}` : `Round ${round + 1} of 4`}</span>} onBack={() => { cancel(); if (ap) onBack(); else setPhase('pick'); }} fill>
      <div className="pcoach"><span>{phase === 'froze' ? 'A smaller one' : phase === 'go' || st.line ? 'Your line' : 'Coach'}</span><b key={big}>{big}</b><p>{phase === 'talk' ? '' : 'Earphones out. Phone in your pocket. Go.'}</p>{phase === 'talk' && script.steps.length > 1 && <i className="pdots" aria-label={`Step ${i + 1} of ${script.steps.length}`}>{script.steps.map((_, k) => <u key={k} className={k <= i ? 'on' : ''} />)}</i>}</div>
      <div className="popts three"><button className="pbtn" onClick={() => { setPhase('talk'); play(script.steps, i); }}>Repeat</button><button className="pbtn" onClick={pause}>{paused ? 'Continue' : 'Pause'}</button><button className="pbtn blue" onClick={() => jump(1)}>Next</button></div>
      <div className="pstack">
        <button className="pbtn gold tall" onClick={() => { if (ap) { cancel(); return onDid(); } play([{ say: oneOf(COACH_BACK.did), wait: 0 }], 0, ''); setPhase('log'); }}>I did it</button>
        <button className="pbtn line" onClick={() => { setPhase('froze'); play([{ say: ap ? `That is okay. Smaller one. ${ap.small} Three. Two. One. Go.` : COACH_BACK.froze[0], wait: 0 }], 0, ''); }}>I froze, give me a smaller one</button>
      </div>
      <button className="plink" onClick={() => { cancel(); const p = ap ? oneOf(ap.say.filter((x) => x !== script.line)) : clean(oneOf(LINES.find((g) => g[0] === place)[2].filter((l) => !isJoke(l)))); setScript({ ...script, line: p, steps: [{ say: p, line: p, wait: 0 }] }); setI(0); setPhase('talk'); play([{ say: p, wait: 0 }]); }}>Give me another line</button>
    </Screen>
  );
}

// ---- Today's chapter
const FEAR = [[1, '😌'], [2, '🙂'], [3, '😬'], [4, '😨'], [5, '😱']];
function FearPick({ value, onPick }) {
  return <div className="moods">{FEAR.map(([v, e]) => <button key={v} className={`mood ${value === v ? 'on' : ''}`} onClick={() => onPick(v)}><span style={{ fontSize: 24 }}>{e}</span>{v}</button>)}</div>;
}
function ChapterText({ i }) {
  return <div className="pread">{CHAPTERS[i].map(([h, list]) => <section key={h}><h3>{h}</h3>{list.map((x) => (x.startsWith('• ') ? <p key={x} className="li">{x.slice(2)}</p> : <p key={x}>{x}</p>))}</section>)}</div>;
}
function LearnScreen({ state, commit, setToast, onBack }) {
  const [all, setAll] = useState(false);
  const at = Math.min(STEPS.length - 1, state.playStep || 0), c = STEPS[at];
  const go = (i) => { commit({ playStep: i }); setAll(false); };
  const mins = Math.max(1, Math.round(CHAPTERS[at].flatMap((x) => [x[0], ...x[1]]).join(' ').split(' ').length / 130));
  if (all) return (
    <Screen tone="paper green" title="All chapters" side={<button className="plink" onClick={() => setAll(false)}>Close</button>} onBack={() => setAll(false)}>
      <div>{STEPS.map((x, i) => <button key={x.name} className={`chap ${i === at ? 'on' : ''}`} onClick={() => go(i)}><i>{i < at ? '✓' : i + 1}</i><span>{x.name}<em>{x.src}</em></span></button>)}</div>
    </Screen>
  );
  return (
    <Screen tone="paper green" title={`Chapter ${at + 1} of ${STEPS.length}`} side={<button className="plink" onClick={() => setAll(true)}>All chapters</button>} onBack={onBack}>
      <div key={at}><h2 className="ptitle">{c.name}</h2><p className="psub" style={{ marginTop: 6 }}>{c.src} · {mins} min</p></div>
      <ChapterText i={at} />
      {c.lines.length > 0 && <div className="plines"><span>Lines from this chapter</span>{c.lines.map((x) => <button key={x} onClick={() => speakPrivate(x)}>{x}</button>)}</div>}
      <Peek her={{ who: 'zoya', mood: 'happy', say: 'Your turn. Try this:' }}><p>{c.text}</p></Peek>
      {(at === 1 || at === 15) && <StoriesCard state={state} commit={commit} setToast={setToast} />}
      <div className="popts"><button className="pbtn" disabled={!at} onClick={() => go(at - 1)}>Back one</button><button className="pbtn gold" disabled={at >= STEPS.length - 1} onClick={() => go(at + 1)}>Next chapter</button></div>
    </Screen>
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
    <div className="pcard">
      <button className="prow first" onClick={() => setOpen(!open)}><span>My stories · {done} of {AUDIT.length}</span><Ico n="next" s={18} /></button>
      {open && AUDIT.map((q, k) => (
        <div key={q} className="pstory">
          <button onClick={() => { setI(i === k ? -1 : k); setText(a[k] || ''); }}><b>{a[k] ? '✓ ' : ''}{q}</b>{a[k] && i !== k && <span>{a[k]}</span>}</button>
          {i === k && <><Field area value={text} onChange={setText} placeholder="Say it like you would tell a friend" /><button className="pbtn gold" style={{ width: '100%', marginTop: 8 }} onClick={() => { commit({ audit: { [k]: text.trim() } }); setI(-1); setToast('Saved. That one is ready to tell.'); }}>Save</button></>}
        </div>
      ))}
    </div>
  );
}

// ---- Tips
function TipsScreen({ onBack }) {
  const [open, setOpen] = useState('');
  const body = (id, list) => (id === 'ask' ? <div className="pocket">{POCKET.map(([a, b]) => <div key={a}><b>{a}</b><span>{b}</span></div>)}</div> : <ul>{list.map((x) => <li key={x}>{x}</li>)}</ul>);
  return (
    <Screen tone="paper ochre" title="Tips" onBack={onBack}>
      <Peek her={{ who: 'maya', mood: 'talk', say: 'Watch her body, not only her words.' }} />
      <div className="pcard pad"><h2 className="h2">Is she into it?</h2>
        <div className="signs"><div><b className="g">Go on</b><ul>{SIGNS.go.map((x) => <li key={x}>{x}</li>)}</ul></div><div><b className="b">Ease off</b><ul>{SIGNS.stop.map((x) => <li key={x}>{x}</li>)}</ul></div></div>
        <p className="hint" style={{ margin: 0 }}>Only hints. Before a kiss or more, ask. A clear yes is the sexy part.</p></div>
      <div className="pcard">{TIPS.filter((t) => t[0] !== 'signs').map(([id, , name, list], i) => (
        <div key={id}><button className={`prow ${i ? '' : 'first'} ${open === id ? 'open' : ''}`} aria-expanded={open === id} onClick={() => setOpen(open === id ? '' : id)}><span>{name}</span><Ico n="next" s={18} /></button>{open === id && <div className="ptip">{body(id, list)}</div>}</div>
      ))}</div>
    </Screen>
  );
}

// ---- Fun tonight: dice, sealed dare, Mystery Saturday
function FunScreen(props) {
  const { dayOf, today, patchDay, setToast, state, tick, commit, onBack } = props;
  const day = dayOf(today);
  const [dates, setDates] = useState(false);
  if (dates) return <DatesScreen setToast={setToast} onBack={() => setDates(false)} />;
  return (
    <Screen title="Fun tonight" her={{ who: 'maya', mood: 'laugh', say: 'Roll the dice. I dare you.' }} onBack={onBack}>
      <button className="pcard pad psealed" onClick={() => setDates(true)}><Ico n="heart" s={30} /><span><b className="h2">Date plans</b><em>Six ready dates in Bangalore, with the text to send.</em></span></button>
      <DiceCard day={day} patch={(p) => patchDay(today, p)} setToast={setToast} />
      <SealedCard {...props} day={day} />
      <MysteryCard state={state} today={today} tick={tick} commit={commit} />
    </Screen>
  );
}
function DiceCard({ day, patch, setToast }) {
  const [f, setF] = useState({ e: 0, m: null, p: null });
  const [spin, setSpin] = useState(false);
  const r = day.dice; // { i, rolls, go }
  function roll() { setSpin(true); setTimeout(() => { patch({ dice: { i: rollDice(f, r?.i), rolls: (r?.rolls || 0) + 1 } }); setSpin(false); }, 700); }
  const Chip = ({ on, set, children }) => <button className={on ? 'on' : ''} aria-pressed={!!on} onClick={set}>{children}</button>;
  return (
    <div className="pcard pad">
      <h2 className="h2">Roll the dice</h2>
      {r?.i === undefined ? (
        <>
          <p className="psub">Can't decide? Pick a mood and roll. One re-roll only.</p>
          <div className="ppills wrap"><Chip on={f.e === 1} set={() => setF({ ...f, e: f.e === 1 ? 0 : 1 })}>Easy</Chip><Chip on={f.e === 2} set={() => setF({ ...f, e: f.e === 2 ? 0 : 2 })}>High energy</Chip><Chip on={f.m === 0} set={() => setF({ ...f, m: f.m === 0 ? null : 0 })}>Free</Chip><Chip on={f.p === 0} set={() => setF({ ...f, p: f.p === 0 ? null : 0 })}>Alone</Chip><Chip on={f.p === 1} set={() => setF({ ...f, p: f.p === 1 ? null : 1 })}>With someone</Chip></div>
          <button className="pbtn gold tall" disabled={spin} onClick={roll}><span className={spin ? 'spin' : ''} style={{ display: 'inline-flex' }}><Ico n="dice" s={30} /></span>{spin ? 'Rolling' : 'Roll'}</button>
        </>
      ) : (
        <>
          <p className="pbig">{spin ? 'Rolling…' : DICE[r.i][0]}</p>
          {r.go ? <p className="okmsg" style={{ margin: 0 }}>It's on. Have fun. No re-rolls now.</p> : <div className="popts"><button className="pbtn gold" onClick={() => { patch({ dice: { ...r, go: true } }); setToast("It's on. Shoes on, go."); }}>I'm doing it</button>{r.rolls < 2 && <button className="pbtn" disabled={spin} onClick={roll}>One re-roll</button>}</div>}
        </>
      )}
    </div>
  );
}
function SealedCard({ day, today, state, commit, setToast }) {
  const s = day.sealed; // { i, done }
  const open = () => confirm('Are you really outside?') && commit({ days: [{ ...day, sealed: { i: Math.floor(Math.random() * SEALED.length) } }] });
  const done = () => { commit({ days: [{ ...day, sealed: { ...s, done: true } }], courageLog: [...(state.courageLog || []), { date: today, text: SEALED[s.i].text, did: true }] }); setToast('Legend. That one is yours.'); };
  if (!s) return <button className="pcard pad psealed" onClick={open}><Ico n="mail" s={34} /><span><b className="h2">Sealed dare</b><em>Go outside first, then open it.</em></span></button>;
  return (
    <div className="pcard pad">
      <h2 className="h2">Sealed dare</h2><p className="pbig">{SEALED[s.i].text}</p><p className="psub">Say: "{SEALED[s.i].say}"</p>
      {s.done ? <p className="okmsg" style={{ margin: 0 }}>Done ✓ A new one comes tomorrow.</p> : <button className="pbtn gold" onClick={done}>I did it</button>}
    </div>
  );
}
function MysteryCard({ state, today, tick, commit }) {
  const m = state.mystery?.date === today ? state.mystery : null;
  const ready = wday(today) === 6 && tick.mins >= 15 * 60;
  const start = () => commit({ mystery: newMystery(today) });
  return (
    <div className="pcard pad">
      <div className="row-between"><h2 className="h2">Mystery Saturday</h2>{!m && !ready && <span className="pside">Opens {wday(today) === 6 ? 'today' : 'Sat'}, 3 PM</span>}</div>
      {!m ? (
        <>
          <div className="penv">{[0, 1, 2, 3, 4].map((x) => <i key={x}><Ico n="mail" s={30} /></i>)}</div>
          <p className="psub">Five envelopes, one evening out. Each opens after the last is done.</p>
          <button className={`pbtn ${ready ? 'gold' : 'line'}`} onClick={start}>{ready ? 'Open the first envelope' : 'Do it tonight instead'}</button>
        </>
      ) : (
        <>
          <div>{m.steps.map((t, i) => (i > m.at ? <div key={i} className="mstep off"><i><Ico n="mail" s={18} /></i><span>Sealed</span></div> : <div key={i} className={`mstep ${i < m.at ? 'old' : ''}`}><i>{i < m.at ? '✓' : i + 1}</i><span>{t}</span></div>))}</div>
          {m.at < m.steps.length ? <button className="pbtn gold" onClick={() => commit({ mystery: { ...m, at: m.at + 1 } })}>{m.at === m.steps.length - 1 ? 'Done. What a night' : 'Done. Open the next one'}</button> : <p className="okmsg" style={{ margin: 0 }}>That was your Mystery Saturday.</p>}
        </>
      )}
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
const MOODS = [[1, '#FF6B6B', 'Rough'], [2, '#FFA94D', 'Meh'], [3, '#8A92A0', 'Okay'], [4, '#5AA9D6', 'Good'], [5, '#3ECF8E', 'Great']];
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
      <Peek her={reviewCoach(score)} />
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

// One voice for each woman.
function HerVoices({ commit }) {
  const [v, setV] = useState(() => Object.fromEntries(COACHES.map((c) => [c.who, herVoice(c.who)])));
  const [list, setList] = useState([]);
  useEffect(() => { fetch('/api/tts', { headers: { 'x-coach-key': localStorage.getItem('coachKey') || '' } }).then((r) => r.json()).then((d) => setList((d.voices || []).filter((x) => /female/.test(x[1])))).catch(() => {}); }, []);
  const hello = { tara: 'You planned it. Now open it.', maya: 'Stop thinking. She does not bite.', zoya: 'I believe in you. Just say hi.', rhea: 'Ten done! Do not stop now!' };
  const pick = (who, id) => { const n = { ...v, [who]: id }; setV(n); try { localStorage.setItem('herVoices', JSON.stringify(n)); } catch {} commit({ settings: { herVoices: n } }); speakHer({ who, say: hello[who] }, true); };
  return (
    <div className="card"><h2 className="h2">Their voices</h2><p className="hint" style={{ marginTop: 4 }}>Pick one and she says a line. Only her ready-made words go to Cloudflare, nothing about you.</p>
      {COACHES.map((c) => <div key={c.who} className="hvoice"><label htmlFor={`v-${c.who}`}>{c.name}</label><select id={`v-${c.who}`} value={v[c.who]} onChange={(e) => pick(c.who, e.target.value)}>{list.length ? list.map(([id, name]) => <option key={id} value={id}>{name.replace(' · female', '')}</option>) : <option value={v[c.who]}>{v[c.who].split(':')[1]}</option>}</select><button className="btn ghost" onClick={() => speakHer({ who: c.who, say: hello[c.who] }, true)}>Hear</button></div>)}
    </div>
  );
}

// Push notifications, like Will You: needs the app on the Home Screen (iOS 16.4+).
function b64ToBytes(b64) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}
async function turnOnPush(api, info) {
  if (!info?.ready) throw new Error('Not set up on the server yet: add the VAPID keys in Vercel (see the setup guide).');
  const p = await Notification.requestPermission();
  if (p !== 'granted') throw new Error('Notifications were not allowed. Turn them on in iPhone Settings → Notifications → Coach.');
  const reg = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(info.publicKey) });
  return api('/api/push', { method: 'POST', body: JSON.stringify({ subscription: sub.toJSON() }) });
}
const canPush = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
// Every time the app opens: if you allowed notifications but this phone is no longer connected, connect it again. No test message.
async function keepPush(api) {
  if (!canPush() || Notification.permission !== 'granted') return;
  try {
    const info = await api('/api/push');
    if (!info.ready) return;
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(info.publicKey) });
    await api('/api/push', { method: 'POST', body: JSON.stringify({ subscription: sub.toJSON(), quiet: true }) });
  } catch {}
}
// Now page: only shows when reminders cannot reach you.
const lateCheck = (info) => info?.last > 0 && Date.now() - info.last > 20 * 60000;
function PushFix({ api, setToast }) {
  const [info, setInfo] = useState(null);
  const [gone, setGone] = useState(false);
  useEffect(() => { if (canPush()) api('/api/push').then(setInfo).catch(() => {}); }, [api]);
  if (!info?.ready || gone) return null;
  const off = Notification.permission !== 'granted' || !info.devices, late = !off && lateCheck(info);
  if (!off && !late) return null;
  return (
    <div className="pushfix"><span><b>{off ? 'Task reminders are off' : 'Task reminders have stopped'}</b>{late && <em>The 5-minute check last ran {agoOf(info.last)}. See You → Settings → Notifications.</em>}</span>
      {off && <button onClick={() => turnOnPush(api, info).then(() => { setGone(true); setToast('Reminders are on.'); }).catch((e) => setToast(e.message))}>Turn on</button>}</div>
  );
}
const agoOf = (at) => { const m = Math.max(0, Math.round((Date.now() - at) / 60000)); return m < 1 ? 'just now' : m < 90 ? `${m} min ago` : m < 2880 ? `${Math.round(m / 60)} hours ago` : `${Math.round(m / 1440)} days ago`; };
function PushCard({ api }) {
  const [all, setAll] = useState(false);
  const [info, setInfo] = useState(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const supported = typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const perm = supported ? Notification.permission : 'unsupported';
  useEffect(() => { api('/api/push').then(setInfo).catch(() => {}); }, [api]);
  async function enable() {
    setBusy(true); setMsg('');
    try {
      const r = await turnOnPush(api, info);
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
      {info?.ready && <div className="vcheck">
        <p className="vnow" style={{ marginTop: 14 }}>{!info.last ? <><b>No check yet.</b> It should run every 5 minutes. Look again in a while.</> : lateCheck(info) ? <><b>The check has stopped.</b> Last one was {agoOf(info.last)}. Open Supabase, then Integrations → Cron, and see if “coach-tick” is there and running.</> : <><b>Working.</b> Last check {agoOf(info.last)}.</>}</p>
        {[...(info.log || [])].reverse().slice(0, all ? 40 : 6).map((e) => <div key={e.at + e.id} className={`vrow ${e.ok ? 'ok' : ''}`}><b>{nice(e.hm)}</b><span>{e.ok ? 'Sent' : 'Not sent'}<em>{e.title}{e.why ? `. ${e.why}.` : ''}</em></span></div>)}
        {info.log?.length > 6 && <button className="link" onClick={() => setAll(!all)}>{all ? 'Less' : 'More'}</button>}
      </div>}
    </div>
  );
}

// Did the hourly voice speak today, and if not, why? Straight from the server's own list.
function VoiceCheck({ api }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [all, setAll] = useState(false);
  const load = () => { setErr(''); api('/api/hourly?log=1').then(setD).catch((e) => setErr(e.message)); };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (err) return <div className="card"><h2 className="h2">Hourly voice</h2><p className="hint">{err}</p></div>;
  if (!d) return <div className="card"><h2 className="h2">Hourly voice</h2><p className="hint">Checking...</p></div>;
  const today = d.log.filter((e) => e.date === d.now.date), first = d.log[0];
  const hour = (e) => +e.hm.slice(0, 2);
  const upTo = +d.now.hm.slice(0, 2) < 4 ? 22 : Math.min(22, +d.now.hm.slice(0, 2)); // between midnight and 4 AM it is still the same day
  // An hour with no entry means the iPhone never asked. Only hours after the first check we ever saw count.
  const from = first ? (first.date === d.now.date ? hour(first) : 8) : 99;
  const rows = [...today.map((e) => ({ ...e, h: hour(e) })), ...Array.from({ length: 24 }, (_, h) => h).filter((h) => h >= Math.max(8, from) && h <= upTo && !today.some((e) => hour(e) === h)).map((h) => ({ h, hm: `${String(h).padStart(2, '0')}:00`, gone: true }))]
    .sort((a, b) => toMin(b.hm) - toMin(a.hm));
  const how = { light: 'Spoke, in the simple voice', bell: 'Bells and a notification', device: "Spoke, in the iPhone's voice" };
  return (
    <div className="card vcheck">
      <div className="row-between"><h2 className="h2">Hourly voice</h2><button className="btn ghost xs" onClick={load}>Refresh</button></div>
      <p className="vnow">{d.next ? <><b>If your iPhone asks now, it says:</b> {d.next}</> : <><b>If your iPhone asks now, it stays quiet:</b> {d.why.toLowerCase()}.</>}</p>
      {d.voice !== 'good' && <p className="hint">{d.voice === 'light' ? "Today's good voice is used up. A simpler one speaks until tomorrow." : 'No voice left today. You get two bells and a notification instead.'}</p>}
      {!first ? <p className="hint">Your iPhone has not asked yet since this update. Look again after the next full hour.</p>
        : rows.length === 0 ? <p className="hint">Nothing yet today.</p>
          : (all ? rows : rows.slice(0, 5)).map((e) => (
            <div key={e.hm + (e.at || '')} className={`vrow ${e.gone ? 'gone' : e.say ? 'ok' : ''}`}><b>{nice(e.hm)}</b><span>{e.gone ? 'Your iPhone did not ask' : e.say ? <>{how[e.by] || 'Spoke'}<em>{e.say}</em></> : <>Quiet<em>{e.why}</em></>}</span></div>
          ))}
      {rows.length > 5 && <button className="link" onClick={() => setAll(!all)}>{all ? 'Less' : `${rows.length - 5} more`}</button>}
      {rows.some((e) => e.gone) && <p className="hint">Did not ask: the shortcut did not run on the iPhone. Open Shortcuts → Automation, tap that hour, and choose Run Immediately.</p>}
    </div>
  );
}

function Settings({ state, commit, keyVal, voice, toggleVoice, onClose, api }) {
  const [links, setLinks] = useState(false);
  const [ai, setAi] = useState(false);
  const saved = state.profile.style === 'mix' ? 'mix' : styleKey(state.profile.style);
  const todays = styleKey(state.profile.style, clock().date);
  const pickStyle = (id) => { commit({ profile: { style: id } }); const k = styleKey(id, clock().date); speak(`${styleLine(k, 'open', { t: 'one small task' })} ${styleLine(k, 'push')}`, herVoice(hostOf(k).who)); };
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
    <div className="overlay" role="dialog" aria-label="Settings">
      <div className="setbar"><h1 className="h1">Settings</h1><button onClick={onClose}>Done</button></div>
      <div className="setscroll"><div className="wrap">
        <VoiceCheck api={api} />
        <PushCard api={api} />

        <div className="card">
          <h2 className="h2">Coach style</h2>
          <p className="hint" style={{ marginTop: 4 }}>Your four coaches play these parts. The style is how she talks, for tasks, Start, done and mornings. Tap one to hear her.</p>
          <button className={`choice ${saved === 'mix' ? 'on' : ''}`} onClick={() => pickStyle('mix')}>
            <b>🎲 Surprise me: a new coach every day</b><span className="hint">Today: {hostOf(styleKey('mix', clock().date)).name} as {STYLES[styleKey('mix', clock().date)].name}.</span>
          </button>
          {STYLE_KEYS.map((id) => (
            <button key={id} className={`choice ${saved === id ? 'on' : ''}`} onClick={() => pickStyle(id)}>
              <b>{hostOf(id).name}: {STYLES[id].name}{saved === 'mix' && todays === id ? ' · today' : ''}</b><span className="hint">{STYLES[id].desc}</span>
            </button>
          ))}
        </div>

        <VoiceSettings commit={commit} />
        <HerVoices commit={commit} />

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
            <p style={{ margin: '12px 0 4px' }}><Tag ai /> When you plan: project names, task names, what you type in the plan box, your usual wake and sleep times. When you tap Make steps: those goals. At the end of the day: your wins. When you tap Suggest better lines in Play: what you wrote about that one chat.</p>
            <p style={{ margin: '8px 0 0' }}><Tag /> Name, mission, notes, ideas, distractions, everything else in Play, and sleep log. Never sent to Gemini.</p>
            <p className="hint">Gemini's free tier may use what it gets to improve Google's products.</p>
          </>}
        </div>
      </div></div>
      <div className="setfoot"><button className="btn primary" onClick={onClose}>Done</button></div>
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
    <div className="you">
      <div className="row-between"><h1 className="h1">You</h1><button className="btn ghost xs" onClick={() => setSettings(true)}>⚙ Settings</button></div>

      <CoachesCard state={state} today={today} />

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
    </div>
  );
}
