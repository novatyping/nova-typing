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

create table if not exists public.rooms (
  code text primary key,
  host_name text not null default '',
  exam_id text not null default 'bsf-hcm',
  duration_min int not null default 2,
  passage text not null default '',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.attempts enable row level security;
alter table public.notices  enable row level security;
alter table public.rooms    enable row level security;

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

-- Rooms: code se join karne ke liye read public; create logged-in ya guest host ke liye insert open.
drop policy if exists "rooms read"   on public.rooms;
drop policy if exists "rooms insert" on public.rooms;
create policy "rooms read"   on public.rooms for select using (true);
create policy "rooms insert" on public.rooms for insert with check (true);

-- Live room chat/race ke liye Realtime broadcast use hota hai (channel: room-<CODE>),
-- is ke liye koi extra table nahi chahiye. Supabase dashboard mein Realtime on rakhein (default on hota hai).
