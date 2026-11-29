import { useEffect, useState } from "react";

import { useNavigate, useParams } from "react-router";

import {
  ArrowLeft,
  Plus,
  Images,
  Eye,
  EyeOff,
  RefreshCw,
  LoaderCircle,
  Trash2, // ★ 추가
} from "lucide-react";

import { supabase } from "@/lib/supabase";

import {
  fetchCompanyProjects,
  type ManagedProject,
} from "@/lib/company-project";

import { ProjectCard } from "@/components/company";

type Filter = "all" | "public" | "private" | "pending";

export default function CompanyProjects() {
  const navigate = useNavigate();

  const { companyId } = useParams();

  const [companyName, setCompanyName] = useState("");

  const [projects, setProjects] = useState<ManagedProject[]>([]);

  const [filter, setFilter] = useState<Filter>("all");

  const [loading, setLoading] = useState(true);

  const [errorMessage, setErrorMessage] = useState("");

  const [isActive, setIsActive] = useState(false);

  const [retry, setRetry] = useState(0);

  // 시공 사례 목록 불러오기
  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      setLoading(true);
      setErrorMessage("");
      setProjects([]);
      setCompanyName("");
      setIsActive(false);

      try {
        if (!companyId) {
          throw new Error("업체 정보가 없습니다.");
        }

        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (cancelled) return;

        if (!user) {
          navigate("/sign-in", { replace: true });
          return;
        }

        if (authError) throw authError;

        // 본인 업체인지 확인
        const { data: company, error: companyError } = await supabase
          .from("companies")
          .select("id, company_name")
          .eq("id", companyId)
          .eq("owner_id", user.id)
          .maybeSingle();

        if (companyError) throw companyError;

        if (!company) {
          throw new Error("업체 관리 권한이 없습니다.");
        }

        // 이용 자격 확인
        const { data: active, error: activeError } = await supabase.rpc(
          "is_company_membership_active",
          {
            p_company_id: companyId,
          },
        );

        if (activeError) throw activeError;

        // 시공 사례 조회
        const result = await fetchCompanyProjects(companyId);

        if (!cancelled) {
          setCompanyName(company.company_name);
          setProjects(result);
          setIsActive(active === true);
        }
      } catch (error) {
        console.error(error);

        if (!cancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "시공 사례를 불러오지 못했습니다.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void fetchData();

    return () => {
      cancelled = true;
    };
  }, [companyId, navigate, retry]);

  // 공개 여부 변경 후 화면 갱신
  const handleVisibilityChange = (projectId: string, value: boolean) => {
    setProjects((prev) =>
      prev.map((project) =>
        project.id === projectId
          ? {
              ...project,
              is_public: value,
            }
          : project,
      ),
    );
  };

  // ==========================================
  // 시공 사례 삭제 후 목록 갱신
  // ==========================================

  const handleDelete = (projectId: string) => {
    setProjects((prev) => prev.filter((project) => project.id !== projectId));
  };

  // 서버 데이터 다시 조회

  const handleRefresh = () => {
    setRetry((prev) => prev + 1);
  };

  // ==========================================
  // 공개·비공개·삭제 대기 개수
  // ==========================================

  const publicCount = projects.filter(
    (project) => project.is_public && !project.deletion_pending,
  ).length;

  const privateCount = projects.filter(
    (project) => !project.is_public && !project.deletion_pending,
  ).length;

  const pendingCount = projects.filter(
    (project) => project.deletion_pending,
  ).length;

  // ==========================================
  // 필터링
  // ==========================================

  const filteredProjects = projects.filter((project) => {
    if (filter === "pending") {
      return project.deletion_pending;
    }

    if (filter === "public") {
      return project.is_public && !project.deletion_pending;
    }

    if (filter === "private") {
      return !project.is_public && !project.deletion_pending;
    }

    return true;
  });

  // ==========================================
  // 통계 카드
  // ==========================================

  const stats = [
    {
      label: "전체 시공 사례",
      count: projects.length,
      icon: Images,
      value: "all",
    },
    {
      label: "공개 사례",
      count: publicCount,
      icon: Eye,
      value: "public",
    },
    {
      label: "비공개 사례",
      count: privateCount,
      icon: EyeOff,
      value: "private",
    },
    {
      label: "삭제 대기",
      count: pendingCount,
      icon: Trash2,
      value: "pending",
    },
  ] as const;

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      {/* 뒤로 가기 */}
      <button
        type="button"
        onClick={() => navigate("/paper-hanger/company/dashboard")}
        className="flex items-center gap-2 text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft size={20} />
        나의 업체 관리
      </button>

      {/* 페이지 제목 */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">시공 포트폴리오 관리</h1>

          <p className="text-muted-foreground">{companyName}</p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => setRetry((prev) => prev + 1)}
            className="flex items-center gap-2 rounded-xl border px-4 py-3 disabled:opacity-50"
          >
            <RefreshCw size={18} />
            새로고침
          </button>

          <button
            type="button"
            disabled={!isActive || loading}
            onClick={() =>
              navigate(`/paper-hanger/company/${companyId}/projects/create`)
            }
            className="flex items-center gap-2 rounded-xl bg-primary px-4 py-3 font-semibold text-primary-foreground disabled:opacity-50"
          >
            <Plus size={20} />
            사례 등록
          </button>
        </div>
      </div>

      {/* 통계 및 필터 */}
      {!loading && !errorMessage && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.value}
                type="button"
                onClick={() => setFilter(item.value)}
                className={`space-y-3 rounded-2xl border bg-card p-5 text-left ${
                  filter === item.value ? "ring-2 ring-primary" : ""
                }`}
              >
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Icon size={20} />
                  {item.label}
                </div>

                <p className="text-3xl font-bold">{item.count}건</p>
              </button>
            );
          })}
        </div>
      )}

      {/* 로딩 */}
      {loading && (
        <div className="flex min-h-64 items-center justify-center gap-3">
          <LoaderCircle className="animate-spin" />
          시공 사례를 불러오고 있습니다.
        </div>
      )}

      {/* 오류 */}
      {!loading && errorMessage && (
        <div className="rounded-xl border p-8 text-center">
          <p className="text-red-500">{errorMessage}</p>

          <button
            type="button"
            onClick={() => setRetry((prev) => prev + 1)}
            className="mt-4 rounded-lg border px-4 py-2"
          >
            다시 시도
          </button>
        </div>
      )}

      {/* 등록된 사례가 없는 경우 */}
      {!loading && !errorMessage && filteredProjects.length === 0 && (
        <div className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-2xl border bg-card">
          <Images size={48} className="text-muted-foreground" />

          <h2 className="text-lg font-bold">표시할 시공 사례가 없습니다.</h2>

          <p className="text-sm text-muted-foreground">
            새로운 시공 사례를 등록하거나 필터를 변경해 주세요.
          </p>
        </div>
      )}

      {/* 시공 사례 목록 */}
      {!loading && !errorMessage && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              isActive={isActive}
              onVisibilityChange={handleVisibilityChange}
              onDelete={handleDelete}
              onRefresh={handleRefresh}
            />
          ))}
        </div>
      )}
    </main>
  );
}
