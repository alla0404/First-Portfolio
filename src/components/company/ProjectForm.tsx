import { ProjectContentEditor, projectPlainText } from "./ProjectContentEditor";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { Save, LoaderCircle, Eye, EyeOff } from "lucide-react";

import { toast } from "sonner";

import type { CompanyType } from "@/types/company.type";

import {
  PROJECT_CATEGORIES,
  type CompanyProjectFormData,
  type EditableProjectImage,
} from "@/types/company-project.type";

import { ProjectImageUpload } from "./ProjectImageUpload";
import { ProjectImageManager } from "./ProjectImageManager";

// ==========================================
// 1. 공통 Props
// ==========================================

interface BaseProps {
  companyId: string;
  companyType: CompanyType;
  loading?: boolean;
  progress?: number;
}

// ==========================================
// 2. 신규 등록용 Props
// ==========================================

interface CreateProps extends BaseProps {
  mode?: "create";

  onSubmit: (
    formData: CompanyProjectFormData,
    files: File[],
    coverIndex: number,
  ) => Promise<void>;
}

// ==========================================
// 3. 수정용 Props
// ==========================================

interface EditProps extends BaseProps {
  mode: "edit";

  initialData: CompanyProjectFormData;

  initialImages: EditableProjectImage[];

  initialCoverId: string;

  onSubmit: (
    formData: CompanyProjectFormData,
    images: EditableProjectImage[],
    coverId: string,
  ) => Promise<void>;
}

type Props = CreateProps | EditProps;

// ==========================================
// 4. 등록·수정 공용 컴포넌트
// ==========================================

export function ProjectForm(props: Props) {
  const { companyType, loading = false, progress = 0 } = props;

  const isEdit = props.mode === "edit";

  // 기본 정보
  const [formData, setFormData] = useState<CompanyProjectFormData>(
    props.mode === "edit"
      ? props.initialData
      : {
          title: "",
          location: "",
          category: "",
          description: "",
          is_public: false,
        },
  );

  // 신규 등록용 사진 상태
  const [files, setFiles] = useState<File[]>([]);

  const [coverIndex, setCoverIndex] = useState(0);

  // 수정용 사진 상태
  const [images, setImages] = useState<EditableProjectImage[]>(
    props.mode === "edit" ? props.initialImages : [],
  );

  const [coverId, setCoverId] = useState(
    props.mode === "edit" ? props.initialCoverId : "",
  );

  const [processing, setProcessing] = useState(false);

  const [bodyUploading, setBodyUploading] = useState(false);
  const disabled = loading || processing || bodyUploading;

  // 임시 이미지 주소 관리
  const imagesRef = useRef(images);

  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      for (const image of imagesRef.current) {
        if (image.kind === "new") {
          URL.revokeObjectURL(image.previewUrl);
        }
      }
    };
  }, []);

  const handleImagesChange = (nextImages: EditableProjectImage[]) => {
    // 화면을 벗어난 뒤 압축이 완료된 경우
    if (!mountedRef.current) {
      for (const image of nextImages) {
        if (image.kind === "new") {
          URL.revokeObjectURL(image.previewUrl);
        }
      }

      return;
    }

    imagesRef.current = nextImages;
    setImages(nextImages);
  };

  // ==========================================
  // 5. 공통 입력값 변경
  // ==========================================

  const handleChange = <K extends keyof CompanyProjectFormData>(
    key: K,
    value: CompanyProjectFormData[K],
  ) => {
    setFormData((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  // ==========================================
  // 6. 등록 및 수정 저장
  // ==========================================

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (disabled) return;

    if (!formData.title.trim()) {
      toast.warning("시공 제목을 입력해 주세요.");
      return;
    }

    if (!formData.location.trim()) {
      toast.warning("시공 지역을 입력해 주세요.");
      return;
    }

    if (!formData.category) {
      toast.warning("시공 분야를 선택해 주세요.");
      return;
    }

    if (!formData.description.trim() || formData.description.length > 5000) {
      toast.warning("시공 내용을 1~5000자로 입력해 주세요.");
      return;
    }

    // 등록·수정 공통 사진 수 검사
    const imageCount = isEdit ? images.length : files.length;

    if (imageCount === 0) {
      toast.warning("사진을 한 장 이상 등록해 주세요.");
      return;
    }

    // ★ 수정 모드
    if (props.mode === "edit") {
      if (!images.some((image) => image.id === coverId)) {
        toast.warning("대표 사진을 선택해 주세요.");
        return;
      }

      await props.onSubmit(formData, images, coverId);

      return;
    }

    // ★ 신규 등록 모드
    if (
      !Number.isInteger(coverIndex) ||
      coverIndex < 0 ||
      coverIndex >= files.length
    ) {
      toast.warning("대표 사진을 선택해 주세요.");
      return;
    }

    await props.onSubmit(formData, files, coverIndex);
  };

  const inputClass =
    "w-full rounded-xl border bg-background px-4 py-3 outline-none focus:ring-2 focus:ring-primary/30";

  // ==========================================
  // 7. 화면 출력
  // ==========================================

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* 시공 기본 정보 */}

      <section className="rounded-2xl border bg-card p-6 space-y-6">
        <h2 className="text-xl font-bold">시공 기본 정보</h2>

        {/* 시공 제목 */}

        <div className="space-y-2">
          <label htmlFor="project-title" className="font-semibold">
            시공 제목 *
          </label>

          <input
            id="project-title"
            type="text"
            value={formData.title}
            onChange={(e) => handleChange("title", e.target.value)}
            placeholder="예: 남양주 아파트 전체 실크 도배"
            maxLength={100}
            disabled={disabled}
            required
            className={inputClass}
          />

          <p className="text-right text-xs text-muted-foreground">
            {formData.title.length} / 100
          </p>
        </div>

        {/* 시공 지역 */}

        <div className="space-y-2">
          <label htmlFor="project-location" className="font-semibold">
            시공 지역 *
          </label>

          <input
            id="project-location"
            type="text"
            value={formData.location}
            onChange={(e) => handleChange("location", e.target.value)}
            placeholder="예: 경기도 남양주시"
            maxLength={100}
            disabled={disabled}
            required
            className={inputClass}
          />
        </div>

        {/* 시공 분야 */}

        <div className="space-y-2">
          <label htmlFor="project-category" className="font-semibold">
            시공 분야 *
          </label>

          <select
            id="project-category"
            value={formData.category}
            onChange={(e) => handleChange("category", e.target.value)}
            disabled={disabled}
            required
            className={inputClass}
          >
            <option value="">시공 분야를 선택해 주세요.</option>

            {PROJECT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        {/* 시공 내용 */}

        <div className="space-y-2">
          <label htmlFor="project-description" className="font-semibold">
            시공 내용 *
          </label>

          <div className="rounded-md border py-3">
            <ProjectContentEditor companyId={props.companyId} onUploading={setBodyUploading} content={formData.content} description={formData.description} readonly={loading || processing} onChange={(content) => setFormData(prev => ({...prev, content, description: projectPlainText(content)}))} />
          </div>

          <p className="text-right text-xs text-muted-foreground">
            {formData.description.length} / 5000
          </p>
        </div>
      </section>

      {/* ★ 등록·수정에 따른 사진 컴포넌트 변경 */}

      <section className="rounded-2xl border bg-card p-6">
        {isEdit ? (
          <ProjectImageManager
            images={images}
            coverId={coverId}
            onChange={handleImagesChange}
            onCoverChange={setCoverId}
            disabled={loading}
            onProcessingChange={setProcessing}
          />
        ) : (
          <ProjectImageUpload
            companyType={companyType}
            files={files}
            onChange={setFiles}
            coverIndex={coverIndex}
            onCoverChange={setCoverIndex}
            disabled={loading}
            onProcessingChange={setProcessing}
          />
        )}
      </section>

      {/* 공개 설정 */}

      <section className="rounded-2xl border bg-card p-6 space-y-4">
        <h2 className="text-xl font-bold">공개 설정</h2>

        <button
          type="button"
          role="switch"
          aria-checked={formData.is_public}
          disabled={disabled}
          onClick={() => handleChange("is_public", !formData.is_public)}
          className="flex w-full items-center justify-between rounded-xl border p-4 text-left"
        >
          <div className="flex items-center gap-3">
            {formData.is_public ? (
              <Eye className="text-primary" />
            ) : (
              <EyeOff className="text-muted-foreground" />
            )}

            <div>
              <p className="font-semibold">
                {formData.is_public ? "공개" : "비공개"}
              </p>

              <p className="text-sm text-muted-foreground">
                {formData.is_public
                  ? "이용 자격이 유지되는 동안 고객에게 공개됩니다."
                  : "업체 소유자만 볼 수 있습니다."}
              </p>
            </div>
          </div>

          <span
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
              formData.is_public ? "bg-primary" : "bg-muted-foreground/40"
            }`}
          >
            <span
              className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-transform ${
                formData.is_public ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </span>
        </button>
      </section>

      {/* 저장 진행률 */}

      {loading && (
        <section className="rounded-xl border bg-card p-5 space-y-3">
          <div className="flex justify-between text-sm">
            <span>
              {isEdit
                ? "수정 내용을 저장하고 있습니다..."
                : "시공 사례 저장 중..."}
            </span>

            <span>{progress}%</span>
          </div>

          <div className="h-3 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{
                width: `${progress}%`,
              }}
            />
          </div>

          <p className="text-sm text-muted-foreground">
            저장이 완료될 때까지 페이지를 닫지 마세요.
          </p>
        </section>
      )}

      {/* ★ 등록·수정 저장 버튼 */}

      <button
        type="submit"
        disabled={disabled}
        className="
          flex w-full items-center justify-center gap-3
          rounded-xl bg-primary px-6 py-4
          font-bold text-primary-foreground
          cursor-pointer disabled:opacity-50
          disabled:cursor-not-allowed
        "
      >
        {loading || processing ? (
          <LoaderCircle className="animate-spin" />
        ) : (
          <Save size={20} />
        )}

        {loading
          ? "저장 중..."
          : processing
            ? "사진 압축 중..."
            : isEdit
              ? "수정 내용 저장하기"
              : "시공 사례 등록하기"}
      </button>
    </form>
  );
}
