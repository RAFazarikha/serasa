-- Fase 3: favorit & riwayat tersinkron per akun, mode "jodoh" di room.

-- Favorit/riwayat menyimpan salinan teks supaya pertanyaan yang tidak masuk bank
-- (hasil dengan konteks bebas user) tetap bisa disimpan.
alter table public.favorites
  add column text text,
  add column relationship text,
  add column category text;
alter table public.favorites drop constraint favorites_user_id_question_id_key;
alter table public.favorites alter column question_id drop not null;
alter table public.favorites drop constraint favorites_question_id_fkey;
alter table public.favorites
  add constraint favorites_question_id_fkey foreign key (question_id)
  references public.questions (id) on delete set null;
update public.favorites f set text = q.text, relationship = q.relationship, category = q.category
  from public.questions q where q.id = f.question_id;
delete from public.favorites where text is null;
alter table public.favorites
  alter column text set not null,
  alter column relationship set not null,
  alter column category set not null,
  add constraint favorites_text_len check (char_length(text) between 5 and 400),
  add constraint favorites_relationship_chk check (relationship in ('pasangan','gebetan','teman','keluarga','umum')),
  add constraint favorites_category_chk check (category in ('receh','deep','nostalgia','masa_depan','dilema','seru')),
  add constraint favorites_user_text_key unique (user_id, text);

alter table public.history
  add column text text,
  add column relationship text,
  add column category text;
alter table public.history alter column question_id drop not null;
alter table public.history drop constraint history_question_id_fkey;
alter table public.history
  add constraint history_question_id_fkey foreign key (question_id)
  references public.questions (id) on delete set null;
update public.history h set text = q.text, relationship = q.relationship, category = q.category
  from public.questions q where q.id = h.question_id;
delete from public.history where text is null;
alter table public.history
  alter column text set not null,
  alter column relationship set not null,
  alter column category set not null,
  add constraint history_text_len check (char_length(text) between 5 and 400),
  add constraint history_relationship_chk check (relationship in ('pasangan','gebetan','teman','keluarga','umum')),
  add constraint history_category_chk check (category in ('receh','deep','nostalgia','masa_depan','dilema','seru'));

-- ── Mode jodoh di room ───────────────────────────────────────
alter table public.rooms
  add column mode text not null default 'ngobrol' check (mode in ('ngobrol', 'jodoh')),
  add column answers jsonb not null default '{}'::jsonb,
  add column revealed boolean not null default false;

-- Kirim jawaban rahasia secara atomik. Terbuka otomatis kalau semua anggota sudah menjawab.
create or replace function public.answer_room(p_code text, p_token uuid, p_text text)
returns void
language plpgsql
set search_path = public
as $$
declare
  r public.rooms%rowtype;
  m public.room_members%rowtype;
  answered int;
  total int;
begin
  select * into r from public.rooms where code = p_code for update;
  if not found then raise exception 'room_not_found' using errcode = 'P0002'; end if;
  if r.expires_at < now() then raise exception 'room_expired' using errcode = 'P0003'; end if;
  select * into m from public.room_members where room_code = p_code and token = p_token;
  if not found then raise exception 'not_member' using errcode = 'P0005'; end if;
  if r.mode <> 'jodoh' or r.question is null then raise exception 'no_question' using errcode = 'P0006'; end if;
  if r.revealed then raise exception 'already_revealed' using errcode = 'P0007'; end if;

  r.answers := r.answers || jsonb_build_object(m.id::text, left(p_text, 80));
  select count(*) into total from public.room_members where room_code = p_code;
  select count(*) into answered from jsonb_object_keys(r.answers);
  update public.rooms
    set answers = r.answers,
        revealed = answered >= total,
        version = version + 1,
        updated_at = now()
    where code = p_code;
end;
$$;

revoke execute on function public.answer_room(text, uuid, text) from public, anon, authenticated;
grant execute on function public.answer_room(text, uuid, text) to service_role;
