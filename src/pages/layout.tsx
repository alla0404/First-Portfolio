import { Outlet } from "react-router";
import { AppFooter, AppHeader } from "../components/common";
import useAuthListener from "@/hooks/use-auth";

export default function Rootlayout() {
  useAuthListener();

  return (
    <div className="page">
      <AppHeader />

      {/* ★ 상단 여백 수정 */}
      <div className="w-full pt-20">
        <Outlet />
      </div>

      <AppFooter />
    </div>
  );
}
