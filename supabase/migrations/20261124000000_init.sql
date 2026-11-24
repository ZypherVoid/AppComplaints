-- QuestLog schema. Player stats (xp, level, streak) are derived on the client from
-- tasks + daily_quests; `profiles` holds a denormalized copy for the leaderboard.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique not null,
  xp integer not null default 0,
  level integer not null default 1,
  rank text not null default 'bronze',
  streak integer not null default 0,
  longest_streak integer not null default 0,
  last_active_date date,
  freezes_left integer not null default 1,
  leaderboard_opt_in boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.tasks (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  notes text,
  difficulty text not null check (difficulty in ('trivial', 'easy', 'medium', 'hard', 'epic')),
  xp_value integer not null,
  xp_awarded integer not null default 0, -- actual XP after streak/combo/crit; removed on uncheck
  is_crit boolean not null default false,
  combo integer,
  due_date date,
  completed_at timestamptz,
  deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(), -- client clock, used for last-write-wins
  synced_at timestamptz not null default now()   -- server clock, used for incremental pulls
);
create index tasks_user_synced on public.tasks (user_id, synced_at);
create index tasks_user_completed on public.tasks (user_id, completed_at);

create table public.achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null,
  unlocked_at timestamptz not null default now(),
  unique (user_id, key)
);

create table public.daily_quests (
  id text not null, -- '<date>-<type>', deterministic per user
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  type text not null,
  target integer not null,
  progress integer not null default 0,
  completed boolean not null default false,
  bonus_xp integer not null default 0,
  synced_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.friendships (
  user_id uuid not null references auth.users (id) on delete cascade,
  friend_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);

-- Server-side sync clock
create function public.touch_synced_at() returns trigger language plpgsql as $$
begin
  new.synced_at := now();
  return new;
end $$;
create trigger tasks_synced before insert or update on public.tasks for each row execute function public.touch_synced_at();
create trigger quests_synced before insert or update on public.daily_quests for each row execute function public.touch_synced_at();

-- Profile row on signup
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare base text := coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1), 'hero');
begin
  insert into public.profiles (id, username)
  values (new.id, case when exists (select 1 from profiles where username = base)
                       then base || '_' || substr(new.id::text, 1, 4) else base end);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Row level security: users only touch their own rows
alter table public.profiles enable row level security;
alter table public.tasks enable row level security;
alter table public.achievements enable row level security;
alter table public.daily_quests enable row level security;
alter table public.friendships enable row level security;

create policy "own profile" on public.profiles for all using (id = auth.uid()) with check (id = auth.uid());
create policy "own tasks" on public.tasks for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own achievements" on public.achievements for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own quests" on public.daily_quests for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own friendships" on public.friendships for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Realtime for cross-device sync
alter publication supabase_realtime add table public.tasks, public.daily_quests, public.achievements;

-- Leaderboard (opt-in only): you + friends who also opted in, XP earned in the last 7 days.
create function public.add_friend(friend_username text) returns void
language plpgsql security definer set search_path = public as $$
declare fid uuid;
begin
  select id into fid from profiles where username = friend_username and leaderboard_opt_in;
  if fid is null then raise exception 'No opted-in player named %', friend_username; end if;
  insert into friendships (user_id, friend_id) values (auth.uid(), fid) on conflict do nothing;
end $$;

create function public.weekly_leaderboard()
returns table (username text, weekly_xp bigint, level integer, is_me boolean)
language sql stable security definer set search_path = public as $$
  with players as (
    select auth.uid() as id
    union select friend_id from friendships where user_id = auth.uid()
  )
  select p.username,
         coalesce((select sum(t.xp_awarded) from tasks t
                   where t.user_id = p.id and not t.deleted and t.completed_at > now() - interval '7 days'), 0)
         + coalesce((select sum(q.bonus_xp) from daily_quests q
                     where q.user_id = p.id and q.completed and q.date > current_date - 7), 0) as weekly_xp,
         p.level,
         p.id = auth.uid() as is_me
  from profiles p join players on players.id = p.id
  where p.leaderboard_opt_in
  order by weekly_xp desc;
$$;
