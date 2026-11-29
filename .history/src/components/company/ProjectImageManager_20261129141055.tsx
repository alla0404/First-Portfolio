import { useRef, useState } from "react";
import type { ChangeEvent } from "react";

import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Star,
  Trash2,
  LoaderCircle,
  ImageOff,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui";

import { compressProjectImage } from "@/lib/image-compress";

import type { CompanyType } from "@/types/company.type";

import {
  MAX_PROJECT_IMAGES,
  MAX_PROJECT_IMAGE_SIZE,
  ALLOWED_PROJECT_IMAGE_TYPES,
  type EditableProjectImage,
} from "@/types/company-project.type";

// ==========================================
// 1. Props 타입
// ==========================================

interface Props {
  companyType: CompanyType;
  images: EditableProjectImage[];
  coverId: string;
  onChange: (images: EditableProjectImage[]) => void;
  onCoverChange: (id: string) => void;
  disabled?: boolean;
  onProcessingChange?: (processing: boolean) => void;
}

// ==========================================
// 2. 사진 관리 컴포넌트
// ==========================================

export function ProjectImageManager({
  companyType,
  images,
  coverId,
  onChange,
  onCoverChange,
  disabled = false,
  onProcessingChange,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  const processingRef = useRef(false);

  const [processing, setProcessing] = useState(false);

  const maxImages = MAX_PROJECT_IMAGES[companyType];

  const remaining = Math.max(0, maxImages - images.length);

  const isDisabled = disabled || processing;

  const existingCount = images.filter(
    (image) => image.kind === "existing",
  ).length;

  const newCount = images.filter((image) => image.kind === "new").length;

  const usagePercent = Math.min(100, (images.length / maxImages) * 100);

  // ==========================================
  // 3. 새로운 사진 추가
  // ==========================================

  const handleFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? []);

    // 동일한 사진도 다시 선택할 수 있도록 초기화
    event.target.value = "";

    if (disabled || processingRef.current || selectedFiles.length === 0) {
      return;
    }

    if (remaining === 0) {
      toast.warning(`사진은 최대 ${maxImages}장까지 등록할 수 있습니다.`);
      return;
    }

    if (selectedFiles.length > remaining) {
      toast.warning(`사진은 ${remaining}장까지 추가할 수 있습니다.`);
      return;
    }

    // 사진 압축 중 중복 작업 방지
    processingRef.current = true;
    setProcessing(true);
    onProcessingChange?.(true);

    const newImages: EditableProjectImage[] = [];

    let failedCount = 0;

    try {
      for (const file of selectedFiles) {
        // 이미지 형식 확인
        if (!ALLOWED_PROJECT_IMAGE_TYPES.includes(file.type)) {
          failedCount++;
          continue;
        }

        // 원본 사진 용량 확인
        if (file.size > MAX_PROJECT_IMAGE_SIZE) {
          failedCount++;
          continue;
        }

        try {
          // 기존 이미지 압축 함수 재사용
          const compressedFile = await compressProjectImage(file);

          // 압축 결과 확인
          if (
            compressedFile.type !== "image/webp" ||
            compressedFile.size > MAX_PROJECT_IMAGE_SIZE
          ) {
            failedCount++;
            continue;
          }

          // 새로운 사진 정보 생성
          const newImage: EditableProjectImage = {
            kind: "new",
            id: crypto.randomUUID(),
            file: compressedFile,
            previewUrl: URL.createObjectURL(compressedFile),
          };

          newImages.push(newImage);
        } catch (error) {
          failedCount++;
          console.error("이미지 압축 오류:", error);
        }
      }

      if (newImages.length > 0) {
        const nextImages = [...images, ...newImages];

        onChange(nextImages);

        // 대표 사진이 없다면 첫 번째 사진 지정
        if (!nextImages.some((image) => image.id === coverId)) {
          onCoverChange(nextImages[0].id);
        }

        toast.success(`${newImages.length}장의 사진이 추가되었습니다.`);
      }

      if (failedCount > 0) {
        toast.warning(
          `${failedCount}장의 사진을 추가하지 못했습니다. 형식과 용량을 확인해 주세요.`,
        );
      }
    } finally {
      processingRef.current = false;
      setProcessing(false);
      onProcessingChange?.(false);
    }
  };

  // ==========================================
  // 4. 사진 삭제
  // ==========================================

  const handleRemove = (imageId: string) => {
    if (isDisabled || processingRef.current) return;

    const target = images.find((image) => image.id === imageId);

    if (!target) return;

    // 새로 추가한 사진의 임시 미리보기 주소 해제
    if (target.kind === "new") {
      URL.revokeObjectURL(target.previewUrl);
    }

    const nextImages = images.filter((image) => image.id !== imageId);

    onChange(nextImages);

    // 대표 사진을 삭제했다면 첫 번째 사진을 대표로 지정
    if (coverId === imageId) {
      onCoverChange(nextImages[0]?.id ?? "");
    }

    toast.info("사진이 목록에서 제외되었습니다.");
  };

  // ==========================================
  // 5. 대표 사진 변경
  // ==========================================

  const handleCover = (imageId: string) => {
    if (isDisabled || processingRef.current) return;

    onCoverChange(imageId);
  };

  // ==========================================
  // 6. 사진 순서 변경
  // ==========================================

  const handleMove = (index: number, direction: -1 | 1) => {
    if (isDisabled || processingRef.current) return;

    const targetIndex = index + direction;

    if (targetIndex < 0 || targetIndex >= images.length) {
      return;
    }

    const nextImages = [...images];

    const currentImage = nextImages[index];

    nextImages[index] = nextImages[targetIndex];

    nextImages[targetIndex] = currentImage;

    onChange(nextImages);
  };

  // ==========================================
  // 7. 화면 출력
  // ==========================================

  return (
    <section className="space-y-5">
      {/* 제목 및 사진 등록 수 */}

      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">시공 사진 관리</h3>

          <p className="mt-1 text-sm text-muted-foreground">
            대표 사진과 표시 순서를 설정해 주세요.
          </p>
        </div>

        <span className="font-semibold text-primary">
          {images.length} / {maxImages}장
        </span>
      </div>

      {/* 사진 등록 수 진행 표시 */}

      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{
            width: `${usagePercent}%`,
          }}
        />
      </div>

      {/* 기존 사진 및 신규 사진 통계 */}

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border p-3 text-center">
          <p className="text-xs text-muted-foreground">기존 사진</p>

          <p className="mt-1 text-xl font-bold">{existingCount}</p>
        </div>

        <div className="rounded-xl border p-3 text-center">
          <p className="text-xs text-muted-foreground">신규 사진</p>

          <p className="mt-1 text-xl font-bold text-primary">{newCount}</p>
        </div>

        <div className="rounded-xl border p-3 text-center">
          <p className="text-xs text-muted-foreground">추가 가능</p>

          <p className="mt-1 text-xl font-bold">{remaining}</p>
        </div>
      </div>

      {/* 사진 목록 */}

      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((image, index) => (
            <div
              key={image.id}
              className={`overflow-hidden rounded-xl border bg-card ${
                coverId === image.id ? "ring-2 ring-primary" : ""
              }`}
            >
              {/* 사진 미리보기 */}

              <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                {image.previewUrl ? (
                  <img
                    src={image.previewUrl}
                    alt={`시공 사진 ${index + 1}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <ImageOff className="size-8 text-muted-foreground" />
                  </div>
                )}

                {/* 사진 번호 */}

                <span className="absolute left-2 top-2 rounded-md bg-black/70 px-2 py-1 text-xs text-white">
                  {index + 1}
                </span>

                {/* 기존 / 신규 표시 */}

                <span
                  className={`absolute right-2 top-2 rounded-md px-2 py-1 text-xs text-white ${
                    image.kind === "new" ? "bg-green-600" : "bg-black/70"
                  }`}
                >
                  {image.kind === "new" ? "신규" : "기존"}
                </span>

                {/* 대표 사진 표시 */}

                {coverId === image.id && (
                  <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-md bg-primary px-2 py-1 text-xs text-primary-foreground">
                    <Star className="size-3 fill-current" />
                    대표 사진
                  </span>
                )}
              </div>

              {/* 사진 관리 버튼 */}

              <div className="space-y-2 p-2">
                <Button
                  type="button"
                  size="sm"
                  variant={coverId === image.id ? "default" : "outline"}
                  disabled={isDisabled || coverId === image.id}
                  className="w-full"
                  onClick={() => handleCover(image.id)}
                >
                  <Star className="size-4" />

                  {coverId === image.id ? "대표 사진" : "대표 지정"}
                </Button>

                {/* 순서 변경 및 삭제 */}

                <div className="flex gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    disabled={isDisabled || index === 0}
                    onClick={() => handleMove(index, -1)}
                    title="앞으로 이동"
                    aria-label="사진 앞으로 이동"
                  >
                    <ArrowLeft className="size-4" />
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    disabled={isDisabled || index === images.length - 1}
                    onClick={() => handleMove(index, 1)}
                    title="뒤로 이동"
                    aria-label="사진 뒤로 이동"
                  >
                    <ArrowRight className="size-4" />
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isDisabled}
                    className="flex-1 text-red-500 hover:text-red-600"
                    onClick={() => handleRemove(image.id)}
                    title="사진 삭제"
                    aria-label="사진 삭제"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 파일 선택 input */}

      <input
        ref={inputRef}
        type="file"
        accept={ALLOWED_PROJECT_IMAGE_TYPES.join(",")}
        multiple
        className="hidden"
        disabled={isDisabled || remaining === 0}
        onChange={handleFiles}
      />

      {/* 사진 추가 버튼 */}

      <button
        type="button"
        disabled={isDisabled || remaining === 0}
        onClick={() => inputRef.current?.click()}
        className="
          flex w-full flex-col items-center justify-center
          gap-3 rounded-xl border-2 border-dashed
          border-primary/40 p-8 transition-colors
          hover:border-primary hover:bg-primary/5
          disabled:cursor-not-allowed disabled:opacity-50
        "
      >
        {processing ? (
          <LoaderCircle className="size-10 animate-spin text-primary" />
        ) : (
          <ImagePlus className="size-10 text-primary" />
        )}

        <span className="font-semibold">
          {processing
            ? "사진을 압축하고 있습니다..."
            : remaining === 0
              ? "최대 사진 등록 수에 도달했습니다."
              : "새로운 사진 추가하기"}
        </span>

        <span className="text-sm text-muted-foreground">
          최대 {remaining}장 추가 가능
        </span>

        <span className="text-xs text-muted-foreground">
          JPG, PNG, WebP · 사진당 최대 10MB · 자동 압축
        </span>
      </button>

      {/* 안내 문구 */}

      <div className="rounded-xl border bg-muted/30 p-4">
        <p className="text-sm font-semibold">사진 수정 안내</p>

        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          사진을 삭제하거나 순서를 변경해도 저장하기 전에는 서버에 반영되지
          않습니다. 대표 사진은 시공 사례의 첫 화면에 표시됩니다.
        </p>
      </div>
    </section>
  );
}
