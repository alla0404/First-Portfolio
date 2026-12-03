import type { CompanyType } from "@/types/company.type";

// 지역 목록
const REGIONS = [
  "전체",
  "서울",
  "경기",
  "인천",
  "강원",
  "충북",
  "충남",
  "대전",
  "세종",
  "전북",
  "전남",
  "광주",
  "경북",
  "경남",
  "대구",
  "울산",
  "부산",
  "제주",
];

// 업체 유형 필터 타입
type CompanyTypeFilter = CompanyType | "all";

interface Props {
  region: string;
  companyType: CompanyTypeFilter;
  onRegionChange: (value: string) => void;
  onCompanyTypeChange: (value: CompanyTypeFilter) => void;
}

export function CompanyAdvancedFilter({
  region,
  companyType,
  onRegionChange,
  onCompanyTypeChange,
}: Props) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {/* 시공 지역 선택 */}
      <div className="space-y-2">
        <label htmlFor="company-region" className="text-sm font-semibold">
          시공 지역
        </label>

        <select
          id="company-region"
          value={region}
          onChange={(e) => onRegionChange(e.target.value)}
          className="w-full cursor-pointer rounded-xl border bg-card px-4 py-3 text-foreground"
        >
          {REGIONS.map((item) => (
            <option key={item} value={item}>
              {item === "전체" ? "전체 지역" : item}
            </option>
          ))}
        </select>
      </div>

      {/* 업체 유형 선택 */}
      <div className="space-y-2">
        <label htmlFor="company-type" className="text-sm font-semibold">
          업체 유형
        </label>

        <select
          id="company-type"
          value={companyType}
          onChange={(e) =>
            onCompanyTypeChange(e.target.value as CompanyTypeFilter)
          }
          className="w-full cursor-pointer rounded-xl border bg-card px-4 py-3 text-foreground"
        >
          <option value="all">전체 업체</option>
          <option value="specialist">전문 시공업체</option>
          <option value="general">종합 인테리어 업체</option>
        </select>
      </div>
    </div>
  );
}
