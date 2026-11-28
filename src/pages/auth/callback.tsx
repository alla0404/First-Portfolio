import { useEffect } from "react";
import { useNavigate } from "react-router";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

// ★ 추가 1: Zustand 불러오기
import { useAuthStore } from "@/stores";

export default function Authcallback() {
  const navigate = useNavigate();

  // ★ 추가 2: 사용자 정보 저장 함수
  const setUser = useAuthStore((state) => state.setUser);

  useEffect(() => {
    const handleAuthCallback = async () => {
      // 1. 현재 세션 정보 가져오기
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      // 2. 세션 오류 또는 세션이 없는 경우 처리
      if (sessionError || !session) {
        console.error(
          "세션 처리 오류, 다시 로그인 페이지로 리디렉션합니다.",
          sessionError,
        );

        toast.error("로그인 처리 중 오류가 발생했습니다.");

        navigate("/sign-in");
        return;
      }

      // ★ 추가 3: Supabase 사용자 정보 가져오기
      const user = session.user;

      // ★ 추가 4: Zustand에 사용자 정보 저장
      setUser({
        id: user.id,
        email: user.email ?? "",
        role: user.app_metadata?.role === "admin" ? "admin" : "user",
      });

      // ★ 추가 5: 관리자 권한 확인용 콘솔
      console.log("Supabase 사용자 권한:", user.app_metadata?.role);

      // 3. 메인 페이지로 이동
      toast.success("로그인을 성공하였습니다.");
      navigate("/");
    };

    handleAuthCallback();

    // ★ 수정 6: 의존성 배열에 setUser 추가
  }, [navigate, setUser]);

  return (
    <main className="w-full h-full min-h-180 flex items-center justify-center">
      로그인을 진행 중입니다.
    </main>
  );
}
