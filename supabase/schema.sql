-- Supabase SQL Editor에 통째로 붙여넣고 Run
create extension if not exists pgcrypto;

create table if not exists guests (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,          -- 이름표 QR/수동입력용 4자리 코드
  token text unique not null,         -- 개인 초대 링크용
  pin text not null,                  -- 다른 브라우저에서 재로그인용 4자리
  name text not null,                 -- 관리자만 보는 실명
  table_no int,
  nickname text,
  gender text check (gender in ('M','F')),
  age_band text,
  region text,
  relation text,
  tags text[] default '{}',
  mbti text,
  intro text,
  hidden_food text,                   -- 비공개: 숨은 공통점용
  hidden_weekend text,                -- 비공개: 숨은 공통점용
  like_opt_in boolean default false,  -- 솔로 & 호감 표시 참여
  interest text check (interest in ('M','F','ALL')),
  contact text,                       -- 서로 토큰 2개 이상일 때만 공개
  tp_answers jsonb,                   -- 이심전심 미리 답 {질문id: 0~3}
  tl_items text[],                    -- 거짓말 탐지기 문장 3개 (비공개)
  tl_lie int,                         -- 그중 거짓 문장 번호 0~2
  profile_done boolean default false,
  created_at timestamptz default now()
);

create table if not exists encounters (
  id uuid primary key default gen_random_uuid(),
  a uuid not null references guests(id) on delete cascade,  -- 항상 a < b
  b uuid not null references guests(id) on delete cascade,
  game_type text not null,
  payload jsonb not null,
  a_answer jsonb,
  b_answer jsonb,
  points int,
  a_detect jsonb,                     -- 숨은 취향 탐정 진행 상황
  b_detect jsonb,
  completed_at timestamptz,
  created_at timestamptz default now(),
  unique (a, b)
);

create table if not exists likes (
  from_id uuid references guests(id) on delete cascade,
  to_id uuid references guests(id) on delete cascade,
  tokens int not null default 1 check (tokens between 1 and 10),
  created_at timestamptz default now(),
  primary key (from_id, to_id)
);

-- 로그인 / 코드 입력 실패 횟수 (10회 틀리면 3분 잠금)
create table if not exists attempts (
  key text primary key,
  fails int not null default 0,
  locked_until timestamptz,
  updated_at timestamptz default now()
);
alter table attempts enable row level security;

-- 관리자 수동 설정 (호감 토큰 / 결과 공개: auto / open / closed)
create table if not exists settings (
  key text primary key,
  value text not null
);
alter table settings enable row level security;

-- 브라우저에서 직접 접근 차단: 서버(service_role)만 읽고 쓴다
alter table guests enable row level security;
alter table encounters enable row level security;
alter table likes enable row level security;

notify pgrst, 'reload schema';
