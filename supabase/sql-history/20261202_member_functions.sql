-- 2026-12-02: 회원 보안 함수 정의 보관
-- 운영 DB에서 추출한 정의. 전체 마이그레이션이 아님.
-- 테이블, 트리거, RLS 및 실행 권한은 별도 보관 필요.
-- 이미 적용된 SQL이며 자동 실행하지 말 것.


-- 1. 신규 회원 공개 프로필 자동 생성

CREATE OR REPLACE FUNCTION public.create_member_profile()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
    INSERT INTO public.profiles (
        id,
        nickname
    )
    VALUES (
        NEW.id,
        '회원_' || left(NEW.id::text, 8)
    )
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;
END;
$function$;


-- 2. 신규 회원 정보 및 약관 동의 저장

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
    INSERT INTO public."user" (
        id,
        email,
        service_agreed,
        privacy_agreed,
        marketing_agreed
    )
    VALUES (
        NEW.id,
        NEW.email,

        -- 서비스 이용약관 동의
        COALESCE(
            NEW.raw_user_meta_data -> 'service_agreed'
            = 'true'::jsonb,
            false
        ),

        -- 개인정보 수집 및 이용동의
        COALESCE(
            NEW.raw_user_meta_data -> 'privacy_agreed'
            = 'true'::jsonb,
            false
        ),

        -- 마케팅 및 광고 수신 동의
        COALESCE(
            NEW.raw_user_meta_data -> 'marketing_agreed'
            = 'true'::jsonb,
            false
        )
    );

    RETURN NEW;
END;
$function$;


-- 3. 공개 프로필 수정 시간 자동 갱신

CREATE OR REPLACE FUNCTION public.update_profile_timestamp()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
BEGIN
    NEW.updated_at := now();

    RETURN NEW;
END;
$function$;