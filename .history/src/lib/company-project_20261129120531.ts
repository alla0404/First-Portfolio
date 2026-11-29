// ★ 시공 사례 조회 결과 타입
export interface ManagedProject extends CompanyProjectWithImages {
  imageUrls: Record<string, string>;
}

// ★ 업체 시공 사례 목록 조회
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
      const images = [...project.company_project_images].sort(
        (a, b) => a.sort_order - b.sort_order,
      );

      const imageUrls: Record<string, string> = {};

      const paths = images.map((image) => image.storage_path);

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

// ★ 시공 사례 공개 여부 변경
export async function updateProjectVisibility(
  projectId: string,
  companyId: string,
  isPublic: boolean,
) {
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

  // 공개할 때 이용 자격 확인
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

// ★ 시공 사례 조회 결과 타입
export interface ManagedProject extends CompanyProjectWithImages {
  imageUrls: Record<string, string>;
}

// ★ 업체 시공 사례 목록 조회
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
      const images = [...project.company_project_images].sort(
        (a, b) => a.sort_order - b.sort_order,
      );

      const imageUrls: Record<string, string> = {};

      const paths = images.map((image) => image.storage_path);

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

// ★ 시공 사례 공개 여부 변경
export async function updateProjectVisibility(
  projectId: string,
  companyId: string,
  isPublic: boolean,
) {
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

  // 공개할 때 이용 자격 확인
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
