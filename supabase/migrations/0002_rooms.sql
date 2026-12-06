-- Fase 2: room real-time.
-- Semua tulis/baca tabel lewat server (service role). Klien hanya menerima
-- Broadcast dari channel `room:<KODE>`, jadi tidak ada policy untuk anon/authenticated.

create table public.rooms (
  code            text primary key check (code ~ '^[A-Z]{4}$'),
  relationship    text not null check (relationship in ('pasangan', 'gebetan', 'teman', 'keluarga', 'umum')),
  category        text check (category in ('receh', 'deep', 'nostalgia', 'masa_depan', 'dilema', 'seru')),
  intensity       smallint not null check (intensity between 1 and 5),
  host_id         uuid,
  turn_member_id  uuid,
  question        jsonb,
  seen_ids        uuid[] not null default '{}',
  question_count  int not null default 0,
  -- naik tiap perubahan; dipakai untuk optimistic locking & mengabaikan broadcast basi
  version         int not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  expires_at      timestamptz not null default now() + interval '12 hours'
);
create index rooms_expires_idx on public.rooms (expires_at);

create table public.room_members (
  id         uuid primary key default gen_random_uuid(),
  room_code  text not null references public.rooms (code) on delete cascade,
  name       text not null check (char_length(name) between 1 and 24),
  -- rahasia per anggota (acak, 122 bit); tidak pernah ikut di state publik
  token      uuid not null default gen_random_uuid(),
  joined_at  timestamptz not null default now()
);
create index room_members_room_idx on public.room_members (room_code, joined_at);

alter table public.rooms        enable row level security;
alter table public.room_members enable row level security;
