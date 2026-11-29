import { supabase } from "@/lib/supabase";

import type { CompanyType } from "@/types/company.type";

import {
  PROJECT_IMAGE_BUCKET,
  MAX_PROJECT_IMAGES,
  MAX_PROJECT_IMAGE_SIZE,
  type CompanyProjectFormData,
  type CompanyProjectWithImages,
  type EditableProjectImage,
} from "@/types/company-project.type";

// ==========================================
// 1. 시공 사례 등록에 필요한 타입
// ==========================================

interface CreateProjectParams {
  companyId: string;
  companyType: CompanyType;
  formData: CompanyProjectFormData;
  files: File[];
  coverIndex: number;
  onProgress?: (progress: number) => void;
}

// ==========================================
// 2. 시공 사례 조회 결과 타입
// ==========================================

export interface ManagedProject extends CompanyProjectWithImages {
  imageUrls: Record<string, string>;
}

// ==========================================
// 3. 시공 사례 등록 함수
// ==========================================

export async function createCompanyProject({
  companyId,
  companyType,
  formData,
  files,
  coverIndex,
  onProgress,
}: CreateProjectParams) {
  // 입력값 검사
  if (
    !formData.title.trim() ||
    formData.title.trim().length > 100 ||
    !formData.location.trim() ||
    !formData.category.trim()
  ) {
    throw new Error("필수 입력 항목을 확인해 주세요.");
  }

  if (files.length === 0) {
    throw new Error("사진을 한 장 이상 등록해 주세요.");
  }

  if (files.length > MAX_PROJECT_IMAGES[companyType]) {
    throw new Error("최대 사진 등록 수를 초과했습니다.");
  }

  if (
    !Number.isInteger(coverIndex) ||
    coverIndex < 0 ||
    coverIndex >= files.length
  ) {
    throw new Error("대표 사진을 선택해 주세요.");
  }

  // 사진 형식 및 용량 확인
  for (const file of files) {
    if (file.type !== "image/webp" || file.size > MAX_PROJECT_IMAGE_SIZE) {
      throw new Error("사진 형식 또는 용량을 확인해 주세요.");
    }
  }

  // 업체 소유권 확인
  const { data: isOwner, error: ownerError } = await supabase.rpc(
    "is_company_owner",
    {
      p_company_id: companyId,
    },
  );

  if (ownerError) throw ownerError;

  if (!isOwner) {
    throw new Error("업체 관리 권한이 없습니다.");
  }

  // 업체 이용 자격 확인
  const { data: isActive, error: activeError } = await supabase.rpc(
    "is_company_membership_active",
    {
      p_company_id: companyId,
    },
  );

  if (activeError) throw activeError;

  if (!isActive) {
    throw new Error("현재 시공 사례를 등록할 수 없습니다.");
  }

  // 시공 사례 ID 생성
  const projectId = crypto.randomUUID();

  // 업로드를 시도한 사진 경로
  const uploadedPaths: string[] = [];

  let projectCreated = false;

  try {
    // 시공 사례 기본 정보 등록
    // 사진 저장이 끝날 때까지 비공개 상태 유지
    const { error: projectError } = await supabase
      .from("company_projects")
      .insert({
        id: projectId,
        company_id: companyId,
        title: formData.title.trim(),
        location: formData.location.trim(),
        category: formData.category,
        description: formData.description.trim(),
        is_public: false,
      });

    if (projectError) throw projectError;

    projectCreated = true;

    // 사진을 한 장씩 Storage에 저장
    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      const storagePath = `${companyId}/${projectId}/${crypto.randomUUID()}.webp`;

      uploadedPaths.push(storagePath);

      const { error: uploadError } = await supabase.storage
        .from(PROJECT_IMAGE_BUCKET)
        .upload(storagePath, file, {
          contentType: "image/webp",
          cacheControl: "60",
          upsert: false,
        });

      if (uploadError) throw uploadError;

      // 사진 정보를 데이터베이스에 저장
      const { error: imageError } = await supabase
        .from("company_project_images")
        .insert({
          project_id: projectId,
          storage_path: storagePath,
          is_cover: i === coverIndex,
          sort_order: i,
        });

      if (imageError) throw imageError;

      // 업로드 진행률 전달
      onProgress?.(Math.round(((i + 1) / files.length) * 100));
    }

    // 모든 사진 저장 완료 후 공개 설정 적용
    if (formData.is_public) {
      const { data, error: publishError } = await supabase
        .from("company_projects")
        .update({
          is_public: true,
        })
        .eq("id", projectId)
        .select("id")
        .single();

      if (publishError) throw publishError;

      if (!data) {
        throw new Error("시공 사례 공개 설정에 실패했습니다.");
      }
    }

    return projectId;
  } catch (error) {
    // 등록 실패 시 사진 및 데이터 정리
    if (projectCreated) {
      let cleanupFailed = false;

      if (uploadedPaths.length > 0) {
        const { error: storageError } = await supabase.storage
          .from(PROJECT_IMAGE_BUCKET)
          .remove(uploadedPaths);

        if (storageError) {
          cleanupFailed = true;
          console.error("사진 정리 실패:", storageError);
        }
      }

      // 사진 삭제 성공 후 시공 사례 삭제
      if (!cleanupFailed) {
        const { error: deleteError } = await supabase
          .from("company_projects")
          .delete()
          .eq("id", projectId);

        if (deleteError) {
          cleanupFailed = true;
          console.error("시공 사례 정리 실패:", deleteError);
        }
      }

      if (cleanupFailed) {
        throw new Error(
          "등록에 실패했으며 일부 자료가 남아 있을 수 있습니다. 관리자에게 문의해 주세요.",
        );
      }
    }

    throw error;
  }
}

// ==========================================
// 4. 업체 시공 사례 목록 조회 함수 ★ 추가
// ==========================================

export async function fetchCompanyProjects(
  companyId: string,
): Promise<ManagedProject[]> {
  // 업체 소유권 확인
  const { data: isOwner, error: ownerError } = await supabase.rpc(
    "is_company_owner",
    {
      p_company_id: companyId,
    },
  );

  if (ownerError) throw ownerError;

  if (!isOwner) {
    throw new Error("업체 관리 권한이 없습니다.");
  }

  // 시공 사례와 사진 정보 함께 조회
  const { data, error } = await supabase
    .from("company_projects")
    .select(
      `
      *,
      company_project_images (*)
    `,
    )
    .eq("company_id", companyId)
    .order("created_at", { ascending: false });

  if (error) throw error;

  const projects = (data ?? []) as CompanyProjectWithImages[];

  // 사진 임시 접근 주소 생성
  return Promise.all(
    projects.map(async (project) => {
      // 사진 표시 순서 정렬
      const images = [...project.company_project_images].sort(
        (a, b) => a.sort_order - b.sort_order,
      );

      const imageUrls: Record<string, string> = {};

      const paths = images.map((image) => image.storage_path);

      // Signed URL 발급 (600초 = 10분)
      if (paths.length > 0) {
        const { data: signedUrls, error: urlError } = await supabase.storage
          .from(PROJECT_IMAGE_BUCKET)
          .createSignedUrls(paths, 600);

        if (urlError) {
          console.error("사진 조회 오류:", urlError);
        }

        for (const item of signedUrls ?? []) {
          if (item.path && item.signedUrl && !item.error) {
            imageUrls[item.path] = item.signedUrl;
          }
        }
      }

      return {
        ...project,
        company_project_images: images,
        imageUrls,
      };
    }),
  );
}

// ==========================================
// 5. 시공 사례 공개 여부 변경 함수 ★ 추가
// ==========================================

export async function updateProjectVisibility(
  projectId: string,
  companyId: string,
  isPublic: boolean,
) {
  // 업체 소유권 확인
  const { data: isOwner, error: ownerError } = await supabase.rpc(
    "is_company_owner",
    {
      p_company_id: companyId,
    },
  );

  if (ownerError) throw ownerError;

  if (!isOwner) {
    throw new Error("업체 관리 권한이 없습니다.");
  }

  // 공개할 때 업체 이용 자격 확인
  if (isPublic) {
    const { data: isActive, error: activeError } = await supabase.rpc(
      "is_company_membership_active",
      {
        p_company_id: companyId,
      },
    );

    if (activeError) throw activeError;

    if (!isActive) {
      throw new Error("업체 이용 기간을 확인해 주세요.");
    }
  }

  // 공개·비공개 상태 변경
  const { error } = await supabase
    .from("company_projects")
    .update({
      is_public: isPublic,
    })
    .eq("id", projectId)
    .eq("company_id", companyId)
    .select("id")
    .single();

  if (error) throw error;
}

// ==========================================
// 6. 시공 사례 수정에 필요한 타입
// ==========================================

interface UpdateProjectParams {
  projectId: string;
  companyId: string;
  companyType: CompanyType;
  formData: CompanyProjectFormData;
  images: EditableProjectImage[];
  coverId: string;
  expectedUpdatedAt: string;
  onProgress?: (progress: number) => void;
}

// ==========================================
// 7. 시공 사례 한 건 조회
// ==========================================

export async function fetchCompanyProject(
  companyId: string,
  projectId: string,
): Promise<ManagedProject> {
  const projects = await fetchCompanyProjects(companyId);

  const project = projects.find((item) => item.id === projectId);

  if (!project) {
    throw new Error("시공 사례를 찾을 수 없습니다.");
  }

  return project;
}

// ==========================================
// 8. 시공 사례 수정
// ==========================================

export async function updateCompanyProject({
  projectId,
  companyId,
  companyType,
  formData,
  images,
  coverId,
  expectedUpdatedAt,
  onProgress,
}: UpdateProjectParams) {
  // 기본 입력값 확인
  if (
    !formData.title.trim() ||
    !formData.location.trim() ||
    !formData.category.trim() ||
    !formData.description.trim()
  ) {
    throw new Error("필수 입력 항목을 확인해 주세요.");
  }

  // 사진 수 확인
  if (images.length === 0) {
    throw new Error("사진을 한 장 이상 등록해 주세요.");
  }

  if (images.length > MAX_PROJECT_IMAGES[companyType]) {
    throw new Error("최대 사진 등록 수를 초과했습니다.");
  }

  // 대표 사진 확인
  if (!images.some((image) => image.id === coverId)) {
    throw new Error("대표 사진을 선택해 주세요.");
  }

  // 업체 소유권 확인
  const { data: isOwner, error: ownerError } = await supabase.rpc(
    "is_company_owner",
    {
      p_company_id: companyId,
    },
  );

  if (ownerError) throw ownerError;

  if (!isOwner) {
    throw new Error("업체 관리 권한이 없습니다.");
  }

  // 업체 이용 자격 확인
  const { data: isActive, error: activeError } = await supabase.rpc(
    "is_company_membership_active",
    {
      p_company_id: companyId,
    },
  );

  if (activeError) throw activeError;

  if (!isActive) {
    throw new Error("업체 이용 기간을 확인해 주세요.");
  }

  // 사진 형식 및 용량 사전 검사
  for (const image of images) {
    if (image.kind === "new") {
      if (
        image.file.type !== "image/webp" ||
        image.file.size > MAX_PROJECT_IMAGE_SIZE
      ) {
        throw new Error("사진 형식 또는 용량을 확인해 주세요.");
      }
    }
  }

  const imagePaths: string[] = [];
  const uploadedPaths: string[] = [];

  let coverPath = "";

  try {
    // 기존 사진 유지 및 신규 사진 업로드
    for (let i = 0; i < images.length; i++) {
      const image = images[i];

      let storagePath: string;

      if (image.kind === "existing") {
        // 기존 사진은 다시 업로드하지 않음
        storagePath = image.storagePath;
      } else {
        // 신규 사진 저장 경로 생성
        storagePath = `${companyId}/${projectId}/${crypto.randomUUID()}.webp`;

        uploadedPaths.push(storagePath);

        const { error: uploadError } = await supabase.storage
          .from(PROJECT_IMAGE_BUCKET)
          .upload(storagePath, image.file, {
            contentType: "image/webp",
            cacheControl: "60",
            upsert: false,
          });

        if (uploadError) throw uploadError;
      }

      imagePaths.push(storagePath);

      // 대표 사진 경로 확인
      if (image.id === coverId) {
        coverPath = storagePath;
      }

      // 업로드 진행률: 최대 90%
      onProgress?.(Math.round(((i + 1) / images.length) * 90));
    }

    // 수정 RPC 실행
    const { data, error } = await supabase.rpc("update_company_project", {
      p_project_id: projectId,
      p_title: formData.title.trim(),
      p_location: formData.location.trim(),
      p_category: formData.category,
      p_description: formData.description.trim(),
      p_is_public: formData.is_public,
      p_image_paths: imagePaths,
      p_cover_path: coverPath,
      p_expected_updated_at: expectedUpdatedAt,
    });

    if (error) throw error;

    const removedPaths = (data ?? []) as string[];

    onProgress?.(100);

    // 삭제 대상 경로 반환
    // 실제 Storage 삭제는 별도 정리 기능에서 처리
    return {
      projectId,
      removedPaths,
      uploadedPaths,
    };
  } catch (error) {
    console.error("시공 사례 수정 오류:", error);
    console.error("신규 업로드 경로:", uploadedPaths);

    // ★ 추가 시작 ==========================

    if (uploadedPaths.length > 0) {
      try {
        await recoverUnusedProjectImages(projectId, uploadedPaths);
      } catch (recoveryError) {
        console.error("신규 사진 복구 및 정리 실패:", recoveryError);
      }
    }

    // ★ 추가 끝 ============================

    throw error;
  }
}

// ==========================================
// 9. 시공 사례 전체 삭제
// ==========================================

// ==========================================
// 시공 사례 및 Storage 사진 전체 삭제
// ==========================================

export async function deleteCompanyProject(projectId: string) {
  // 1. 삭제 준비 및 실제 저장소 사진 경로 조회
  const { data, error: prepareError } = await supabase.rpc(
    "prepare_company_project_delete",
    {
      p_project_id: projectId,
    },
  );

  if (prepareError) throw prepareError;

  const paths = (data ?? []) as string[];

  // 2. Storage 사진 삭제
  if (paths.length > 0) {
    const { error: storageError } = await supabase.storage
      .from(PROJECT_IMAGE_BUCKET)
      .remove(paths);

    if (storageError) {
      console.error("저장소 사진 삭제 오류:", storageError);

      throw new Error("사진 삭제에 실패했습니다. 다시 삭제를 시도해 주세요.");
    }
  }

  // 3. 시공 사례 최종 삭제
  const { error: deleteError } = await supabase.rpc("delete_company_project", {
    p_project_id: projectId,
  });

  if (deleteError) throw deleteError;

  // 4. 삭제 결과 반환
  return {
    projectId,
    removedPaths: paths,
  };
}

// ==========================================
// 10. 개별 사진 Storage 정리 함수
// ==========================================

export async function cleanupRetiredProjectImages(projectId: string) {
  const { data, error: fetchError } = await supabase.rpc(
    "get_retired_project_images",
    {
      p_project_id: projectId,
    },
  );

  if (fetchError) throw fetchError;

  const paths = (data ?? []) as string[];

  if (paths.length === 0) {
    return {
      removedCount: 0,
      removedPaths: [],
    };
  }

  const { error: storageError } = await supabase.storage
    .from(PROJECT_IMAGE_BUCKET)
    .remove(paths);

  if (storageError) throw storageError;

  const { data: remaining, error: verifyError } = await supabase.rpc(
    "get_retired_project_images",
    {
      p_project_id: projectId,
    },
  );

  if (verifyError) throw verifyError;

  if ((remaining ?? []).length > 0) {
    throw new Error("정리되지 않은 사진이 남아 있습니다.");
  }

  return {
    removedCount: paths.length,
    removedPaths: paths,
  };
}

// ==========================================
// 11. 수정 실패 후 남은 신규 사진 정리
// ==========================================

export async function recoverUnusedProjectImages(
  projectId: string,
  uploadedPaths: string[],
) {
  if (uploadedPaths.length === 0) {
    return;
  }

  // 사용하지 않는 사진만 정리 대상으로 등록
  const { error } = await supabase.rpc("retire_unused_project_images", {
    p_project_id: projectId,
    p_storage_paths: uploadedPaths,
  });

  if (error) throw error;

  // 실제 Storage 사진 정리
  return await cleanupRetiredProjectImages(projectId);
}
