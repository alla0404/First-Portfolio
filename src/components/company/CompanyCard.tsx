import {
  Building2,
  MapPin,
  Phone,
  MessageCircle,
  ShieldCheck,
  Hammer,
} from "lucide-react";

import { COMPANY_TYPE_LABEL, type PublicCompany } from "@/types/company.type";

interface Props {
  company: PublicCompany;
}

export function CompanyCard({ company }: Props) {
  const phone = company.phone?.replace(/[^0-9+]/g, "");

  return (
    <article
      className="
        flex flex-col gap-4
        rounded-2xl border bg-card
        p-5 shadow-sm
        transition-all hover:shadow-md
      "
    >
      {/* 업체 아이콘 및 승인 표시 */}
      <div className="flex items-center justify-between">
        <div className="rounded-xl bg-primary/10 p-4">
          <Building2 size={30} className="text-primary" />
        </div>

        <span className="flex items-center gap-1 text-sm text-green-600">
          <ShieldCheck size={16} />
          승인 업체
        </span>
      </div>

      {/* 업체명 */}
      <div>
        <h2 className="text-xl font-bold">{company.company_name}</h2>

        <p className="mt-1 text-sm text-muted-foreground">
          {company.company_type
            ? COMPANY_TYPE_LABEL[company.company_type]
            : "시공업체"}
        </p>
      </div>

      {/* 시공 지역 */}
      <div className="flex items-center gap-2 text-sm">
        <MapPin size={17} />
        {company.service_area}
      </div>

      {/* 전문 분야 */}
      <div className="flex items-center gap-2 text-sm">
        <Hammer size={17} />
        {company.specialty}
      </div>

      {/* 업체 소개 */}
      <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
        {company.description || "등록된 소개가 없습니다."}
      </p>

      {/* 연락처 */}
      <div className="mt-auto space-y-3 border-t pt-4">
        {phone ? (
          <>
            <p className="text-center font-semibold">{company.phone}</p>

            <div className="grid grid-cols-2 gap-2">
              <a
                href={`tel:${phone}`}
                className="
                  flex items-center justify-center gap-2
                  rounded-lg bg-primary
                  px-3 py-3 text-sm
                  text-primary-foreground
                "
              >
                <Phone size={17} />
                전화 문의
              </a>

              <a
                href={`sms:${phone}`}
                className="
                  flex items-center justify-center gap-2
                  rounded-lg border px-3 py-3
                  text-sm hover:bg-accent
                "
              >
                <MessageCircle size={17} />
                문자 문의
              </a>
            </div>
          </>
        ) : (
          <p className="py-3 text-center text-sm text-muted-foreground">
            연락처 비공개 업체
          </p>
        )}
      </div>
    </article>
  );
}
