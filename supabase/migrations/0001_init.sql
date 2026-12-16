-- The Learning Curve: schema, RLS, starter topics
create extension if not exists "pgcrypto";

create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  category text,
  aliases text[] not null default '{}',
  people_noun text,
  hidden boolean not null default false,
  report_count int not null default 0,
  created_by_key text,
  created_at timestamptz not null default now()
);
create index if not exists topics_aliases_idx on public.topics using gin (aliases);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  display_name text not null,
  bio text,
  instagram text,
  link text,
  show_details boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.contributions (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  anon_key text,
  duration_days int not null check (duration_days > 0),
  times int[] not null,
  skill real[] not null,
  feeling real[] not null,
  age_band text check (age_band in ('under18','18-24','25-34','35-49','50+')),
  gender text check (gender in ('woman','man','nonbinary','na')),
  prior_experience boolean,
  prior_experience_text text,
  learned_how text check (learned_how in ('lessons','self')),
  status text check (status in ('ongoing','plateaued','stopped')),
  email text,
  funnel text not null default 'email',
  is_seed boolean not null default false,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists contributions_topic_idx on public.contributions(topic_id);
create index if not exists contributions_user_idx on public.contributions(user_id);
create index if not exists contributions_anon_idx on public.contributions(topic_id, anon_key);

create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  parent_id uuid references public.stories(id) on delete cascade,
  t_days int not null,
  text text not null check (char_length(text) between 1 and 600),
  likes_count int not null default 0,
  author_line text,
  hidden boolean not null default false,
  report_count int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists stories_topic_idx on public.stories(topic_id);

create table if not exists public.story_likes (
  story_id uuid not null references public.stories(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (story_id, user_id)
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  target_type text not null check (target_type in ('topic','story')),
  target_id uuid not null,
  reason text,
  reporter_key text not null,
  created_at timestamptz not null default now(),
  unique (target_type, target_id, reporter_key)
);

-- keep likes_count in step
create or replace function public.bump_likes() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    update public.stories set likes_count = likes_count + 1 where id = new.story_id;
  elsif tg_op = 'DELETE' then
    update public.stories set likes_count = greatest(0, likes_count - 1) where id = old.story_id;
  end if;
  return null;
end $$;
drop trigger if exists story_likes_bump on public.story_likes;
create trigger story_likes_bump after insert or delete on public.story_likes
  for each row execute function public.bump_likes();

-- reports: count and auto-hide at 3
create or replace function public.apply_report() returns trigger language plpgsql as $$
declare n int;
begin
  select count(*) into n from public.reports where target_type = new.target_type and target_id = new.target_id;
  if new.target_type = 'topic' then
    update public.topics set report_count = n, hidden = (hidden or n >= 3) where id = new.target_id;
  else
    update public.stories set report_count = n, hidden = (hidden or n >= 3) where id = new.target_id;
  end if;
  return null;
end $$;
drop trigger if exists reports_apply on public.reports;
create trigger reports_apply after insert on public.reports
  for each row execute function public.apply_report();

-- Row Level Security. The app writes through server routes with the service role;
-- these policies cover what the browser may read or do with the anon/user key.
alter table public.topics enable row level security;
alter table public.profiles enable row level security;
alter table public.contributions enable row level security;
alter table public.stories enable row level security;
alter table public.story_likes enable row level security;
alter table public.reports enable row level security;

drop policy if exists "topics are public" on public.topics;
create policy "topics are public" on public.topics for select using (hidden = false);

drop policy if exists "profiles are public" on public.profiles;
create policy "profiles are public" on public.profiles for select using (true);
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);

-- contributions are only read in aggregate, through the server. Owners may see/delete their own.
drop policy if exists "own contributions" on public.contributions;
create policy "own contributions" on public.contributions for select using (auth.uid() = user_id);
drop policy if exists "delete own contributions" on public.contributions;
create policy "delete own contributions" on public.contributions for delete using (auth.uid() = user_id);

drop policy if exists "stories are public" on public.stories;
create policy "stories are public" on public.stories for select using (hidden = false);
drop policy if exists "post own stories" on public.stories;
create policy "post own stories" on public.stories for insert with check (auth.uid() = user_id);
drop policy if exists "delete own stories" on public.stories;
create policy "delete own stories" on public.stories for delete using (auth.uid() = user_id);

drop policy if exists "likes are public" on public.story_likes;
create policy "likes are public" on public.story_likes for select using (true);
drop policy if exists "own likes" on public.story_likes;
create policy "own likes" on public.story_likes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- reports are write-only for users (handled by the server); nobody reads them from the browser.

-- starter topics
insert into public.topics (slug, name, description, category, aliases, people_noun) values
  ('surfing', 'Surfing', 'From the first wipeout to reading a line.', 'Sports', '{surf,surfer}', 'surfers'),
  ('snowboarding', 'Snowboarding', 'Catching edges, then catching air.', 'Sports', '{snowboard,snowboarder}', 'snowboarders'),
  ('skateboarding', 'Skateboarding', 'Pushing, falling, and the first ollie.', 'Sports', '{skate,skating,skateboard}', 'skaters'),
  ('cooking', 'Cooking', 'Burnt pans, then dinner for friends.', 'Crafts', '{cook,chef}', 'cooks'),
  ('moving-to-a-new-country', 'Moving to a new country', 'The paperwork, the loneliness, the day it clicks.', 'Life', '{"moving abroad",emigrating,expat,immigrating}', 'people who moved abroad'),
  ('sex', 'Sex', 'Awkward, then honest, then good.', 'Life', '{intimacy}', 'people')
on conflict (slug) do nothing;
