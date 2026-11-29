import { Phone, MessageCircle } from "lucide-react";

interface Props {
  phone: string | null;
}

export function CompanyContact({ phone }: Props) {
  const phoneNumber = phone?.replace(/[^0-9+]/g, "") || "";

  // 국내 휴대전화 번호 확인
  const isMobile = /^(010\d{8}|\+8210\d{8})$/.test(phoneNumber);

  if (!phoneNumber) {
    return (
      <p className="py-3 text-center text-sm text-muted-foreground">
        연락처 비공개 업체
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-center text-lg font-semibold">{phone}</p>

      <div className={`grid gap-2 ${isMobile ? "grid-cols-2" : "grid-cols-1"}`}>
        <a
          href={`tel:${phoneNumber}`}
          className="
            flex items-center justify-center gap-2
            rounded-xl bg-primary px-4 py-3
            text-sm font-semibold text-primary-foreground
            hover:opacity-90
          "
        >
          <Phone size={18} />
          전화 문의
        </a>

        {isMobile && (
          <a
            href={`sms:${phoneNumber}`}
            className="
              flex items-center justify-center gap-2
              rounded-xl border px-4 py-3
              text-sm font-semibold hover:bg-accent
            "
          >
            <MessageCircle size={18} />
            문자 문의
          </a>
        )}
      </div>
    </div>
  );
}
