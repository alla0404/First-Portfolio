import type { CompanyType } from "./company.type";

// 시공 사례 데이터 타입
export interface CompanyProject {
  id: string;
  company_id: string;
  title: string;
  location: string;
  category: string;
  description: string;
  is_public: boolean;
  // ★ 추가: 시공 사례 삭제 대기 상태
  deletion_pending: boolean;
  created_at: string;
  updated_at: string;
}

// 시공 사진 데이터 타입
export interface CompanyProjectImage {
  id: string;
  project_id: string;
  storage_path: string;
  is_cover: boolean;
  sort_order: number;
  created_at: string;
}

// 시공 사례 + 사진 데이터 타입
export interface CompanyProjectWithImages extends CompanyProject {
  company_project_images: CompanyProjectImage[];
}

// 시공 사례 입력 폼 타입
export interface CompanyProjectFormData {
  title: string;
  location: string;
  category: string;
  description: string;
  is_public: boolean;
}

// 시공 분야
export const PROJECT_CATEGORIES = [
  "도배",
  "장판",
  "마루",
  "목공",
  "타일",
  "욕실",
  "전기",
  "인테리어 필름",
  "도장",
  "설비",
  "종합 인테리어",
  "기타",
] as const;

// 사진 저장소 이름
export const PROJECT_IMAGE_BUCKET = "company-projects";

// ★ 업체 유형별 최대 사진 등록 수
export const MAX_PROJECT_IMAGES: Record<CompanyType, number> = {
  specialist: 20,
  general: 50,
};

// 원본 사진 최대 용량 (10MB)
export const MAX_PROJECT_IMAGE_SIZE = 10 * 1024 * 1024;

// ★ 이미지 최대 해상도
export const PROJECT_IMAGE_MAX_WIDTH = 1920;

// ★ 이미지 압축 품질
export const PROJECT_IMAGE_QUALITY = 0.85;

// ★ 이미지 목표 용량 (500KB)
export const PROJECT_IMAGE_TARGET_SIZE = 500 * 1024;

// 허용 이미지 형식
export const ALLOWED_PROJECT_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

// ==========================================
// 시공 사례 수정용 사진 타입
// ==========================================

export type EditableProjectImage =
  | {
      kind: "existing";
      id: string;
      storagePath: string;
      previewUrl: string;
    }
  | {
      kind: "new";
      id: string;
      file: File;
      previewUrl: string;
    };
