import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";

import { ArrowLeft, LoaderCircle, Building2, Images, Star } from "lucide-react";

import { supabase } from "@/lib/supabase";
import { CompanyProfile } from "@/components/company";
import type { PublicCompany } from "@/types/company.type";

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
