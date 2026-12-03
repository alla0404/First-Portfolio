import { resolveTopicImageUrl } from "@/lib/topic-image";
import { useEffect, useRef, useState } from "react";
import { Button, Input } from "../ui";
import { Image } from "lucide-react";
import { toast } from "sonner";

// ★ 공통 이미지 검사 기능 가져오기
import {
  validateImageFile,
  TOPIC_THUMBNAIL_OPTIONS,
} from "@/lib/image-compress";

interface Props {
  file: File | string | null;
  onChange: (file: File | string | null) => void;
}

export function AppFileUpload({ file, onChange }: Props) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // ★ 미리보기 이미지 주소 관리
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // ==========================================
  // 1. 이미지 미리보기 및 메모리 관리 ★ 추가
  // ==========================================

  useEffect(() => {
    // 기존에 저장된 이미지 주소
    if (typeof file === "string") {
      let active = true;
      setPreviewUrl(null);
      resolveTopicImageUrl(file).then(url => { if (active) setPreviewUrl(url); }).catch(() => { if (active) toast.error("이미지를 불러오지 못했습니다."); });
      return () => { active = false; };
    }

    // 새로 선택한 이미지 파일
    if (file instanceof File) {
      const objectUrl = URL.createObjectURL(file);

      setPreviewUrl(objectUrl);

      // ★ 이미지 변경 또는 컴포넌트 종료 시 메모리 해제
      return () => {
        URL.revokeObjectURL(objectUrl);
      };
    }

    // 이미지가 없는 경우
    setPreviewUrl(null);
  }, [file]);

  // ==========================================
  // 2. 파일 변경 및 유효성 검사 ★ 개선
  // ==========================================

  const handleChangeFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];

    // 동일한 파일을 다시 선택할 수 있도록 초기화
    event.target.value = "";

    // 파일 선택을 취소한 경우 기존 이미지 유지
    if (!selectedFile) return;

    try {
      // ★ 이미지 형식 및 최대 용량 검사
      validateImageFile(selectedFile, TOPIC_THUMBNAIL_OPTIONS);

      // 검사에 통과한 파일만 상위 컴포넌트에 전달
      onChange(selectedFile);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "이미지 파일을 확인해 주세요.",
      );
    }
  };

  // ==========================================
  // 3. 이미지 미리보기 ★ 개선
  // ==========================================

  const handleRenderPreView = () => {
    if (previewUrl) {
      return (
        <img
          src={previewUrl}
          alt="썸네일 미리보기"
          className="w-full aspect-video rounded-lg object-cover border"
        />
      );
    }

    // 썸네일이 없는 경우 기본 이미지 아이콘 표시
    return (
      <div className="w-full flex items-center justify-center aspect-video bg-card rounded-lg">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label="썸네일 이미지 선택"
          onClick={() => fileInputRef.current?.click()}
        >
          <Image />
        </Button>
      </div>
    );
  };

  // ==========================================
  // 4. 화면 렌더링
  // ==========================================

  return (
    <>
      {handleRenderPreView()}

      <Input
        type="file"
        accept={TOPIC_THUMBNAIL_OPTIONS.allowedTypes.join(",")}
        ref={fileInputRef}
        onChange={handleChangeFile}
        className="hidden"
      />
    </>
  );
}
