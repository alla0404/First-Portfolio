import { NavLink, useNavigate } from "react-router";
import { useAuthStore } from "@/stores";
import { Separator } from "../ui";
import { toast } from "sonner";

// ★ 업체 관리 아이콘 추가
import { ShieldCheck, Building2 } from "lucide-react";

function AppHeader() {
  const navigate = useNavigate();

  const user = useAuthStore((state) => state.user);

  // 관리자 권한 확인
  const isAdmin = user?.role === "admin";

  const reset = useAuthStore((state) => state.reset);

  const handleLogout = async () => {
    try {
      await reset(); // Zustand + Supabase 모두 로그아웃

      toast.success("로그아웃 되었습니다.");
      navigate("/sign-in");
    } catch (error) {
      console.error(error);
      toast.error("로그아웃 중 오류가 발생했습니다.");
    }
  };

  return (
    <header className="fixed top-0 inset-x-0 z-20 bg-[#263A2B] text-[#F4F7F1]">
      <div
        className="
          w-full mx-auto
          flex flex-col gap-3
          px-4 py-3
          sm:px-6
          md:flex-row md:items-center md:justify-between
        "
      >
        {/* 로고 + PC 네비게이션 + 로그인 UI */}
        <div className="flex w-full min-w-0 items-center justify-between gap-4">
          {/* 로고 */}
          <img
            src="/assets/images/googy.png"
            alt="@googy"
            className="w-13 h-13 shrink-0 cursor-pointer"
            onClick={() => navigate("/")}
          />

          {/* PC 메뉴 */}
          <nav className="hidden md:flex items-center gap-5 whitespace-nowrap">
            <NavLink to="/" className="font-semibold">
              포트폴리오
            </NavLink>

            <NavLink to="/paper-hanger" className="font-semibold">
              도배하는 개발자(소개)
            </NavLink>

            <NavLink to="/insight" className="font-semibold">
              이야기
            </NavLink>

            {/* ★ PC 나의 업체 관리 메뉴 */}
            {user && (
              <NavLink
                to="/paper-hanger/company/dashboard"
                className={({ isActive }) =>
                  `flex items-center gap-2 font-semibold
                  transition-colors ${
                    isActive ? "text-green-300" : "hover:text-green-300"
                  }`
                }
              >
                <Building2 size={18} />
                나의 업체 관리
              </NavLink>
            )}
          </nav>

          {/* 로그인 UI */}
          {user ? (
            <div className="flex shrink-0 items-center gap-2 md:gap-5">
              {/* 이메일은 넓은 PC 화면에서만 표시 */}
              <span className="hidden xl:block max-w-56 truncate">
                {user.email}
              </span>

              <Separator
                orientation="vertical"
                className="hidden xl:block h-4!"
              />

              {/* 관리자 전용 버튼 */}
              {isAdmin && (
                <NavLink
                  to="/admin/companies"
                  className="
                    flex items-center gap-2
                    rounded-lg
                    border border-[#F4F7F1]/40
                    bg-white/10
                    hover:bg-white/20
                    px-3 py-2
                    text-sm font-semibold
                    whitespace-nowrap
                    transition-colors
                  "
                >
                  <ShieldCheck size={18} />
                  관리자
                </NavLink>
              )}

              <button
                type="button"
                onClick={handleLogout}
                className="whitespace-nowrap cursor-pointer font-semibold"
              >
                로그아웃
              </button>
            </div>
          ) : (
            <NavLink to="/sign-in" className="whitespace-nowrap">
              로그인
            </NavLink>
          )}
        </div>

        {/* 모바일 메뉴 */}
        <nav
          className="
            flex md:hidden
            items-center gap-5
            overflow-x-auto
            whitespace-nowrap
            pb-1
          "
        >
          <NavLink to="/" className="font-semibold shrink-0">
            포트폴리오
          </NavLink>

          <NavLink to="/paper-hanger" className="font-semibold shrink-0">
            도배하는 개발자 (소개)
          </NavLink>

          <NavLink to="/insight" className="font-semibold shrink-0">
            이야기
          </NavLink>

          {/* ★ 전문가 찾기 메뉴 추가 */}
          <NavLink to="/paper-hanger/companies" className="font-semibold">
            전문가 찾기
          </NavLink>

          {/* ★ 모바일 나의 업체 관리 메뉴 */}
          {/* ★ 전문가 찾기 메뉴 추가 */}
          <NavLink to="/paper-hanger/companies" className="font-semibold">
            전문가 찾기
          </NavLink>
          {user && (
            <NavLink
              to="/paper-hanger/company/dashboard"
              className={({ isActive }) =>
                `flex items-center gap-2 font-semibold shrink-0
                transition-colors ${
                  isActive ? "text-green-300" : "hover:text-green-300"
                }`
              }
            >
              <Building2 size={18} />
              나의 업체 관리
            </NavLink>
          )}
        </nav>
      </div>
    </header>
  );
}

export { AppHeader };
