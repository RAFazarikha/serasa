-- Pengerasan Fase 2.

-- 1) Channel room bersifat PRIVATE: anon hanya boleh MENERIMA broadcast (SELECT),
--    tidak ada policy INSERT, jadi hanya service role (server) yang bisa menyiarkan.
create policy "room broadcast: anon can receive"
  on realtime.messages for select
  to anon, authenticated
  using (realtime.topic() like 'room:%' and extension = 'broadcast');

-- 2) Gabung room secara atomik: kunci baris room, cek batas anggota, tambah anggota,
--    naikkan version, semuanya dalam satu transaksi (tidak bisa balapan).
create or replace function public.join_room(p_code text, p_name text, p_max int)
returns table (member_id uuid, member_token uuid)
language plpgsql
set search_path = public
as $$
declare
  r public.rooms%rowtype;
  n int;
begin
  select * into r from public.rooms where code = p_code for update;
  if not found then raise exception 'room_not_found' using errcode = 'P0002'; end if;
  if r.expires_at < now() then raise exception 'room_expired' using errcode = 'P0003'; end if;

  select count(*) into n from public.room_members where room_code = p_code;
  if n >= p_max then raise exception 'room_full' using errcode = 'P0004'; end if;

  insert into public.room_members (room_code, name) values (p_code, p_name)
    returning id, token into member_id, member_token;
  update public.rooms set version = version + 1, updated_at = now() where code = p_code;
  return next;
end;
$$;

revoke execute on function public.join_room(text, text, int) from public, anon, authenticated;
grant execute on function public.join_room(text, text, int) to service_role;
