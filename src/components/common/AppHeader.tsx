import { useState } from "react";
import { NavLink, useNavigate } from "react-router";
import { useAuthStore } from "@/stores";
import { toast } from "sonner";
import { ShieldCheck, Building2, Menu, X } from "lucide-react";

// 공통 메뉴
const menus = [
  { to: "/", label: "포트폴리오" },
  { to: "/paper-hanger", label: "도배하는 개발자 (소개)" },
  { to: "/insight", label: "이야기" },
  { to: "/paper-hanger/companies", label: "전문가 찾기" },
];

function AppHeader() {
  const navigate = useNavigate();

  const user = useAuthStore((state) => state.user);
  const reset = useAuthStore((state) => state.reset);

  const isAdmin = user?.role === "admin";

  // ★ 모바일 메뉴 열기 / 닫기
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = async () => {
    try {
      await reset();
      closeMenu();

      toast.success("로그아웃 되었습니다.");
      navigate("/sign-in");
    } catch (error) {
      console.error(error);
      toast.error("로그아웃 중 오류가 발생했습니다.");
    }
  };

  return (
    <header className="fixed inset-x-0 top-0 z-20 bg-[#263A2B] text-[#F4F7F1]">
      <div className="mx-auto flex h-20 w-full items-center justify-between gap-4 px-4 sm:px-6">
        {/* 로고 */}
        <NavLink to="/" onClick={closeMenu}>
          <img
            src="/assets/images/googy.png"
            alt="도배하는 개발자"
            className="h-12 w-12 shrink-0"
          />
        </NavLink>

        {/* 모바일 사이트 이름 */}
        <span className="flex-1 font-bold xl:hidden">도배하는 개발자</span>

        {/* PC 메뉴 */}
        <nav className="hidden items-center gap-5 whitespace-nowrap xl:flex">
          {menus.map((menu) => (
            <NavLink
              key={menu.to}
              to={menu.to}
              end={menu.to === "/"}
              className={({ isActive }) =>
                `font-semibold transition-colors ${
                  isActive ? "text-green-300" : "hover:text-green-300"
                }`
              }
            >
              {menu.label}
            </NavLink>
          ))}

          {user && (
            <NavLink
              to="/paper-hanger/company/dashboard"
              className="flex items-center gap-2 font-semibold hover:text-green-300"
            >
              <Building2 size={18} />
              나의 업체 관리
            </NavLink>
          )}
        </nav>

        {/* 로그인 영역 */}
        <div className="flex shrink-0 items-center gap-3">
          {user ? (
            <>
              <span className="hidden max-w-40 truncate 2xl:block">
                {user.email}
              </span>

              {isAdmin && (
                <NavLink
                  to="/admin/companies"
                  className="hidden items-center gap-2 rounded-lg border px-3 py-2 text-sm xl:flex"
                >
                  <ShieldCheck size={18} />
                  관리자
                </NavLink>
              )}

              <button
                type="button"
                onClick={handleLogout}
                className="cursor-pointer whitespace-nowrap text-sm font-semibold"
              >
                로그아웃
              </button>
            </>
          ) : (
            <NavLink
              to="/sign-in"
              onClick={closeMenu}
              className="whitespace-nowrap text-sm font-semibold"
            >
              로그인
            </NavLink>
          )}

          {/* ★ 모바일 햄버거 버튼 */}
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="cursor-pointer p-1 xl:hidden"
            aria-label={menuOpen ? "메뉴 닫기" : "메뉴 열기"}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={26} /> : <Menu size={26} />}
          </button>
        </div>
      </div>

      {/* ★ 모바일 메뉴 */}
      {menuOpen && (
        <nav className="max-h-[70dvh] space-y-1 overflow-y-auto border-t border-white/20 px-4 py-3 xl:hidden">
          {menus.map((menu) => (
            <NavLink
              key={menu.to}
              to={menu.to}
              end={menu.to === "/"}
              onClick={closeMenu}
              className={({ isActive }) =>
                `block rounded-lg px-4 py-3 font-semibold ${
                  isActive ? "bg-white/15 text-green-300" : "hover:bg-white/10"
                }`
              }
            >
              {menu.label}
            </NavLink>
          ))}

          {user && (
            <NavLink
              to="/paper-hanger/company/dashboard"
              onClick={closeMenu}
              className="flex items-center gap-2 rounded-lg px-4 py-3 font-semibold hover:bg-white/10"
            >
              <Building2 size={18} />
              나의 업체 관리
            </NavLink>
          )}

          {isAdmin && (
            <NavLink
              to="/admin/companies"
              onClick={closeMenu}
              className="flex items-center gap-2 rounded-lg px-4 py-3 font-semibold hover:bg-white/10"
            >
              <ShieldCheck size={18} />
              관리자
            </NavLink>
          )}
        </nav>
      )}
    </header>
  );
}

export { AppHeader };
