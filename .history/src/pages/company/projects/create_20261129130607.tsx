import { useEffect, useRef, useState } from "react";

import { useNavigate, useParams } from "react-router";

import { ArrowLeft, Building2, LoaderCircle, ShieldAlert } from "lucide-react";

import { toast } from "sonner";

import { supabase } from "@/lib/supabase";

import { createCompanyProject } from "@/lib/company-project";

import { ProjectForm } from "@/components/company";

import type { Company } from "@/types/company.type";

import type { CompanyProjectFormData } from "@/types/company-project.type";

export default function CreateCompanyProject() {
  const navigate = useNavigate();

  // 주소창에서 업체 ID 가져오기
  const { companyId } = useParams();

  const [company, setCompany] = useState<Company | null>(null);

  const [checking, setChecking] = useState(true);

  const [errorMessage, setErrorMessage] = useState("");

  const [loading, setLoading] = useState(false);

  const [progress, setProgress] = useState(0);

  const savingRef = useRef(false);

  // 업체 정보 및 등록 권한 확인
  useEffect(() => {
    let cancelled = false;

    const fetchCompany = async () => {
      setChecking(true);
      setErrorMessage("");
      setCompany(null);

      try {
        if (!companyId) {
          throw new Error("업체 정보가 없습니다.");
        }

        // 로그인 사용자 확인
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (cancelled) return;

        if (!user) {
          navigate("/sign-in", {
            replace: true,
          });
          return;
        }

        if (authError) throw authError;

        // 본인 업체 조회
        const { data, error } = await supabase
          .from("companies")
          .select("*")
          .eq("id", companyId)
          .eq("owner_id", user.id)
          .maybeSingle();

        if (error) throw error;

        if (!data) {
          throw new Error("해당 업체의 관리 권한이 없습니다.");
        }

        if (
          data.company_type !== "specialist" &&
          data.company_type !== "general"
        ) {
          throw new Error("업체 유형을 확인할 수 없습니다.");
        }

        // 이용 자격 확인
        const { data: isActive, error: activeError } = await supabase.rpc(
          "is_company_membership_active",
          {
            p_company_id: companyId,
          },
        );

        if (activeError) throw activeError;

        if (!isActive) {
          throw new Error("승인 및 회비 납부 상태를 확인해 주세요.");
        }

        if (!cancelled) {
          setCompany(data as Company);
        }
      } catch (error) {
        if (!cancelled) {
          console.error(error);

          setErrorMessage(
            error instanceof Error
              ? error.message
              : "업체 정보를 확인하지 못했습니다.",
          );
        }
      } finally {
        if (!cancelled) {
          setChecking(false);
        }
      }
    };

    void fetchCompany();

    return () => {
      cancelled = true;
    };
  }, [companyId, navigate]);

  // 시공 사례 등록
  const handleSubmit = async (
    formData: CompanyProjectFormData,
    files: File[],
    coverIndex: number,
  ) => {
    if (!company || !company.company_type || savingRef.current) {
      return;
    }

    savingRef.current = true;
    setLoading(true);
    setProgress(0);

    try {
      await createCompanyProject({
        companyId: company.id,
        companyType: company.company_type,
        formData,
        files,
        coverIndex,
        onProgress: setProgress,
      });

      toast.success("시공 사례가 등록되었습니다.");

      // ★ 등록 완료 후 시공 사례 관리 페이지로 이동
      navigate(`/paper-hanger/company/${company.id}/projects`, {
        replace: true,
      });
    } catch (error) {
      console.error("시공 사례 등록 오류:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "시공 사례 등록에 실패했습니다.",
      );
    } finally {
      savingRef.current = false;
      setLoading(false);
    }
  };

  // 로딩 화면
  if (checking) {
    return (
      <div className="min-h-96 flex items-center justify-center gap-3">
        <LoaderCircle className="animate-spin text-primary" />
        업체 이용 자격을 확인하고 있습니다.
      </div>
    );
  }

  // 등록 권한이 없는 경우
  if (!company || !company.company_type) {
    return (
      <div className="min-h-96 flex flex-col items-center justify-center gap-5">
        <ShieldAlert size={48} className="text-muted-foreground" />

        <h2 className="text-xl font-bold">시공 사례를 등록할 수 없습니다.</h2>

        <p className="text-muted-foreground">{errorMessage}</p>

        <button
          type="button"
          onClick={() => navigate("/paper-hanger/company/dashboard")}
          className="rounded-xl bg-primary px-6 py-3 text-primary-foreground"
        >
          나의 업체 관리
        </button>
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 space-y-6">
      {/* 뒤로 가기 */}
      <button
        type="button"
        disabled={loading}
        onClick={() => navigate("/paper-hanger/company/dashboard")}
        className="flex items-center gap-2 text-muted-foreground hover:text-foreground disabled:opacity-50"
      >
        <ArrowLeft size={20} />
        나의 업체 관리
      </button>

      {/* 페이지 제목 */}
      <div className="space-y-3">
        <h1 className="text-3xl font-bold">시공 사례 등록</h1>

        <p className="text-muted-foreground">
          당신의 기술과 경험을 고객에게 보여주세요.
        </p>
      </div>

      {/* 업체 정보 */}
      <section className="flex items-center gap-4 rounded-2xl border bg-card p-5">
        <div className="rounded-xl bg-primary/10 p-3">
          <Building2 size={28} className="text-primary" />
        </div>

        <div>
          <h2 className="font-bold">{company.company_name}</h2>

          <p className="text-sm text-muted-foreground">
            {company.company_type === "specialist"
              ? "전문 시공업체"
              : "종합 인테리어 업체"}
          </p>
        </div>
      </section>

      {/* 시공 사례 입력 폼 */}
      <ProjectForm
        companyType={company.company_type}
        onSubmit={handleSubmit}
        loading={loading}
        progress={progress}
      />
    </main>
  );
}
