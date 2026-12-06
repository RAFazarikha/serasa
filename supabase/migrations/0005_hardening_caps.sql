-- Jawaban jodoh terikat ke pertanyaan: jawaban basi (setelah host lanjut) ditolak.
drop function if exists public.answer_room(text, uuid, text);

create function public.answer_room(p_code text, p_token uuid, p_text text, p_question_id text)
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
  if r.question->>'id' is distinct from p_question_id then raise exception 'stale_question' using errcode = 'P0008'; end if;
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

revoke execute on function public.answer_room(text, uuid, text, text) from public, anon, authenticated;
grant execute on function public.answer_room(text, uuid, text, text) to service_role;

-- Batas baris per user di level DB (PostgREST bisa menulis langsung, melewati rate limit aplikasi).
create or replace function public.cap_user_rows() returns trigger
language plpgsql
set search_path = public
as $$
begin
  if (select count(*) from public.history where user_id = new.user_id) >= 600 and tg_table_name = 'history' then
    raise exception 'history_full';
  end if;
  if (select count(*) from public.favorites where user_id = new.user_id) >= 500 and tg_table_name = 'favorites' then
    raise exception 'favorites_full';
  end if;
  return new;
end;
$$;

create trigger history_cap before insert on public.history for each row execute function public.cap_user_rows();
create trigger favorites_cap before insert on public.favorites for each row execute function public.cap_user_rows();
