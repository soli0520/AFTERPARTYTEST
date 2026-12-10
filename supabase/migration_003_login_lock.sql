-- 로그인 / 코드 입력 실패 횟수 기록 (10회 틀리면 3분 잠금)
-- Supabase SQL Editor에 붙여넣고 Run (여러 번 실행해도 안전)
create table if not exists attempts (
  key text primary key,          -- 예: login:ip:1.2.3.4 / login:nick:철수 / scan:{guest id}
  fails int not null default 0,
  locked_until timestamptz,
  updated_at timestamptz default now()
);
alter table attempts enable row level security;
notify pgrst, 'reload schema';
