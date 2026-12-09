-- Private reflection notes, and small reading groups.

-- Private notes: one per reader per day. Only the owner can read or write them.
create table public.day_notes (
  user_id uuid not null references auth.users(id) on delete cascade,
  week int not null check (week > 0),
  day int not null check (day between 1 and 7),
  body text not null check (char_length(body) <= 5000),
  updated_at timestamptz not null default now(),
  primary key (user_id, week, day)
);
alter table public.day_notes enable row level security;
create policy "own notes select" on public.day_notes for select using (auth.uid() = user_id);
create policy "own notes insert" on public.day_notes for insert with check (auth.uid() = user_id);
create policy "own notes update" on public.day_notes for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own notes delete" on public.day_notes for delete using (auth.uid() = user_id);

-- Small groups. All access goes through the server (service role), which checks
-- membership itself, so no client-side policies are defined: direct access is denied.
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9]{6}$'),
  name text not null check (char_length(name) between 3 and 60),
  week_id int not null check (week_id > 0),
  leader_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index groups_leader_idx on public.groups (leader_id);

create table public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 30),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index group_members_user_idx on public.group_members (user_id);

create table public.group_questions (
  group_id uuid not null references public.groups(id) on delete cascade,
  day int not null check (day between 1 and 7),
  question text not null check (char_length(question) between 3 and 300),
  primary key (group_id, day)
);

alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_questions enable row level security;
