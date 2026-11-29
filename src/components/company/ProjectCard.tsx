import { useState } from "react";

import {
  Images,
  MapPin,
  CalendarDays,
  Eye,
  EyeOff,
  ImageOff,
  LoaderCircle,
  Pencil,
} from "lucide-react";

import { toast } from "sonner";

import {
  updateProjectVisibility,
  type ManagedProject,
} from "@/lib/company-project";

import { ProjectGallery } from "./ProjectGallery";
import { useNavigate } from "react-router";

interface Props {
  project: ManagedProject;
  onVisibilityChange: (projectId: string, value: boolean) => void;
}

export function ProjectCard({ project, onVisibilityChange }: Props) {
  const navigate = useNavigate();
  const [galleryOpen, setGalleryOpen] = useState(false);

  const [loading, setLoading] = useState(false);

  // 대표 사진 찾기
  const coverImage =
    project.company_project_images.find((image) => image.is_cover) ??
    project.company_project_images[0];

  const coverUrl = coverImage
    ? project.imageUrls[coverImage.storage_path]
    : undefined;

  // 시공 사례 수정 페이지 이동
  const handleEdit = () => {
    navigate(
      `/paper-hanger/company/${project.company_id}/projects/${project.id}/edit`,
    );
  };

  // 공개·비공개 변경
  const handleVisibility = async () => {
    if (loading) return;

    const nextValue = !project.is_public;

    const confirmed = window.confirm(
      nextValue
        ? "이 시공 사례를 공개하시겠습니까?"
        : "이 시공 사례를 비공개로 변경하시겠습니까?",
    );

    if (!confirmed) return;

    setLoading(true);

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

      toast.error(
        error instanceof Error
          ? error.message
          : "공개 설정 변경에 실패했습니다.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <article className="overflow-hidden rounded-2xl border bg-card">
      {/* 대표 사진 */}
      <button
        type="button"
        onClick={() => setGalleryOpen(true)}
        className="relative block aspect-video w-full overflow-hidden bg-muted"
      >
        {coverUrl ? (
          <img
            src={coverUrl}
            alt={project.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <ImageOff size={40} className="text-muted-foreground" />
          </div>
        )}

        <span className="absolute bottom-3 right-3 flex items-center gap-2 rounded-lg bg-black/60 px-3 py-2 text-xs text-white">
          <Images size={16} />
          {project.company_project_images.length}장
        </span>
      </button>

      {/* 시공 사례 정보 */}
      <div className="space-y-4 p-5">
        <div className="flex items-center justify-between">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              project.is_public
                ? "bg-green-500/15 text-green-600"
                : "bg-muted text-muted-foreground"
            }`}
          >
            {project.is_public ? "공개" : "비공개"}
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

        {/* 관리 버튼 */}
        <div className="flex flex-wrap gap-2 border-t pt-4">
          <button
            type="button"
            onClick={() => setGalleryOpen(true)}
            className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-muted"
          >
            <Images size={16} />
            사진 보기
          </button>

          {/* ★ 추가 시작: 시공 사례 수정 버튼 */}
          <button
            type="button"
            disabled={loading}
            onClick={handleEdit}
            className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-muted disabled:opacity-50"
          >
            <Pencil size={16} />
            수정하기
          </button>
          {/* ★ 추가 끝 */}

          <button
            type="button"
            disabled={loading}
            onClick={handleVisibility}
            className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-muted disabled:opacity-50"
          >
            {loading ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : project.is_public ? (
              <EyeOff size={16} />
            ) : (
              <Eye size={16} />
            )}

            {project.is_public ? "비공개 전환" : "공개 전환"}
          </button>
        </div>
      </div>

      {/* 사진 갤러리 */}
      {galleryOpen && (
        <ProjectGallery
          project={project}
          open={galleryOpen}
          onClose={() => setGalleryOpen(false)}
        />
      )}
    </article>
  );
}
