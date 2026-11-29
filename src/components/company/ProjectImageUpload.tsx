import { useEffect, useRef, useState, type ChangeEvent } from "react";

import { ImagePlus, X, Star, Images, LoaderCircle } from "lucide-react";

import { toast } from "sonner";

import type { CompanyType } from "@/types/company.type";

import {
  MAX_PROJECT_IMAGES,
  MAX_PROJECT_IMAGE_SIZE,
  ALLOWED_PROJECT_IMAGE_TYPES,
} from "@/types/company-project.type";

import { compressProjectImage, formatFileSize } from "@/lib/image-compress";

interface Props {
  // ★ 업체 유형 추가
  companyType: CompanyType;

  files: File[];
  onChange: (files: File[]) => void;

  coverIndex: number;
  onCoverChange: (index: number) => void;

  disabled?: boolean;
  onProcessingChange?: (processing: boolean) => void;
}

export function ProjectImageUpload({
  companyType,
  files,
  onChange,
  coverIndex,
  onCoverChange,
  disabled = false,
  onProcessingChange,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  const [previews, setPreviews] = useState<string[]>([]);

  const [compressing, setCompressing] = useState(false);

  const [progress, setProgress] = useState(0);

  // ★ 업체 유형별 최대 사진 수
  const maxImages = MAX_PROJECT_IMAGES[companyType];

  const isDisabled = disabled || compressing;

  // 전체 사진 용량 계산
  const totalSize = files.reduce((sum, file) => sum + file.size, 0);

  // 사진 미리보기 주소 생성
  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));

    setPreviews(urls);

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [files]);

  // ★ 사진 선택 및 자동 압축
  const handleFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files || []);

    event.target.value = "";

    if (isDisabled || selectedFiles.length === 0) {
      return;
    }

    const remaining = maxImages - files.length;

    if (remaining <= 0) {
      toast.warning(`사진은 최대 ${maxImages}장까지 등록할 수 있습니다.`);
      return;
    }

    const validFiles: File[] = [];

    // 파일 형식 및 용량 검사
    for (const file of selectedFiles) {
      if (!ALLOWED_PROJECT_IMAGE_TYPES.includes(file.type)) {
        toast.error(`${file.name}: 지원하지 않는 이미지 형식입니다.`);
        continue;
      }

      if (file.size > MAX_PROJECT_IMAGE_SIZE) {
        toast.error(`${file.name}: 원본 사진은 10MB 이하만 가능합니다.`);
        continue;
      }

      validFiles.push(file);
    }

    if (validFiles.length > remaining) {
      toast.warning(`최대 ${maxImages}장까지 등록할 수 있습니다.`);
    }

    const targetFiles = validFiles.slice(0, remaining);

    if (targetFiles.length === 0) return;

    setCompressing(true);
    onProcessingChange?.(true);
    setProgress(0);

    const compressedFiles: File[] = [];

    let originalSize = 0;
    let compressedSize = 0;

    try {
      // ★ 사진을 한 장씩 압축
      for (let i = 0; i < targetFiles.length; i++) {
        const file = targetFiles[i];

        try {
          const compressedFile = await compressProjectImage(file);

          compressedFiles.push(compressedFile);

          originalSize += file.size;
          compressedSize += compressedFile.size;
        } catch (error) {
          console.error("이미지 압축 오류:", error);

          toast.error(`${file.name}: 이미지 압축에 실패했습니다.`);
        }

        setProgress(Math.round(((i + 1) / targetFiles.length) * 100));
      }

      if (compressedFiles.length === 0) return;

      const nextFiles = [...files, ...compressedFiles];

      onChange(nextFiles);

      if (files.length === 0) {
        onCoverChange(0);
      }

      toast.success(`${compressedFiles.length}장 사진 처리 완료`, {
        description:
          `${formatFileSize(originalSize)} → ` +
          `${formatFileSize(compressedSize)}`,
      });
    } finally {
      setCompressing(false);
      onProcessingChange?.(false);
      setProgress(0);
    }
  };

  // 선택한 사진 삭제
  const handleRemove = (index: number) => {
    if (isDisabled) return;

    const nextFiles = files.filter((_, i) => i !== index);

    onChange(nextFiles);

    if (nextFiles.length === 0) {
      onCoverChange(0);
    } else if (index === coverIndex) {
      onCoverChange(0);
    } else if (index < coverIndex) {
      onCoverChange(coverIndex - 1);
    }
  };

  return (
    <section className="space-y-5">
      {/* 제목 및 사진 수 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Images size={22} className="text-primary" />

          <h2 className="text-lg font-bold">시공 사진</h2>
        </div>

        <span className="text-sm font-semibold text-muted-foreground">
          {files.length} / {maxImages}장
        </span>
      </div>

      {/* 사진 등록 현황 */}
      <div className="rounded-xl border bg-card p-4 space-y-3">
        <div className="flex flex-wrap justify-between gap-2 text-sm">
          <span>
            {companyType === "specialist"
              ? "전문 시공업체"
              : "종합 인테리어 업체"}
          </span>

          <span className="text-muted-foreground">
            전체 용량: {formatFileSize(totalSize)}
          </span>
        </div>

        {/* 등록 수 진행 표시 */}
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{
              width: `${Math.min(100, (files.length / maxImages) * 100)}%`,
            }}
          />
        </div>
      </div>

      {/* 이미지 압축 진행 상태 */}
      {compressing && (
        <div className="rounded-xl border bg-card p-4 space-y-3">
          <div className="flex items-center gap-2">
            <LoaderCircle size={20} className="animate-spin text-primary" />

            <span className="text-sm font-semibold">
              사진을 최적화하고 있습니다.
            </span>

            <span className="ml-auto text-sm">{progress}%</span>
          </div>

          <div
            role="progressbar"
            aria-label="이미지 압축 진행률"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            className="h-2 overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full bg-primary transition-all"
              style={{
                width: `${progress}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* 숨겨진 파일 선택창 */}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        disabled={isDisabled}
        onChange={handleFiles}
        className="hidden"
      />

      {/* 사진 미리보기 */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {files.map((file, index) => (
          <div
            key={`${file.name}-${file.lastModified}-${index}`}
            className="relative aspect-square overflow-hidden rounded-xl border bg-card"
          >
            {previews[index] && (
              <img
                src={previews[index]}
                alt={`시공 사진 ${index + 1}`}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            )}

            {/* 대표 사진 표시 */}
            {coverIndex === index && (
              <span className="absolute left-2 top-2 rounded-lg bg-primary px-2 py-1 text-xs font-bold text-primary-foreground">
                대표 사진
              </span>
            )}

            {/* 사진 삭제 */}
            <button
              type="button"
              disabled={isDisabled}
              onClick={() => handleRemove(index)}
              aria-label={`사진 ${index + 1} 삭제`}
              className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 text-white hover:bg-red-600 disabled:opacity-50"
            >
              <X size={16} />
            </button>

            {/* 사진 용량 */}
            <span className="absolute bottom-10 left-2 rounded bg-black/60 px-2 py-1 text-xs text-white">
              {formatFileSize(file.size)}
            </span>

            {/* 대표 사진 선택 */}
            <button
              type="button"
              disabled={isDisabled}
              onClick={() => onCoverChange(index)}
              aria-pressed={coverIndex === index}
              className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-black/60 py-2 text-xs text-white disabled:opacity-50"
            >
              <Star
                size={16}
                className={
                  coverIndex === index ? "fill-yellow-400 text-yellow-400" : ""
                }
              />

              {coverIndex === index ? "대표 사진" : "대표 사진 설정"}
            </button>
          </div>
        ))}

        {/* 사진 추가 버튼 */}
        {files.length < maxImages && (
          <button
            type="button"
            disabled={isDisabled}
            onClick={() => inputRef.current?.click()}
            className="
              aspect-square rounded-xl border-2
              border-dashed border-primary/40
              flex flex-col items-center justify-center
              gap-3 hover:bg-primary/5
              cursor-pointer transition-colors
              disabled:opacity-50
            "
          >
            {compressing ? (
              <LoaderCircle size={36} className="animate-spin text-primary" />
            ) : (
              <ImagePlus size={36} className="text-primary" />
            )}

            <span className="text-sm font-semibold">
              {compressing ? "압축 중..." : "사진 추가"}
            </span>
          </button>
        )}
      </div>

      {/* 사진 등록 안내 */}
      <div className="rounded-xl bg-muted p-4 text-sm text-muted-foreground space-y-2">
        <p>• 사진은 최대 {maxImages}장까지 등록 가능합니다.</p>

        <p>• 원본 사진은 한 장당 10MB 이하입니다.</p>

        <p>• JPG, PNG, WEBP 형식을 지원합니다.</p>

        <p>• 사진은 자동으로 WebP 형식으로 최적화됩니다.</p>

        <p>• 대표 사진은 시공 사례 목록에 표시됩니다.</p>

        <p>• 고객의 개인정보가 포함된 사진은 피해주세요.</p>
      </div>
    </section>
  );
}
