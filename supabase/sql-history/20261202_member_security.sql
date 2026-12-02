-- 2026-12-02 회원 보안 정책 변경 이력
-- 현재 운영 DB의 설정 보관용
-- 전체 복원용 마이그레이션이 아님
-- Supabase에서 다시 실행하지 말 것


-- =====================================
-- 1. RLS 활성화
-- =====================================

ALTER TABLE public."user"
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.profiles
ENABLE ROW LEVEL SECURITY;


-- =====================================
-- 2. 회원 개인정보 공개 정책 제거
-- =====================================

DROP POLICY IF EXISTS "RLS USER-ALL"
ON public."user";


-- =====================================
-- 3. 회원 테이블 접근 정책
-- =====================================

CREATE POLICY "USER RLS-SELECT"
ON public."user"
FOR SELECT
TO PUBLIC
USING (auth.uid() = id);

CREATE POLICY "USER RLS-UPDATE"
ON public."user"
FOR UPDATE
TO PUBLIC
USING (auth.uid() = id);

CREATE POLICY "USER RLS=INSERT"
ON public."user"
FOR INSERT
TO PUBLIC
WITH CHECK (auth.uid() = id);


-- =====================================
-- 4. 공개 프로필 접근 정책
-- =====================================

CREATE POLICY profiles_public_select
ON public.profiles
FOR SELECT
TO anon, authenticated
USING (true);

CREATE POLICY profiles_update_own
ON public.profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);


-- =====================================
-- 5. 회원 테이블 접근 권한
-- =====================================

REVOKE ALL PRIVILEGES
ON TABLE public."user"
FROM PUBLIC, anon;

REVOKE DELETE
ON TABLE public."user"
FROM authenticated;

-- ★ 불필요한 권한 제거
REVOKE TRUNCATE, REFERENCES, TRIGGER, MAINTAIN
ON TABLE public."user"
FROM PUBLIC, anon, authenticated;

-- ★ 필요한 권한만 유지
GRANT SELECT, INSERT, UPDATE
ON TABLE public."user"
TO authenticated;


-- =====================================
-- 6. 공개 프로필 접근 권한
-- =====================================

REVOKE ALL PRIVILEGES
ON TABLE public.profiles
FROM PUBLIC, anon, authenticated;

GRANT SELECT
ON TABLE public.profiles
TO anon, authenticated;

GRANT UPDATE (nickname, avatar_url)
ON TABLE public.profiles
TO authenticated;


-- =====================================
-- 7. 회원 관련 함수 실행 권한 제한
-- =====================================

REVOKE EXECUTE
ON FUNCTION public.handle_new_user()
FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE
ON FUNCTION public.create_member_profile()
FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE
ON FUNCTION public.update_profile_timestamp()
FROM PUBLIC, anon, authenticated;


-- =====================================
-- 8. 회원 관련 트리거 정의
-- =====================================

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();

CREATE TRIGGER trg_create_member_profile
AFTER INSERT ON public."user"
FOR EACH ROW
EXECUTE FUNCTION public.create_member_profile();

CREATE TRIGGER trg_update_profile_timestamp
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_profile_timestamp();