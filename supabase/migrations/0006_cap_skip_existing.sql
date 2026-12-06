-- Trigger cap jangan menggagalkan upsert yang hanya mengenai baris yang sudah ada.
create or replace function public.cap_user_rows() returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_table_name = 'history' then
    if (select count(*) from public.history where user_id = new.user_id) >= 600 then
      raise exception 'history_full';
    end if;
  elsif tg_table_name = 'favorites' then
    if not exists (select 1 from public.favorites where user_id = new.user_id and text = new.text)
       and (select count(*) from public.favorites where user_id = new.user_id) >= 500 then
      raise exception 'favorites_full';
    end if;
  end if;
  return new;
end;
$$;
