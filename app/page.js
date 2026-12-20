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
// 12-hour time: "9:00 PM"
function nice(hm) { if (!hm) return ''; let [h, m] = hm.split(':').map(Number); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return `${h}:${String(m).padStart(2, '0')} ${ap}`; }
const range = (b) => `${nice(b.start)} – ${nice(b.end)}`;
const sortBlocks = (bs) => (bs || []).slice().sort((a, b) => toMin(a.start) - toMin(b.start));

// ---------- Voice ----------
function voicePrefs() {
  if (typeof window === 'undefined') return {};
  try { return JSON.parse(localStorage.getItem('coachVoice') || '{}'); } catch { return {}; }
}
function pickVoice(voices, name) {
  if (name) { const v = voices.find((x) => x.name === name); if (v) return v; }
  const en = voices.filter((v) => v.lang?.startsWith('en'));
  return en.find((v) => /premium|enhanced|neural|natural/i.test(v.name)) || en.find((v) => v.lang === 'en-IN') || en[0] || null;
}
function speak(text, override) {
  if (!text || typeof window === 'undefined' || !window.speechSynthesis) return;
  const p = { rate: 1, pitch: 1.05, ...voicePrefs(), ...(override || {}) };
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

function Star({ on, onClick }) {
  return <button type="button" className={`star ${on ? 'on' : ''}`} onClick={onClick} aria-label="Must do">{on ? '★' : '☆'}</button>;
}
function Box({ on, onClick }) {
  return <button type="button" className={`box ${on ? 'on' : ''}`} onClick={onClick} aria-label="Done">{on ? '✓' : ''}</button>;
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

// Add / edit a task (pops up from the bottom)
function TaskEditor({ editing, onSave, onDelete, onClose }) {
  const b = editing.block;
  const [title, setTitle] = useState(b.title || '');
  const [detail, setDetail] = useState(b.detail || '');
  const [start, setStart] = useState(b.start || '');
  const [end, setEnd] = useState(b.end || '');
  const [important, setImportant] = useState(!!b.important);
  const [err, setErr] = useState('');
  function save() {
    if (!title.trim()) return setErr('Give the task a name.');
    if (start && end && toMin(end) <= toMin(start)) return setErr('End time must be after the start time.');
    if (start && !end) return setErr('Add an end time too.');
    onSave({ ...b, title: title.trim(), detail: detail.trim(), start, end, important });
  }
  function setStartKeepLength(v) {
    if (start && end && v) setEnd(fromMin(toMin(v) + (toMin(end) - toMin(start))));
    setStart(v);
  }
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head"><b>{editing.isNew ? 'Add a task' : 'Edit task'}</b><button className="x" onClick={onClose}>✕</button></div>
        <label>What</label>
        <div className="row nowrap"><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Film reel for the dating app" /><Mic value={title} onChange={setTitle} /></div>
        <label>First small step (optional)</label>
        <input value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="e.g. Write the hook line in Notes" />
        <div className="row">
          <div style={{ flex: 1 }}><label>From</label><input type="time" value={start} onChange={(e) => setStartKeepLength(e.target.value)} /></div>
          <div style={{ flex: 1 }}><label>To</label><input type="time" value={end} onChange={(e) => setEnd(e.target.value)} /></div>
        </div>
        {editing.allowNoTime && <p className="muted" style={{ marginTop: 6 }}>No time? Leave both empty and it goes to your task list. The AI fits it in next time you plan.</p>}
        <button type="button" className={`mustdo ${important ? 'on' : ''}`} onClick={() => setImportant(!important)}>
          <span>{important ? '★' : '☆'}</span>
          <div><b>Must do today</b><div className="muted">If you skip it, Coach keeps reminding you and moves it to tomorrow.</div></div>
        </button>
        {err && <p className="err">{err}</p>}
        <button className="btn primary big" style={{ marginTop: 14 }} onClick={save}>{editing.isNew ? 'Add task' : 'Save'}</button>
        {!editing.isNew && onDelete && <button className="btn ghost danger" style={{ width: '100%', marginTop: 8 }} onClick={() => confirm('Delete this task?') && onDelete(b)}>Delete task</button>}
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
  const day = state?.days?.[tick.date];
  const blocks = sortBlocks(day?.blocks);
  const current = blocks.find((b) => toMin(b.start) <= tick.mins && tick.mins < toMin(b.end));
  const next = blocks.find((b) => toMin(b.start) > tick.mins);

  useEffect(() => {
    if (!voice || !current || state?.settings?.quiet) return;
    if (lastSpoken.current === current.id) return;
    lastSpoken.current = current.id;
    speak(`It's ${nice(tick.hm)}. Time for ${current.title}. ${current.detail || ''}`);
  }, [voice, current, tick.hm, state?.settings?.quiet]);

  async function toggleVoice() {
    const on = !voice;
    setVoice(on);
    if (on) {
      speak("Okay. I'll talk you through the day while this screen is open.");
      lastSpoken.current = current?.id || '';
      try { wake.current = await navigator.wakeLock?.request('screen'); } catch {}
    } else { try { await wake.current?.release(); } catch {} }
  }

  async function saveDay(patch) {
    const d = { blocks: [], courage: [], bigThree: [], ...day, ...patch, date: tick.date };
    setData((x) => ({ ...x, state: { ...x.state, days: { ...x.state.days, [tick.date]: d } } }));
    await api('/api/state', { method: 'PUT', body: JSON.stringify({ day: d }) }).catch((e) => setErr(e.message));
  }
  async function savePart(patch) {
    setData((x) => ({ ...x, state: { ...x.state, ...patch, profile: { ...x.state.profile, ...(patch.profile || {}) }, settings: { ...x.state.settings, ...(patch.settings || {}) } } }));
    await api('/api/state', { method: 'PUT', body: JSON.stringify(patch) }).catch((e) => setErr(e.message));
  }

  // Task actions shared by Now and Plan
  const setBlock = (id, patch) => saveDay({ blocks: blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)) });
  const toggleCourage = (id) => saveDay({ courage: (day.courage || []).map((c) => (c.id === id ? { ...c, done: !c.done } : c)) });
  function openNew(prefill = {}) {
    const s = Math.ceil((tick.mins + 1) / 15) * 15;
    setEditing({ isNew: true, allowNoTime: true, block: { start: fromMin(s), end: fromMin(s + 30), ...prefill } });
  }
  function saveEdit(b) {
    if (!b.start) {
      // No time: goes to the task list
      savePart({ inbox: [...state.inbox, { id: uid(), text: b.title, important: b.important, done: false, created: Date.now() }] });
    } else if (b.id && blocks.some((x) => x.id === b.id)) {
      saveDay({ blocks: sortBlocks(blocks.map((x) => (x.id === b.id ? b : x))) });
    } else {
      saveDay({ blocks: sortBlocks([...blocks, { type: 'work', done: false, ...b, id: uid() }]) });
      if (b.fromInbox) savePart({ inbox: state.inbox.filter((t) => t.id !== b.fromInbox) });
    }
    setEditing(null);
  }
  function deleteBlock(b) { saveDay({ blocks: blocks.filter((x) => x.id !== b.id) }); setEditing(null); }
  const editBlock = (b) => setEditing({ isNew: false, block: b });

  async function action(path, label) {
    setBusy(label);
    try { const r = await api(path, { method: 'POST' }); if (!state?.settings?.quiet) speak(r.say); else alert(r.say); await load(); }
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

  const shared = { state, day, blocks, current, next, tick, setBlock, editBlock, openNew, toggleCourage, savePart, saveDay, api, load, setErr, setTab };
  return (
    <>
      <div className="wrap">
        {err && <p className="err" onClick={() => setErr('')}>{err} ✕</p>}
        {tab === 'now' && <NowTab {...shared} {...{ voice, toggleVoice, action, busy }} />}
        {tab === 'plan' && <PlanTab {...shared} {...{ setEditing }} />}
        {tab === 'coach' && <CoachTab {...shared} />}
        {tab === 'setup' && <SetupTab {...shared} keyVal={key} ladder={data.ladder || []} />}
      </div>
      {editing && <TaskEditor key={editing.block.id || 'new'} editing={editing} onSave={saveEdit} onDelete={deleteBlock} onClose={() => setEditing(null)} />}
      <nav className="tabs">
        {[['now', '◉', 'Now'], ['plan', '☰', 'Plan'], ['coach', '✦', 'Coach'], ['setup', '⚙', 'Setup']].map(([id, i, l]) => (
          <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}><span className="i">{i}</span>{l}</button>
        ))}
      </nav>
    </>
  );
}

// ---------- NOW ----------
function NowTab({ state, day, blocks, current, next, tick, setBlock, editBlock, toggleCourage, savePart, voice, toggleVoice, action, busy, setTab }) {
  const quiet = state.settings.quiet;
  const greet = tick.mins < 720 ? 'Good morning' : tick.mins < 1020 ? 'Good afternoon' : 'Good evening';
  const doneCount = blocks.filter((b) => b.done).length;
  const skip = ['break', 'meal'];
  const missed = blocks.filter((b) => !b.done && toMin(b.end) <= tick.mins && !skip.includes(b.type));
  missed.sort((a, b) => (b.important ? 1 : 0) - (a.important ? 1 : 0));
  const courage = day?.courage || [];

  return (
    <>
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
                  <Box on={b.done} onClick={() => setBlock(b.id, { done: true })} />
                  <div className="mini-body" onClick={() => editBlock(b)}>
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
                <button className={`btn ${current.done ? 'ghost' : 'good'}`} onClick={() => setBlock(current.id, { done: !current.done })}>{current.done ? 'Undo' : '✓ Done'}</button>
                <button className="btn ghost" onClick={() => editBlock(current)}>✎ Change</button>
                <button className="btn ghost" onClick={() => speak(`${current.title}. ${current.detail || ''}`)}>🔊</button>
              </div>
            </div>
          ) : (
            <div className="card now">
              <div className="label">FREE TIME</div>
              <div className="title">{next ? 'Short gap' : 'Day complete'}</div>
              <div className="detail">{next ? `Clear one small task until ${nice(next.start)}, not your phone.` : 'Do your 2-minute review in the Coach tab, then phone away.'}</div>
            </div>
          )}

          {next && (
            <div className="section">
              <div className="section-title">Up next</div>
              <div className="mini next" onClick={() => editBlock(next)}>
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

      {courage.length > 0 && (
        <div className="card">
          <h3>Today's courage challenge</h3>
          {courage.map((c) => (
            <div key={c.id} className={`check ${c.done ? 'done' : ''}`}>
              <Box on={c.done} onClick={() => toggleCourage(c.id)} />
              <div className="txt">{c.text}</div>
            </div>
          ))}
          <p className="muted">Tick it when you've done it. Small social reps every day make approaching people feel normal.</p>
        </div>
      )}

      <div className="card">
        <div className="toggle">
          <div><b>Talk to me while open</b><div className="muted">Only for when you're working with this app open on screen. It speaks when each task starts. Your Shortcuts already speak when the app is closed, so you can leave this off.</div></div>
          <button className={`sw ${voice ? 'on' : ''}`} onClick={toggleVoice} />
        </div>
        <div className="toggle" style={{ marginTop: 14 }}>
          <div><b>I'm outside (silent)</b><div className="muted">Buttons in the app show text instead of speaking.</div></div>
          <button className={`sw ${quiet ? 'on' : ''}`} onClick={() => savePart({ settings: { quiet: !quiet } })} />
        </div>
      </div>
    </>
  );
}

// ---------- PLAN ----------
function PlanTab({ state, day, blocks, current, tick, setBlock, editBlock, openNew, savePart, saveDay, api, load, setErr, setEditing }) {
  const [extra, setExtra] = useState('');
  const [task, setTask] = useState('');
  const [busy, setBusy] = useState(false);
  const [showBrief, setShowBrief] = useState(false);
  async function plan() {
    if (blocks.length && !confirm('Re-plan the rest of today? Finished and past tasks stay. Upcoming ones get replaced.')) return;
    setBusy(true);
    try { const r = await api('/api/plan', { method: 'POST', body: JSON.stringify({ extra }) }); await load(); if (!state.settings.quiet) speak(r.day.briefing); setExtra(''); }
    catch (e) { setErr(`Planning failed: ${e.message}`); }
    setBusy(false);
  }
  const addToList = () => { if (!task.trim()) return; savePart({ inbox: [...state.inbox, { id: uid(), text: task.trim(), done: false, created: Date.now() }] }); setTask(''); };
  const setInbox = (id, patch) => savePart({ inbox: state.inbox.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
  const open = state.inbox.filter((t) => !t.done);
  const schedule = (t) => {
    const s = Math.ceil((tick.mins + 1) / 15) * 15;
    setEditing({ isNew: true, block: { title: t.text, important: !!t.important, start: fromMin(s), end: fromMin(s + 60), fromInbox: t.id } });
  };

  return (
    <>
      <div className="top"><h1>Plan</h1></div>

      <div className="card">
        <h3>{blocks.length ? 'Re-plan the rest of today' : 'Plan my day with AI'}</h3>
        <p className="muted" style={{ marginTop: 0 }}>Tell the AI anything about today: what's urgent, meetings, how you feel. It builds your timeline from this, your goals and your task list.</p>
        <div className="row nowrap" style={{ alignItems: 'flex-start' }}>
          <textarea value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="Type or tap 🎤 and talk…" />
          <Mic value={extra} onChange={setExtra} />
        </div>
        <button className="btn primary big" style={{ marginTop: 10 }} disabled={busy} onClick={plan}>{busy ? 'Planning…' : blocks.length ? 'Re-plan from now' : 'Plan my day'}</button>
      </div>

      <div className="card">
        <div className="card-head"><h3>Today's timeline</h3><button className="btn primary small" onClick={() => openNew()}>+ Add</button></div>
        {!blocks.length && <p className="muted">Nothing yet. Plan with AI above, or add tasks yourself.</p>}
        {blocks.map((b) => {
          const past = toMin(b.end) <= tick.mins;
          return (
            <div key={b.id} className={`blk ${current?.id === b.id ? 'cur' : ''} ${b.done ? 'done' : ''} ${past && !b.done ? 'late' : ''}`}>
              <Box on={b.done} onClick={() => setBlock(b.id, { done: !b.done })} />
              <div className="blk-body" onClick={() => editBlock(b)}>
                <div className="blk-time">{range(b)}{current?.id === b.id && <span className="now-dot">NOW</span>}</div>
                <div className="ti">{b.title}</div>
                {b.detail && <div className="de">{b.detail}</div>}
              </div>
              <Star on={b.important} onClick={() => setBlock(b.id, { important: !b.important })} />
              <button className="x" aria-label="Delete" onClick={() => confirm(`Delete "${b.title}"?`) && saveDay({ blocks: blocks.filter((x) => x.id !== b.id) })}>✕</button>
            </div>
          );
        })}
        {blocks.length > 0 && <p className="muted" style={{ marginBottom: 0 }}>Tap a task to change its name or time. ★ = must do: if you skip it, Coach keeps reminding you and carries it to tomorrow.</p>}
      </div>

      <div className="card">
        <h3>Task list ({open.length})</h3>
        <p className="muted" style={{ marginTop: 0 }}>Things without a time yet. The AI fits these in when it plans. Tap ⏰ to give one a time yourself.</p>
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
              <button className="x" aria-label="Schedule" onClick={() => schedule(t)}>⏰</button>
              <button className="x" aria-label="Delete" onClick={() => savePart({ inbox: state.inbox.filter((x) => x.id !== t.id) })}>✕</button>
            </div>
          ))}
          {!open.length && <p className="muted">Empty.</p>}
        </div>
      </div>

      {day?.briefing && (
        <div className="card">
          <button className="card-head plain" onClick={() => setShowBrief(!showBrief)}><h3>Morning message {showBrief ? '▾' : '▸'}</h3></button>
          {showBrief && <>
            <p className="muted" style={{ marginTop: 0 }}>This is what your phone reads out with the "My Briefing" shortcut in the morning.</p>
            <p style={{ lineHeight: 1.5 }}>{day.briefing}</p>
            <button className="btn ghost" onClick={() => speak(day.briefing)}>🔊 Play</button>
          </>}
        </div>
      )}
    </>
  );
}

// ---------- COACH ----------
const MOODS = [[1, '😩', 'Rough'], [2, '😕', 'Meh'], [3, '🙂', 'Okay'], [4, '😄', 'Good'], [5, '🔥', 'Crushed it']];
function CoachTab({ state, api, load, setErr }) {
  const [msg, setMsg] = useState('');
  const [chat, setChat] = useState(state.chat || []);
  const [busy, setBusy] = useState(false);
  const [wins, setWins] = useState('');
  const [score, setScore] = useState(0);
  const [rev, setRev] = useState('');
  const endRef = useRef(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [chat]);

  async function send(text) {
    const m = (text || msg).trim(); if (!m) return;
    setChat((c) => [...c, { role: 'user', text: m }]); setMsg(''); setBusy(true);
    try { const r = await api('/api/coach', { method: 'POST', body: JSON.stringify({ message: m }) }); setChat((c) => [...c, { role: 'coach', text: r.reply }]); if (!state.settings.quiet) speak(r.reply); }
    catch (e) { setErr(e.message); }
    setBusy(false);
  }
  async function doReview() {
    if (!score) return setErr('Pick how the day went first.');
    setBusy(true);
    try { const r = await api('/api/review', { method: 'POST', body: JSON.stringify({ wins, score }) }); setRev(r.say); if (!state.settings.quiet) speak(r.say); load(); }
    catch (e) { setErr(e.message); }
    setBusy(false);
  }
  const quick = ["I don't feel like doing anything", "I'm scared to film the reel", 'What should I do right now?', 'Help me talk to someone today'];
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
        <div className="row" style={{ margin: '10px 0' }}>{quick.map((q) => <button key={q} className="pill" onClick={() => send(q)}>{q}</button>)}</div>
        <div className="row nowrap">
          <input value={msg} onChange={(e) => setMsg(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Message your coach…" />
          <Mic value={msg} onChange={setMsg} />
          <button className="btn primary" style={{ flex: 'none' }} disabled={busy} onClick={() => send()}>Send</button>
        </div>
      </div>

      <div className="card">
        <h3>End-of-day review (2 min)</h3>
        <p className="muted" style={{ marginTop: 0 }}>Do this before bed. Coach tells you what went well and one thing to fix tomorrow. Unfinished must-dos move to tomorrow.</p>
        <label>How did today go?</label>
        <div className="moods">
          {MOODS.map(([v, e, l]) => <button key={v} className={`mood ${score === v ? 'on' : ''}`} onClick={() => setScore(v)}><span>{e}</span>{l}</button>)}
        </div>
        <label>What did you get done? Any win counts.</label>
        <div className="row nowrap" style={{ alignItems: 'flex-start' }}>
          <textarea value={wins} onChange={(e) => setWins(e.target.value)} placeholder="e.g. Filmed reel draft, gym, said hi to the café guy" />
          <Mic value={wins} onChange={setWins} />
        </div>
        <button className="btn primary big" style={{ marginTop: 12 }} disabled={busy} onClick={doReview}>Review my day</button>
        {rev && <p style={{ lineHeight: 1.5 }}>{rev}</p>}
      </div>
    </>
  );
}

// ---------- SETUP ----------
const STYLE_OPTIONS = [
  ['sensei', 'Sensei (Cobra Kai)', 'Tough, short, no excuses. Pushes you hard.'],
  ['lasso', 'Ted Lasso', 'Warm, funny, believes in you. Still makes you do it.'],
  ['miyagi', 'Mr. Miyagi', 'Calm wisdom and short stories, then one clear action.'],
  ['gentle', 'Gentle', 'Soft and encouraging.'],
];
const styleKey = (s) => ({ firm: 'sensei', balanced: 'lasso' }[s] || s || 'sensei');

function VoiceCard() {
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
  const good = voices.filter((v) => /premium|enhanced|neural|natural/i.test(v.name));
  return (
    <div className="card">
      <h3>Voice in the app</h3>
      <label>Voice</label>
      <select value={chosen?.name || ''} onChange={(e) => update({ name: e.target.value })}>
        {voices.map((v) => <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>)}
      </select>
      <div className="row">
        <div style={{ flex: 1 }}><label>Speed {prefs.rate.toFixed(2)}</label><input type="range" min="0.8" max="1.3" step="0.05" value={prefs.rate} onChange={(e) => update({ rate: +e.target.value })} style={{ padding: 0 }} /></div>
        <div style={{ flex: 1 }}><label>Pitch {prefs.pitch.toFixed(2)}</label><input type="range" min="0.8" max="1.4" step="0.05" value={prefs.pitch} onChange={(e) => update({ pitch: +e.target.value })} style={{ padding: 0 }} /></div>
      </div>
      <button className="btn ghost" style={{ width: '100%', marginTop: 12 }} onClick={() => speak("Let's go! Two minutes on the task, and the rest takes care of itself. I believe in you.")}>🔊 Test voice</button>
      <div className="hintbox">
        <b>Want a more human voice?</b> {good.length ? 'You already have some better voices; pick one marked Premium or Enhanced above.' : 'Your phone only has the basic voices installed.'}
        <ol>
          <li>iPhone <b>Settings → Accessibility → Spoken Content → Voices → English</b>.</li>
          <li>Download a voice marked <b>Premium</b> (best) or <b>Enhanced</b>. Female: Ava, Zoe, Isha (Indian). Male: Evan, Nathan, Rishi (Indian).</li>
          <li>Close and reopen Coach, then pick it here.</li>
          <li>For the Shortcuts: open each shortcut, tap the arrow ▸ on the <b>Speak Text</b> block, and choose the same voice there.</li>
        </ol>
      </div>
    </div>
  );
}

function SetupTab({ state, savePart, keyVal, ladder }) {
  const [p, setP] = useState({ ...state.profile, style: styleKey(state.profile.style) });
  const [saved, setSaved] = useState(false);
  const base = typeof window !== 'undefined' ? window.location.origin : '';
  const set = (k) => (e) => { setP({ ...p, [k]: e.target.value }); setSaved(false); };
  const lvl = state.courageLevel || 1;
  const urls = [
    ['What now? (spoken check-ins)', `/api/now?k=${keyVal}`],
    ['Morning briefing (plans day + reads it)', `/api/plan?k=${keyVal}`],
    ['Done (marks current task done)', `/api/done?k=${keyVal}`],
    ["I'm distracted", `/api/distracted?k=${keyVal}`],
    ['Add task (POST JSON {"text": "…"})', `/api/add?k=${keyVal}`],
  ];
  return (
    <>
      <div className="top"><h1>Setup</h1></div>

      <div className="card">
        <h3>Coach style</h3>
        <p className="muted" style={{ marginTop: 0 }}>How your coach talks to you in briefings, reminders, chat and reviews.</p>
        {STYLE_OPTIONS.map(([id, name, desc]) => (
          <button key={id} className={`choice ${p.style === id ? 'on' : ''}`} onClick={() => { setP({ ...p, style: id }); savePart({ profile: { style: id } }); }}>
            <b>{name}</b><span className="muted">{desc}</span>
          </button>
        ))}
      </div>

      <VoiceCard />

      <div className="card">
        <h3>Courage challenge</h3>
        <p className="muted" style={{ marginTop: 0 }}>Every day you get one small social challenge. It starts easy and gets harder as you get comfortable. Do it 3 days in a row and you move up a level automatically.</p>
        <div className="level"><b>Level {lvl} of {ladder.length || 10}</b><div>{ladder[lvl - 1] || ''}</div></div>
        <div className="row" style={{ marginTop: 10 }}>
          <button className="btn" disabled={lvl <= 1} onClick={() => savePart({ courageLevel: lvl - 1 })}>← Easier</button>
          <button className="btn" disabled={lvl >= (ladder.length || 10)} onClick={() => savePart({ courageLevel: lvl + 1 })}>Harder →</button>
        </div>
        <p className="muted">Changes show up the next time you plan a day.</p>
      </div>

      <div className="card">
        <h3>About you</h3>
        <label>Your name</label><input value={p.name} onChange={set('name')} />
        <label>Your mission: why are you doing all this?</label>
        <textarea value={p.mission} onChange={set('mission')} />
        <label>Goals, most important first (one per line)</label>
        <textarea value={p.goals} onChange={set('goals')} style={{ minHeight: 140 }} />
        <label>Your fixed routine</label>
        <textarea value={p.idealDay} onChange={set('idealDay')} />
        <div className="row">
          <div style={{ flex: 1 }}><label>Wake up</label><input type="time" value={p.wake} onChange={set('wake')} /></div>
          <div style={{ flex: 1 }}><label>Sleep</label><input type="time" value={p.sleep} onChange={set('sleep')} /></div>
        </div>
        <button className="btn primary big" style={{ marginTop: 14 }} onClick={() => { savePart({ profile: p }); setSaved(true); }}>{saved ? 'Saved ✓' : 'Save'}</button>
      </div>

      <div className="card">
        <h3>Shortcut links</h3>
        <p className="muted" style={{ marginTop: 0 }}>For the iPhone Shortcuts app. They contain your password, so don't share them.</p>
        {urls.map(([label, u]) => <CopyLink key={u} label={label} text={base + u} />)}
      </div>
    </>
  );
}
