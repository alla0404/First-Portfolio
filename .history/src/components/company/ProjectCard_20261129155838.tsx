import { useRef, useState } from "react";

import {
  Images,
  MapPin,
  CalendarDays,
  Eye,
  EyeOff,
  ImageOff,
  LoaderCircle,
  Pencil,
  Trash2,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";

import { toast } from "sonner";

import {
  updateProjectVisibility,
  deleteCompanyProject,
  cleanupRetiredProjectImages,
  type ManagedProject,
} from "@/lib/company-project";

import { ProjectGallery } from "./ProjectGallery";

import { useNavigate } from "react-router";

// ★ 삭제 기능 테스트 완료 후 true로 변경
const ENABLE_PROJECT_DELETE = false;

interface Props {
  project: ManagedProject;
  isActive: boolean;
  onVisibilityChange: (projectId: string, value: boolean) => void;
  onDelete: (projectId: string) => void;
  onRefresh: () => void;
}

type Action = "visibility" | "delete" | "cleanup" | null;

export function ProjectCard({
  project,
  isActive,
  onVisibilityChange,
  onDelete,
  onRefresh,
}: Props) {
  const navigate = useNavigate();

  const [galleryOpen, setGalleryOpen] = useState(false);

  const [action, setAction] = useState<Action>(null);

  const actionRef = useRef(false);

  const loading = action !== null;

  const isPending = project.deletion_pending;

  // ==========================================
  // 1. 대표 사진 확인
  // ==========================================

  const coverImage =
    project.company_project_images.find((image) => image.is_cover) ??
    project.company_project_images[0];

  const coverUrl = coverImage
    ? project.imageUrls[coverImage.storage_path]
    : undefined;

  // ==========================================
  // 2. 오류 메시지 변환
  // ==========================================

  const getErrorMessage = (error: unknown, fallback: string) => {
    if (error instanceof Error) {
      return error.message;
    }

    if (typeof error === "object" && error !== null && "message" in error) {
      return String(error.message);
    }

    return fallback;
  };

  // ==========================================
  // 3. 시공 사례 수정
  // ==========================================

  const handleEdit = () => {
    if (loading || isPending || !isActive) return;

    navigate(
      `/paper-hanger/company/${project.company_id}/projects/${project.id}/edit`,
    );
  };

  // ==========================================
  // 4. 공개·비공개 변경
  // ==========================================

  const handleVisibility = async () => {
    if (actionRef.current || isPending || !isActive) {
      return;
    }

    const nextValue = !project.is_public;

    const confirmed = window.confirm(
      nextValue
        ? "이 시공 사례를 공개하시겠습니까?"
        : "이 시공 사례를 비공개로 변경하시겠습니까?",
    );

    if (!confirmed) return;

    actionRef.current = true;

    setAction("visibility");

    try {
      await updateProjectVisibility(project.id, project.company_id, nextValue);

      onVisibilityChange(project.id, nextValue);

      toast.success(
        nextValue
          ? "공개 상태로 변경되었습니다."
          : "비공개 상태로 변경되었습니다.",
      );
    } catch (error) {
      console.error(error);

      toast.error(getErrorMessage(error, "공개 설정 변경에 실패했습니다."));

      onRefresh();
    } finally {
      actionRef.current = false;
      setAction(null);
    }
  };

  // ==========================================
  // 5. 개별 사진 정리 재시도
  // ==========================================

  const handleCleanup = async () => {
    if (!ENABLE_PROJECT_DELETE || actionRef.current || isPending) {
      return;
    }

    actionRef.current = true;

    setAction("cleanup");

    try {
      const result = await cleanupRetiredProjectImages(project.id);

      if (result.removedCount === 0) {
        toast.info("정리할 사진이 없습니다.");
      } else {
        toast.success(`${result.removedCount}장의 사진을 정리했습니다.`);
      }
    } catch (error) {
      console.error(error);

      toast.error(getErrorMessage(error, "사진 정리에 실패했습니다."));
    } finally {
      actionRef.current = false;
      setAction(null);
    }
  };

  // ==========================================
  // 6. 시공 사례 전체 삭제
  // ==========================================

  const handleDelete = async () => {
    if (!ENABLE_PROJECT_DELETE || actionRef.current) {
      return;
    }

    const confirmed = window.confirm(
      isPending
        ? "중단된 삭제 작업을 다시 진행하시겠습니까?"
        : `"${project.title}" 시공 사례와 모든 사진을 삭제하시겠습니까?\n\n삭제된 자료는 복구할 수 없습니다.`,
    );

    if (!confirmed) return;

    actionRef.current = true;

    setAction("delete");

    setGalleryOpen(false);

    try {
      await deleteCompanyProject(project.id);

      onDelete(project.id);

      toast.success("시공 사례와 사진이 삭제되었습니다.");
    } catch (error) {
      console.error(error);

      toast.error(
        getErrorMessage(error, "삭제에 실패했습니다. 다시 시도해 주세요."),
      );

      // 서버의 실제 삭제 대기 상태 다시 조회
      onRefresh();
    } finally {
      actionRef.current = false;
      setAction(null);
    }
  };

  // ==========================================
  // 7. 화면 출력
  // ==========================================

  return (
    <article className="overflow-hidden rounded-2xl border bg-card">
      {/* 대표 사진 */}

      <button
        type="button"
        disabled={loading || isPending}
        onClick={() => setGalleryOpen(true)}
        className="relative block aspect-video w-full overflow-hidden bg-muted disabled:cursor-not-allowed"
      >
        {coverUrl && !isPending ? (
          <img
            src={coverUrl}
            alt={project.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            {isPending ? (
              <Trash2 size={40} className="text-orange-500" />
            ) : (
              <ImageOff size={40} className="text-muted-foreground" />
            )}
          </div>
        )}

        {!isPending && (
          <span className="absolute bottom-3 right-3 flex items-center gap-2 rounded-lg bg-black/60 px-3 py-2 text-xs text-white">
            <Images size={16} />
            {project.company_project_images.length}장
          </span>
        )}
      </button>

      {/* 시공 사례 정보 */}

      <div className="space-y-4 p-5">
        <div className="flex items-center justify-between">
          {/* 공개 및 삭제 상태 */}

          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              isPending
                ? "bg-orange-500/15 text-orange-500"
                : project.is_public
                  ? "bg-green-500/15 text-green-600"
                  : "bg-muted text-muted-foreground"
            }`}
          >
            {isPending ? "삭제 대기" : project.is_public ? "공개" : "비공개"}
          </span>

          <span className="text-xs text-muted-foreground">
            {project.category}
          </span>
        </div>

        <h2 className="text-xl font-bold">{project.title}</h2>

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <MapPin size={16} />
          {project.location}
        </div>

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <CalendarDays size={16} />

          {new Date(project.created_at).toLocaleDateString("ko-KR", {
            timeZone: "Asia/Seoul",
          })}
        </div>

        <p className="line-clamp-3 whitespace-pre-wrap text-sm leading-6">
          {project.description}
        </p>

        {/* 삭제 대기 안내 */}

        {isPending && (
          <div className="flex items-start gap-2 rounded-xl border border-orange-500/30 bg-orange-500/10 p-3 text-sm text-orange-500">
            <AlertTriangle size={20} className="shrink-0" />

            <p>
              삭제 작업이 완료되지 않았습니다. 삭제 재시도를 통해 남은 자료를
              정리해 주세요.
            </p>
          </div>
        )}

        {/* 관리 버튼 */}

        <div className="flex flex-wrap gap-2 border-t pt-4">
          {!isPending && (
            <>
              <button
                type="button"
                disabled={loading}
                onClick={() => setGalleryOpen(true)}
                className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-muted disabled:opacity-50"
              >
                <Images size={16} />
                사진 보기
              </button>

              <button
                type="button"
                disabled={loading || !isActive}
                onClick={handleEdit}
                className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-muted disabled:opacity-50"
              >
                <Pencil size={16} />
                수정하기
              </button>

              <button
                type="button"
                disabled={loading || !isActive}
                onClick={handleVisibility}
                className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-muted disabled:opacity-50"
              >
                {action === "visibility" ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : project.is_public ? (
                  <EyeOff size={16} />
                ) : (
                  <Eye size={16} />
                )}

                {project.is_public ? "비공개 전환" : "공개 전환"}
              </button>

              {/* 사진 정리 재시도 */}

              <button
                type="button"
                disabled={loading || !ENABLE_PROJECT_DELETE}
                onClick={handleCleanup}
                className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-muted disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={action === "cleanup" ? "animate-spin" : ""}
                />
                사진 정리
              </button>
            </>
          )}

          {/* 전체 삭제 버튼 */}

          <button
            type="button"
            disabled={loading || !ENABLE_PROJECT_DELETE}
            onClick={handleDelete}
            className="flex items-center gap-2 rounded-lg border border-red-500/30 px-3 py-2 text-sm text-red-500 hover:bg-red-500/10 disabled:opacity-50"
          >
            {action === "delete" ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Trash2 size={16} />
            )}

            {action === "delete"
              ? "삭제 중..."
              : isPending
                ? "삭제 재시도"
                : "삭제하기"}
          </button>
        </div>
      </div>

      {/* 사진 갤러리 */}

      {galleryOpen && !isPending && (
        <ProjectGallery
          project={project}
          open={galleryOpen}
          onClose={() => setGalleryOpen(false)}
        />
      )}
    </article>
  );
}
