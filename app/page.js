'use client';
import { useEffect, useRef, useState, useCallback } from 'react';

const TZ = 'Asia/Kolkata';
const uid = () => Math.random().toString(36).slice(2, 9);
const toMin = (hm) => { const [h, m] = (hm || '0:0').split(':').map(Number); return h * 60 + m; };
function clock() {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const p = Object.fromEntries(f.formatToParts(new Date()).map((x) => [x.type, x.value]));
  const h = p.hour === '24' ? '00' : p.hour;
  return { date: `${p.year}-${p.month}-${p.day}`, hm: `${h}:${p.minute}`, mins: +h * 60 + +p.minute, secs: +h * 3600 + +p.minute * 60 + +p.second };
}
function nice(hm) { let [h, m] = hm.split(':').map(Number); const ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return `${h}:${String(m).padStart(2, '0')}${ap}`; }

function speak(text) {
  if (!text || typeof window === 'undefined' || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  u.voice = voices.find((v) => v.lang === 'en-IN') || voices.find((v) => v.lang?.startsWith('en')) || null;
  u.rate = 1;
  window.speechSynthesis.speak(u);
}


// 🎤 Dictation button: speak into any text box. Uses the browser's speech recognition (en-IN).
function Mic({ value, onChange }) {
  const [on, setOn] = useState(false);
  const [msg, setMsg] = useState('');
  const rec = useRef(null);
  const base = useRef('');
  const hint = 'Tip: you can also tap the 🎤 key on your iPhone keyboard to dictate.';
  function toggle() {
    if (on) { rec.current?.stop(); return; }
    const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SR) { setMsg(`Voice typing isn't available in this browser. ${hint}`); return; }
    const r = new SR();
    r.lang = 'en-IN';
    r.interimResults = true;
    r.continuous = true;
    base.current = value ? value.trim() + ' ' : '';
    r.onresult = (e) => {
      let t = '';
      for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
      onChange(base.current + t);
    };
    r.onerror = (e) => {
      setOn(false);
      setMsg(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? `Microphone or speech is blocked for this app. ${hint}` : `Voice didn't work here. ${hint}`);
    };
    r.onend = () => setOn(false);
    rec.current = r;
    try { r.start(); setOn(true); setMsg(''); } catch { setMsg(hint); }
  }
  return (
    <>
      <button type="button" className={`btn ${on ? 'bad' : 'ghost'}`} style={{ flex: 'none', marginTop: 8, padding: '10px 14px' }} onClick={toggle}>{on ? '⏹ Stop' : '🎤 Speak'}</button>
      {msg && <div className="muted" style={{ flexBasis: '100%', marginTop: 6 }}>{msg}</div>}
    </>
  );
}

export default function App() {
  const [key, setKey] = useState(null);
  const [keyInput, setKeyInput] = useState('');
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('now');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('');
  const [tick, setTick] = useState(clock());
  const [voice, setVoice] = useState(false);
  const lastSpoken = useRef('');
  const wake = useRef(null);

  useEffect(() => { setKey(localStorage.getItem('coachKey') || ''); }, []);
  useEffect(() => { const t = setInterval(() => setTick(clock()), 1000); return () => clearInterval(t); }, []);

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
  useEffect(() => { if (!key) return; const t = setInterval(load, 60000); const v = () => document.visibilityState === 'visible' && load(); document.addEventListener('visibilitychange', v); return () => { clearInterval(t); document.removeEventListener('visibilitychange', v); }; }, [key, load]);

  const state = data?.state;
  const day = state?.days?.[tick.date];
  const blocks = (day?.blocks || []).slice().sort((a, b) => toMin(a.start) - toMin(b.start));
  const current = blocks.find((b) => toMin(b.start) <= tick.mins && tick.mins < toMin(b.end));
  const next = blocks.find((b) => toMin(b.start) > tick.mins && !b.done);

  // Talk-while-open mode: announce each new block.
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
    const d = { ...day, ...patch, date: tick.date };
    setData((x) => ({ ...x, state: { ...x.state, days: { ...x.state.days, [tick.date]: d } } }));
    await api('/api/state', { method: 'PUT', body: JSON.stringify({ day: d }) }).catch((e) => setErr(e.message));
  }
  async function savePart(patch) {
    setData((x) => ({ ...x, state: { ...x.state, ...patch, profile: { ...x.state.profile, ...(patch.profile || {}) }, settings: { ...x.state.settings, ...(patch.settings || {}) } } }));
    await api('/api/state', { method: 'PUT', body: JSON.stringify(patch) }).catch((e) => setErr(e.message));
  }
  const toggleItem = (field, id) => saveDay({ [field]: day[field].map((b) => (b.id === id ? { ...b, done: !b.done } : b)) });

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

  return (
    <>
      <div className="wrap">
        {err && <p className="err" onClick={() => setErr('')}>{err} ✕</p>}
        {tab === 'now' && <NowTab {...{ state, day, current, next, tick, voice, toggleVoice, toggleItem, savePart, action, busy, setTab }} />}
        {tab === 'plan' && <PlanTab {...{ state, day, blocks, current, tick, api, load, saveDay, savePart, toggleItem, setErr }} />}
        {tab === 'coach' && <CoachTab {...{ state, api, load, setErr }} />}
        {tab === 'setup' && <SetupTab {...{ state, savePart, keyVal: key }} />}
      </div>
      <nav className="tabs">
        {[['now', '◉', 'Now'], ['plan', '☰', 'Plan'], ['coach', '✦', 'Coach'], ['setup', '⚙', 'Setup']].map(([id, i, l]) => (
          <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}><span className="i">{i}</span>{l}</button>
        ))}
      </nav>
    </>
  );
}

function NowTab({ state, day, current, next, tick, voice, toggleVoice, toggleItem, savePart, action, busy, setTab }) {
  const quiet = state.settings.quiet;
  const greet = tick.mins < 720 ? 'Good morning' : tick.mins < 1020 ? 'Good afternoon' : 'Good evening';
  let left = 0, pct = 0, clockStr = '';
  if (current) {
    const total = (toMin(current.end) - toMin(current.start)) * 60;
    left = toMin(current.end) * 60 - tick.secs;
    pct = Math.min(100, Math.max(0, 100 - (left / total) * 100));
    clockStr = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  }
  return (
    <>
      <div className="top">
        <div><h1>{greet}, {state.profile.name}</h1><div className="sub">{nice(tick.hm)} · {day ? `${(day.blocks || []).filter((b) => b.done).length}/${(day.blocks || []).length} blocks done` : 'not planned yet'}</div></div>
      </div>

      {!day?.blocks?.length ? (
        <div className="card now">
          <div className="label">START HERE</div>
          <div className="title">Don't think. Plan.</div>
          <div className="detail">Two minutes. Tell me what's on your mind and I'll lay out the day so you just follow it.</div>
          <button className="btn primary big" style={{ marginTop: 14 }} onClick={() => setTab('plan')}>Plan my day →</button>
        </div>
      ) : current ? (
        <div className="card now">
          <div className="label">RIGHT NOW · until {nice(current.end)}</div>
          <div className="title">{current.title}</div>
          {current.detail && <div className="detail">First step: {current.detail}</div>}
          {!current.done ? (<><div className="time">{clockStr}</div><div className="bar"><div style={{ width: `${pct}%` }} /></div></>) : <p className="pill" style={{ marginTop: 12 }}>✓ Done. Breathe, then the next one.</p>}
          <div className="row" style={{ marginTop: 14 }}>
            {!current.done && <button className="btn good" disabled={!!busy} onClick={() => action('/api/done', 'done')}>✓ Done</button>}
            <button className="btn ghost" onClick={() => speak(`${current.title}. ${current.detail || ''}`)}>🔊 Read</button>
          </div>
        </div>
      ) : (
        <div className="card now">
          <div className="label">FREE SLOT</div>
          <div className="title">{next ? `Next: ${next.title}` : 'Day complete'}</div>
          <div className="detail">{next ? `Starts at ${nice(next.start)}. Clear one small task meanwhile, not your phone.` : 'Do your review in the Coach tab, then phone away.'}</div>
        </div>
      )}

      <button className="btn bad big" disabled={!!busy} onClick={() => action('/api/distracted', 'distracted')}>
        {busy === 'distracted' ? '…' : "I'm getting distracted"}
      </button>
      <p className="muted center" style={{ margin: '6px 0 14px' }}>Press it the moment you catch yourself. No judgement.</p>

      {next && current && <div className="card"><h3>Up next · {nice(next.start)}</h3><div style={{ fontWeight: 600 }}>{next.title}</div>{next.detail && <div className="muted">{next.detail}</div>}</div>}

      {day?.bigThree?.length > 0 && (
        <div className="card">
          <h3>Today's big three</h3>
          {day.bigThree.map((b) => <Check key={b.id} item={b} onToggle={() => toggleItem('bigThree', b.id)} />)}
        </div>
      )}

      {day?.courage?.length > 0 && (
        <div className="card">
          <h3>Courage reps · level {state.courageLevel}/10</h3>
          {day.courage.map((c) => <Check key={c.id} item={c} onToggle={() => toggleItem('courage', c.id)} />)}
          <p className="muted">The fear shrinks every time you do it anyway. Three days in a row and you level up.</p>
        </div>
      )}

      <div className="card">
        <div className="toggle"><div><b>Talk to me while open</b><div className="muted">Announces each block. Keeps the screen awake.</div></div><button className={`sw ${voice ? 'on' : ''}`} onClick={toggleVoice} /></div>
        <div className="toggle" style={{ marginTop: 12 }}><div><b>I'm outside (silent mode)</b><div className="muted">Shortcuts show notifications instead of speaking.</div></div><button className={`sw ${quiet ? 'on' : ''}`} onClick={() => savePart({ settings: { quiet: !quiet } })} /></div>
      </div>
    </>
  );
}

function Check({ item, onToggle, onDelete }) {
  return (
    <div className={`check ${item.done ? 'done' : ''}`}>
      <button className={`box ${item.done ? 'on' : ''}`} onClick={onToggle}>{item.done ? '✓' : ''}</button>
      <div className="txt">{item.text}</div>
      {onDelete && <button className="x" onClick={onDelete}>✕</button>}
    </div>
  );
}

function PlanTab({ state, day, blocks, current, api, load, saveDay, savePart, toggleItem, setErr }) {
  const [extra, setExtra] = useState('');
  const [task, setTask] = useState('');
  const [busy, setBusy] = useState(false);
  async function plan() {
    setBusy(true);
    try { const r = await api('/api/plan', { method: 'POST', body: JSON.stringify({ extra }) }); await load(); if (!state.settings.quiet) speak(r.day.briefing); setExtra(''); }
    catch (e) { setErr(`Planning failed: ${e.message}`); }
    setBusy(false);
  }
  const addTask = () => { if (!task.trim()) return; savePart({ inbox: [...state.inbox, { id: uid(), text: task.trim(), done: false, created: Date.now() }] }); setTask(''); };
  const open = state.inbox.filter((t) => !t.done);
  return (
    <>
      <div className="top"><h1>Plan</h1></div>
      <div className="card">
        <h3>{blocks.length ? 'Re-plan the rest of today' : 'Plan my day'}</h3>
        <textarea value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="Brain-dump anything for today: meetings, how you feel, what's urgent. Or leave empty." />
        <Mic value={extra} onChange={setExtra} />
        <button className="btn primary big" style={{ marginTop: 10 }} disabled={busy} onClick={plan}>{busy ? 'Planning with Gemini…' : blocks.length ? 'Re-plan from now' : 'Plan my day'}</button>
        {!state.profile.goals && <p className="muted" style={{ marginTop: 8 }}>Tip: fill in your mission and goals in Setup first. The plan gets much sharper.</p>}
      </div>

      {day?.briefing && <div className="card"><h3>Briefing</h3><p style={{ margin: 0, lineHeight: 1.5 }}>{day.briefing}</p><button className="btn ghost" style={{ marginTop: 10 }} onClick={() => speak(day.briefing)}>🔊 Read briefing</button></div>}

      {blocks.length > 0 && (
        <div className="card tl">
          <h3>Timeline</h3>
          {blocks.map((b) => (
            <div key={b.id} className={`blk ${current?.id === b.id ? 'cur' : ''} ${b.done ? 'done' : ''}`}>
              <div className="t">{b.start}<br />{b.end}</div>
              <div><div className="ti">{b.title}</div>{b.detail && <div className="de">{b.detail}</div>}<span className={`tag ${b.type}`}>{b.type}</span></div>
              <button className={`box ${b.done ? 'on' : ''}`} onClick={() => toggleItem('blocks', b.id)}>{b.done ? '✓' : ''}</button>
            </div>
          ))}
          <button className="btn ghost" style={{ marginTop: 10, width: '100%' }} onClick={() => confirm('Clear today\'s plan?') && saveDay({ blocks: [], bigThree: [], briefing: '' })}>Clear today's plan</button>
        </div>
      )}

      <div className="card">
        <h3>Task list ({open.length})</h3>
        <div className="row"><input value={task} onChange={(e) => setTask(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addTask()} placeholder="Add a task…" style={{ flex: 1 }} /><button className="btn primary" style={{ flex: 'none' }} onClick={addTask}>Add</button><Mic value={task} onChange={setTask} /></div>
        <div style={{ marginTop: 8 }}>
          {open.map((t) => <Check key={t.id} item={t} onToggle={() => savePart({ inbox: state.inbox.map((x) => (x.id === t.id ? { ...x, done: true } : x)) })} onDelete={() => savePart({ inbox: state.inbox.filter((x) => x.id !== t.id) })} />)}
          {!open.length && <p className="muted">Empty. Add tasks here or say "Hey Siri, Add Task".</p>}
        </div>
      </div>
    </>
  );
}

function CoachTab({ state, api, load, setErr }) {
  const [msg, setMsg] = useState('');
  const [chat, setChat] = useState(state.chat || []);
  const [busy, setBusy] = useState(false);
  const [wins, setWins] = useState('');
  const [score, setScore] = useState(3);
  const [rev, setRev] = useState('');
  const endRef = useRef(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [chat]);

  async function send(text) {
    const m = (text || msg).trim(); if (!m) return;
    setChat((c) => [...c, { role: 'user', text: m }]); setMsg(''); setBusy(true);
    try { const r = await api('/api/coach', { method: 'POST', body: JSON.stringify({ message: m }) }); setChat((c) => [...c, { role: 'coach', text: r.reply }]); }
    catch (e) { setErr(e.message); }
    setBusy(false);
  }
  async function doReview() {
    setBusy(true);
    try { const r = await api('/api/review', { method: 'POST', body: JSON.stringify({ wins, score }) }); setRev(r.say); if (!state.settings.quiet) speak(r.say); load(); }
    catch (e) { setErr(e.message); }
    setBusy(false);
  }
  const quick = ["I don't feel like doing anything", "I'm scared to film the reel", 'What should I do right now?', 'Help me approach someone today'];
  return (
    <>
      <div className="top"><h1>Coach</h1></div>
      <div className="card">
        <h3>Talk to your coach</h3>
        <div style={{ maxHeight: 380, overflowY: 'auto' }}>
          {!chat.length && <p className="muted">I'm your co-founder and coach. Tell me what's in your head. Stuck, scared, lazy, confused: all fine. We'll find the next small step.</p>}
          {chat.map((m, i) => <div key={i} className={`msg ${m.role}`}>{m.text}{m.role === 'coach' && <button className="x" onClick={() => speak(m.text)}> 🔊</button>}</div>)}
          {busy && <div className="msg coach"><span className="spin">◐</span></div>}
          <div ref={endRef} />
        </div>
        <div className="row" style={{ margin: '10px 0' }}>{quick.map((q) => <button key={q} className="pill" onClick={() => send(q)}>{q}</button>)}</div>
        <div className="row"><input value={msg} onChange={(e) => setMsg(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Message your coach…" style={{ flex: 1 }} /><button className="btn primary" style={{ flex: 'none' }} disabled={busy} onClick={() => send()}>Send</button><Mic value={msg} onChange={setMsg} /></div>
      </div>

      <div className="card">
        <h3>Evening review (2 min)</h3>
        <label>What did you get done? Any win counts.</label>
        <textarea value={wins} onChange={(e) => setWins(e.target.value)} placeholder="e.g. Filmed reel draft, gym, said hi to the café guy" />
        <Mic value={wins} onChange={setWins} />
        <label>How was today? {score}/5</label>
        <input type="range" min="1" max="5" value={score} onChange={(e) => setScore(+e.target.value)} style={{ padding: 0 }} />
        <button className="btn primary big" style={{ marginTop: 12 }} disabled={busy} onClick={doReview}>Review my day</button>
        {rev && <p style={{ lineHeight: 1.5 }}>{rev}</p>}
      </div>
    </>
  );
}

function CopyLink({ label, text }) {
  const [state, setState] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState('ok');
    } catch {
      try {
        const t = document.createElement('textarea');
        t.value = text;
        t.style.position = 'fixed';
        t.style.opacity = '0';
        document.body.appendChild(t);
        t.focus();
        t.select();
        const ok = document.execCommand('copy');
        t.remove();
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

function SetupTab({ state, savePart, keyVal }) {
  const [p, setP] = useState(state.profile);
  const [saved, setSaved] = useState(false);
  const base = typeof window !== 'undefined' ? window.location.origin : '';
  const set = (k) => (e) => { setP({ ...p, [k]: e.target.value }); setSaved(false); };
  const urls = [
    ['Morning briefing (plans day + reminders)', `/api/plan?k=${keyVal}`],
    ['What now? (spoken check-ins)', `/api/now?k=${keyVal}`],
    ['Add task (POST JSON {"text": "…"})', `/api/add?k=${keyVal}`],
    ['Done', `/api/done?k=${keyVal}`],
    ["I'm distracted", `/api/distracted?k=${keyVal}`],
  ];
  return (
    <>
      <div className="top"><h1>Setup</h1></div>
      <div className="card">
        <h3>About you</h3>
        <label>Your name</label><input value={p.name} onChange={set('name')} />
        <label>Your mission: why are you doing all this? (I'll remind you of it)</label>
        <textarea value={p.mission} onChange={set('mission')} placeholder="e.g. Launch my dating app, earn on my own terms, and become a confident man who goes after what he wants." />
        <label>Goals, most important first (one per line)</label>
        <textarea value={p.goals} onChange={set('goals')} placeholder={'1. Market the dating app: 1 reel per day, reach first 100 users\n2. Get an AI engineering job\n3. Socialise and approach more: 2 conversations per day\n4. Gym 5x a week'} />
        <label>Your fixed routine / ideal day</label>
        <textarea value={p.idealDay} onChange={set('idealDay')} placeholder="e.g. Gym 7–8am. Lunch 1pm. Deep work mornings. Go out in the evening." />
        <div className="row"><div style={{ flex: 1 }}><label>Wake</label><input type="time" value={p.wake} onChange={set('wake')} /></div><div style={{ flex: 1 }}><label>Sleep</label><input type="time" value={p.sleep} onChange={set('sleep')} /></div></div>
        <label>Coach style</label>
        <select value={p.style} onChange={set('style')}><option value="firm">Firm: push me hard, no excuses</option><option value="balanced">Balanced: firm but kind</option><option value="gentle">Gentle: encouraging</option></select>
        <button className="btn primary big" style={{ marginTop: 14 }} onClick={() => { savePart({ profile: p }); setSaved(true); }}>{saved ? 'Saved ✓' : 'Save'}</button>
      </div>

      <div className="card">
        <h3>Courage level</h3>
        <div className="row"><button className="btn" onClick={() => savePart({ courageLevel: state.courageLevel - 1 })}>Too hard −</button><div className="pill" style={{ alignSelf: 'center' }}>Level {state.courageLevel}/10</div><button className="btn" onClick={() => savePart({ courageLevel: state.courageLevel + 1 })}>Ready +</button></div>
        <p className="muted">Starts with smiling at strangers and goes up to inviting someone for coffee. Takes effect next time you plan.</p>
      </div>

      <div className="card">
        <h3>Shortcut links</h3>
        <p className="muted">Paste these into iPhone Shortcuts ("Get Contents of URL"). They contain your secret, so don't share them.</p>
        {urls.map(([label, u]) => <CopyLink key={u} label={label} text={base + u} />)}
      </div>
    </>
  );
}