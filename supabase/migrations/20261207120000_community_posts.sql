-- Reader-written blog posts. Nothing is public until an admin approves it.
create table public.community_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  slug text not null unique,
  title text not null check (char_length(title) between 5 and 120),
  kind text not null check (kind in ('reflection', 'testimony', 'bible-study', 'prayer')),
  body text not null check (char_length(body) between 100 and 12000),
  author_name text not null check (char_length(author_name) between 2 and 60),
  author_town text check (author_town is null or char_length(author_town) <= 60),
  status text not null default 'pending' check (status in ('pending', 'published', 'rejected')),
  reject_reason text,
  created_at timestamptz not null default now(),
  published_at timestamptz,
  reviewed_at timestamptz
);
create index community_posts_status_idx on public.community_posts (status, published_at desc);
create index community_posts_user_idx on public.community_posts (user_id, created_at desc);

alter table public.community_posts enable row level security;
create policy "published posts are public" on public.community_posts
  for select using (status = 'published');
create policy "authors see their own posts" on public.community_posts
  for select using (auth.uid() = user_id);
create policy "authors can submit pending posts" on public.community_posts
  for insert with check (
    auth.uid() = user_id
    and status = 'pending'
    and published_at is null
    and reviewed_at is null
    and reject_reason is null
  );
-- No update or delete policies: only the server (service role) changes a post's status.

create table public.community_post_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reason text check (reason is null or char_length(reason) <= 300),
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);
alter table public.community_post_reports enable row level security;
create policy "signed-in readers can report" on public.community_post_reports
  for insert with check (auth.uid() = user_id);
-- No select policy: only the server reads reports.
