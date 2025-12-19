-- Enable extension
create extension if not exists pgcrypto;

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  host_token text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists participants (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  display_name text not null,
  post_token text not null unique,
  created_at timestamptz not null default now()
);

create index if not exists idx_participants_event on participants(event_id);

create table if not exists prompts (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  text text not null,
  is_current boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_prompts_event on prompts(event_id);

create unique index if not exists one_current_prompt_per_event
on prompts(event_id)
where is_current = true;

create table if not exists answers (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  prompt_id uuid not null references prompts(id) on delete cascade,
  participant_id uuid not null references participants(id) on delete cascade,
  body text not null,
  is_featured boolean not null default false,
  featured_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_answers_event on answers(event_id);
create index if not exists idx_answers_prompt on answers(prompt_id);
create index if not exists idx_answers_participant on answers(participant_id);
create index if not exists idx_answers_featured on answers(event_id, is_featured, created_at);

-- RLS: API（Service Role）経由でのみ操作するため、匿名は全拒否のまま
alter table events enable row level security;
alter table participants enable row level security;
alter table prompts enable row level security;
alter table answers enable row level security;

-- Realtimeを使う場合：Dashboard > Database > Replication > Realtime で
-- prompts / answers を ON にしてください。
