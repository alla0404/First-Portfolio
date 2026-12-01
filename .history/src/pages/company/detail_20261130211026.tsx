import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";

import { ArrowLeft, LoaderCircle, Building2, Images, Star } from "lucide-react";

import { supabase } from "@/lib/supabase";
import { CompanyProfile } from "@/components/company";
import type { PublicCompany } from "@/types/company.type";

interface PublicProject {
  id: string;
  title: string;
  images: { id: string; storage_path: string }[];
}

function CompanyPortfolio({ companyId }: { companyId: string }) {
  const [portfolio, setPortfolio] = useState<{
    projects: PublicProject[];
    urls: Record<string, string>;
  } | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadPortfolio() {
      setFailed(false);

      try {
        const { data, error } = await supabase.rpc(
          "get_public_company_projects",
          { p_company_id: companyId },
        );

        if (error) throw error;

        const projects = (data ?? []) as PublicProject[];
        const paths = projects.flatMap((project) =>
          project.images.map((image) => image.storage_path),
        );
        const urls: Record<string, string> = {};

        if (paths.length > 0) {
          const { data: signedUrls, error: signingError } =
            await supabase.storage
              .from(PROJECT_IMAGE_BUCKET)
              .createSignedUrls(paths, 600);

          if (signingError) throw signingError;

          for (const image of signedUrls ?? []) {
            if (image.path && image.signedUrl && !image.error) {
              urls[image.path] = image.signedUrl;
            }
          }
        }

        if (!cancelled) setPortfolio({ projects, urls });
      } catch (error) {
        if (!cancelled) {
          console.error("공개 시공 사례 조회 오류", error);
          setFailed(true);
        }
      }
    }

    void loadPortfolio();

    return () => {
      cancelled = true;
    };
  }, [companyId, attempt]);

  if (failed) {
    return (
      <div className="space-y-3 text-muted-foreground">
        <p>시공 포트폴리오를 불러오지 못했습니다.</p>
        <button
          type="button"
          onClick={() => setAttempt((previous) => previous + 1)}
          className="rounded-lg border px-4 py-2"
        >
          다시 시도
        </button>
      </div>
    );
  }

  if (!portfolio) {
    return <p role="status">시공 사진을 불러오는 중입니다.</p>;
  }

  if (portfolio.projects.length === 0) {
    return (
      <p className="text-muted-foreground">공개된 시공 사례가 없습니다.</p>
    );
  }

  return portfolio.projects.map((project) => (
    <article key={project.id} className="space-y-3">
      <h3 className="font-semibold">{project.title}</h3>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {project.images.map((image, index) => {
          const url = portfolio.urls[image.storage_path];

          return (
            <div
              key={image.id}
              className="aspect-video overflow-hidden rounded-xl bg-muted"
            >
              {url ? (
                <img
                  src={url}
                  alt={`${project.title} 시공 사진 ${index + 1}`}
                  className="h-full w-full object-contain"
                />
              ) : (
                <p className="grid h-full place-items-center text-sm text-muted-foreground">
                  사진을 불러올 수 없습니다.
                </p>
              )}
            </div>
          );
        })}
      </div>
    </article>
  ));
}

export default function CompanyDetail() {
  const navigate = useNavigate();

  // 1. 주소창에서 업체 ID 가져오기
  const { id } = useParams();

  // 2. 상태 관리
  const [company, setCompany] = useState<PublicCompany | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [retry, setRetry] = useState(0);

  // 3. 업체 상세 정보 조회
  useEffect(() => {
    let cancelled = false;

    const fetchCompany = async () => {
      setLoading(true);
      setLoadFailed(false);
      setCompany(null);

      try {
        if (!id) return;

        const { data, error } = await supabase.rpc("get_public_company", {
          p_company_id: id,
        });

        if (cancelled) return;

        if (error) throw error;

        setCompany((data?.[0] as PublicCompany) || null);
      } catch (error) {
        if (!cancelled) {
          console.error("업체 상세 조회 오류:", error);
          setLoadFailed(true);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void fetchCompany();

    return () => {
      cancelled = true;
    };
  }, [id, retry]);

  // 4. 로딩 화면
  if (loading) {
    return (
      <div className="min-h-96 flex items-center justify-center gap-3">
        <LoaderCircle className="animate-spin text-primary" />
        업체 정보를 불러오는 중입니다.
      </div>
    );
  }

  // 5. 조회 오류 화면
  if (loadFailed) {
    return (
      <div className="min-h-96 flex flex-col items-center justify-center gap-5">
        <p>업체 정보를 불러오지 못했습니다.</p>

        <button
          type="button"
          onClick={() => setRetry((prev) => prev + 1)}
          className="rounded-xl border px-6 py-3"
        >
          다시 시도
        </button>
      </div>
    );
  }

  // 6. 공개할 수 없는 업체
  if (!company) {
    return (
      <div className="min-h-96 flex flex-col items-center justify-center gap-5">
        <Building2 size={48} className="text-muted-foreground" />

        <h2 className="text-xl font-bold">업체 정보를 확인할 수 없습니다.</h2>

        <p className="text-muted-foreground">
          현재 공개되지 않거나 이용이 종료된 업체입니다.
        </p>

        <button
          type="button"
          onClick={() => navigate("/paper-hanger/companies")}
          className="rounded-xl bg-primary px-6 py-3 text-primary-foreground"
        >
          전문가 목록으로 돌아가기
        </button>
      </div>
    );
  }

  // 7. 업체 상세 페이지
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 space-y-6">
      {/* 전문가 목록으로 돌아가기 */}
      <button
        type="button"
        onClick={() => navigate("/paper-hanger/companies")}
        className="flex items-center gap-2 text-muted-foreground hover:text-foreground cursor-pointer"
      >
        <ArrowLeft size={20} />
        전문가 목록으로 돌아가기
      </button>

      {/* 업체 프로필 */}
      <CompanyProfile company={company} />

      {/* 업체 소개 */}
      <section className="rounded-2xl border bg-card p-6 space-y-4">
        <h2 className="text-xl font-bold">업체 소개</h2>

        <p className="whitespace-pre-wrap leading-8 text-muted-foreground">
          {company.description || "등록된 소개가 없습니다."}
        </p>
      </section>

      {/* 시공 포트폴리오 */}
      <section className="rounded-2xl border bg-card p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Images className="text-primary" />

          <h2 className="text-xl font-bold">시공 포트폴리오</h2>
        </div>

        <div className="rounded-xl border border-dashed py-16 flex flex-col items-center gap-3">
          <Images size={48} className="text-muted-foreground" />

          <p className="text-muted-foreground">
            시공 포트폴리오 서비스 준비 중입니다.
          </p>
        </div>
      </section>

      {/* 고객 후기 */}
      <section className="rounded-2xl border bg-card p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Star className="text-primary" />

          <h2 className="text-xl font-bold">고객 후기</h2>
        </div>

        <div className="rounded-xl border border-dashed py-12 text-center text-muted-foreground">
          고객 후기 서비스 준비 중입니다.
        </div>
      </section>
    </main>
  );
}
