import {
  PROJECT_IMAGE_MAX_WIDTH,
  PROJECT_IMAGE_QUALITY,
  PROJECT_IMAGE_TARGET_SIZE,
  MAX_PROJECT_IMAGE_SIZE,
  ALLOWED_PROJECT_IMAGE_TYPES,
} from "@/types/company-project.type";

// 이미지 불러오기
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

// Canvas를 WebP 파일 데이터로 변환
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

// ★ 이미지 자동 압축 함수
export async function compressProjectImage(file: File): Promise<File> {
  // 파일 형식 검사
  if (!ALLOWED_PROJECT_IMAGE_TYPES.includes(file.type)) {
    throw new Error("지원하지 않는 이미지 형식입니다.");
  }

  // 원본 파일 용량 검사
  if (file.size > MAX_PROJECT_IMAGE_SIZE) {
    throw new Error("원본 사진은 10MB 이하만 가능합니다.");
  }

  const imageUrl = URL.createObjectURL(file);

  try {
    const image = await loadImage(imageUrl);

    // 원본 이미지 크기
    const originalWidth = image.naturalWidth;
    const originalHeight = image.naturalHeight;

    if (!originalWidth || !originalHeight) {
      throw new Error("올바르지 않은 이미지입니다.");
    }

    // 가로, 세로 중 긴 변을 기준으로 비율 계산
    const scale = Math.min(
      1,
      PROJECT_IMAGE_MAX_WIDTH / Math.max(originalWidth, originalHeight),
    );

    const width = Math.max(1, Math.round(originalWidth * scale));

    const height = Math.max(1, Math.round(originalHeight * scale));

    // Canvas 생성
    const canvas = document.createElement("canvas");

    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("이미지 처리에 실패했습니다.");
    }

    // 이미지 그리기
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";

    context.drawImage(image, 0, 0, width, height);

    // 초기 압축 품질
    let quality = PROJECT_IMAGE_QUALITY;

    let blob = await canvasToBlob(canvas, quality);

    // 목표 용량보다 크면 품질을 조금씩 낮춤
    while (blob.size > PROJECT_IMAGE_TARGET_SIZE && quality > 0.55) {
      quality = Math.max(0.55, quality - 0.05);

      blob = await canvasToBlob(canvas, quality);
    }

    if (blob.size > MAX_PROJECT_IMAGE_SIZE) {
      throw new Error("압축된 사진의 용량이 너무 큽니다.");
    }

    // 확장자를 WebP로 변경
    const fileName = file.name.replace(/\.[^.]+$/, "") + ".webp";

    // Blob을 File 객체로 변환
    return new File([blob], fileName, {
      type: "image/webp",
      lastModified: Date.now(),
    });
  } finally {
    // 임시 이미지 주소 제거
    URL.revokeObjectURL(imageUrl);
  }
}

// ★ 파일 용량 표시 함수
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
