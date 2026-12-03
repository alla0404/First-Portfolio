import { supabase } from "@/lib/supabase";
import { compressTopicContentImage } from "@/lib/image-compress";

const bucket = "project-content-images";
const prefix = "project-content:";

// 본문 이미지 업로드
export async function uploadProjectContentImage(companyId: string, file: File) {
  const compressed = await compressTopicContentImage(file);

  const path = `${companyId}/${crypto.randomUUID()}.webp`;

  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, compressed, {
      contentType: "image/webp",
      cacheControl: "60",
      upsert: false,
    });

  if (error) {
    console.error("본문 이미지 업로드 실패:", error);
    throw error;
  }

  return prefix + path;
}

// 본문 이미지 주소 변환
export async function resolveProjectContentImage(
  reference: string,
): Promise<string> {
  // 아직 사진이 선택되지 않은 이미지 블록
  if (!reference) {
    return "";
  }

  // 허용되지 않은 이미지 주소 차단
  if (!reference.startsWith(prefix)) {
    console.warn("허용되지 않은 본문 이미지 주소");
    return "";
  }

  const path = reference.slice(prefix.length);

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, 600);

  if (error || !data) {
    console.error("본문 이미지 조회 실패:", error);
    return "";
  }

  return data.signedUrl;
}
