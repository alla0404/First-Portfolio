import { useEffect, useRef, useState } from "react";
import { ImagePlus, X, Star, Images } from "lucide-react";

import { toast } from "sonner";

import {
  MAX_PROJECT_IMAGES,
  MAX_PROJECT_IMAGE_SIZE,
  ALLOWED_PROJECT_IMAGE_TYPES,
} from "@/types/company-project.type";

interface Props {
  files: File[];
  onChange: (files: File[]) => void;
  coverIndex: number;
  onCoverChange: (index: number) => void;
  disabled?: boolean;
}

export function ProjectImageUpload({
  files,
  onChange,
  coverIndex,
  onCoverChange,
  disabled = false,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  const [previews, setPreviews] = useState<string[]>([]);

  // 사진 미리보기 주소 생성
  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));

    setPreviews(urls);

    // 사용하지 않는 미리보기 주소 정리
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [files]);

  // 사진 선택
  const handleFiles = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files || []);

    event.target.value = "";

    if (disabled) return;

    const validFiles: File[] = [];

    for (const file of selectedFiles) {
      // 파일 형식 검사
      if (!ALLOWED_PROJECT_IMAGE_TYPES.includes(file.type)) {
        toast.error(`${file.name}: 지원하지 않는 이미지 형식입니다.`);
        continue;
      }

      // 파일 용량 검사
      if (file.size > MAX_PROJECT_IMAGE_SIZE) {
        toast.error(`${file.name}: 사진은 10MB 이하만 가능합니다.`);
        continue;
      }

      validFiles.push(file);
    }

    const remaining = MAX_PROJECT_IMAGES - files.length;

    if (validFiles.length > remaining) {
      toast.warning(
        `사진은 최대 ${MAX_PROJECT_IMAGES}장까지 등록할 수 있습니다.`,
      );
    }

    const nextFiles = [
      ...files,
      ...validFiles.slice(0, Math.max(0, remaining)),
    ];

    onChange(nextFiles);

    if (files.length === 0 && nextFiles.length > 0) {
      onCoverChange(0);
    }
  };

  // 선택한 사진 삭제
  const handleRemove = (index: number) => {
    if (disabled) return;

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
    <section className="space-y-4">
      {/* 제목 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Images size={22} className="text-primary" />

          <h2 className="text-lg font-bold">시공 사진</h2>
        </div>

        <span className="text-sm text-muted-foreground">
          {files.length} / {MAX_PROJECT_IMAGES}
        </span>
      </div>

      {/* 숨겨진 파일 선택 입력창 */}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        disabled={disabled}
        onChange={handleFiles}
        className="hidden"
      />

      {/* 사진 미리보기 */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
        {files.map((file, index) => (
          <div
            key={`${file.name}-${file.lastModified}-${index}`}
            className="relative aspect-square overflow-hidden rounded-xl border bg-card"
          >
            {previews[index] && (
              <img
                src={previews[index]}
                alt={`시공 사진 ${index + 1}`}
                className="h-full w-full object-cover"
              />
            )}

            {/* 대표 사진 표시 */}
            {coverIndex === index && (
              <span className="absolute left-2 top-2 rounded-lg bg-primary px-2 py-1 text-xs font-bold text-primary-foreground">
                대표 사진
              </span>
            )}

            {/* 삭제 버튼 */}
            <button
              type="button"
              disabled={disabled}
              onClick={() => handleRemove(index)}
              aria-label={`사진 ${index + 1} 삭제`}
              className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 text-white hover:bg-red-600 disabled:opacity-50"
            >
              <X size={16} />
            </button>

            {/* 대표 사진 선택 */}
            <button
              type="button"
              disabled={disabled}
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
        {files.length < MAX_PROJECT_IMAGES && (
          <button
            type="button"
            disabled={disabled}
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
            <ImagePlus size={36} className="text-primary" />

            <span className="text-sm font-semibold">사진 추가</span>
          </button>
        )}
      </div>

      {/* 사진 등록 안내 */}
      <div className="rounded-xl bg-muted p-4 text-sm text-muted-foreground space-y-1">
        <p>• 사진은 최대 10장까지 등록 가능합니다.</p>
        <p>• 사진 한 장당 최대 용량은 10MB입니다.</p>
        <p>• JPG, PNG, WEBP 형식을 지원합니다.</p>
        <p>• 대표 사진은 시공 사례 목록에 표시됩니다.</p>
        <p>• 고객의 개인정보가 포함된 사진은 피해주세요.</p>
      </div>
    </section>
  );
}
