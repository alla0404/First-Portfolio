import { ReceiptText } from "lucide-react";
import type { CompanyPayment } from "@/types/company.type";

interface Props {
  payments: CompanyPayment[];
}

export function PaymentHistory({ payments }: Props) {
  // 전체 납부 금액 계산
  const totalAmount = payments.reduce(
    (sum, payment) => sum + payment.amount,
    0,
  );

  return (
    <section className="rounded-2xl border p-6 space-y-5">
      <div className="flex items-center gap-3">
        <ReceiptText className="text-blue-500" />

        <h2 className="text-xl font-bold">회비 납부 내역</h2>
      </div>

      {/* 전체 납부 금액 */}
      <div className="rounded-xl bg-muted p-4">
        <p className="text-sm text-muted-foreground">조회된 누적 납부 금액</p>

        <p className="text-2xl font-bold mt-2">
          {totalAmount.toLocaleString("ko-KR")}원
        </p>

        <p className="text-sm mt-2">총 {payments.length}건</p>
      </div>

      {payments.length === 0 ? (
        <p className="py-10 text-center text-muted-foreground">
          아직 회비 납부 기록이 없습니다.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm whitespace-nowrap">
            <thead>
              <tr className="border-b">
                <th className="p-3 text-left">납부일</th>
                <th className="p-3 text-left">금액</th>
                <th className="p-3 text-left">시작일</th>
                <th className="p-3 text-left">종료일</th>
                <th className="p-3 text-left">상태</th>
              </tr>
            </thead>

            <tbody>
              {payments.map((payment) => (
                <tr key={payment.id} className="border-b">
                  <td className="p-3">
                    {new Date(payment.paid_at).toLocaleDateString("ko-KR", {
                      timeZone: "Asia/Seoul",
                    })}
                  </td>

                  <td className="p-3 font-semibold">
                    {payment.amount.toLocaleString("ko-KR")}원
                  </td>

                  <td className="p-3">{payment.period_start}</td>

                  <td className="p-3">{payment.period_end}</td>

                  <td className="p-3 text-green-500">납부 완료</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
