-- 관리자 화면에서 호감 토큰 / 결과 공개를 직접 열고 닫는 설정
-- Supabase SQL Editor에 붙여넣고 Run (여러 번 실행해도 안전)
create table if not exists settings (
  key text primary key,     -- like_mode / result_mode
  value text not null       -- auto(시간대로) / open(강제 열기) / closed(강제 닫기)
);
alter table settings enable row level security;
notify pgrst, 'reload schema';
