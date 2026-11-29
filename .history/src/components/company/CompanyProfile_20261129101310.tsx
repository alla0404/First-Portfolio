import { Building2, MapPin, Hammer, ShieldCheck } from "lucide-react";

import { COMPANY_TYPE_LABEL, type PublicCompany } from "@/types/company.type";

import { CompanyContact } from "./CompanyContact";

interface Props {
  company: PublicCompany;
}

export function CompanyProfile({ company }: Props) {
  return (
    <section className="rounded-3xl border bg-card p-6 md:p-8 space-y-6">
      {/* 업체 기본 프로필 */}
      <div className="flex flex-wrap items-center gap-5">
        <div className="rounded-2xl bg-primary/10 p-6">
          <Building2 size={48} className="text-primary" />
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl md:text-4xl font-bold">
            {company.company_name}
          </h1>

          <p className="text-muted-foreground">
            {company.company_type
              ? COMPANY_TYPE_LABEL[company.company_type]
              : "시공업체"}
          </p>

          <span className="flex items-center gap-2 text-sm text-green-600">
            <ShieldCheck size={18} />
            승인 업체
          </span>
        </div>
      </div>

      <hr className="border-border" />

      {/* 활동 지역 */}
      <div className="flex items-center gap-3">
        <MapPin size={20} className="text-primary" />

        <span className="font-medium">{company.service_area}</span>
      </div>

      {/* 전문 분야 */}
      <div className="flex items-center gap-3">
        <Hammer size={20} className="text-primary" />

        <span className="font-medium">전문 분야 : {company.specialty}</span>
      </div>

      <hr className="border-border" />

      {/* 연락처 공통 컴포넌트 */}
      <CompanyContact phone={company.phone} />
    </section>
  );
}
