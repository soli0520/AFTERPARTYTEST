-- 이미 schema.sql을 실행한 DB에 새 기능(호감 토큰, 거짓말 탐지기, 숨은 취향 탐정)용 칸 추가
-- Supabase SQL Editor에 붙여넣고 Run (여러 번 실행해도 안전)
alter table guests add column if not exists tl_items text[];
alter table guests add column if not exists tl_lie int;
alter table encounters add column if not exists a_detect jsonb;
alter table encounters add column if not exists b_detect jsonb;
alter table likes add column if not exists tokens int not null default 1;
notify pgrst, 'reload schema';
