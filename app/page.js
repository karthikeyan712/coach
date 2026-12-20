'use client';
import { useEffect, useRef, useState, useCallback } from 'react';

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
function speak(text) {
  if (!text || typeof window === 'undefined' || !window.speechSynthesis) return;
  const p = { rate: 1, pitch: 1.05, ...voicePrefs() };
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = pickVoice(window.speechSynthesis.getVoices(), p.name);
  u.rate = p.rate;
  u.pitch = p.pitch;
  window.speechSynthesis.speak(u);
}

// ---------- Small parts ----------
function Mic({ value, onChange }) {
  const [on, setOn] = useState(false);
  const [msg, setMsg] = useState('');
  const rec = useRef(null);
  const base = useRef('');
  const hint = 'Tip: you can also tap the 🎤 key on your iPhone keyboard.';
  function toggle() {
    if (on) { rec.current?.stop(); return; }
    const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SR) { setMsg(`Voice typing isn't available here. ${hint}`); return; }
    const r = new SR();
    r.lang = 'en-IN'; r.interimResults = true; r.continuous = true;
    base.current = value ? value.trim() + ' ' : '';
    r.onresult = (e) => { let t = ''; for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; onChange(base.current + t); };
    r.onerror = (e) => { setOn(false); setMsg(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? `Microphone is blocked for this app. ${hint}` : `Voice didn't work. ${hint}`); };
    r.onend = () => setOn(false);
    rec.current = r;
    try { r.start(); setOn(true); setMsg(''); } catch { setMsg(hint); }
  }
  return (
    <>
      <button type="button" className={`icon-btn ${on ? 'rec' : ''}`} onClick={toggle} aria-label="Speak">{on ? '⏹' : '🎤'}</button>
      {msg && <div className="muted" style={{ flexBasis: '100%', marginTop: 6 }}>{msg}</div>}
    </>
  );
}
function VoiceArea({ value, onChange, placeholder, tall }) {
  return (
    <div className="row nowrap" style={{ alignItems: 'flex-start' }}>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} style={tall ? { minHeight: 140 } : undefined} />
      <Mic value={value} onChange={onChange} />
    </div>
  );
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
        <div className="row nowrap"><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Film reel for the dating app" /><Mic value={title} onChange={setTitle} /></div>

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

        <label>First small step (optional)</label>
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
  const [busy, setBusy] = useState('');
  const [tick, setTick] = useState(clock());
  const [voice, setVoice] = useState(false);
  const [editing, setEditing] = useState(null);
  const [showTomorrow, setShowTomorrow] = useState(false);
  const lastSpoken = useRef('');
  const wake = useRef(null);

  useEffect(() => { setKey(localStorage.getItem('coachKey') || ''); }, []);
  useEffect(() => { const t = setInterval(() => setTick(clock()), 15000); return () => clearInterval(t); }, []);
  useEffect(() => { window.speechSynthesis?.getVoices(); }, []);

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

  useEffect(() => {
    if (!voice || !current || silentOn(state?.settings)) return;
    if (lastSpoken.current === current.id) return;
    lastSpoken.current = current.id;
    speak(`It's ${nice(tick.hm)}. Time for ${current.title}. ${current.detail || ''}`);
  }, [voice, current, tick.hm, state?.settings]);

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
      if (patch.settings) st.settings = { ...st.settings, ...patch.settings };
      if (patch.profile) st.profile = { ...st.profile, ...patch.profile };
      if (typeof patch.courageLevel === 'number') st.courageLevel = Math.min(10, Math.max(1, patch.courageLevel));
      return { ...x, state: st };
    });
    await api('/api/state', { method: 'PUT', body: JSON.stringify(patch) }).catch((e) => setErr(e.message));
  }

  const setBlock = (date, id, p) => { const d = dayOf(date); commit({ days: [{ ...d, blocks: d.blocks.map((b) => (b.id === id ? { ...b, ...p } : b)) }] }); };
  const removeBlock = (date, b) => {
    const d = dayOf(date);
    commit({ days: [{ ...d, blocks: d.blocks.filter((x) => x.id !== b.id), skipRoutines: b.routineId ? [...(d.skipRoutines || []), b.routineId] : d.skipRoutines || [] }] });
  };
  const toggleCourage = (id) => { const d = dayOf(today); commit({ days: [{ ...d, courage: d.courage.map((c) => (c.id === id ? { ...c, done: !c.done } : c)) }] }); };

  // Put a routine's tasks into today and tomorrow (replacing any unfinished copies).
  function routineDays(routines) {
    return [today, tomorrow].map((date) => {
      const d = dayOf(date);
      // Drop unfinished copies of routines that no longer exist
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

  // Open the editor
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
      commit({ inbox: [...(inboxAfter || state.inbox), { id: uid(), text: r.title, important: r.important, done: false, created: Date.now() }] });
    } else if (ed.isNew && r.days.length) {
      saveRoutine({ id: uid(), title: r.title, detail: r.detail, start: r.start, end: r.end, important: r.important, days: r.days }, extra);
    } else {
      const date = r.when === 'tomorrow' ? tomorrow : today;
      const blk = { type: 'work', done: false, source: 'manual', ...ed.block, title: r.title, detail: r.detail, start: r.start, end: r.end, important: r.important, id: ed.block.id || uid() };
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

  async function action(path, label) {
    setBusy(label);
    try { const r = await api(path, { method: 'POST' }); if (!silentOn(state?.settings)) speak(r.say); else alert(r.say); await load(); }
    catch (e) { setErr(e.message); }
    setBusy('');
  }

  if (key === null) return null;
  if (!key) {
    return (
      <div className="wrap" style={{ paddingTop: 60 }}>
        <h1 style={{ fontSize: 34 }}>Coach</h1>
        <p className="muted">Your personal coach and co-founder. Enter the APP_SECRET you set on Vercel.</p>
        <input type="password" value={keyInput} onChange={(e) => setKeyInput(e.target.value)} placeholder="Secret" />
        <button className="btn primary big" style={{ marginTop: 12 }} onClick={() => { localStorage.setItem('coachKey', keyInput); setKey(keyInput); }}>Unlock</button>
      </div>
    );
  }
  if (!state) return <div className="wrap center" style={{ paddingTop: 80 }}>{err ? <p className="err">{err}</p> : <span className="spin">◐</span>}</div>;

  const shared = { state, today, tomorrow, dayOf, tick, current, setBlock, removeBlock, editBlock, openNew, editRoutine, toggleCourage, commit, api, load, setErr, setTab };
  return (
    <>
      <div className="wrap">
        {err && <p className="err" onClick={() => setErr('')}>{err} ✕</p>}
        {tab === 'now' && <NowTab {...shared} {...{ action, busy }} />}
        {tab === 'plan' && <PlanTab {...shared} {...{ setEditing, showTomorrow, setShowTomorrow }} />}
        {tab === 'coach' && <CoachTab {...shared} goTomorrow={() => { setShowTomorrow(true); setTab('plan'); }} />}
        {tab === 'you' && <YouTab {...shared} keyVal={key} ladder={data.ladder || []} {...{ voice, toggleVoice }} />}
      </div>
      {editing && <TaskEditor key={editing.block.id || 'new'} editing={editing} onSave={saveEdit} onDelete={deleteEdit} onClose={() => setEditing(null)} />}
      <nav className="tabs">
        {[['now', '◉', 'Now'], ['plan', '☰', 'Plan'], ['coach', '✦', 'Coach'], ['you', '●', 'You']].map(([id, i, l]) => (
          <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}><span className="i">{i}</span>{l}</button>
        ))}
      </nav>
    </>
  );
}

// Silent switch: also stops the spoken Shortcuts
function SilentSwitch({ settings, commit }) {
  const [open, setOpen] = useState(false);
  const on = silentOn(settings);
  const set = (hours) => { commit({ settings: { quiet: true, quietUntil: hours ? Date.now() + hours * 3600000 : null } }); setOpen(false); };
  const until = settings.quietUntil ? new Date(settings.quietUntil).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: TZ }).toUpperCase() : '';
  return (
    <div className="silent">
      <button className={`silent-btn ${on ? 'on' : ''}`} onClick={() => (on ? commit({ settings: { quiet: false, quietUntil: null } }) : setOpen(!open))}>
        {on ? `🔇 Silent${until ? ` until ${until}` : ''} · tap to turn off` : '🔊 Voice reminders on'}
      </button>
      {open && !on && (
        <div className="silent-opts">
          <span className="muted">Go silent for:</span>
          <button className="pill" onClick={() => set(1)}>1 hour</button>
          <button className="pill" onClick={() => set(3)}>3 hours</button>
          <button className="pill" onClick={() => set(0)}>Until I turn it off</button>
        </div>
      )}
    </div>
  );
}

// ---------- NOW ----------
function NowTab({ state, today, dayOf, tick, current, setBlock, editBlock, toggleCourage, commit, action, busy, setTab }) {
  const day = dayOf(today);
  const blocks = sortBlocks(day.blocks);
  const next = blocks.find((b) => toMin(b.start) > tick.mins);
  const greet = tick.mins < 720 ? 'Good morning' : tick.mins < 1020 ? 'Good afternoon' : 'Good evening';
  const doneCount = blocks.filter((b) => b.done).length;
  const missed = blocks.filter((b) => !b.done && toMin(b.end) <= tick.mins && !['break', 'meal'].includes(b.type));
  missed.sort((a, b) => (b.important ? 1 : 0) - (a.important ? 1 : 0));

  return (
    <>
      <SilentSwitch settings={state.settings} commit={commit} />
      <div className="top">
        <div><h1>{greet}, {state.profile.name}</h1><div className="sub">{nice(tick.hm)} · {blocks.length ? `${doneCount} of ${blocks.length} done today` : 'not planned yet'}</div></div>
      </div>

      {!blocks.length ? (
        <div className="card now">
          <div className="label">START HERE</div>
          <div className="title">Don't think. Plan.</div>
          <div className="detail">Two minutes. Tell me what's on your mind and I'll lay out the day so you just follow it.</div>
          <button className="btn primary big" style={{ marginTop: 14 }} onClick={() => setTab('plan')}>Plan my day →</button>
        </div>
      ) : (
        <>
          {missed.length > 0 && (
            <div className="section">
              <div className="section-title">Still open from earlier</div>
              {missed.map((b) => (
                <div key={b.id} className={`mini ${b.important ? 'imp' : ''}`}>
                  <Box on={b.done} onClick={() => setBlock(today, b.id, { done: true })} />
                  <div className="mini-body" onClick={() => editBlock(today, b)}>
                    <div className="mini-title">{b.important && <span className="star-ic">★</span>}{b.title}</div>
                    <div className="mini-time">{b.important ? "Must do. Don't skip this one." : `Was ${range(b)}`}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {current ? (
            <div className={`card now ${current.done ? 'is-done' : ''}`}>
              <div className="label">RIGHT NOW · {range(current)}{current.important && <span className="imp-tag">★ MUST DO</span>}</div>
              <div className="title">{current.title}</div>
              {current.detail && <div className="detail">First step: {current.detail}</div>}
              <div className="finish">{current.done ? '✓ Done. Nice. Breathe, then the next one.' : `Finish by ${nice(current.end)}`}</div>
              <div className="row" style={{ marginTop: 14 }}>
                <button className={`btn ${current.done ? 'ghost' : 'good'}`} onClick={() => setBlock(today, current.id, { done: !current.done })}>{current.done ? 'Undo' : '✓ Done'}</button>
                <button className="btn ghost" style={{ flex: 'none', width: 60 }} onClick={() => speak(`${current.title}. ${current.detail || ''}`)}>🔊</button>
              </div>
            </div>
          ) : (
            <div className="card now">
              <div className="label">FREE TIME</div>
              <div className="title">{next ? 'Short gap' : 'Day complete'}</div>
              <div className="detail">{next ? `Clear one small task until ${nice(next.start)}, not your phone.` : 'Do your 2-minute review in the Coach tab, then check tomorrow in Plan.'}</div>
            </div>
          )}

          {next && (
            <div className="section">
              <div className="section-title">Up next</div>
              <div className="mini next" onClick={() => editBlock(today, next)}>
                <div className="mini-when">{nice(next.start)}</div>
                <div className="mini-body">
                  <div className="mini-title">{next.important && <span className="star-ic">★</span>}{next.title}</div>
                  {next.detail && <div className="mini-time">{next.detail}</div>}
                </div>
              </div>
              <button className="link" onClick={() => setTab('plan')}>See the full day →</button>
            </div>
          )}
        </>
      )}

      <button className="btn bad big" style={{ marginTop: 8 }} disabled={!!busy} onClick={() => action('/api/distracted', 'distracted')}>
        {busy === 'distracted' ? '…' : "I'm getting distracted"}
      </button>
      <p className="muted center" style={{ margin: '6px 0 16px' }}>Press it the moment you catch yourself. No judgement.</p>

      {day.courage?.length > 0 && (
        <div className="card">
          <h3>Today's courage challenge</h3>
          {day.courage.map((c) => (
            <div key={c.id} className={`check ${c.done ? 'done' : ''}`}>
              <Box on={c.done} onClick={() => toggleCourage(c.id)} />
              <div className="txt">{c.text}</div>
            </div>
          ))}
          <p className="muted">Tick it when you've done it. Small social reps every day make approaching people feel normal.</p>
        </div>
      )}
    </>
  );
}

// ---------- PLAN ----------
function Timeline({ date, blocks, tick, isToday, setBlock, removeBlock, editBlock }) {
  if (!blocks.length) return <p className="muted">Nothing yet. Let the AI plan it, or add tasks yourself.</p>;
  return blocks.map((b) => {
    const isCur = isToday && toMin(b.start) <= tick.mins && tick.mins < toMin(b.end);
    const late = isToday && !b.done && toMin(b.end) <= tick.mins;
    return (
      <div key={b.id} className={`blk ${isCur ? 'cur' : ''} ${b.done ? 'done' : ''} ${late ? 'late' : ''}`}>
        <Box on={b.done} onClick={() => setBlock(date, b.id, { done: !b.done })} />
        <div className="blk-body" onClick={() => editBlock(date, b)}>
          <div className="blk-time">{range(b)}{isCur && <span className="now-dot">NOW</span>}{b.routineId && <span className="rep">↻</span>}</div>
          <div className="ti">{b.title}</div>
          {b.detail && <div className="de">{b.detail}</div>}
        </div>
        <Star on={b.important} onClick={() => setBlock(date, b.id, { important: !b.important })} />
        <button className="x" aria-label="Delete" onClick={() => confirm(`Delete "${b.title}"?`) && removeBlock(date, b)}>✕</button>
      </div>
    );
  });
}

function AiPlanBox({ which, hasTasks, api, load, setErr, silent }) {
  const [extra, setExtra] = useState('');
  const [busy, setBusy] = useState(false);
  async function plan() {
    if (hasTasks && which === 'today' && !confirm('Re-plan the rest of today? Tasks you added yourself, your routine and finished tasks stay. The AI replaces the rest.')) return;
    setBusy(true);
    try { const r = await api('/api/plan', { method: 'POST', body: JSON.stringify({ extra, which }) }); await load(); if (!silent && which === 'today') speak(r.day.briefing); setExtra(''); }
    catch (e) { setErr(`Planning failed: ${e.message}`); }
    setBusy(false);
  }
  return (
    <div className="aibox">
      <VoiceArea value={extra} onChange={setExtra} placeholder={which === 'today' ? "Anything about today? What's urgent, how you feel…" : 'Anything about tomorrow? Meetings, plans…'} />
      <button className="btn primary" style={{ width: '100%', marginTop: 8 }} disabled={busy} onClick={plan}>
        {busy ? 'Planning…' : `✦ ${which === 'today' ? (hasTasks ? 'Re-plan rest of today with AI' : 'Plan today with AI') : 'Plan tomorrow with AI'}`}
      </button>
    </div>
  );
}

function MorningMessage({ day, commit }) {
  const [text, setText] = useState(day.briefing || '');
  const [saved, setSaved] = useState(false);
  useEffect(() => { setText(day.briefing || ''); }, [day.briefing]);
  return (
    <div style={{ marginTop: 14 }}>
      <div className="section-title">Morning message</div>
      <p className="muted" style={{ marginTop: 0 }}>Your phone reads this out with the morning shortcut. Edit it if you like.</p>
      <VoiceArea value={text} onChange={(v) => { setText(v); setSaved(false); }} placeholder="Plan tomorrow with AI to get a message, or write your own." />
      <div className="row" style={{ marginTop: 8 }}>
        <button className="btn ghost" onClick={() => speak(text)}>🔊 Play</button>
        <button className="btn primary" onClick={() => { commit({ days: [{ ...day, briefing: text }] }); setSaved(true); }}>{saved ? 'Saved ✓' : 'Save message'}</button>
      </div>
    </div>
  );
}

function PlanTab({ state, today, tomorrow, dayOf, tick, setBlock, removeBlock, editBlock, openNew, commit, api, load, setErr, setEditing, showTomorrow, setShowTomorrow }) {
  const [task, setTask] = useState('');
  const tDay = dayOf(today);
  const mDay = dayOf(tomorrow);
  const tBlocks = sortBlocks(tDay.blocks);
  const mBlocks = sortBlocks(mDay.blocks);
  const silent = silentOn(state.settings);
  const open = state.inbox.filter((t) => !t.done);
  const addToList = () => { if (!task.trim()) return; commit({ inbox: [...state.inbox, { id: uid(), text: task.trim(), done: false, created: Date.now() }] }); setTask(''); };
  const setInbox = (id, patch) => commit({ inbox: state.inbox.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
  const moveTo = (t, when) => {
    const s = when === 'today' ? Math.ceil((tick.mins + 1) / 15) * 15 : 10 * 60;
    setEditing({ isNew: true, when, block: { title: t.text, important: !!t.important, start: fromMin(s), end: fromMin(s + 60), fromInbox: t.id } });
  };
  const tl = { tick, setBlock, removeBlock, editBlock };

  return (
    <>
      <div className="top"><h1>Plan</h1></div>

      <div className="card">
        <div className="card-head"><h3>Today · {dateLabel(today)}</h3><button className="btn primary small" onClick={() => openNew('today')}>+ Add</button></div>
        <Timeline date={today} blocks={tBlocks} isToday {...tl} />
        <AiPlanBox which="today" hasTasks={tBlocks.length > 0} {...{ api, load, setErr, silent }} />
      </div>

      <div className="card">
        <button className="card-head plain" onClick={() => setShowTomorrow(!showTomorrow)}>
          <h3>Tomorrow · {dateLabel(tomorrow)} {mBlocks.length ? `(${mBlocks.length})` : ''}</h3><span className="chev">{showTomorrow ? '▾' : '▸'}</span>
        </button>
        {showTomorrow && (
          <div style={{ marginTop: 10 }}>
            <div className="row" style={{ justifyContent: 'flex-end', marginBottom: 6 }}><button className="btn primary small" onClick={() => openNew('tomorrow')}>+ Add</button></div>
            <Timeline date={tomorrow} blocks={mBlocks} {...tl} />
            <AiPlanBox which="tomorrow" hasTasks={mBlocks.length > 0} {...{ api, load, setErr, silent }} />
            <MorningMessage day={mDay} commit={commit} />
          </div>
        )}
      </div>

      <div className="card">
        <h3>All tasks ({open.length})</h3>
        <p className="muted" style={{ marginTop: 0 }}>Everything you need to do sometime. The AI picks from here when it plans, or tap Today / Tmrw to schedule one yourself.</p>
        <div className="row nowrap">
          <input value={task} onChange={(e) => setTask(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addToList()} placeholder="Add a task…" />
          <Mic value={task} onChange={setTask} />
          <button className="btn primary" style={{ flex: 'none' }} onClick={addToList}>Add</button>
        </div>
        <div style={{ marginTop: 8 }}>
          {open.map((t) => (
            <div key={t.id} className="check">
              <Box on={false} onClick={() => setInbox(t.id, { done: true })} />
              <div className="txt">{t.text}</div>
              <Star on={t.important} onClick={() => setInbox(t.id, { important: !t.important })} />
              <button className="tiny" onClick={() => moveTo(t, 'today')}>Today</button>
              <button className="tiny" onClick={() => moveTo(t, 'tomorrow')}>Tmrw</button>
              <button className="x" aria-label="Delete" onClick={() => commit({ inbox: state.inbox.filter((x) => x.id !== t.id) })}>✕</button>
            </div>
          ))}
          {!open.length && <p className="muted">Empty.</p>}
        </div>
      </div>
    </>
  );
}

// ---------- COACH ----------
const MOODS = [[1, '😩', 'Rough'], [2, '😕', 'Meh'], [3, '🙂', 'Okay'], [4, '😄', 'Good'], [5, '🔥', 'Crushed it']];
function CoachTab({ state, api, load, setErr, goTomorrow }) {
  const [msg, setMsg] = useState('');
  const [chat, setChat] = useState(state.chat || []);
  const [busy, setBusy] = useState(false);
  const [wins, setWins] = useState('');
  const [score, setScore] = useState(0);
  const [rev, setRev] = useState('');
  const endRef = useRef(null);
  const silent = silentOn(state.settings);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [chat]);

  async function send(text) {
    const m = (text || msg).trim(); if (!m) return;
    setChat((c) => [...c, { role: 'user', text: m }]); setMsg(''); setBusy(true);
    try { const r = await api('/api/coach', { method: 'POST', body: JSON.stringify({ message: m }) }); setChat((c) => [...c, { role: 'coach', text: r.reply }]); if (!silent) speak(r.reply); }
    catch (e) { setErr(e.message); }
    setBusy(false);
  }
  async function doReview() {
    if (!score) return setErr('Pick how the day went first.');
    setBusy(true);
    try { const r = await api('/api/review', { method: 'POST', body: JSON.stringify({ wins, score }) }); setRev(r.say); if (!silent) speak(r.say); load(); }
    catch (e) { setErr(e.message); }
    setBusy(false);
  }
  return (
    <>
      <div className="top"><div><h1>Coach</h1><div className="sub">Your coach and co-founder. Talk to it when you're stuck, scared or lazy.</div></div></div>
      <div className="card">
        <div style={{ maxHeight: 380, overflowY: 'auto' }}>
          {!chat.length && <p className="muted">Tell me what's in your head. We'll find the next small step together.</p>}
          {chat.map((m, i) => <div key={i} className={`msg ${m.role}`}>{m.text}{m.role === 'coach' && <button className="x" onClick={() => speak(m.text)}> 🔊</button>}</div>)}
          {busy && <div className="msg coach"><span className="spin">◐</span></div>}
          <div ref={endRef} />
        </div>
        <div style={{ height: 10 }} />
        <div className="row nowrap">
          <input value={msg} onChange={(e) => setMsg(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Message your coach…" />
          <Mic value={msg} onChange={setMsg} />
          <button className="btn primary" style={{ flex: 'none' }} disabled={busy} onClick={() => send()}>Send</button>
        </div>
      </div>

      <div className="card">
        <h3>Prefer to talk it out in ChatGPT?</h3>
        <p className="muted" style={{ marginTop: 0 }}>Opens a new ChatGPT voice chat on your phone. One-time setup: in Shortcuts, make a shortcut named <b>ChatGPT Voice</b> with the ChatGPT action "Voice Mode" (older iOS: "Start voice conversation").</p>
        <div className="row">
          <a className="btn primary" style={{ textDecoration: 'none', textAlign: 'center' }} href="shortcuts://run-shortcut?name=ChatGPT%20Voice">🎙 Open ChatGPT voice</a>
          <a className="btn ghost" style={{ textDecoration: 'none', textAlign: 'center' }} href="https://chatgpt.com/" target="_blank" rel="noreferrer">Open ChatGPT</a>
        </div>
      </div>

      <div className="card">
        <h3>End-of-day review (2 min)</h3>
        <p className="muted" style={{ marginTop: 0 }}>Do this before bed. Coach tells you what went well and one thing to fix tomorrow. Unfinished must-dos move to your task list.</p>
        <label>How did today go?</label>
        <div className="moods">
          {MOODS.map(([v, e, l]) => <button key={v} className={`mood ${score === v ? 'on' : ''}`} onClick={() => setScore(v)}><span>{e}</span>{l}</button>)}
        </div>
        <label>What did you get done? Any win counts.</label>
        <VoiceArea value={wins} onChange={setWins} placeholder="e.g. Filmed reel draft, gym, said hi to the café guy" />
        <button className="btn primary big" style={{ marginTop: 12 }} disabled={busy} onClick={doReview}>Review my day</button>
        {rev && <>
          <p style={{ lineHeight: 1.5 }}>{rev}</p>
          <button className="btn ghost big" onClick={goTomorrow}>Now plan tomorrow →</button>
        </>}
      </div>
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

function VoiceSettings() {
  const [voices, setVoices] = useState([]);
  const [prefs, setPrefs] = useState({ rate: 1, pitch: 1.05, ...voicePrefs() });
  useEffect(() => {
    const get = () => setVoices((window.speechSynthesis?.getVoices() || []).filter((v) => v.lang?.startsWith('en')));
    get();
    window.speechSynthesis?.addEventListener?.('voiceschanged', get);
    return () => window.speechSynthesis?.removeEventListener?.('voiceschanged', get);
  }, []);
  const update = (p) => { const n = { ...prefs, ...p }; setPrefs(n); localStorage.setItem('coachVoice', JSON.stringify(n)); };
  const chosen = pickVoice(voices, prefs.name);
  return (
    <div className="card">
      <h3>Voice</h3>
      <div className="hintbox" style={{ marginTop: 0 }}>
        <b>For the spoken reminders (Shortcuts):</b> this is where the good voice goes.
        <ol>
          <li>Open the Shortcuts app and open <b>What Now</b>.</li>
          <li>On the <b>Speak Text</b> block, tap the little arrow <b>▸</b> to show more options.</li>
          <li>Tap <b>Language</b> and choose <b>English (United States)</b>. Zoe is a US voice, so it only appears in that list.</li>
          <li>Tap <b>Voice</b> and choose <b>Zoe (Enhanced)</b>. Do the same in My Briefing.</li>
        </ol>
        If Zoe still doesn't show, restart your iPhone once after the download.
      </div>
      <label>Voice inside this app</label>
      <select value={chosen?.name || ''} onChange={(e) => update({ name: e.target.value })}>
        {voices.map((v) => <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>)}
      </select>
      <p className="muted">iPhone doesn't let web apps use downloaded voices like Zoe, so only the basic voices appear here. Speed and pitch help a little.</p>
      <div className="row">
        <div style={{ flex: 1 }}><label>Speed {prefs.rate.toFixed(2)}</label><input type="range" min="0.8" max="1.3" step="0.05" value={prefs.rate} onChange={(e) => update({ rate: +e.target.value })} style={{ padding: 0 }} /></div>
        <div style={{ flex: 1 }}><label>Pitch {prefs.pitch.toFixed(2)}</label><input type="range" min="0.8" max="1.4" step="0.05" value={prefs.pitch} onChange={(e) => update({ pitch: +e.target.value })} style={{ padding: 0 }} /></div>
      </div>
      <button className="btn ghost" style={{ width: '100%', marginTop: 12 }} onClick={() => speak("Let's go! Two minutes on the task, and the rest takes care of itself.")}>🔊 Test voice</button>
    </div>
  );
}

function Settings({ state, commit, ladder, keyVal, voice, toggleVoice, onClose }) {
  const [links, setLinks] = useState(false);
  const style = styleKey(state.profile.style);
  const lvl = state.courageLevel || 1;
  const base = typeof window !== 'undefined' ? window.location.origin : '';
  const urls = [
    ['What now? (spoken check-ins)', `/api/now?k=${keyVal}`],
    ['Morning briefing', `/api/plan?k=${keyVal}`],
    ['Done (marks current task done)', `/api/done?k=${keyVal}`],
    ["I'm distracted", `/api/distracted?k=${keyVal}`],
    ['Add task (POST JSON {"text": "…"})', `/api/add?k=${keyVal}`],
  ];
  return (
    <div className="overlay">
      <div className="wrap">
        <div className="top"><h1>Settings</h1><button className="btn ghost small" onClick={onClose}>Done</button></div>

        <div className="card">
          <h3>Coach style</h3>
          <p className="muted" style={{ marginTop: 0 }}>How your coach talks in briefings, reminders, chat and reviews.</p>
          {STYLE_OPTIONS.map(([id, name, desc]) => (
            <button key={id} className={`choice ${style === id ? 'on' : ''}`} onClick={() => commit({ profile: { style: id } })}>
              <b>{name}</b><span className="muted">{desc}</span>
            </button>
          ))}
        </div>

        <VoiceSettings />

        <div className="card">
          <h3>Courage challenge</h3>
          <p className="muted" style={{ marginTop: 0 }}>Every day you get one small social challenge. It starts easy and gets harder as you get comfortable. Do it 3 days in a row and you move up a level automatically.</p>
          <div className="level"><b>Level {lvl} of {ladder.length || 10}</b><div>{ladder[lvl - 1] || ''}</div></div>
          <div className="row" style={{ marginTop: 10 }}>
            <button className="btn" disabled={lvl <= 1} onClick={() => commit({ courageLevel: lvl - 1 })}>← Easier</button>
            <button className="btn" disabled={lvl >= (ladder.length || 10)} onClick={() => commit({ courageLevel: lvl + 1 })}>Harder →</button>
          </div>
        </div>

        <div className="card">
          <div className="toggle">
            <div><b>Speak while the app is open</b><div className="muted">Reads each task out as it starts, but only while Coach is open on screen. Your Shortcuts already do this when the app is closed, so you can leave it off.</div></div>
            <button className={`sw ${voice ? 'on' : ''}`} onClick={toggleVoice} />
          </div>
        </div>

        <div className="card">
          <button className="card-head plain" onClick={() => setLinks(!links)}><h3>Shortcut links</h3><span className="chev">{links ? '▾' : '▸'}</span></button>
          {links && <div style={{ marginTop: 10 }}>
            <p className="muted" style={{ marginTop: 0 }}>Only needed when setting up a new shortcut. They contain your password, so don't share them.</p>
            {urls.map(([label, u]) => <CopyLink key={u} label={label} text={base + u} />)}
          </div>}
        </div>
      </div>
    </div>
  );
}

function YouTab({ state, commit, editRoutine, ladder, keyVal, voice, toggleVoice }) {
  const [p, setP] = useState(state.profile);
  const [saved, setSaved] = useState(false);
  const [settings, setSettings] = useState(false);
  const set = (k) => (v) => { setP({ ...p, [k]: typeof v === 'string' ? v : v.target.value }); setSaved(false); };
  const routines = (state.routines || []).slice().sort((a, b) => toMin(a.start) - toMin(b.start));
  return (
    <>
      <div className="top"><h1>You</h1><button className="btn ghost small" onClick={() => setSettings(true)}>⚙ Settings</button></div>

      <div className="card">
        <h3>About you</h3>
        <label>Your name</label><input value={p.name} onChange={set('name')} />
        <label>Mission: why are you doing all this?</label>
        <VoiceArea value={p.mission} onChange={set('mission')} />
        <label>Goals, most important first</label>
        <p className="muted" style={{ margin: '0 0 6px' }}>The big things you're working towards over weeks and months. The AI turns these into daily tasks. Day-to-day to-dos go in Plan.</p>
        <VoiceArea value={p.goals} onChange={set('goals')} tall />
        <div className="row">
          <div style={{ flex: 1 }}><label>Wake up</label><input type="time" value={p.wake} onChange={set('wake')} /></div>
          <div style={{ flex: 1 }}><label>Sleep</label><input type="time" value={p.sleep} onChange={set('sleep')} /></div>
        </div>
        <label>Anything else the AI should know about your days?</label>
        <VoiceArea value={p.idealDay} onChange={set('idealDay')} placeholder="e.g. I focus best in the morning. Evenings are for going out." />
        <button className="btn primary big" style={{ marginTop: 14 }} onClick={() => { commit({ profile: p }); setSaved(true); }}>{saved ? 'Saved ✓' : 'Save'}</button>
      </div>

      <div className="card">
        <div className="card-head"><h3>Fixed routine</h3><button className="btn primary small" onClick={() => editRoutine(null)}>+ Add</button></div>
        <p className="muted" style={{ marginTop: 0 }}>Things you do on set days, like gym or lunch. They're added to each day's plan automatically, and the AI plans around them.</p>
        {routines.map((r) => (
          <div key={r.id} className="routine" onClick={() => editRoutine(r)}>
            <div className="routine-time">{nice(r.start)}<br /><span>{nice(r.end)}</span></div>
            <div style={{ flex: 1 }}>
              <div className="ti">{r.important && <span className="star-ic">★</span>}{r.title}</div>
              <div className="muted">{daysText(r.days)}</div>
            </div>
            <span className="chev">›</span>
          </div>
        ))}
        {!routines.length && <p className="muted">Nothing yet. Tap + Add, e.g. "Gym, 7–8 AM, Mon–Sat".</p>}
      </div>

      {settings && <Settings {...{ state, commit, ladder, keyVal, voice, toggleVoice }} onClose={() => setSettings(false)} />}
    </>
  );
}
