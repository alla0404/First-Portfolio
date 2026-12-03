import { useEffect, useRef, useState } from "react";
import { useAuthStore } from "@/stores";
import { AppEditor, AppFileUpload } from "@/components/common";
import {
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui";
import { Topic_CATEGORY } from "@/constants/category.constant";
import {
  ArrowLeft,
  Asterisk,
  BookOpenCheck,
  ImageOff,
  Save,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { useNavigate, useParams } from "react-router";
import type { Block } from "@blocknote/core";
import { TOPIC_STATUS } from "@/types/topic.type";

// ★ 게시글 이미지 업로드 공통 함수
import { uploadTopicThumbnail } from "@/lib/topic-image";

// ★ 이미지 용량 표시 함수
import { formatFileSize } from "@/lib/image-compress";

// ★ 저장 및 발행 상태 타입
type SaveStatus = typeof TOPIC_STATUS.TEMP | typeof TOPIC_STATUS.PUBLISH;

export default function CreateTopic() {
  const user = useAuthStore((state) => state.user);
  const { id } = useParams();
  const navigate = useNavigate();

  const [title, setTitle] = useState<string>("");
  const [content, setContent] = useState<Block[]>([]);
  const [category, setCategory] = useState<string>("");
  const [thumbnail, setThumbnail] = useState<File | string | null>(null);

  // ★ 게시글 조회 상태
  const [isLoading, setIsLoading] = useState(!!id);
  const [loadFailed, setLoadFailed] = useState(false);

  // ★ 저장 및 발행 처리 상태
  const [savingStatus, setSavingStatus] = useState<SaveStatus | null>(null);

  const isSaving = savingStatus !== null;

  // ★ 연속 클릭으로 인한 중복 실행 방지
  const savingRef = useRef(false);

  // ==========================================
  // 1. 뒤로 가기
  // ==========================================

  const handleGoBack = () => {
    if (savingRef.current) return;

    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/insight");
    }
  };

  // ==========================================
  // 2. 기존 게시글 조회 ★ 개선
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const fetchTopic = async () => {
      if (!id) {
        setIsLoading(false);
        setLoadFailed(false);
        return;
      }

      if (!user?.id) {
        setIsLoading(false);
        setLoadFailed(true);
        return;
      }

      setIsLoading(true);
      setLoadFailed(false);

      try {
        const { data: topic, error } = await supabase
          .from("topic")
          .select("*")
          .eq("id", id)
          .eq("author", user.id)
          .maybeSingle();

        if (cancelled) return;

        if (error) throw error;

        if (!topic) {
          throw new Error("게시글이 없거나 수정 권한이 없습니다.");
        }

        const parsedContent = JSON.parse(topic.content || "[]");

        if (!Array.isArray(parsedContent)) {
          throw new Error("게시글 본문 형식이 올바르지 않습니다.");
        }

        setTitle(topic.title ?? "");
        setContent(parsedContent);
        setCategory(topic.category ?? "");
        setThumbnail(topic.thumbnail ?? null);
      } catch (error) {
        if (cancelled) return;

        console.error("게시글 조회 오류:", error);

        setLoadFailed(true);

        toast.error(
          error instanceof Error
            ? error.message
            : "게시글을 불러오지 못했습니다.",
        );
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void fetchTopic();

    return () => {
      cancelled = true;
    };
  }, [id, user?.id]);

  // ==========================================
  // 3. 저장 및 발행 공통 함수 ★ 핵심 변경
  // ==========================================

  const saveTopic = async (status: SaveStatus) => {
    // ★ 중복 실행 방지
    if (savingRef.current || isLoading || loadFailed) {
      return;
    }

    if (!user?.id) {
      toast.warning("로그인이 필요합니다.");
      return;
    }

    const isPublish = status === TOPIC_STATUS.PUBLISH;

    // ★ 발행 시 필수 입력 항목 검사
    // 임시 저장은 작성 중인 상태 그대로 허용
    if (isPublish) {
      if (!title.trim()) {
        toast.warning("제목을 입력해 주세요.");
        return;
      }

      if (!category) {
        toast.warning("카테고리를 선택해 주세요.");
        return;
      }

      if (!thumbnail) {
        toast.warning("썸네일을 등록해 주세요.");
        return;
      }
    }

    savingRef.current = true;
    setSavingStatus(status);

    try {
      let thumbnailUrl: string | null = null;

      // ======================================
      // 4. 썸네일 자동 압축 및 업로드 ★
      // ======================================

      if (thumbnail instanceof File) {
        const result = await uploadTopicThumbnail(thumbnail);

        thumbnailUrl = result.reference;

        // ★ 업로드 완료 후 File을 URL로 변경
        // 다음 저장 시 동일한 사진의 중복 업로드 방지
        setThumbnail(result.reference);

        console.log("썸네일 이미지 처리 완료:", {
          originalSize: formatFileSize(result.originalSize),
          compressedSize: formatFileSize(result.compressedSize),
          storagePath: result.storagePath,
        });

        toast.success(
          `이미지 처리 완료: ${formatFileSize(
            result.originalSize,
          )} → ${formatFileSize(result.compressedSize)}`,
        );
      } else if (typeof thumbnail === "string") {
        // ★ 기존에 업로드된 이미지 주소 재사용
        thumbnailUrl = thumbnail;
      }

      // ======================================
      // 5. 게시글 데이터 구성
      // ======================================

      const { data: savedId, error } = await supabase.rpc("save_topic", {
        p_topic_id: id ?? null,
        p_title: title.trim(),
        p_content: content,
        p_category: category,
        p_thumbnail: thumbnailUrl,
        p_status: status,
      });
      if (error || savedId == null) throw new Error(error?.message ?? "게시글 저장 실패");

      // ======================================
      // 8. 저장 또는 발행 완료 처리
      // ======================================

      if (isPublish) {
        toast.success("토픽을 발행하였습니다.");

        navigate("/insight", {
          replace: true,
        });
      } else {
        toast.success("작성 중인 토픽을 저장하였습니다.");

        if (!id) {
          navigate(`/topics/${savedId}/create`, {
            replace: true,
          });
        }
      }
    } catch (error) {
      console.error("게시글 처리 오류:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : isPublish
            ? "토픽 발행에 실패하였습니다."
            : "토픽 저장에 실패하였습니다.",
      );
    } finally {
      // ★ 성공 또는 실패와 관계없이 버튼 복구
      savingRef.current = false;
      setSavingStatus(null);
    }
  };

  // ==========================================
  // 9. 임시 저장 및 발행
  // ==========================================

  const handleSave = () => {
    void saveTopic(TOPIC_STATUS.TEMP);
  };

  const handlePublish = () => {
    void saveTopic(TOPIC_STATUS.PUBLISH);
  };

  // ==========================================
  // 10. 게시글 로딩 화면 ★ 추가
  // ==========================================

  if (isLoading) {
    return (
      <main className="w-full min-h-96 flex items-center justify-center gap-2">
        <Loader2 className="animate-spin" />
        <span>게시글을 불러오는 중입니다.</span>
      </main>
    );
  }

  // ==========================================
  // 11. 게시글 조회 실패 화면 ★ 추가
  // ==========================================

  if (loadFailed) {
    return (
      <main className="w-full min-h-96 flex flex-col items-center justify-center gap-4">
        <p className="text-muted-foreground">
          게시글을 불러올 수 없거나 수정 권한이 없습니다.
        </p>

        <Button variant="outline" onClick={() => navigate("/insight")}>
          <ArrowLeft />
          목록으로 돌아가기
        </Button>
      </main>
    );
  }

  // ==========================================
  // 12. 게시글 작성 화면
  // ==========================================

  return (
    <main className="w-full h-full min-h-256 flex gap-6 p-6">
      {/* 하단 저장 및 발행 버튼 */}
      <div className="fixed right-1/2 bottom-10 translate-1/2 z-20 flex items-center">
        <Button
          variant="outline"
          size="icon"
          type="button"
          onClick={handleGoBack}
          disabled={isSaving}
        >
          <ArrowLeft />
        </Button>

        <Button
          type="button"
          variant="outline"
          className="w-22 bg-yellow-800/50!"
          onClick={handleSave}
          disabled={isSaving}
        >
          {savingStatus === TOPIC_STATUS.TEMP ? (
            <Loader2 className="animate-spin" />
          ) : (
            <Save />
          )}

          {savingStatus === TOPIC_STATUS.TEMP ? "저장 중" : "저장"}
        </Button>

        <Button
          type="button"
          variant="outline"
          className="w-22 bg-emerald-800/50!"
          onClick={handlePublish}
          disabled={isSaving}
        >
          {savingStatus === TOPIC_STATUS.PUBLISH ? (
            <Loader2 className="animate-spin" />
          ) : (
            <BookOpenCheck />
          )}

          {savingStatus === TOPIC_STATUS.PUBLISH ? "발행 중" : "발행"}
        </Button>
      </div>

      {/* 토픽 작성하기 */}
      <section className="w-3/4 h-full flex flex-col gap-6">
        <div className="flex flex-col pb-6 border-b">
          <span className="text-[#F96859] font-semibold">step 01</span>

          <span className="text-base font-semibold">토픽 작성하기</span>
        </div>

        {/* 제목 */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-1">
            <Asterisk size={14} className="text-[#F96859]" />

            <Label className="text-muted-foreground">제목</Label>

            <Input
              placeholder="토픽 제목을 입력하세요"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              disabled={isSaving}
              className="h-16 text-lg! placeholder:font-semibold border-0"
            />
          </div>
        </div>

        {/* 본문 */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-1">
            <Asterisk size={14} className="text-[#F96859]" />

            <Label className="text-muted-foreground">본문</Label>
          </div>

          <AppEditor
            props={content}
            setContent={setContent}
            readonly={isSaving}
          />
        </div>
      </section>

      {/* 카테고리 및 썸네일 등록 */}
      <section className="w-1/4 h-full flex flex-col gap-6">
        <div className="flex flex-col pb-6 border-b">
          <span className="text-[#F96859] font-semibold">step 02</span>

          <span className="text-base font-semibold">
            카테고리 및 썸네일 등록
          </span>
        </div>

        {/* 카테고리 */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-1">
            <Asterisk size={14} className="text-[#F96859]" />

            <Label className="text-muted-foreground">카테고리</Label>
          </div>

          <Select
            value={category}
            disabled={isSaving}
            onValueChange={(value) => setCategory(value ?? "")}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="토픽(주제) 선택" />
            </SelectTrigger>

            <SelectContent>
              <SelectGroup>
                <SelectLabel>카테고리(주제)</SelectLabel>

                {Topic_CATEGORY.map((item) => (
                  <SelectItem key={item.id} value={item.category}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        {/* 썸네일 */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-1">
            <Asterisk size={14} className="text-[#F96859]" />

            <Label className="text-muted-foreground">썸네일</Label>
          </div>

          {/* ★ 저장 중 이미지 변경 방지 */}
          <fieldset disabled={isSaving}>
            <AppFileUpload
              file={thumbnail}
              onChange={(file) => {
                if (!savingRef.current) {
                  setThumbnail(file);
                }
              }}
            />
          </fieldset>

          {/* ★ 선택한 이미지 원본 용량 표시 */}
          {thumbnail instanceof File && (
            <p className="text-xs text-muted-foreground">
              원본 용량: {formatFileSize(thumbnail.size)}
            </p>
          )}

          {/* ★ 이미지 업로드 안내 */}
          <p className="text-xs text-muted-foreground">
            JPG, PNG, WebP / 최대 10MB
            <br />
            저장 시 자동 압축 및 WebP 변환됩니다.
          </p>

          <Button
            type="button"
            variant="outline"
            className="border-0"
            disabled={isSaving}
            onClick={() => setThumbnail(null)}
          >
            <ImageOff />
            썸네일 제거
          </Button>
        </div>
      </section>
    </main>
  );
}
