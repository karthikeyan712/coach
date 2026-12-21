# Coach: your personal coach and co-founder

A private web app for one person (you). Gemini plans your day, the Home Screen app shows the one thing to do right now, and iPhone Shortcuts read it out loud at set times. When you're outside, it switches to silent notifications.

## What it does

- **Plan my day**: brain-dump anything on your mind and Gemini turns it, plus your goals and task list, into time blocks. Every work block comes with a tiny first step, so you never sit there wondering what to do. Routine time is capped: gym 75 min, meals 30 min, getting ready 30 min.
- **Now screen**: the current task, a countdown and a Done button. Nothing else to think about.
- **"I'm getting distracted" button**: pulls you out of the loop (stand up, water, push-ups), then gives you a 2-minute way back in. Distractions are counted, not judged.
- **Courage reps**: a 10-level ladder from "smile at 3 people" up to "invite someone for coffee", including filming and posting reels. Three days of reps in a row levels you up.
- **Coach chat**: talk to it like a co-founder when you're stuck, scared or unmotivated.
- **Evening review**: wins, a score for the day and a spoken review. Unfinished big tasks roll over to tomorrow.
- **Talk-to-me mode**: while the app is open at home, it announces each new block out loud.
- **Silent mode**: when you're outside, Shortcuts show notifications instead of speaking.

## 1. Get the free keys (10 min)

1. **Gemini**: https://aistudio.google.com/apikey → Create API key.
2. **Database (Supabase)**: in your Supabase project (a new free project or an existing one), open SQL Editor → paste `supabase.sql` → Run. Then copy the Project URL (`SUPABASE_URL`) and the **secret** or **service_role** key (`SUPABASE_SERVICE_ROLE_KEY`) from Project Settings.
3. **Secret**: make up a long random password. This is your `APP_SECRET`.

Note: Claude Pro doesn't include API access (the Claude API is billed separately), so this app uses Gemini's free tier. It only calls Gemini when you plan, chat, review or press the distraction button. Spoken check-ins are built on the server without calling Gemini, so you stay well inside the free limits.

## 2. Deploy (free, on Vercel)

```bash
npm install
cp .env.example .env.local   # fill in values to test locally with: npm run dev
```

Push the folder to a GitHub repo, then in Vercel: New Project → import the repo → add the 4 environment variables from `.env.example` → Deploy.

If Gemini returns a "model not found" error, copy the exact model ID from AI Studio into `GEMINI_MODEL`.

## 3. Install on your iPhone

Open your Vercel URL in **Safari** → Share → **Add to Home Screen**. Open it from the Home Screen, enter your `APP_SECRET`, then go to **Setup** and fill in your mission, goals and routine. Your Shortcut links are listed at the bottom of Setup (tap one to copy it).

## 4. iPhone Shortcuts (what makes it talk)

Every Shortcut follows the same pattern. In the Shortcuts app → **+** → add these actions:

1. **Get Contents of URL** → paste the link from Setup
2. **Get Dictionary Value** → key `say` → name the result *Say*
3. **Get Dictionary Value** → key `quiet` (from the "Contents of URL" result)
4. **If** *Dictionary Value* **is** `yes`:
   - **Show Notification** → *Say*
5. **Otherwise**:
   - **Speak Text** → *Say*
6. **End If**

Build these 5 Shortcuts (the name is what you say to Siri):

| Shortcut name | Link | Extra |
|---|---|---|
| **My Briefing** | `/api/plan?k=…` | After step 6, add: Get Dictionary Value `reminders` → **Repeat with Each** → Get Dictionary Value `title` and `at` → **Add New Reminder** (title, alert at date `at`). This puts every block on your phone as a timed alert. |
| **What Now** | `/api/now?k=…` | none |
| **Add Task** | `/api/add?k=…` | Before the URL step: **Dictate Text**. In Get Contents of URL set Method = POST, Request Body = JSON, field `text` = *Dictated Text*. |
| **Done** | `/api/done?k=…` | none |
| **Distracted** | `/api/distracted?k=…` | none |

Now "Hey Siri, What Now", "Hey Siri, Add Task", "Hey Siri, Done" and "Hey Siri, Distracted" all work.

### Automations (the constant push)

Shortcuts → **Automation** → **+** → **Time of Day** → choose **Run Immediately** (no confirmation):

- **7:30 AM** → run *My Briefing* (plans the day if you haven't, then reads it out)
- **10:00, 12:00, 15:00, 17:00, 19:00** → run *What Now* (adjust to your day)
- **21:30** → run *What Now* (at night it tells you to do your review)

Optional:
- **When charger connects** after 10 PM → Open App → Coach (review, then sleep).
- **Arrive at gym** (location) → Speak Text "75 minutes max. Then back to work."

## Extra protection against distractions

Not part of the app, but they help a lot when you work alone at home:
- **Screen Time → Content & Privacy Restrictions → App Store, Media, Web → Web Content → Limit Adult Websites.** Ask a friend to set the Screen Time passcode so you can't switch it off in a weak moment.
- **Screen Time → App Limits**: e.g. 30 min/day for Instagram, YouTube and streaming apps.
- **Focus mode "Work"** during deep work blocks, with Coach as the only allowed notification.

## Files

- `app/page.js`: the whole Home Screen app (Now / Plan / Coach / Setup)
- `lib/coach.js`: the brain: prompts, what-now logic, courage ladder
- `lib/gemini.js`: Gemini calls, with a fallback model
- `lib/store.js`: Supabase storage (local file when running `npm run dev`)
- `supabase.sql`: the one table to create
- `app/api/*`: endpoints used by the app and by Shortcuts

## v2: built to make you start (Dec 2026)
- **Start** on Now (or the new `/api/start?k=…` Shortcut, e.g. "Hey Siri, Start"): picks ONE task and starts 10 minutes. No AI.
- Tasks you push 3 times get confronted: 10 min now / make smaller / drop it.
- Planning brake: AI plans a day once; re-planning needs a reason and stops after 3. New ideas go to Plan → Ideas.
- "I'm distracted" asks what's pulling you and gives a fixed reset (no AI). Shortcut: `/api/distracted?k=…&kind=scroll` (kinds: scroll, tv, urge, think, tired, avoid).
- Low-energy day: 3 things only. Courage counts tries (5 tries = next level).
- Privacy: only active project names, task names, wake/sleep, chat messages and review wins go to Gemini. Name, mission, goals, notes, ideas and the distraction log never do.

## Push notifications + lock-screen widget (Dec 2026)
**Push (like Will You):**
1. Vercel → Settings → Environment Variables: add `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (from `vapid-keys.txt`, next to this folder, never commit it) and `VAPID_SUBJECT` = `mailto:your@email`. Redeploy.
2. Supabase → SQL Editor: paste `supabase-cron.sql` with your app address and APP_SECRET filled in → Run. It calls `/api/tick` every 5 minutes.
3. On the iPhone, open Coach from the Home Screen → You → ⚙ Settings → Notifications → Turn on notifications.

Nudges: task starting, 10 minutes into a focus and every 30 minutes after, missed must-dos, urge check, break over, nothing started by 11 AM. No AI.

**Lock-screen widget:** install the free Scriptable app, paste `Coach widget for Scriptable.js` into a new script (fill in APP and SECRET), then add a Scriptable widget to the lock screen and pick that script. Shows the task, a live count-up timer while you focus, and what's next.

## Natural voice inside the app (Microsoft Azure, free)

1. Sign in at portal.azure.com (a free account; it may ask for a card to verify you, but the F0 tier never charges).
2. Create a resource → search **Speech** → Create. Region: **Central India**. Pricing tier: **Free F0**.
3. Open the resource → **Keys and Endpoint**. Copy **KEY 1** and the **Location/Region** (for example `centralindia`).
4. In Vercel → Settings → Environment Variables add `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION`, then redeploy.
5. In Coach: You → ⚙ Settings → Voice → **Natural voice (Microsoft)**, pick a voice, tap **Test voice**.

If Azure isn't set up or fails, Coach falls back to the iPhone voice by itself. Shortcuts still use the Siri voice; this only changes the voice inside the app.
