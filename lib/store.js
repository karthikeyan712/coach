// Storage: one JSON row in your Supabase project. Falls back to a local file for `npm run dev` without Supabase env vars.
import { promises as fs } from 'fs';
import { goalsFromText, syncGoalTasks, toMin } from './goals';
import { PLAY_ROUTINES } from './approach';

// Supabase table: coach_state (id text primary key, data jsonb). See supabase.sql.
const SB_URL = process.env.SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
const ROW_ID = 'main';
const LOCAL_FILE = '/tmp/coach-state.json';
const TICK_ID = 'tick', TICK_FILE = '/tmp/coach-tick.json'; // when the 5-minute check ran and what it sent: its own row too
const TTS_ID = 'tts', TTS_FILE = '/tmp/coach-tts.json'; // how much voice was used today: its own row, so a spoken line never saves over your tasks

function sbHeaders(extra = {}) {
  const h = { apikey: SB_KEY, 'Content-Type': 'application/json', ...extra };
  // Legacy service_role keys are JWTs and go in Authorization too; new sb_secret_ keys only need apikey.
  if (!SB_KEY.startsWith('sb_')) h.Authorization = `Bearer ${SB_KEY}`;
  return h;
}

export const defaultState = () => ({
  profile: {
    name: 'Koach',
    mission: '',
    goals: '',
    idealDay: '',
    wake: '07:00',
    sleep: '23:00',
    style: 'firm',
    projects: [],
  },
  inbox: [],
  goals: null, // list of { text, term, due... }; see lib/goals.js
  goalTasks: [],
  days: {},
  playStep: 0, // where you are on the Play path
  mystery: null,
  audit: {}, // my stories: question number -> answer
  approach: { at: 0, log: [] }, // the 30 approaches: log of { n, date, hm, did, her, fear, worked, note }
  chatLog: [], // { date, hm, long, worked, note }
  favs: [], // lines that work for me
  settings: { quiet: false, quietUntil: null },
  routines: [],
  ideas: [],
  courageLog: [],
  sleeping: null, // { at } while asleep
  sleepLog: [], // { date, slept, woke, mins }
  chat: [],
  spark: { known: {}, mine: {}, drills: {}, went: [] }, // whole conversations: lines you know, your own versions, drills
});

export async function loadState() {
  let s = null;
  if (SB_URL && SB_KEY) {
    const res = await fetch(`${SB_URL}/rest/v1/coach_state?id=in.(${ROW_ID},${TTS_ID})&select=id,data`, { headers: sbHeaders(), cache: 'no-store' });
    if (!res.ok) throw new Error(`Supabase read failed ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const rows = await res.json();
    s = rows.find((x) => x.id === ROW_ID)?.data || null;
    const t = rows.find((x) => x.id === TTS_ID)?.data;
    if (s && t) s.tts = t;
  } else {
    const raw = await fs.readFile(LOCAL_FILE, 'utf8').catch(() => null);
    s = raw ? JSON.parse(raw) : null;
    const t = await fs.readFile(TTS_FILE, 'utf8').catch(() => null);
    if (s && t) s.tts = JSON.parse(t);
  }
  const base = defaultState();
  if (!s) return { ...base, goals: [] };
  const today = new Date().toISOString().slice(0, 10);
  // Play time and reading time join your fixed routine once. Move or delete them there; they don't come back by themselves.
  if (!s.settings?.playTime) {
    const mine = s.routines || [];
    const free = ['18', '19', '20', '17'].find((h) => !mine.some((r) => toMin(r.start) < +h * 60 + 60 && +h * 60 < toMin(r.end))) || '18';
    s.routines = [...mine, ...PLAY_ROUTINES(free).filter((r) => !mine.some((x) => x.id === r.id))];
    s.settings = { ...s.settings, playTime: true };
  }
  return { ...base, ...s, goals: s.goals || goalsFromText(s.profile?.goals, today), profile: { ...base.profile, ...s.profile }, settings: { ...base.settings, ...s.settings } };
}

export async function saveTts(tts) {
  if (!tts) return;
  if (SB_URL && SB_KEY) {
    await fetch(`${SB_URL}/rest/v1/coach_state?on_conflict=id`, { method: 'POST', headers: sbHeaders({ Prefer: 'resolution=merge-duplicates,return=minimal' }), body: JSON.stringify({ id: TTS_ID, data: tts, updated_at: new Date().toISOString() }) });
  } else await fs.writeFile(TTS_FILE, JSON.stringify(tts));
}

export async function loadTick() {
  if (SB_URL && SB_KEY) {
    const res = await fetch(`${SB_URL}/rest/v1/coach_state?id=eq.${TICK_ID}&select=data`, { headers: sbHeaders(), cache: 'no-store' }).catch(() => null);
    return (res?.ok && (await res.json())[0]?.data) || { log: [] };
  }
  return JSON.parse(await fs.readFile(TICK_FILE, 'utf8').catch(() => '{"log":[]}'));
}
export async function saveTick(t) {
  if (SB_URL && SB_KEY) {
    await fetch(`${SB_URL}/rest/v1/coach_state?on_conflict=id`, { method: 'POST', headers: sbHeaders({ Prefer: 'resolution=merge-duplicates,return=minimal' }), body: JSON.stringify({ id: TICK_ID, data: t, updated_at: new Date().toISOString() }) }).catch(() => {});
  } else await fs.writeFile(TICK_FILE, JSON.stringify(t));
}

export async function saveState(state) {
  // Keep only the last 14 days so the blob stays small.
  const keys = Object.keys(state.days).sort();
  for (const k of keys.slice(0, Math.max(0, keys.length - 14))) delete state.days[k];
  state.goalTasks = syncGoalTasks(state.goalTasks, state.days);
  state.chat = (state.chat || []).slice(-20);
  state.sleepLog = (state.sleepLog || []).slice(-60);
  state.chatLog = (state.chatLog || []).slice(-400);
  if (state.approach?.log) state.approach.log = state.approach.log.slice(-300);
  state.courageLog = (state.courageLog || []).slice(-200);
  if (SB_URL && SB_KEY) {
    const res = await fetch(`${SB_URL}/rest/v1/coach_state?on_conflict=id`, {
      method: 'POST',
      headers: sbHeaders({ Prefer: 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify({ id: ROW_ID, data: state, updated_at: new Date().toISOString() }),
    });
    if (!res.ok) throw new Error(`Supabase write failed ${res.status}: ${(await res.text()).slice(0, 200)}`);
  } else {
    const tmp = `${LOCAL_FILE}.${Math.random().toString(36).slice(2)}`; // write, then swap, so nobody reads half a file
    await fs.writeFile(tmp, JSON.stringify(state));
    await fs.rename(tmp, LOCAL_FILE);
  }
}
