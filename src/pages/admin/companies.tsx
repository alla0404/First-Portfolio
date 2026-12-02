import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { PaymentStats } from "@/components/admin/PaymentStats";

import {
  ShieldCheck,
  Building2,
  Clock,
  CheckCircle2,
  Ban,
  RefreshCw,
  Wallet,
  XCircle,
} from "lucide-react";

// 1. 업체 정보 타입 정의
interface Company {
  id: string;
  owner_id: string;
  company_name: string;
  representative_name: string;
  business_number: string | null;
  phone: string;
  service_area: string;
  specialty: string;
  description: string;
  company_type: "specialist" | "general" | null;
  monthly_fee: number | null;
  status: "pending" | "active" | "rejected" | "suspended";
  created_at: string;
  updated_at: string;
}

// 2. 납부 정보 타입 정의
interface CompanyPayment {
  id: string;
  company_id: string;
  amount: number;
  paid_at: string;
  period_start: string;
  period_end: string;
  confirmed_by: string;
  memo: string | null;

  // ★ 입금 거래 식별번호 추가
  payment_reference: string | null;
}

// 3. 업체 상태 한글 표시
const STATUS_LABEL = {
  pending: "승인 대기",
  active: "승인 완료",
  rejected: "등록 거절",
  suspended: "이용 정지",
};

// 4. 업체 상태별 색상
const STATUS_COLOR = {
  pending: "bg-yellow-500/10 text-yellow-500",
  active: "bg-green-500/10 text-green-500",
  rejected: "bg-red-500/10 text-red-500",
  suspended: "bg-gray-500/10 text-gray-500",
};

// 5. 한국 시간 기준 오늘 날짜
const getToday = () =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

// ★ 6. 날짜 차이 계산
const daysBetween = (start: string, end: string) =>
  Math.round((Date.parse(end) - Date.parse(start)) / 86400000);

// ★ 7. 날짜 더하기 및 빼기
const addDays = (date: string, days: number) =>
  new Date(Date.parse(date) + days * 86400000).toISOString().slice(0, 10);

export default function AdminCompanies() {
  const navigate = useNavigate();

  // 8. 상태 관리
  const [companies, setCompanies] = useState<Company[]>([]);

  const [payments, setPayments] = useState<CompanyPayment[]>([]);

  const [loading, setLoading] = useState(true);

  const [isAdmin, setIsAdmin] = useState(false);

  // 버튼 중복 실행 방지
  const [processingId, setProcessingId] = useState<string | null>(null);

  // 조회 실패 상태
  const [loadFailed, setLoadFailed] = useState(false);

  // 9. 관리자 권한 확인 및 업체 목록 불러오기
  const fetchCompanies = async () => {
    try {
      setLoading(true);
      setLoadFailed(false);

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      // ★ 인증 오류 상세 확인
      if (authError) {
        console.error("관리자 페이지 인증 오류:", {
          message: authError.message,
          status: authError.status,
          name: authError.name,
        });
      }

      // ★ 로그인 상태 확인
      if (authError || !user) {
        setIsAdmin(false);
        setCompanies([]);
        setPayments([]);

        toast.error("로그인이 필요합니다.");

        navigate("/sign-in", { replace: true });

        return;
      }

      // ★ 사용자 권한 확인
      console.log("관리자 페이지 인증 확인:", {
        role: user.app_metadata?.role ?? "일반 회원",
      });

      // 관리자 권한 확인
      if (user.app_metadata?.role !== "admin") {
        setIsAdmin(false);
        setCompanies([]);
        setPayments([]);

        toast.error("관리자만 접근할 수 있습니다.");

        navigate("/", { replace: true });

        return;
      }

      setIsAdmin(true);

      // 전체 업체 목록 조회
      const { data, error } = await supabase
        .from("companies")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      // 전체 납부 기록 조회
      const { data: paymentData, error: paymentError } = await supabase
        .from("company_payments")
        .select("*")
        .order("period_start", { ascending: false });

      if (paymentError) throw paymentError;

      setCompanies(data || []);
      setPayments(paymentData || []);
    } catch (error) {
      console.error("업체 목록 조회 오류:", error);

      setLoadFailed(true);
      setCompanies([]);
      setPayments([]);

      toast.error("업체 정보를 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  };

  // 10. 페이지 접속 시 업체 목록 불러오기
  useEffect(() => {
    void fetchCompanies();
  }, []);

  // 11. 최초 입금 확인 함수
  const handleConfirmPayment = async (company: Company) => {
    if (processingId || loadFailed) return;

    if (company.status !== "pending" || !company.monthly_fee) {
      toast.error("입금 확인이 가능한 업체가 아닙니다.");
      return;
    }

    const amount = company.monthly_fee;

    const confirmed = window.confirm(
      `${company.company_name}\n` +
        `월 회비: ${amount.toLocaleString("ko-KR")}원\n\n` +
        "실제 계좌 입금을 확인하셨습니까?",
    );

    if (!confirmed) return;

    try {
      setProcessingId(company.id);

      // Supabase 최초 입금 확인 RPC 함수 실행
      const { error } = await supabase.rpc("confirm_company_payment", {
        p_company_id: company.id,
        p_amount: amount,
      });

      if (error) throw error;

      toast.success("입금 확인이 완료되었습니다.");

      await fetchCompanies();
    } catch (error) {
      console.error("입금 확인 오류:", error);

      toast.error(
        error && typeof error === "object" && "message" in error
          ? String(error.message)
          : "입금 확인 중 오류가 발생했습니다.",
      );
    } finally {
      setProcessingId(null);
    }
  };

  // ★ 12. 월 회비 갱신 함수
  const handleRenewPayment = async (company: Company) => {
    if (
      processingId ||
      loadFailed ||
      company.status !== "active" ||
      !company.monthly_fee
    ) {
      return;
    }

    // 최근 납부 기록 찾기
    const latest = payments.find((item) => item.company_id === company.id);

    // 갱신 가능 기간 확인
    if (!latest || daysBetween(getToday(), latest.period_end) > 7) {
      toast.error("회비 갱신 가능 기간이 아닙니다.");
      return;
    }

    // 입금 거래 식별번호 입력
    const reference = window
      .prompt(
        "실제 은행 입금 거래의 고유 식별번호를 입력하세요.\n" +
          "동일 거래에는 항상 같은 번호를 사용하세요.",
      )
      ?.trim();

    if (!reference) return;

    // 실제 입금 확인
    const confirmed = window.confirm(
      `${company.company_name}\n` +
        `월 회비: ${company.monthly_fee.toLocaleString("ko-KR")}원\n` +
        `거래 식별번호: ${reference}\n\n` +
        "실제 입금을 확인하셨습니까?",
    );

    if (!confirmed) return;

    try {
      setProcessingId(company.id);

      // ★ Supabase 회비 갱신 RPC 함수 실행
      const { error } = await supabase.rpc("renew_company_payment", {
        p_company_id: company.id,
        p_amount: company.monthly_fee,
        p_payment_reference: reference,
      });

      if (error) throw error;

      toast.success("회비 갱신이 완료되었습니다.");

      await fetchCompanies();
    } catch (error) {
      console.error("회비 갱신 오류:", error);

      toast.error(
        error && typeof error === "object" && "message" in error
          ? String(error.message)
          : "회비 갱신 중 오류가 발생했습니다.",
      );
    } finally {
      setProcessingId(null);
    }
  };

  // 13. 업체 승인 및 거절 함수
  const handleChangeStatus = async (
    company: Company,
    status: "active" | "rejected",
  ) => {
    if (processingId || loadFailed) return;

    if (company.status !== "pending") return;

    const action = status === "active" ? "승인" : "거절";

    const confirmed = window.confirm(
      `${company.company_name} 업체를 ${action}하시겠습니까?`,
    );

    if (!confirmed) return;

    try {
      setProcessingId(company.id);

      const { data, error } = await supabase
        .from("companies")
        .update({
          status,
        })
        .eq("id", company.id)
        .eq("status", "pending")
        .select("id")
        .single();

      if (error) throw error;

      if (!data) {
        throw new Error("변경된 업체가 없습니다.");
      }

      toast.success(`업체 ${action} 처리가 완료되었습니다.`);

      await fetchCompanies();
    } catch (error) {
      console.error("업체 상태 변경 오류:", error);

      toast.error(
        error && typeof error === "object" && "message" in error
          ? String(error.message)
          : "업체 상태 변경 중 오류가 발생했습니다.",
      );
    } finally {
      setProcessingId(null);
    }
  };

  // 14. 업체 상태별 개수 계산
  const totalCount = companies.length;

  const pendingCount = companies.filter(
    (company) => company.status === "pending",
  ).length;

  const activeCount = companies.filter(
    (company) => company.status === "active",
  ).length;

  const suspendedCount = companies.filter(
    (company) => company.status === "suspended",
  ).length;

  // 15. 통계 카드 데이터
  const stats = [
    {
      label: "전체 등록 업체",
      count: totalCount,
      icon: Building2,
      color: "text-blue-500",
    },
    {
      label: "승인 대기",
      count: pendingCount,
      icon: Clock,
      color: "text-yellow-500",
    },
    {
      label: "승인 완료",
      count: activeCount,
      icon: CheckCircle2,
      color: "text-green-500",
    },
    {
      label: "이용 정지",
      count: suspendedCount,
      icon: Ban,
      color: "text-red-500",
    },
  ];

  // 16. 로딩 화면
  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-96">
        <RefreshCw className="animate-spin mr-3" />
        업체 정보를 불러오는 중입니다...
      </div>
    );
  }

  // 관리자 이외의 사용자에게 화면 표시 방지
  if (!isAdmin) return null;

  // 17. 조회 오류 화면
  if (loadFailed) {
    return (
      <div className="flex flex-col items-center justify-center min-h-96 gap-4">
        <p>업체 정보를 불러오지 못했습니다.</p>

        <button
          type="button"
          onClick={fetchCompanies}
          className="rounded-xl border px-4 py-2"
        >
          다시 시도
        </button>
      </div>
    );
  }

  // 18. 관리자 페이지 화면
  return (
    <section className="max-w-7xl mx-auto px-4 py-10">
      {/* 관리자 페이지 제목 */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-10">
        <div>
          <div className="flex items-center gap-3">
            <ShieldCheck size={36} className="text-blue-500" />

            <h1 className="text-3xl font-bold">관리자 대시보드</h1>
          </div>

          <p className="text-muted-foreground mt-3">업체 등록 및 회원 관리</p>
        </div>

        {/* 새로고침 버튼 */}
        <button
          type="button"
          onClick={fetchCompanies}
          disabled={processingId !== null}
          className="
            flex items-center gap-2
            rounded-xl border px-4 py-2
            hover:bg-muted
            disabled:opacity-50
          "
        >
          <RefreshCw size={18} />
          새로고침
        </button>
      </div>

      {/* 업체 통계 카드 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border p-5">
            <stat.icon size={26} className={stat.color} />

            <p className="text-sm text-muted-foreground mt-4">{stat.label}</p>

            <p className={`text-3xl font-bold mt-2 ${stat.color}`}>
              {stat.count}
              <span className="text-sm ml-1">개</span>
            </p>
          </div>
        ))}
      </div>

      {/* 기존 회비 납부 통계 및 그래프 */}
      <PaymentStats companies={companies} payments={payments} />

      {/* 업체 목록 */}
      <div className="space-y-5">
        <h2 className="text-2xl font-semibold">등록 신청 업체 목록</h2>

        {companies.length === 0 ? (
          <div className="rounded-2xl border p-12 text-center text-muted-foreground">
            등록된 업체가 없습니다.
          </div>
        ) : (
          companies.map((company) => {
            // 해당 업체의 최근 납부 기록 찾기
            const payment = payments.find(
              (item) => item.company_id === company.id,
            );

            // 한국 시간 기준 오늘 날짜
            const today = getToday();

            // 현재 유효한 납부 기록 확인
            const validPayment = payments.find(
              (item) =>
                item.company_id === company.id &&
                item.amount === company.monthly_fee &&
                item.period_start <= today &&
                item.period_end > today,
            );

            // ★ 최종 만료일까지 남은 일수 계산
            const remainingDays = payment
              ? daysBetween(today, payment.period_end)
              : null;

            // ★ 회비 갱신 가능일 계산
            const renewalDate = payment
              ? addDays(payment.period_end, -7)
              : null;

            // ★ 회비 갱신 가능 여부
            const canRenew =
              company.status === "active" &&
              !!company.monthly_fee &&
              remainingDays !== null &&
              remainingDays <= 7;

            // ★ 업체 이용 상태 표시
            const membershipLabel =
              company.status !== "active"
                ? STATUS_LABEL[company.status]
                : !validPayment
                  ? "유효한 이용 기간 없음"
                  : remainingDays !== null && remainingDays <= 7
                    ? "만료 예정"
                    : "정상 이용 중";

            const isProcessing = processingId === company.id;

            return (
              <div
                key={company.id}
                className="rounded-2xl border p-6 space-y-5"
              >
                {/* 업체명 및 상태 */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-xl font-bold">
                      {company.company_name}
                    </h3>

                    <p className="text-sm text-muted-foreground mt-1">
                      {company.company_type === "specialist"
                        ? "전문 시공업체"
                        : company.company_type === "general"
                          ? "종합 인테리어 업체"
                          : "업체 유형 미설정"}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-sm font-medium ${
                      STATUS_COLOR[company.status]
                    }`}
                  >
                    {STATUS_LABEL[company.status]}
                  </span>
                </div>

                <hr className="border-border" />

                {/* 업체 상세 정보 */}
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 text-sm">
                  {/* 대표자명 */}
                  <div>
                    <p className="text-muted-foreground">대표자명</p>

                    <p className="font-medium mt-1">
                      {company.representative_name}
                    </p>
                  </div>

                  {/* 연락처 */}
                  <div>
                    <p className="text-muted-foreground">연락처</p>

                    <p className="font-medium mt-1">{company.phone}</p>
                  </div>

                  {/* 사업자등록번호 */}
                  <div>
                    <p className="text-muted-foreground">사업자등록번호</p>

                    <p className="font-medium mt-1">
                      {company.business_number || "미등록"}
                    </p>
                  </div>

                  {/* 활동 지역 */}
                  <div>
                    <p className="text-muted-foreground">활동 지역</p>

                    <p className="font-medium mt-1">{company.service_area}</p>
                  </div>

                  {/* 전문 시공 분야 */}
                  <div>
                    <p className="text-muted-foreground">전문 시공 분야</p>

                    <p className="font-medium mt-1">{company.specialty}</p>
                  </div>

                  {/* 월 회비 */}
                  <div>
                    <p className="text-muted-foreground">월 회비</p>

                    <p className="text-lg font-bold text-blue-500 mt-1">
                      {company.monthly_fee !== null
                        ? `${company.monthly_fee.toLocaleString("ko-KR")}원`
                        : "미설정"}
                    </p>
                  </div>
                </div>

                {/* 업체 소개 */}
                <div className="rounded-xl border p-4">
                  <p className="text-sm text-muted-foreground mb-2">
                    업체 소개
                  </p>

                  <p className="text-sm whitespace-pre-wrap">
                    {company.description}
                  </p>
                </div>

                {/* 회비 납부 정보 */}
                <div className="rounded-xl border p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <Wallet size={20} className="text-green-500" />

                    <h4 className="font-semibold">회비 납부 정보</h4>
                  </div>

                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                    {/* 입금 상태 */}
                    <div>
                      <p className="text-muted-foreground">입금 상태</p>

                      <p
                        className={`font-semibold mt-1 ${
                          payment ? "text-green-500" : "text-red-500"
                        }`}
                      >
                        {payment ? "입금 확인 완료" : "입금 미확인"}
                      </p>
                    </div>

                    {/* 확인 금액 */}
                    <div>
                      <p className="text-muted-foreground">확인 금액</p>

                      <p className="font-medium mt-1">
                        {payment
                          ? `${payment.amount.toLocaleString("ko-KR")}원`
                          : "-"}
                      </p>
                    </div>

                    {/* 입금 확인일 */}
                    <div>
                      <p className="text-muted-foreground">입금 확인일</p>

                      <p className="font-medium mt-1">
                        {payment
                          ? new Date(payment.paid_at).toLocaleDateString(
                              "ko-KR",
                              {
                                timeZone: "Asia/Seoul",
                              },
                            )
                          : "-"}
                      </p>
                    </div>

                    {/* 현재 이용 시작일 */}
                    <div>
                      <p className="text-muted-foreground">
                        현재 이용 시작일 (없으면 최근 기록)
                      </p>

                      <p className="font-medium mt-1">
                        {validPayment?.period_start ||
                          payment?.period_start ||
                          "-"}
                      </p>
                    </div>

                    {/* 최종 이용 종료일 */}
                    <div>
                      <p className="text-muted-foreground">
                        최종 이용 종료일 (미포함)
                      </p>

                      <p className="font-medium mt-1">
                        {payment?.period_end || "-"}
                      </p>
                    </div>

                    {/* 납부 기간 상태 */}
                    <div>
                      <p className="text-muted-foreground">납부 기간 상태</p>

                      <p className="font-medium mt-1">
                        {validPayment ? "유효" : "유효한 납부 기록 없음"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* ★ 회비 갱신 및 이용 기간 관리 */}
                {company.status === "active" && (
                  <div className="rounded-xl border p-5 space-y-4">
                    <h4 className="font-semibold">회비 갱신 및 이용 기간</h4>

                    <div className="grid sm:grid-cols-3 gap-4 text-sm">
                      {/* 이용 상태 */}
                      <div>
                        <p className="text-muted-foreground">이용 상태</p>

                        <p
                          className={`font-semibold mt-1 ${
                            !validPayment
                              ? "text-red-500"
                              : remainingDays !== null && remainingDays <= 7
                                ? "text-yellow-500"
                                : "text-green-500"
                          }`}
                        >
                          {membershipLabel}
                        </p>
                      </div>

                      {/* 남은 이용 기간 */}
                      <div>
                        <p className="text-muted-foreground">최종 만료일까지</p>

                        <p className="font-bold mt-1">
                          {remainingDays === null
                            ? "-"
                            : remainingDays <= 0
                              ? "기간 만료"
                              : `D-${remainingDays}`}
                        </p>
                      </div>

                      {/* 갱신 가능일 */}
                      <div>
                        <p className="text-muted-foreground">갱신 가능일</p>

                        <p className="font-medium mt-1">{renewalDate || "-"}</p>
                      </div>
                    </div>

                    {/* ★ 이용 기간 만료 안내 */}
                    {remainingDays !== null &&
                      remainingDays <= 0 &&
                      !validPayment && (
                        <p className="text-sm text-red-500">
                          이용 기간이 만료되었습니다. 입금 확인 후 새 이용
                          기간이 시작됩니다.
                        </p>
                      )}

                    {/* ★ 만료 예정 안내 */}
                    {validPayment &&
                      remainingDays !== null &&
                      remainingDays <= 7 && (
                        <p className="text-sm text-yellow-500">
                          만료 예정입니다. 회비를 미리 납부하면 기존 기간에 이어
                          한 달 연장됩니다.
                        </p>
                      )}

                    {/* ★ 회비 갱신 버튼 */}
                    <button
                      type="button"
                      disabled={
                        !canRenew || processingId !== null || loadFailed
                      }
                      onClick={() => handleRenewPayment(company)}
                      className="
                        flex items-center gap-2
                        rounded-xl px-4 py-2
                        bg-blue-600 hover:bg-blue-700
                        text-white
                        disabled:opacity-50
                        disabled:cursor-not-allowed
                      "
                    >
                      <Wallet size={18} />

                      {isProcessing ? "처리 중..." : "회비 갱신"}
                    </button>

                    <p className="text-xs text-muted-foreground">
                      만료 7일 전부터 갱신할 수 있습니다.
                    </p>
                  </div>
                )}

                {/* 관리자 처리 버튼 */}
                {company.status === "pending" && (
                  <div className="flex flex-wrap gap-3">
                    {/* 최초 입금 확인 버튼 */}
                    <button
                      type="button"
                      disabled={
                        !!payment ||
                        !company.monthly_fee ||
                        processingId !== null
                      }
                      onClick={() => handleConfirmPayment(company)}
                      className="
                        flex items-center gap-2
                        rounded-xl px-4 py-2
                        bg-blue-600 hover:bg-blue-700
                        text-white
                        disabled:opacity-50
                        disabled:cursor-not-allowed
                      "
                    >
                      <Wallet size={18} />

                      {payment ? "입금 확인 완료" : "입금 확인"}
                    </button>

                    {/* 업체 승인 버튼 */}
                    <button
                      type="button"
                      disabled={!validPayment || processingId !== null}
                      onClick={() => handleChangeStatus(company, "active")}
                      className="
                        flex items-center gap-2
                        rounded-xl px-4 py-2
                        bg-green-600 hover:bg-green-700
                        text-white
                        disabled:opacity-50
                        disabled:cursor-not-allowed
                      "
                    >
                      <CheckCircle2 size={18} />
                      업체 승인
                    </button>

                    {/* 등록 거절 버튼 */}
                    <button
                      type="button"
                      disabled={!!payment || processingId !== null}
                      onClick={() => handleChangeStatus(company, "rejected")}
                      className="
                        flex items-center gap-2
                        rounded-xl px-4 py-2
                        border border-red-500
                        text-red-500
                        hover:bg-red-500/10
                        disabled:opacity-50
                        disabled:cursor-not-allowed
                      "
                    >
                      <XCircle size={18} />
                      등록 거절
                    </button>

                    {/* 처리 중 표시 */}
                    {isProcessing && (
                      <div className="flex items-center gap-2 text-sm">
                        <RefreshCw size={16} className="animate-spin" />
                        처리 중...
                      </div>
                    )}
                  </div>
                )}

                {/* 신청 날짜 */}
                <p className="text-xs text-muted-foreground">
                  신청일:{" "}
                  {new Date(company.created_at).toLocaleDateString("ko-KR")}
                </p>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
