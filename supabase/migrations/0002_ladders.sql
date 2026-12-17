-- Ladders: markers people place themselves on, instead of drawing a skill line.
create table if not exists public.markers (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  key text not null,
  label text not null check (char_length(label) between 2 and 80),
  detail text,
  tier int not null check (tier between 0 and 4),
  kind text not null default 'did' check (kind in ('did','threshold','standing')),
  "group" text,
  counts boolean not null default true,
  "order" int not null default 0,
  seeded boolean not null default false,
  proposed_by text,
  created_at timestamptz not null default now(),
  unique (topic_id, key)
);
create index if not exists markers_topic_idx on public.markers(topic_id);

alter table public.contributions add column if not exists placements jsonb not null default '[]'::jsonb;
alter table public.contributions add column if not exists intensity text check (intensity in ('daily','most-days','weekly','monthly','rarely'));
alter table public.stories add column if not exists marker_id uuid references public.markers(id) on delete set null;

alter table public.markers enable row level security;
drop policy if exists "markers are public" on public.markers;
create policy "markers are public" on public.markers for select using (true);

insert into public.topics (slug, name, description, category, aliases, people_noun) values
  ('running', 'Running', 'The first 5k, then the one where you cried at mile 20.', 'Sports', '{run,runner,marathon,jogging}', 'runners')
on conflict (slug) do nothing;

-- Starter ladders are inserted by `npm run ladders:sync` (scripts/sync-ladders.ts), which reads src/lib/ladders.ts.
