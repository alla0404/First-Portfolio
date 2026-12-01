import { useEffect, useRef, useState } from "react";

import { useNavigate, useParams } from "react-router";

import { ArrowLeft, Building2, LoaderCircle, ShieldAlert } from "lucide-react";

import { toast } from "sonner";

import { supabase } from "@/lib/supabase";

import {
  fetchCompanyProject,
  updateCompanyProject,
  type ManagedProject,
} from "@/lib/company-project";

import { ProjectForm } from "@/components/company";

import type { Company } from "@/types/company.type";

import type {
  CompanyProjectFormData,
  EditableProjectImage,
} from "@/types/company-project.type";

const ENABLE_PROJECT_IMAGE_EDIT = false;

export default function EditCompanyProject() {
  const navigate = useNavigate();

  // 주소창에서 업체 ID와 시공 사례 ID 가져오기
  const { companyId, projectId } = useParams();

  const [company, setCompany] = useState<Company | null>(null);

  const [project, setProject] = useState<ManagedProject | null>(null);

  const [checking, setChecking] = useState(true);

  const [errorMessage, setErrorMessage] = useState("");

  const [loading, setLoading] = useState(false);

  const [progress, setProgress] = useState(0);

  const savingRef = useRef(false);

  const managementPath = `/paper-hanger/company/${companyId}/projects`;

  // ==========================================
  // 1. 업체 및 시공 사례 조회
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      setChecking(true);
      setErrorMessage("");
      setCompany(null);
      setProject(null);

      try {
        if (!companyId || !projectId) {
          throw new Error("시공 사례 정보를 확인할 수 없습니다.");
        }

        // 로그인 확인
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

        // 본인 업체 확인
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

        // 업체 유형 확인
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

        // 수정할 시공 사례 조회
        const projectData = await fetchCompanyProject(companyId, projectId);

        const projectData = await fetchCompanyProject(companyId, projectId);

        // ★ 추가 시작
        if (projectData.deletion_pending) {
          throw new Error("삭제 대기 중인 시공 사례는 수정할 수 없습니다.");
        }
        // ★ 추가 끝

        if (!cancelled) {
          setCompany(data as Company);
          setProject(projectData);
        }

        if (!cancelled) {
          setCompany(data as Company);
          setProject(projectData);
        }
      } catch (error) {
        if (!cancelled) {
          console.error("시공 사례 조회 오류:", error);

          setErrorMessage(
            error instanceof Error
              ? error.message
              : "시공 사례를 불러오지 못했습니다.",
          );
        }
      } finally {
        if (!cancelled) {
          setChecking(false);
        }
      }
    };

    void fetchData();

    return () => {
      cancelled = true;
    };
  }, [companyId, projectId, navigate]);

  // ==========================================
  // 2. 시공 사례 수정 저장
  // ==========================================

  const handleSubmit = async (
    formData: CompanyProjectFormData,
    images: EditableProjectImage[],
    coverId: string,
  ) => {
    if (!company || !company.company_type || !project || savingRef.current) {
      return;
    }

    // Storage 정리 기능 완성 전까지
    // 사진 추가 및 실제 사진 삭제 저장은 차단
    const hasNewImages = images.some((image) => image.kind === "new");

    const hasRemovedImages = project.company_project_images.some(
      (original) =>
        !images.some(
          (image) => image.kind === "existing" && image.id === original.id,
        ),
    );

    // ★ 변경
    if (!ENABLE_PROJECT_IMAGE_EDIT && (hasNewImages || hasRemovedImages)) {
      toast.warning("사진 추가 및 삭제 저장 기능은 준비 중입니다.");

      return;
    }

    savingRef.current = true;

    setLoading(true);
    setProgress(0);

    try {
      const result = await updateCompanyProject({
        projectId: project.id,
        companyId: company.id,
        companyType: company.company_type,
        formData,
        images,
        coverId,
        expectedUpdatedAt: project.updated_at,
        onProgress: setProgress,
      });

      // Storage 정리 대상 확인
      if (result.removedPaths.length > 0) {
        console.warn("정리가 필요한 사진:", result.removedPaths);
      }

      toast.success("시공 사례가 수정되었습니다.");

      navigate(managementPath, {
        replace: true,
      });
    } catch (error) {
      console.error("시공 사례 수정 오류:", error);

      const message =
        error instanceof Error
          ? error.message
          : typeof error === "object" && error !== null && "message" in error
            ? String(error.message)
            : "시공 사례 수정에 실패했습니다.";

      toast.error(message);
    } finally {
      savingRef.current = false;
      setLoading(false);
    }
  };

  // ==========================================
  // 3. 로딩 화면
  // ==========================================

  if (checking) {
    return (
      <div className="min-h-96 flex items-center justify-center gap-3">
        <LoaderCircle className="animate-spin text-primary" />
        시공 사례를 불러오고 있습니다.
      </div>
    );
  }

  // ==========================================
  // 4. 수정 권한이 없는 경우
  // ==========================================

  if (!company || !company.company_type || !project) {
    return (
      <div className="min-h-96 flex flex-col items-center justify-center gap-5">
        <ShieldAlert size={48} className="text-muted-foreground" />

        <h2 className="text-xl font-bold">시공 사례를 수정할 수 없습니다.</h2>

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

  // ==========================================
  // 5. 기존 시공 정보 변환
  // ==========================================

  const initialData: CompanyProjectFormData = {
    title: project.title,
    location: project.location,
    category: project.category,
    description: project.description,
    is_public: project.is_public,
  };

  // 기존 사진을 수정용 사진 타입으로 변환
  const initialImages: EditableProjectImage[] =
    project.company_project_images.map((image) => ({
      kind: "existing",
      id: image.id,
      storagePath: image.storage_path,
      previewUrl: project.imageUrls[image.storage_path] ?? "",
    }));

  // 기존 대표 사진 확인
  const initialCoverId =
    project.company_project_images.find((image) => image.is_cover)?.id ??
    initialImages[0]?.id ??
    "";

  // ==========================================
  // 6. 수정 화면 출력
  // ==========================================

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 space-y-6">
      {/* 뒤로 가기 */}

      <button
        type="button"
        disabled={loading}
        onClick={() => {
          if (
            window.confirm(
              "저장하지 않은 수정 내용은 사라집니다. 이동하시겠습니까?",
            )
          ) {
            navigate(managementPath);
          }
        }}
        className="flex items-center gap-2 text-muted-foreground hover:text-foreground disabled:opacity-50"
      >
        <ArrowLeft size={20} />
        시공 사례 관리
      </button>

      {/* 페이지 제목 */}

      <div className="space-y-3">
        <h1 className="text-3xl font-bold">시공 사례 수정</h1>

        <p className="text-muted-foreground">
          시공 정보와 사진을 수정하고 관리할 수 있습니다.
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

      {/* 사진 저장 제한 안내 */}

      {/* ★ 변경 시작 */}
      {!ENABLE_PROJECT_IMAGE_EDIT && (
        <section className="rounded-xl border p-4 text-sm text-muted-foreground">
          현재 시공 정보, 대표 사진 및 사진 순서를 수정할 수 있습니다. 사진
          추가·삭제 저장은 준비 중입니다.
        </section>
      )}
      {/* ★ 변경 끝 */}

      {/* ★ 수정용 공용 폼 */}

      <ProjectForm
        key={project.id}
        mode="edit"
        companyType={company.company_type}
        initialData={initialData}
        initialImages={initialImages}
        initialCoverId={initialCoverId}
        onSubmit={handleSubmit}
        loading={loading}
        progress={progress}
      />
    </main>
  );
}
