-- 이심전심 내 답을 프로필에 미리 저장
-- Supabase SQL Editor에 붙여넣고 Run (여러 번 실행해도 안전)
alter table guests add column if not exists tp_answers jsonb;
notify pgrst, 'reload schema';
