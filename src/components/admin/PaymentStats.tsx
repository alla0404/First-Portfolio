import { useState } from "react";
import { Wallet, TrendingUp, CalendarDays, Building2 } from "lucide-react";

// 1. 필요한 업체 정보 타입
interface Company {
  id: string;
  company_name: string;
  company_type: "specialist" | "general" | null;
  monthly_fee: number | null;
  status: string;
}

// 2. 필요한 납부 정보 타입
interface CompanyPayment {
  id: string;
  company_id: string;
  amount: number;
  paid_at: string;
  period_start: string;
  period_end: string;
}

// 3. 부모 컴포넌트에서 전달받을 데이터
interface Props {
  companies: Company[];
  payments: CompanyPayment[];
}

// 4. 한국 시간 기준 날짜 변환
const getKoreanDate = (date: string) =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(date));

// 5. 금액 표시 함수
const formatMoney = (amount: number) => `${amount.toLocaleString("ko-KR")}원`;

export function PaymentStats({ companies, payments }: Props) {
  // 6. 조회할 연도와 월
  const today = getKoreanDate(new Date().toISOString());

  const [selectedMonth, setSelectedMonth] = useState(today.slice(0, 7));

  // 7. 선택한 월의 납부 기록
  const monthlyPayments = payments.filter(
    (payment) => getKoreanDate(payment.paid_at).slice(0, 7) === selectedMonth,
  );

  // 8. 선택 월 납부 금액
  const monthlyRevenue = monthlyPayments.reduce(
    (total, payment) => total + payment.amount,
    0,
  );

  // 9. 전체 누적 납부 금액
  const totalRevenue = payments.reduce(
    (total, payment) => total + payment.amount,
    0,
  );

  // 10. 현재 이용 가능한 업체
  const activeCompanies = companies.filter(
    (company) =>
      company.status === "active" &&
      payments.some(
        (payment) =>
          payment.company_id === company.id &&
          payment.amount === company.monthly_fee &&
          payment.period_start <= today &&
          payment.period_end > today,
      ),
  );

  // 11. 예상 월 회비 수입
  const expectedRevenue = activeCompanies.reduce(
    (total, company) => total + (company.monthly_fee ?? 0),
    0,
  );

  // 12. 선택 월 납부 업체 수 (중복 제외)
  const monthlyCompanyCount = new Set(
    monthlyPayments.map((payment) => payment.company_id),
  ).size;

  // ★ 12-1. 업체 유형별 납부 통계
  const typeStats = [
    {
      type: "specialist",
      label: "전문 시공업체",
      color: "bg-green-500",
    },
    {
      type: "general",
      label: "종합 인테리어 업체",
      color: "bg-blue-500",
    },
    {
      type: "unknown",
      label: "미분류 업체",
      color: "bg-gray-500",
    },
  ].map((item) => {
    // 업체 유형에 해당하는 납부 기록 추출
    const typePayments = monthlyPayments.filter((payment) => {
      const company = companies.find(
        (company) => company.id === payment.company_id,
      );

      return (company?.company_type ?? "unknown") === item.type;
    });

    // 유형별 납부 금액 합산
    const amount = typePayments.reduce(
      (total, payment) => total + payment.amount,
      0,
    );

    // 납부 업체 수 계산 (중복 제외)
    const count = new Set(typePayments.map((payment) => payment.company_id))
      .size;

    // 전체 납부 금액 대비 비율 계산
    const percentage = monthlyRevenue > 0 ? (amount / monthlyRevenue) * 100 : 0;

    return {
      ...item,
      amount,
      count,
      percentage,
    };
  });

  // 13. 통계 카드 데이터
  const stats = [
    {
      label: "선택 월 납부 금액",
      value: formatMoney(monthlyRevenue),
      icon: Wallet,
      color: "text-green-600",
    },
    {
      label: "전체 누적 납부 금액",
      value: formatMoney(totalRevenue),
      icon: TrendingUp,
      color: "text-blue-500",
    },
    {
      label: "예상 월 회비 수입",
      value: formatMoney(expectedRevenue),
      icon: CalendarDays,
      color: "text-purple-500",
    },
    {
      label: "선택 월 납부 업체",
      value: `${monthlyCompanyCount}개`,
      icon: Building2,
      color: "text-orange-500",
    },
  ];

  return (
    <section className="space-y-5 mb-10">
      {/* 제목 및 월 선택 */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-semibold">회비 납부 현황</h2>

        <input
          type="month"
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="rounded-xl border bg-background px-4 py-2"
        />
      </div>

      {/* 통계 카드 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border p-5">
            <stat.icon size={26} className={stat.color} />

            <p className="text-sm text-muted-foreground mt-4">{stat.label}</p>

            <p className={`text-xl lg:text-2xl font-bold mt-2 ${stat.color}`}>
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* ★ 업체 유형별 회비 납부 통계 */}
      <div className="rounded-2xl border p-5 space-y-6">
        <h3 className="text-lg font-semibold">업체 유형별 회비 납부 현황</h3>

        {typeStats
          .filter((item) => item.type !== "unknown" || item.count > 0)
          .map((item) => (
            <div key={item.type} className="space-y-3">
              {/* 업체 유형 및 납부 금액 */}
              <div className="flex items-center justify-between">
                <span className="font-medium">{item.label}</span>

                <span className="font-bold">{formatMoney(item.amount)}</span>
              </div>

              {/* 막대 그래프 */}
              <div className="w-full h-3 rounded-full bg-muted overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                  style={{
                    width: `${item.percentage}%`,
                  }}
                />
              </div>

              {/* 업체 수 및 비율 */}
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>납부 업체 {item.count}개</span>

                <span>{item.percentage.toFixed(1)}%</span>
              </div>
            </div>
          ))}

        {/* 선택 월 총 납부 금액 */}
        <div className="flex items-center justify-between border-t pt-5">
          <span className="font-medium">선택 월 총 납부 금액</span>

          <span className="text-xl font-bold text-green-500">
            {formatMoney(monthlyRevenue)}
          </span>
        </div>
      </div>

      {/* 납부 이력 */}
      <div className="rounded-2xl border p-5 space-y-5">
        <h3 className="text-lg font-semibold">월별 납부 이력</h3>

        {monthlyPayments.length === 0 ? (
          <p className="py-10 text-center text-muted-foreground">
            해당 월의 납부 기록이 없습니다.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm whitespace-nowrap">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="text-left p-3">업체명</th>
                  <th className="text-right p-3">납부 금액</th>
                  <th className="text-center p-3">입금 확인일</th>
                  <th className="text-center p-3">이용 시작일</th>
                  <th className="text-center p-3">이용 종료일 (미포함)</th>
                </tr>
              </thead>

              <tbody>
                {monthlyPayments.map((payment) => {
                  const company = companies.find(
                    (item) => item.id === payment.company_id,
                  );

                  return (
                    <tr key={payment.id} className="border-b hover:bg-muted/30">
                      <td className="p-3 font-medium">
                        {company?.company_name ?? "업체 정보 없음"}
                      </td>

                      <td className="p-3 text-right font-semibold text-green-600">
                        {formatMoney(payment.amount)}
                      </td>

                      <td className="p-3 text-center">
                        {getKoreanDate(payment.paid_at)}
                      </td>

                      <td className="p-3 text-center">
                        {payment.period_start}
                      </td>

                      <td className="p-3 text-center">{payment.period_end}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
