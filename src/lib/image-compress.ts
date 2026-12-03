import {
  PROJECT_IMAGE_MAX_WIDTH,
  PROJECT_IMAGE_QUALITY,
  PROJECT_IMAGE_TARGET_SIZE,
  MAX_PROJECT_IMAGE_SIZE,
  ALLOWED_PROJECT_IMAGE_TYPES,
} from "@/types/company-project.type";

// ==========================================
// 1. 이미지 압축 설정 타입 ★ 추가
// ==========================================

export interface ImageCompressOptions {
  maxWidth: number;
  quality: number;
  targetSize: number;
  maxFileSize: number;
  allowedTypes: readonly string[];
}

// ==========================================
// 2. 이미지 용도별 압축 설정 ★ 추가
// ==========================================

// 업체 시공 사진 설정 (기존 설정 유지)
export const PROJECT_IMAGE_OPTIONS: ImageCompressOptions = {
  maxWidth: PROJECT_IMAGE_MAX_WIDTH,
  quality: PROJECT_IMAGE_QUALITY,
  targetSize: PROJECT_IMAGE_TARGET_SIZE,
  maxFileSize: MAX_PROJECT_IMAGE_SIZE,
  allowedTypes: ALLOWED_PROJECT_IMAGE_TYPES,
};

// 게시글 썸네일 설정
export const TOPIC_THUMBNAIL_OPTIONS: ImageCompressOptions = {
  maxWidth: 1200,
  quality: 0.85,
  targetSize: 200 * 1024,
  maxFileSize: 10 * 1024 * 1024,
  allowedTypes: ["image/jpeg", "image/png", "image/webp"],
};

// 게시글 본문 이미지 설정
export const TOPIC_CONTENT_IMAGE_OPTIONS: ImageCompressOptions = {
  maxWidth: 1600,
  quality: 0.85,
  targetSize: 350 * 1024,
  maxFileSize: 10 * 1024 * 1024,
  allowedTypes: ["image/jpeg", "image/png", "image/webp"],
};

// ==========================================
// 3. 이미지 불러오기
// ==========================================

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => resolve(image);

    image.onerror = () => {
      reject(new Error("이미지를 불러오지 못했습니다."));
    };

    image.src = url;
  });
}

// ==========================================
// 4. Canvas를 WebP 데이터로 변환
// ==========================================

function canvasToBlob(
  canvas: HTMLCanvasElement,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob && blob.type === "image/webp") {
          resolve(blob);
        } else {
          reject(new Error("WebP 이미지 변환에 실패했습니다."));
        }
      },
      "image/webp",
      quality,
    );
  });
}

// ==========================================
// 5. 공통 이미지 파일 검사 ★ 추가
// ==========================================

export function validateImageFile(
  file: File,
  options: ImageCompressOptions,
): void {
  if (!options.allowedTypes.includes(file.type)) {
    throw new Error("지원하지 않는 이미지 형식입니다.");
  }

  if (file.size === 0) {
    throw new Error("비어 있는 이미지 파일입니다.");
  }

  if (file.size > options.maxFileSize) {
    throw new Error(
      `원본 사진은 ${formatFileSize(options.maxFileSize)} 이하만 가능합니다.`,
    );
  }
}

// ==========================================
// 6. 공통 이미지 압축 함수 ★ 변경
// ==========================================

export async function compressImage(
  file: File,
  options: ImageCompressOptions,
): Promise<File> {
  // 파일 형식 및 용량 검사
  validateImageFile(file, options);

  const imageUrl = URL.createObjectURL(file);

  try {
    const image = await loadImage(imageUrl);

    const originalWidth = image.naturalWidth;
    const originalHeight = image.naturalHeight;

    if (!originalWidth || !originalHeight) {
      throw new Error("올바르지 않은 이미지입니다.");
    }

    // 긴 변을 기준으로 해상도 조절
    const scale = Math.min(
      1,
      options.maxWidth / Math.max(originalWidth, originalHeight),
    );

    const width = Math.max(1, Math.round(originalWidth * scale));

    const height = Math.max(1, Math.round(originalHeight * scale));

    const canvas = document.createElement("canvas");

    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("이미지 처리에 실패했습니다.");
    }

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";

    context.drawImage(image, 0, 0, width, height);

    // 용도별 초기 압축 품질
    let quality = options.quality;

    let blob = await canvasToBlob(canvas, quality);

    // 목표 용량에 도달하도록 품질 조절
    while (blob.size > options.targetSize && quality > 0.55) {
      quality = Math.max(0.55, quality - 0.05);

      blob = await canvasToBlob(canvas, quality);
    }

    // 압축 결과 최대 용량 검사
    if (blob.size > options.maxFileSize) {
      throw new Error("압축된 사진의 용량이 너무 큽니다.");
    }

    const fileName = file.name.replace(/\.[^.]+$/, "") + ".webp";

    return new File([blob], fileName, {
      type: "image/webp",
      lastModified: Date.now(),
    });
  } finally {
    // 임시 이미지 주소 제거
    URL.revokeObjectURL(imageUrl);
  }
}

// ==========================================
// 7. 업체 시공 사진 압축 함수 ★ 기존 호환 유지
// ==========================================

export async function compressProjectImage(file: File): Promise<File> {
  return compressImage(file, PROJECT_IMAGE_OPTIONS);
}

// ==========================================
// 8. 게시글 썸네일 압축 함수 ★ 추가
// ==========================================

export async function compressTopicThumbnail(file: File): Promise<File> {
  return compressImage(file, TOPIC_THUMBNAIL_OPTIONS);
}

// ==========================================
// 9. 게시글 본문 이미지 압축 함수 ★ 추가
// ==========================================

export async function compressTopicContentImage(file: File): Promise<File> {
  return compressImage(file, TOPIC_CONTENT_IMAGE_OPTIONS);
}

// ==========================================
// 10. 파일 용량 표시 함수 (기존 유지)
// ==========================================

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
