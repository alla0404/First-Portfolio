// 1. 업체 유형
export type CompanyType = "specialist" | "general";

// 2. 업체 승인 상태
export type CompanyStatus = "pending" | "active" | "rejected" | "suspended";

// 3. 업체 정보
export interface Company {
  id: string;
  owner_id: string;
  company_name: string;
  representative_name: string;
  business_number: string | null;
  phone: string;
  phone_public: boolean; // ★ 연락처 공개 여부 추가
  service_area: string;
  specialty: string;
  description: string;
  company_type: CompanyType | null;
  monthly_fee: number | null;
  status: CompanyStatus;
  created_at: string;
  updated_at: string;
}

// 4. 회비 납부 정보
export interface CompanyPayment {
  id: string;
  company_id: string;
  amount: number;
  paid_at: string;
  period_start: string;
  period_end: string;
  confirmed_by: string;
  memo: string | null;
  payment_reference: string | null;
  created_at: string;
}

// 5. 업체 유형 한글 표시
export const COMPANY_TYPE_LABEL = {
  specialist: "전문 시공업체",
  general: "종합 인테리어 업체",
};

// 6. 업체 승인 상태 한글 표시
export const COMPANY_STATUS_LABEL = {
  pending: "승인 대기",
  active: "승인 완료",
  rejected: "등록 거절",
  suspended: "이용 정지",
};

// 7. 업체별 월 회비
export const COMPANY_MONTHLY_FEE = {
  specialist: 30000,
  general: 100000,
};

// ★ 8. 고객에게 공개되는 업체 정보
export interface PublicCompany {
  id: string;
  company_name: string;
  service_area: string;
  specialty: string;
  description: string;
  company_type: CompanyType | null;
  phone: string | null;
  created_at: string;
}
