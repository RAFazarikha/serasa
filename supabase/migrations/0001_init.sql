-- Serasa — skema awal.
-- PENTING: dimensi vector(768) harus sama dengan EMBEDDING_DIM di .env.
-- Kalau mau dimensi lain, ganti SEMUA "768" di file ini sebelum dijalankan.

create extension if not exists vector with schema extensions;

-- ── questions ────────────────────────────────────────────────
create table public.questions (
  id           uuid primary key default gen_random_uuid(),
  text         text not null unique,
  source       text not null check (source in ('seed', 'ai')),
  relationship text not null check (relationship in ('pasangan', 'gebetan', 'teman', 'keluarga', 'umum')),
  category     text not null check (category in ('receh', 'deep', 'nostalgia', 'masa_depan', 'dilema', 'seru')),
  intensity    smallint not null check (intensity between 1 and 5),
  tags         text[] not null default '{}',
  embedding    extensions.vector(768),
  created_at   timestamptz not null default now()
);

create index questions_filter_idx on public.questions (relationship, category, intensity);
create index questions_embedding_idx on public.questions
  using hnsw (embedding extensions.vector_cosine_ops);

-- ── favorites ────────────────────────────────────────────────
create table public.favorites (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete cascade,
  created_at  timestamptz not null default now(),
  unique (user_id, question_id)
);
create index favorites_question_idx on public.favorites (question_id);

-- ── history ──────────────────────────────────────────────────
create table public.history (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete cascade,
  shown_at    timestamptz not null default now()
);
create index history_user_idx on public.history (user_id, shown_at desc);
create index history_question_idx on public.history (question_id);

-- ── RLS ──────────────────────────────────────────────────────
alter table public.questions enable row level security;
alter table public.favorites enable row level security;
alter table public.history   enable row level security;

-- Bank pertanyaan boleh dibaca siapa saja. Insert/update hanya lewat
-- service role (API route & script seed), yang melewati RLS.
create policy "questions are readable by everyone"
  on public.questions for select
  to anon, authenticated
  using (true);

create policy "favorites: owner select" on public.favorites for select
  to authenticated using (user_id = (select auth.uid()));
create policy "favorites: owner insert" on public.favorites for insert
  to authenticated with check (user_id = (select auth.uid()));
create policy "favorites: owner delete" on public.favorites for delete
  to authenticated using (user_id = (select auth.uid()));

create policy "history: owner select" on public.history for select
  to authenticated using (user_id = (select auth.uid()));
create policy "history: owner insert" on public.history for insert
  to authenticated with check (user_id = (select auth.uid()));
create policy "history: owner delete" on public.history for delete
  to authenticated using (user_id = (select auth.uid()));

-- ── match_questions: filter metadata + cosine similarity ─────
-- Relationship 'umum' selalu ikut dianggap cocok untuk relationship apa pun.
create or replace function public.match_questions(
  query_embedding     extensions.vector(768),
  match_count         int     default 8,
  filter_relationship text    default null,
  filter_category     text    default null,
  min_intensity       int     default 1,
  max_intensity       int     default 5,
  exclude_ids         uuid[]  default '{}',
  min_similarity      float   default 0
)
returns table (
  id           uuid,
  text         text,
  source       text,
  relationship text,
  category     text,
  intensity    smallint,
  tags         text[],
  similarity   float
)
language sql
stable
set search_path = public, extensions
set hnsw.ef_search = 100 -- filter WHERE dipakai setelah scan index; naikkan agar hasil tidak kurang
as $$
  select
    q.id, q.text, q.source, q.relationship, q.category, q.intensity, q.tags,
    (1 - (q.embedding <=> query_embedding))::float as similarity
  from public.questions q
  where q.embedding is not null
    and (filter_relationship is null or q.relationship in (filter_relationship, 'umum'))
    and (filter_category is null or q.category = filter_category)
    and q.intensity between min_intensity and max_intensity
    and not (q.id = any (exclude_ids))
    and (1 - (q.embedding <=> query_embedding)) >= min_similarity
  order by q.embedding <=> query_embedding
  limit least(match_count, 20);
$$;

-- Hanya server (service role) yang boleh memanggil RPC ini; jangan terbuka lewat PostgREST anon.
revoke execute on function public.match_questions(extensions.vector, int, text, text, int, int, uuid[], float)
  from public, anon, authenticated;
grant execute on function public.match_questions(extensions.vector, int, text, text, int, int, uuid[], float)
  to service_role;
