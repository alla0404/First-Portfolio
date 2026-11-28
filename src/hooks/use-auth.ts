import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/stores";
import { useEffect } from "react";

export default function useAuthListener() {
  const setUser = useAuthStore((state) => state.setUser);

  useEffect(() => {
    const checkSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session?.user) {
        setUser({
          id: session.user.id,
          email: session.user.email ?? "",

          // ★ 수정 1: 관리자 권한 확인
          role: session.user.app_metadata?.role === "admin" ? "admin" : "user",
        });
      }
    };

    checkSession();

    // 실시간 상태 변화 감지
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (session?.user) {
          setUser({
            id: session.user.id,
            email: session.user.email ?? "",

            // ★ 수정 2: 관리자 권한 확인
            role:
              session.user.app_metadata?.role === "admin" ? "admin" : "user",
          });
        } else {
          setUser(null);
        }
      },
    );

    return () => listener.subscription.unsubscribe();

    // ★ 수정 3: 의존성 배열
  }, [setUser]);
}
