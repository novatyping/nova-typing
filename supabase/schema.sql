-- Nova Typing — Supabase schema
-- Dawar: Supabase project banane ke baad SQL Editor mein ye poori file paste karke Run kar dein.
-- Phir Project Settings > API se Project URL aur anon public key copy karke
-- website ki js/config.js mein paste kar dein. Bas, cloud login/rooms on ho jayenge.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  email text not null default '',
  avatar text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  exam_id text not null default '',
  test_label text not null default '',
  net_wpm numeric not null default 0,
  gross_wpm numeric not null default 0,
  accuracy numeric not null default 0,
  kdph numeric not null default 0,
  qualified boolean not null default false,
  mistakes numeric not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.notices (
  id bigint generated always as identity primary key,
  title text not null,
  body text not null default '',
  created_at timestamptz not null default now()
);

-- v1.8.3: owner-managed site settings (key/value). Abhi is mein
-- YouTube / Telegram / WhatsApp links save hote hain
-- (social_youtube / social_telegram / social_whatsapp), jo owner apni
-- Profile > Social Links se handle karta hai. Students page load par
-- latest links yahin se padhte hain; koi row na ho to website ke
-- default links (js/config.js) chalte hain.
create table if not exists public.site_settings (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.rooms (
  code text primary key,
  host_name text not null default '',
  exam_id text not null default 'bsf-hcm',
  duration_min int not null default 2,
  passage text not null default '',
  created_at timestamptz not null default now()
);

-- v1.8.1 Live Room fix: poori room settings + race state bhi room row mein
-- save hoti hai, taake guest ko host wale hi rules/matter/start milein.
-- (Pehle sirf code/host/exam/duration/passage save hota tha.)
alter table public.rooms add column if not exists title text not null default '';
alter table public.rooms add column if not exists rebate_pct int not null default 5;
alter table public.rooms add column if not exists cascading boolean not null default false;
alter table public.rooms add column if not exists backspace text not null default 'off';
alter table public.rooms add column if not exists page_mode boolean not null default true;
alter table public.rooms add column if not exists target_wpm int not null default 35;
alter table public.rooms add column if not exists target_accuracy int not null default 0;
alter table public.rooms add column if not exists status text not null default 'waiting';
alter table public.rooms add column if not exists instructions text not null default '';
alter table public.rooms add column if not exists start_at timestamptz;
alter table public.rooms add column if not exists host_client_id text not null default '';

-- v1.8.1: har room ke participants aur un ke results yahan save hote hain,
-- taake waiting room list aur leaderboard har phone par sync rahe
-- (sirf realtime broadcast par bharosa nahi).
create table if not exists public.room_participants (
  id bigint generated always as identity primary key,
  code text not null references public.rooms(code) on delete cascade,
  client_id text not null,
  name text not null default '',
  is_host boolean not null default false,
  net_wpm numeric,
  gross_wpm numeric,
  accuracy numeric,
  qualified boolean,
  joined_at timestamptz not null default now(),
  finished_at timestamptz,
  unique (code, client_id)
);

alter table public.profiles enable row level security;
alter table public.attempts enable row level security;
alter table public.notices  enable row level security;
alter table public.rooms    enable row level security;
alter table public.room_participants enable row level security;
alter table public.site_settings enable row level security;

-- Table privileges (v1.8.1): SQL Editor se bani tables par kabhi kabhi
-- anon/authenticated ko grant nahi milta, phir RLS policy hone ke bawajood
-- "permission denied" aata hai aur room insert chup chaap fail ho jata tha.
-- Ye grants safe hain: asal rok RLS policies hi lagati hain.
grant select, insert, update, delete on public.profiles to anon, authenticated;
grant select, insert, update, delete on public.attempts to anon, authenticated;
grant select, insert, update, delete on public.notices to anon, authenticated;
grant select, insert, update, delete on public.rooms to anon, authenticated;
grant select, insert, update, delete on public.room_participants to anon, authenticated;
grant select, insert, update, delete on public.site_settings to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- Profiles: student apni profile padh/likh sakta hai; naam leaderboard ke liye public read.
drop policy if exists "profiles read"   on public.profiles;
drop policy if exists "profiles write"  on public.profiles;
create policy "profiles read"  on public.profiles for select using (true);
create policy "profiles write" on public.profiles for all
  using (auth.uid() = id) with check (auth.uid() = id);

-- Attempts: student sirf apne results dekh/likh sakta hai.
drop policy if exists "attempts own" on public.attempts;
create policy "attempts own" on public.attempts for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Notices (v1.8.0): sab students sirf current notice padh sakte hain.
-- Post / edit / delete sirf owner account se hoga:
--   dawershah229@gmail.com  (website js/config.js ka ownerEmail bhi yahi hai)
-- Ye poori file dobara Run karna safe hai (idempotent): policies pehle
-- drop hoti hain, phir nayi owner-only policies banti hain. Data delete nahi hota.
drop policy if exists "notices read"   on public.notices;
drop policy if exists "notices write"  on public.notices;
drop policy if exists "notices insert owner" on public.notices;
drop policy if exists "notices update owner" on public.notices;
drop policy if exists "notices delete owner" on public.notices;
create policy "notices read" on public.notices
  for select to anon, authenticated using (true);
create policy "notices insert owner" on public.notices
  for insert to authenticated
  with check (lower(auth.jwt() ->> 'email') = 'dawershah229@gmail.com');
create policy "notices update owner" on public.notices
  for update to authenticated
  using (lower(auth.jwt() ->> 'email') = 'dawershah229@gmail.com')
  with check (lower(auth.jwt() ->> 'email') = 'dawershah229@gmail.com');
create policy "notices delete owner" on public.notices
  for delete to authenticated
  using (lower(auth.jwt() ->> 'email') = 'dawershah229@gmail.com');

-- Rooms (v1.8.1): room code hi chabi hai. Host create kare, dost kisi bhi
-- phone se code/link se join karein — is liye select/insert/update
-- anon + authenticated dono ke liye open hai (login gate website par hai;
-- session expire ho jaye tab bhi room kaam kare). Update host ke
-- start/matter/instructions sync ke liye chahiye (pehle update policy thi
-- hi nahi). Delete sirf 1 din se purane rooms ka, taake codes fresh rahein.
drop policy if exists "rooms read"   on public.rooms;
drop policy if exists "rooms insert" on public.rooms;
drop policy if exists "rooms update" on public.rooms;
drop policy if exists "rooms delete old" on public.rooms;
create policy "rooms read"   on public.rooms
  for select to anon, authenticated using (true);
create policy "rooms insert" on public.rooms
  for insert to anon, authenticated with check (true);
create policy "rooms update" on public.rooms
  for update to anon, authenticated using (true) with check (true);
create policy "rooms delete old" on public.rooms
  for delete to anon, authenticated
  using (created_at < now() - interval '1 day');

-- Room participants (v1.8.1): join par apni row, finish par apna result.
-- Code jaanne wala hi room tak pohonchta hai, is liye anon + authenticated
-- select/insert/update open hai; purane rooms ke saath cascade delete.
drop policy if exists "room participants read"   on public.room_participants;
drop policy if exists "room participants insert" on public.room_participants;
drop policy if exists "room participants update" on public.room_participants;
create policy "room participants read" on public.room_participants
  for select to anon, authenticated using (true);
create policy "room participants insert" on public.room_participants
  for insert to anon, authenticated with check (true);
create policy "room participants update" on public.room_participants
  for update to anon, authenticated using (true) with check (true);

-- Live room chat/start/results ke instant signal ke liye Realtime broadcast
-- use hota hai (channel: room-<CODE>); waiting room aur leaderboard room
-- row + room_participants ko poll bhi karte hain, taake broadcast miss ho
-- jaye tab bhi sync na toote. Supabase dashboard mein Realtime on rakhein
-- (default on hota hai).

-- Site settings / social links (v1.8.3): sab students latest links padh
-- sakte hain. Insert / update / delete sirf owner account se hoga:
--   dawershah229@gmail.com  (website js/config.js ka ownerEmail bhi yahi hai)
-- Ye poori file dobara Run karna safe hai (idempotent): table if-not-exists
-- se banti hai, policies pehle drop hoti hain, data delete nahi hota.
-- Zaroori: v1.8.3 deploy ke baad ye file ek baar dobara Run karein, warna
-- owner ke save kiye links sirf usi phone par rahenge (website ye note
-- Social Links manager mein saaf dikhati hai).
drop policy if exists "site settings read"   on public.site_settings;
drop policy if exists "site settings insert owner" on public.site_settings;
drop policy if exists "site settings update owner" on public.site_settings;
drop policy if exists "site settings delete owner" on public.site_settings;
create policy "site settings read" on public.site_settings
  for select to anon, authenticated using (true);
create policy "site settings insert owner" on public.site_settings
  for insert to authenticated
  with check (lower(auth.jwt() ->> 'email') = 'dawershah229@gmail.com');
create policy "site settings update owner" on public.site_settings
  for update to authenticated
  using (lower(auth.jwt() ->> 'email') = 'dawershah229@gmail.com')
  with check (lower(auth.jwt() ->> 'email') = 'dawershah229@gmail.com');
create policy "site settings delete owner" on public.site_settings
  for delete to authenticated
  using (lower(auth.jwt() ->> 'email') = 'dawershah229@gmail.com');

-- v1.8.9: owner Site Traffic dashboard.
-- presence = heartbeat row per logged-in student (live count),
-- login_events = one row per login/signup. Owner-only read.
create table if not exists public.presence (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  email text not null default '',
  page text not null default '',
  last_seen timestamptz not null default now()
);
create table if not exists public.login_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null default '',
  created_at timestamptz not null default now()
);
alter table public.presence enable row level security;
alter table public.login_events enable row level security;
grant select, insert, update, delete on public.presence to anon, authenticated;
grant select, insert, update, delete on public.login_events to anon, authenticated;
drop policy if exists "presence own write" on public.presence;
drop policy if exists "presence owner read" on public.presence;
create policy "presence own write" on public.presence for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "presence owner read" on public.presence for select to authenticated
  using (lower(auth.jwt() ->> 'email') = 'dawershah229@gmail.com');
drop policy if exists "login events own insert" on public.login_events;
drop policy if exists "login events owner read" on public.login_events;
create policy "login events own insert" on public.login_events for insert to authenticated
  with check (auth.uid() = user_id);
create policy "login events owner read" on public.login_events for select to authenticated
  using (lower(auth.jwt() ->> 'email') = 'dawershah229@gmail.com');
-- Owner can also count all attempts for the traffic dashboard.
drop policy if exists "attempts owner read" on public.attempts;
create policy "attempts owner read" on public.attempts for select to authenticated
  using (lower(auth.jwt() ->> 'email') = 'dawershah229@gmail.com');
