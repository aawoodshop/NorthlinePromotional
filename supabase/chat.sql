-- OrlandoLanyards live chat: tables and visitor functions.
-- Visitors never read the tables directly; they go through the functions below,
-- which check a secret token that only the visitor's browser holds.
-- The owner's inbox reads and writes through the Vercel API with the secret key.

create table if not exists public.chat_conversations (
  id uuid primary key default gen_random_uuid(),
  visitor_token uuid not null default gen_random_uuid(),
  visitor_name text not null check (char_length(visitor_name) between 1 and 80),
  visitor_email text not null check (char_length(visitor_email) between 3 and 160),
  site text not null default 'orlandolanyards',
  context jsonb not null default '{}'::jsonb,
  status text not null default 'open' check (status in ('open','closed')),
  unread_by_agent int not null default 0,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  sender text not null check (sender in ('visitor','agent')),
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index if not exists chat_messages_conv_idx on public.chat_messages(conversation_id, id);
create index if not exists chat_conversations_last_idx on public.chat_conversations(last_message_at desc);

alter table public.chat_conversations enable row level security;
alter table public.chat_messages enable row level security;
-- No policies: the publishable (anon) key cannot read or write these tables directly.
revoke all on public.chat_conversations from anon, authenticated;
revoke all on public.chat_messages from anon, authenticated;

create or replace function public.chat_start(p_name text, p_email text, p_body text, p_context jsonb default '{}'::jsonb)
returns table(conversation_id uuid, token uuid)
language plpgsql security definer set search_path = public as $$
declare c public.chat_conversations;
begin
  if coalesce(trim(p_body),'') = '' then raise exception 'empty message'; end if;
  insert into public.chat_conversations(visitor_name, visitor_email, context, unread_by_agent)
  values (left(trim(p_name),80), left(trim(p_email),160), coalesce(p_context,'{}'::jsonb), 1)
  returning * into c;
  insert into public.chat_messages(conversation_id, sender, body) values (c.id, 'visitor', left(trim(p_body),2000));
  return query select c.id, c.visitor_token;
end $$;

create or replace function public.chat_send(p_conversation uuid, p_token uuid, p_body text)
returns bigint
language plpgsql security definer set search_path = public as $$
declare new_id bigint; recent int;
begin
  if not exists (select 1 from public.chat_conversations where id = p_conversation and visitor_token = p_token) then
    raise exception 'not allowed';
  end if;
  if coalesce(trim(p_body),'') = '' then raise exception 'empty message'; end if;
  select count(*) into recent from public.chat_messages
    where conversation_id = p_conversation and sender = 'visitor' and created_at > now() - interval '1 minute';
  if recent >= 15 then raise exception 'too many messages'; end if;
  insert into public.chat_messages(conversation_id, sender, body) values (p_conversation, 'visitor', left(trim(p_body),2000))
    returning id into new_id;
  update public.chat_conversations set last_message_at = now(), unread_by_agent = unread_by_agent + 1, status = 'open'
    where id = p_conversation;
  return new_id;
end $$;

create or replace function public.chat_fetch(p_conversation uuid, p_token uuid, p_after bigint default 0)
returns table(id bigint, sender text, body text, created_at timestamptz)
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.chat_conversations c where c.id = p_conversation and c.visitor_token = p_token) then
    raise exception 'not allowed';
  end if;
  return query select m.id, m.sender, m.body, m.created_at from public.chat_messages m
    where m.conversation_id = p_conversation and m.id > coalesce(p_after,0) order by m.id;
end $$;

revoke all on function public.chat_start(text,text,text,jsonb) from public;
revoke all on function public.chat_send(uuid,uuid,text) from public;
revoke all on function public.chat_fetch(uuid,uuid,bigint) from public;
grant execute on function public.chat_start(text,text,text,jsonb) to anon, authenticated;
grant execute on function public.chat_send(uuid,uuid,text) to anon, authenticated;
grant execute on function public.chat_fetch(uuid,uuid,bigint) to anon, authenticated;
