import {
  Building2,
  MapPin,
  ShieldCheck,
  Hammer,
  ArrowRight,
} from "lucide-react";

import { useNavigate } from "react-router";

import { COMPANY_TYPE_LABEL, type PublicCompany } from "@/types/company.type";

import { CompanyContact } from "./CompanyContact";

interface Props {
  company: PublicCompany;
}

export function CompanyCard({ company }: Props) {
  const navigate = useNavigate();

  return (
    <article className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-sm transition-all hover:shadow-md">
      {/* 업체 아이콘 */}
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

      <div className="mt-auto space-y-4 border-t pt-4">
        {/* ★ 연락처 공통 컴포넌트 */}
        <CompanyContact phone={company.phone} />

        {/* ★ 업체 상세 페이지 이동 */}
        <button
          type="button"
          onClick={() => navigate(`/paper-hanger/companies/${company.id}`)}
          className="
            flex w-full items-center justify-center gap-2
            rounded-xl border px-4 py-3
            font-semibold hover:bg-accent
            cursor-pointer
          "
        >
          업체 상세 보기
          <ArrowRight size={18} />
        </button>
      </div>
    </article>
  );
}
