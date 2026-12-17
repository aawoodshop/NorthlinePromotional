-- Adds the visitor's phone number to the chat.
alter table public.chat_conversations add column if not exists visitor_phone text check (visitor_phone is null or char_length(visitor_phone) between 7 and 30);

drop function if exists public.chat_start(text,text,text,jsonb);
create or replace function public.chat_start(p_name text, p_email text, p_body text, p_context jsonb default '{}'::jsonb, p_phone text default null)
returns table(conversation_id uuid, token uuid)
language plpgsql security definer set search_path = public as $$
declare c public.chat_conversations;
begin
  if coalesce(trim(p_body),'') = '' then raise exception 'empty message'; end if;
  if p_phone is not null and trim(p_phone) !~ '^[0-9+()\-. ]{7,30}$' then raise exception 'invalid phone'; end if;
  insert into public.chat_conversations(visitor_name, visitor_email, visitor_phone, context, unread_by_agent)
  values (left(trim(p_name),80), left(trim(p_email),160), nullif(trim(p_phone),''), coalesce(p_context,'{}'::jsonb), 1)
  returning * into c;
  insert into public.chat_messages(conversation_id, sender, body) values (c.id, 'visitor', left(trim(p_body),2000));
  return query select c.id, c.visitor_token;
end $$;
revoke all on function public.chat_start(text,text,text,jsonb,text) from public;
grant execute on function public.chat_start(text,text,text,jsonb,text) to anon, authenticated;
