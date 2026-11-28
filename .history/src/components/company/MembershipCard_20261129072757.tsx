import { CalendarDays, Wallet, ShieldCheck } from "lucide-react";

import {
  COMPANY_STATUS_LABEL,
  type Company,
  type CompanyPayment,
} from "@/types/company.type";

interface Props {
  company: Company;
  payments: CompanyPayment[];
  isActive: boolean;
}

export function MembershipCard({ company, payments, isActive }: Props) {
  // 한국 시간 기준 오늘 날짜
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  // 가장 최근 이용 종료일을 가진 납부 기록
  const latestPayment = [...payments].sort((a, b) =>
    b.period_end.localeCompare(a.period_end),
  )[0];

  // 현재 유효한 납부 기록
  const validPayment = payments.find(
    (payment) =>
      payment.period_start <= today &&
      payment.period_end > today &&
      payment.amount === company.monthly_fee,
  );

  // 최종 만료일까지 남은 일수
  const remainingDays = latestPayment
    ? Math.round(
        (Date.parse(latestPayment.period_end) - Date.parse(today)) / 86400000,
      )
    : null;

  // 갱신 가능일
  const renewalDate = latestPayment
    ? new Date(Date.parse(latestPayment.period_end) - 7 * 86400000)
        .toISOString()
        .slice(0, 10)
    : null;

  // 만료 예정 여부
  const isExpiring = isActive && remainingDays !== null && remainingDays <= 7;

  // 회원 상태 표시
  const membershipLabel =
    company.status !== "active"
      ? COMPANY_STATUS_LABEL[company.status]
      : !isActive
        ? "유효한 이용 기간 없음"
        : isExpiring
          ? "만료 예정"
          : "정상 이용 중";

  return (
    <section className="rounded-2xl border p-6 space-y-6">
      <div className="flex items-center gap-3">
        <ShieldCheck className="text-green-500" />

        <h2 className="text-xl font-bold">회원 이용 현황</h2>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        {/* 이용 상태 */}
        <div className="rounded-xl border p-4">
          <p className="text-sm text-muted-foreground">이용 상태</p>

          <p
            className={`font-bold mt-2 ${
              !isActive
                ? "text-red-500"
                : isExpiring
                  ? "text-yellow-500"
                  : "text-green-500"
            }`}
          >
            {membershipLabel}
          </p>
        </div>

        {/* 월 회비 */}
        <div className="rounded-xl border p-4">
          <Wallet size={20} className="text-blue-500" />

          <p className="text-sm text-muted-foreground mt-2">월 회비</p>

          <p className="text-2xl font-bold mt-2">
            {company.monthly_fee !== null
              ? `${company.monthly_fee.toLocaleString("ko-KR")}원`
              : "미설정"}
          </p>
        </div>

        {/* 남은 이용 기간 */}
        <div className="rounded-xl border p-4">
          <CalendarDays size={20} className="text-blue-500" />

          <p className="text-sm text-muted-foreground mt-2">남은 이용 기간</p>

          <p className="text-2xl font-bold mt-2">
            {remainingDays === null
              ? "-"
              : remainingDays <= 0
                ? "기간 만료"
                : `D-${remainingDays}`}
          </p>
        </div>
      </div>

      {/* 이용 기간 */}
      <div className="grid sm:grid-cols-3 gap-4 text-sm">
        <div>
          <p className="text-muted-foreground">현재 이용 시작일</p>

          <p className="font-semibold mt-2">
            {validPayment?.period_start || "-"}
          </p>
        </div>

        <div>
          <p className="text-muted-foreground">최종 이용 종료일 (미포함)</p>

          <p className="font-semibold mt-2">
            {latestPayment?.period_end || "-"}
          </p>
        </div>

        <div>
          <p className="text-muted-foreground">갱신 가능일</p>

          <p className="font-semibold mt-2">{renewalDate || "-"}</p>
        </div>
      </div>

      {/* 만료 예정 안내 */}
      {isExpiring && (
        <div className="rounded-xl bg-yellow-500/10 p-4 text-yellow-600">
          이용 기간이 곧 만료됩니다. 회비를 납부하여 이용 기간을 연장해 주세요.
        </div>
      )}

      {/* 회비 만료 안내 */}
      {company.status === "active" &&
        !isActive &&
        remainingDays !== null &&
        remainingDays <= 0 && (
          <div className="rounded-xl bg-red-500/10 p-4 text-red-500">
            이용 기간이 만료되었습니다. 관리자에게 회비 납부를 문의해 주세요.
          </div>
        )}

      {/* 승인 대기 안내 */}
      {company.status === "pending" && (
        <div className="rounded-xl bg-yellow-500/10 p-4">
          관리자 승인 및 회비 입금 확인을 기다리고 있습니다.
        </div>
      )}

      {/* 이용 정지 안내 */}
      {company.status === "suspended" && (
        <div className="rounded-xl bg-red-500/10 p-4 text-red-500">
          현재 이용이 정지된 업체입니다. 관리자에게 문의해 주세요.
        </div>
      )}
    </section>
  );
}
