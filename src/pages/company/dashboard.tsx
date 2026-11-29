import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Building2, RefreshCw, Images, Plus } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/lib/supabase";

import {
  MembershipCard,
  PaymentHistory,
  CompanyInfo,
  PhonePublicSetting, // ★ 추가
} from "@/components/company";

import type { Company, CompanyPayment } from "@/types/company.type";

interface CompanyDashboardData {
  company: Company;
  payments: CompanyPayment[];
  isActive: boolean;
}

export default function CompanyDashboard() {
  const navigate = useNavigate();

  const [memberships, setMemberships] = useState<CompanyDashboardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  // ★ 연락처 공개 상태 변경
  const handlePhonePublicChange = (companyId: string, value: boolean) => {
    setMemberships((prev) =>
      prev.map((item) =>
        item.company.id === companyId
          ? {
              ...item,
              company: {
                ...item.company,
                phone_public: value,
              },
            }
          : item,
      ),
    );
  };

  // 나의 업체 정보 불러오기
  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setLoadFailed(false);

      // 1. 로그인 사용자 확인
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        toast.error("로그인이 필요합니다.");

        navigate("/sign-in", { replace: true });

        return;
      }

      // 2. 본인이 등록한 업체 조회
      const { data: companies, error: companyError } = await supabase
        .from("companies")
        .select("*")
        .eq("owner_id", user.id)
        .order("created_at", { ascending: false });

      if (companyError) throw companyError;

      if (!companies || companies.length === 0) {
        setMemberships([]);
        return;
      }

      // 3. 업체별 회비 및 이용 자격 확인
      const results = await Promise.all(
        companies.map(async (company: Company) => {
          const [paymentResult, membershipResult] = await Promise.all([
            supabase
              .from("company_payments")
              .select(
                "id, company_id, amount, paid_at, period_start, period_end",
              )
              .eq("company_id", company.id)
              .order("paid_at", { ascending: false }),

            supabase.rpc("is_company_membership_active", {
              p_company_id: company.id,
            }),
          ]);

          if (paymentResult.error) {
            throw paymentResult.error;
          }

          if (membershipResult.error) {
            throw membershipResult.error;
          }

          return {
            company,
            payments: (paymentResult.data || []).map((payment) => ({
              ...payment,
              confirmed_by: "",
              memo: null,
              payment_reference: null,
              created_at: "",
            })),
            isActive: membershipResult.data === true,
          };
        }),
      );

      setMemberships(results);
    } catch (error) {
      console.error("업체 관리 정보 조회 오류:", error);

      setMemberships([]);
      setLoadFailed(true);

      toast.error("업체 관리 정보를 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  };

  // 페이지 접속 시 실행
  useEffect(() => {
    void fetchDashboard();
  }, []);

  // 로딩 화면
  if (loading) {
    return (
      <div className="min-h-96 flex items-center justify-center gap-3">
        <RefreshCw className="animate-spin" />
        업체 정보를 불러오는 중입니다...
      </div>
    );
  }

  // 조회 오류 화면
  if (loadFailed) {
    return (
      <div className="min-h-96 flex flex-col items-center justify-center gap-4">
        <p>업체 정보를 불러오지 못했습니다.</p>

        <button
          type="button"
          onClick={fetchDashboard}
          className="rounded-xl border px-5 py-3"
        >
          다시 시도
        </button>
      </div>
    );
  }

  return (
    <section className="max-w-6xl mx-auto px-4 py-10 space-y-8">
      {/* 페이지 제목 */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <Building2 size={32} className="text-blue-500" />

            <h1 className="text-3xl font-bold">나의 업체 관리</h1>
          </div>

          <p className="text-muted-foreground mt-3">
            업체 정보와 회비 납부 현황을 확인하세요.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchDashboard}
          className="flex items-center gap-2 rounded-xl border px-4 py-2 hover:bg-muted"
        >
          <RefreshCw size={18} />
          새로고침
        </button>
      </div>

      {/* 등록된 업체가 없는 경우 */}
      {memberships.length === 0 ? (
        <div className="rounded-2xl border p-12 text-center space-y-5">
          <Building2 size={48} className="mx-auto text-muted-foreground" />

          <h2 className="text-xl font-bold">등록된 업체가 없습니다.</h2>

          <p className="text-muted-foreground">
            업체를 등록하고 자신의 시공 경험과 전문 기술을 알려보세요.
          </p>

          <button
            type="button"
            onClick={() => navigate("/paper-hanger/company/register")}
            className="rounded-xl bg-blue-600 px-6 py-3 text-white"
          >
            업체 등록하기
          </button>
        </div>
      ) : (
        memberships.map(({ company, payments, isActive }) => (
          <div key={company.id} className="space-y-6">
            <h2 className="text-2xl font-bold">{company.company_name}</h2>

            {/* 회원 이용 상태 */}
            <MembershipCard
              company={company}
              payments={payments}
              isActive={isActive}
            />

            {/* 업체 정보 */}
            <CompanyInfo company={company} />

            {/* ★ 시공 포트폴리오 관리 */}
            <section className="rounded-2xl border bg-card p-6 space-y-4">
              <div className="flex items-center gap-3">
                <Images size={24} className="text-primary" />

                <h2 className="text-xl font-bold">시공 포트폴리오 관리</h2>
              </div>

              <p className="text-sm leading-6 text-muted-foreground">
                직접 시공한 작업 사례와 사진을 등록하고 고객에게 당신의 기술과
                경험을 알려주세요.
              </p>

              <div className="rounded-xl bg-muted p-4 text-sm">
                {company.company_type === "general"
                  ? "종합 인테리어 업체 · 사례당 사진 최대 50장"
                  : "전문 시공업체 · 사례당 사진 최대 20장"}
              </div>

              <button
                type="button"
                disabled={!isActive || !company.company_type}
                onClick={() =>
                  navigate(
                    `/paper-hanger/company/${company.id}/projects/create`,
                  )
                }
                className="
      flex items-center justify-center gap-2
      rounded-xl bg-primary px-5 py-3
      font-semibold text-primary-foreground
      cursor-pointer disabled:opacity-50
      disabled:cursor-not-allowed
    "
              >
                <Plus size={20} />
                시공 사례 등록
              </button>

              {/* ★ 등록한 시공 사례 관리 버튼 */}
              <button
                type="button"
                onClick={() =>
                  navigate(`/paper-hanger/company/${company.id}/projects`)
                }
                className="
    flex items-center justify-center gap-2
    rounded-xl border px-5 py-3
    font-semibold hover:bg-muted
    cursor-pointer
  "
              >
                <Images size={20} />
                시공 사례 관리
              </button>

              {!isActive && (
                <p className="text-sm text-red-500">
                  업체 승인 및 회비 납부 완료 후 이용할 수 있습니다.
                </p>
              )}
            </section>

            {/* ★ 연락처 공개 설정 추가 */}
            <PhonePublicSetting
              companyId={company.id}
              phonePublic={company.phone_public}
              onChange={(value) => handlePhonePublicChange(company.id, value)}
            />

            {/* 회비 납부 내역 */}
            <PaymentHistory payments={payments} />
          </div>
        ))
      )}
    </section>
  );
}
