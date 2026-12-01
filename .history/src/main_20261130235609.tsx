import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";
import { ThemeProvider } from "./components/common/theme-provider.tsx";
import { Toaster } from "./components/ui/sonner.tsx";

import App from "./pages/insight";
import SignIn from "./pages/sign-in";
import Authcallback from "./pages/auth/callback.tsx";
import SignUp from "./pages/sign-up";
import Rootlayout from "./pages/layout.tsx";
import CreacTopic from "./pages/topics/[topic_id]/create.tsx";
import TopicDetail from "./pages/topics/[topic_id]/detail.tsx";

import "./index.css";

import Portfolio from "./pages/portfolio/index.tsx";
import PaperHanger from "./pages/paper-hanger/index.tsx";
import CompanyRegister from "./pages/company/register.tsx";
import AdminCompanies from "./pages/admin/companies.tsx";

// ★ 업체 전용 관리 페이지 추가
import CompanyDashboard from "./pages/company/dashboard.tsx";
import CompanyList from "./pages/company/index.tsx";
import CompanyDetail from "./pages/company/detail.tsx";
import CreateCompanyProject from "./pages/company/projects/create.tsx";
import CompanyProjects from "./pages/company/projects/index.tsx";
import EditCompanyProject from "./pages/company/projects/edit.tsx";
import PublicProjectDetail from "./pages/company/projects/public-deteil.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider defaultTheme="theme-green" storageKey="vite-ui-theme">
      <BrowserRouter>
        <Routes>
          <Route element={<Rootlayout />}>
            <Route index element={<Portfolio />} />

            <Route path="sign-in" element={<SignIn />} />

            <Route path="auth/callback" element={<Authcallback />} />

            <Route path="sign-up" element={<SignUp />} />

            <Route path="topics/create" element={<CreacTopic />} />

            <Route path="topics/:id/create" element={<CreacTopic />} />

            <Route path="topics/:id/detail" element={<TopicDetail />} />

            <Route path="paper-hanger" element={<PaperHanger />} />

            <Route path="insight" element={<App />} />

            <Route
              path="paper-hanger/company/register"
              element={<CompanyRegister />}
            />

            {/* ★ 업체 전용 관리 페이지 주소 추가 */}
            <Route
              path="paper-hanger/company/dashboard"
              element={<CompanyDashboard />}
            />
            {/* ★ 시공 사례 등록 페이지 */}
            <Route
              path="paper-hanger/company/:companyId/projects/create"
              element={<CreateCompanyProject />}
            />
            {/* ★ 시공 사례 수정 페이지 추가 */}

            <Route
              path="paper-hanger/company/:companyId/projects/:projectId/edit"
              element={<EditCompanyProject />}
            />
            {/* ★ 시공 포트폴리오 관리 페이지 */}
            <Route
              path="paper-hanger/company/:companyId/projects"
              element={<CompanyProjects />}
            />
            {/* ★ 전문가 검색 페이지 추가 */}
            <Route path="paper-hanger/companies" element={<CompanyList />} />

            <Route path="/admin/companies" element={<AdminCompanies />} />
            {/* ★ 업체 상세 페이지 추가 */}
            <Route
              path="paper-hanger/companies/:id"
              element={<CompanyDetail />}
            />
            <Route
              path="paper-hanger/companies/:id/projects/:projectId"
              element={<PublicProjectDetail />}
            />
          </Route>
        </Routes>
      </BrowserRouter>

      <Toaster richColors position="top-center" />
    </ThemeProvider>
  </StrictMode>,
);
