import { useState } from "react";

import { ChevronLeft, ChevronRight, ImageOff, Star } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui";

import type { ManagedProject } from "@/lib/company-project";

interface Props {
  project: ManagedProject;
  open: boolean;
  onClose: () => void;
}

export function ProjectGallery({ project, open, onClose }: Props) {
  const images = project.company_project_images;

  const [index, setIndex] = useState(0);

  const currentImage = images[index];

  const imageUrl = currentImage
    ? project.imageUrls[currentImage.storage_path]
    : undefined;

  const handlePrev = () => {
    setIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNext = () => {
    setIndex((prev) => Math.min(images.length - 1, prev + 1));
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value) onClose();
      }}
    >
      <DialogContent className="w-[95vw] sm:max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{project.title}</DialogTitle>

          <DialogDescription>
            시공 사진 갤러리 · 총 {images.length}장
          </DialogDescription>
        </DialogHeader>

        {/* 큰 사진 */}
        <div className="relative flex min-h-64 items-center justify-center overflow-hidden rounded-xl bg-black">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={`시공 사진 ${index + 1}`}
              className="max-h-[55vh] w-full object-contain"
            />
          ) : (
            <div className="flex flex-col items-center gap-3 py-20 text-white">
              <ImageOff size={40} />
              <p>사진을 불러올 수 없습니다.</p>
            </div>
          )}

          {/* 이전 사진 */}
          <button
            type="button"
            onClick={handlePrev}
            disabled={index === 0}
            aria-label="이전 사진"
            className="absolute left-3 rounded-full bg-black/60 p-3 text-white disabled:opacity-30"
          >
            <ChevronLeft />
          </button>

          {/* 다음 사진 */}
          <button
            type="button"
            onClick={handleNext}
            disabled={index >= images.length - 1}
            aria-label="다음 사진"
            className="absolute right-3 rounded-full bg-black/60 p-3 text-white disabled:opacity-30"
          >
            <ChevronRight />
          </button>

          {/* 대표 사진 표시 */}
          {currentImage?.is_cover && (
            <span className="absolute left-3 top-3 flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-xs text-primary-foreground">
              <Star size={14} />
              대표 사진
            </span>
          )}
        </div>

        {/* 현재 사진 번호 */}
        <p className="text-center text-sm text-muted-foreground">
          {images.length > 0 ? index + 1 : 0}
          {" / "}
          {images.length}
        </p>

        {/* 작은 사진 목록 */}
        <div className="flex gap-3 overflow-x-auto pb-2">
          {images.map((image, i) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`사진 ${i + 1} 보기`}
              className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${
                index === i ? "border-primary" : "border-transparent"
              }`}
            >
              {project.imageUrls[image.storage_path] ? (
                <img
                  src={project.imageUrls[image.storage_path]}
                  alt={`시공 사진 ${i + 1}`}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              ) : (
                <ImageOff className="m-auto" />
              )}
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
