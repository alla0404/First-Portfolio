import { supabase } from "@/lib/supabase";

import {
  compressTopicThumbnail,
  compressTopicContentImage,
} from "@/lib/image-compress";

// ==========================================
// 1. 게시글 이미지 저장소 설정
// ==========================================

export const TOPIC_IMAGE_BUCKET = "topic-images";

// ==========================================
// 2. 게시글 이미지 용도 타입
// ==========================================

export type TopicImageType = "thumbnail" | "content";

// ==========================================
// 3. 이미지 업로드 결과 타입
// ==========================================

export interface TopicImageUploadResult {
  storagePath: string;
  reference: string;
  originalSize: number;
  compressedSize: number;
}

// ==========================================
// 4. 게시글 공통 이미지 업로드 함수
// ==========================================

export async function uploadTopicImage(
  file: File,
  imageType: TopicImageType,
): Promise<TopicImageUploadResult> {
  // ★ 로그인 사용자 확인
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error("로그인이 필요합니다.");
  }

  // ★ 이미지 용도에 따른 자동 압축
  const compressedFile =
    imageType === "thumbnail"
      ? await compressTopicThumbnail(file)
      : await compressTopicContentImage(file);

  // ★ 사용자별 이미지 저장 경로
  const storagePath = `topics/${user.id}/${imageType}/${crypto.randomUUID()}.webp`;

  // ★ Storage 이미지 업로드
  const { error: uploadError } = await supabase.storage
    .from(TOPIC_IMAGE_BUCKET)
    .upload(storagePath, compressedFile, {
      contentType: "image/webp",
      cacheControl: "60",
      upsert: false,
    });

  if (uploadError) {
    console.error("게시글 이미지 업로드 오류:", uploadError);

    throw new Error("이미지 업로드에 실패했습니다.");
  }

  const { data, error } = await supabase.rpc("register_topic_image", {
    p_storage_path: storagePath, p_image_type: imageType,
  });
  if (error || !data) throw new Error(error?.message ?? "이미지 등록 실패");

  return {
    storagePath,
    reference: `topic-image:${data}`,
    originalSize: file.size,
    compressedSize: compressedFile.size,
  };
}

// ==========================================
// 5. 썸네일 업로드 전용 함수
// ==========================================

export async function uploadTopicThumbnail(file: File) {
  return uploadTopicImage(file, "thumbnail");
}

// ==========================================
// 6. 본문 이미지 업로드 전용 함수
// ==========================================

export async function uploadTopicContentImage(file: File) {
  return uploadTopicImage(file, "content");
}

export async function resolveTopicImageUrl(reference: string): Promise<string> {
  if (!reference.startsWith("topic-image:")) return reference;
  const { data: path, error } = await supabase.rpc("get_topic_image_path", {
    p_image_id: reference.slice(12),
  });
  if (error || !path) throw new Error("이미지 열람 권한이 없습니다.");
  const { data, error: signError } = await supabase.storage
    .from(TOPIC_IMAGE_BUCKET).createSignedUrl(path, 600);
  if (signError || !data) throw new Error("이미지 주소 발급 실패");
  return data.signedUrl;
}
