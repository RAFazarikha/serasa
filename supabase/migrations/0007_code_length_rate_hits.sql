-- 1) Kode room: 4 huruf (kode lama yang masih hidup) atau 6 huruf (kode baru).
alter table public.rooms drop constraint if exists rooms_code_check;
alter table public.rooms add constraint rooms_code_check check (code ~ '^([A-Z]{4}|[A-Z]{6})$');

-- 2) Rate limit bersama lintas instance: satu baris per key, jendela tetap (fixed window).
create table if not exists public.rate_hits (
  key          text primary key,
  count        int not null,
  window_start timestamptz not null default now()
);
create index if not exists rate_hits_window_start_idx on public.rate_hits (window_start);
alter table public.rate_hits enable row level security; -- tanpa policy: hanya service_role

-- Pembersihan baris lama dilakukan endpoint cron (app/api/cron), bukan di dalam fungsi.
-- Atomik: naikkan hitungan atau mulai jendela baru. Mengembalikan jumlah hit di jendela aktif.
create or replace function public.rate_hit(p_key text, p_limit int, p_window_seconds int)
returns table (allowed boolean, retry_after int)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  c int;
  ws timestamptz;
begin
  if p_key is null or length(p_key) = 0 or length(p_key) > 200 or p_window_seconds < 1 or p_limit < 1 then
    raise exception 'invalid_args';
  end if;
  insert into public.rate_hits as h (key, count, window_start) values (p_key, 1, now())
  on conflict (key) do update set
    count = case when h.window_start + make_interval(secs => p_window_seconds) <= now() then 1 else h.count + 1 end,
    window_start = case when h.window_start + make_interval(secs => p_window_seconds) <= now() then now() else h.window_start end
  returning h.count, h.window_start into c, ws;
  return query select c <= p_limit,
    greatest(1, ceil(extract(epoch from (ws + make_interval(secs => p_window_seconds) - now())))::int);
end;
$$;

revoke all on table public.rate_hits from public, anon, authenticated;
revoke execute on function public.rate_hit(text, int, int) from public, anon, authenticated;
grant execute on function public.rate_hit(text, int, int) to service_role;

-- Down (manual):
--   drop function public.rate_hit(text, int, int); drop table public.rate_hits;
--   alter table public.rooms drop constraint rooms_code_check;
--   alter table public.rooms add constraint rooms_code_check check (code ~ '^[A-Z]{4}$');  -- gagal bila ada kode 6 huruf hidup
