-- Coach: run the push "tick" every 5 minutes (Supabase free tier: pg_cron + pg_net).
-- 1) Replace YOUR-APP with your Vercel address and YOUR_APP_SECRET with your APP_SECRET.
-- 2) Paste into Supabase → SQL Editor → Run.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'coach-tick',
  '*/5 * * * *',
  $$ select net.http_get('https://YOUR-APP.vercel.app/api/tick?k=YOUR_APP_SECRET'); $$
);

-- To stop it later:  select cron.unschedule('coach-tick');
