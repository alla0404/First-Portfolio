import { Building2 } from "lucide-react";

import {
  COMPANY_TYPE_LABEL,
  COMPANY_STATUS_LABEL,
  type Company,
} from "@/types/company.type";

interface Props {
  company: Company;
}

export function CompanyInfo({ company }: Props) {
  const items = [
    {
      label: "업체명",
      value: company.company_name,
    },
    {
      label: "대표자명",
      value: company.representative_name,
    },
    {
      label: "업체 유형",
      value: company.company_type
        ? COMPANY_TYPE_LABEL[company.company_type]
        : "미설정",
    },
    {
      label: "사업자등록번호",
      value: company.business_number || "미등록",
    },
    {
      label: "연락처",
      value: company.phone,
    },

    // ★ 연락처 공개 상태 추가
    {
      label: "연락처 공개 여부",
      value: company.phone_public ? "공개" : "비공개",
    },

    {
      label: "활동 지역",
      value: company.service_area,
    },
    {
      label: "전문 시공 분야",
      value: company.specialty,
    },
    {
      label: "승인 상태",
      value: COMPANY_STATUS_LABEL[company.status],
    },
  ];

  return (
    <section className="rounded-2xl border p-6 space-y-5">
      <div className="flex items-center gap-3">
        <Building2 className="text-blue-500" />

        <h2 className="text-xl font-bold">나의 업체 정보</h2>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((item) => (
          <div key={item.label}>
            <p className="text-sm text-muted-foreground">{item.label}</p>

            <p className="font-semibold mt-2">{item.value || "-"}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border p-4">
        <p className="text-sm text-muted-foreground">업체 소개</p>

        <p className="mt-3 whitespace-pre-wrap">
          {company.description || "등록된 소개가 없습니다."}
        </p>
      </div>
    </section>
  );
}
