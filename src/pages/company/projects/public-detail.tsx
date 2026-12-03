import { ProjectContentEditor } from "@/components/company/ProjectContentEditor";
import type { Block } from "@blocknote/core";
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";

import { CompanyContact } from "@/components/company";
import { supabase } from "@/lib/supabase";
import { PROJECT_IMAGE_BUCKET } from "@/types/company-project.type";
import { toast } from "sonner";

interface PageItem {
  id: string;
  title?: string;
  storage_path: string | null;
  url?: string;
}

interface ProjectPage {
  project: {
    title: string;
    description: string | null;
    content?: Block[] | null;
    location: string;
    category: string;
    cover_path: string | null;
  } | null;
  phone: string | null;
  items: PageItem[];
  has_more: boolean;
  coverUrl?: string;
}

function useProjectPage(companyId: string, projectId?: string) {
  const [page, setPage] = useState<ProjectPage | null>(null);
  const [request, setRequest] = useState({ offset: 0 });
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setFailed(false);

      try {
        const { data, error } = await supabase.rpc("get_public_project_page", {
          p_company_id: companyId,
          p_project_id: projectId ?? null,
          p_offset: request.offset,
        });

        if (error) throw error;

        const next = data as ProjectPage | null;

        if (!next) {
          if (!cancelled) setPage(null);
          return;
        }

        const coverPath = next.project?.cover_path;
        const paths = [
          ...new Set([
            ...next.items.flatMap((item) =>
              item.storage_path ? [item.storage_path] : [],
            ),
            ...(coverPath ? [coverPath] : []),
          ]),
        ];
        const urls = new Map<string, string>();

        if (paths.length > 0) {
          const { data: signed, error: signError } = await supabase.storage
            .from(PROJECT_IMAGE_BUCKET)
            .createSignedUrls(paths, 600);

          if (signError) throw signError;

          for (const image of signed ?? []) {
            if (image.path && image.signedUrl && !image.error) {
              urls.set(image.path, image.signedUrl);
            }
          }
        }

        const items = next.items.map((item) => ({
          ...item,
          url: item.storage_path ? urls.get(item.storage_path) : undefined,
        }));

        if (!cancelled) {
          setPage((previous) => ({
            ...next,
            coverUrl: coverPath ? urls.get(coverPath) : undefined,
            items:
              request.offset > 0 && previous
                ? [...previous.items, ...items]
                : items,
          }));
        }
      } catch (error) {
        if (!cancelled) {
          console.error("공개 시공 사례 조회 오류", error);
          setFailed(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [companyId, projectId, request]);

  return {
    page,
    loading,
    failed,
    retry: () => setRequest({ offset: request.offset }),
    loadMore: () => setRequest({ offset: page?.items.length ?? 0 }),
  };
}

function PageActions({
  result,
  moreLabel,
}: {
  result: ReturnType<typeof useProjectPage>;
  moreLabel: string;
}) {
  if (result.loading) {
    return <p role="status">불러오는 중입니다.</p>;
  }

  if (result.failed) {
    return (
      <div className="space-y-2">
        <p>시공 포트폴리오를 불러오지 못했습니다.</p>
        <button
          type="button"
          className="rounded-xl border px-4 py-2"
          onClick={result.retry}
        >
          다시 시도
        </button>
      </div>
    );
  }

  if (!result.page?.has_more) return null;

  return (
    <button
      type="button"
      className="rounded-xl border px-4 py-2"
      onClick={result.loadMore}
    >
      {moreLabel}
    </button>
  );
}

export function PublicProjectCards({ companyId }: { companyId: string }) {
  const result = useProjectPage(companyId);
  const items = result.page?.items ?? [];

  return (
    <div className="space-y-4">
      {items.length === 0 && !result.loading && !result.failed && (
        <p className="text-muted-foreground">공개된 시공 사례가 없습니다.</p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <Link
            key={item.id}
            to={`/paper-hanger/companies/${companyId}/projects/${item.id}`}
            className="overflow-hidden rounded-xl border hover:bg-muted"
          >
            {item.url ? (
              <img
                src={item.url}
                alt=""
                loading="lazy"
                className="aspect-video w-full object-cover"
              />
            ) : (
              <div className="grid aspect-video place-items-center bg-muted">
                대표 사진 없음
              </div>
            )}
            <h3 className="p-4 font-semibold">{item.title}</h3>
          </Link>
        ))}
      </div>

      <PageActions result={result} moreLabel="시공 사례 더 보기" />
    </div>
  );
}

function ProjectDetailContent({
  companyId,
  projectId,
}: {
  companyId: string;
  projectId: string;
}) {
  const result = useProjectPage(companyId, projectId);
  const project = result.page?.project;

  const bannerRef = useRef<HTMLDivElement>(null);
  const photoRequest = useRef(0);
  const [selectedPhoto, setSelectedPhoto] = useState<{
    url: string;
    alt: string;
  } | null>(null);

  const bannerUrl =
    selectedPhoto?.url ?? result.page?.coverUrl ?? result.page?.items[0]?.url;

  useEffect(() => {
    if (selectedPhoto) {
      bannerRef.current?.scrollIntoView({ block: "start" });
    }
  }, [selectedPhoto]);

  const openPhoto = async (storagePath: string | null, index: number) => {
    if (!storagePath) return;

    const requestId = ++photoRequest.current;

    try {
      const { data, error } = await supabase.storage
        .from(PROJECT_IMAGE_BUCKET)
        .createSignedUrl(storagePath, 600);

      if (requestId !== photoRequest.current) return;

      if (error || !data?.signedUrl) {
        throw error ?? new Error("사진 주소 없음");
      }

      setSelectedPhoto({
        url: data.signedUrl,
        alt: `${project?.title ?? "시공 사례"} 사진 ${index + 1}`,
      });
    } catch (error) {
      if (requestId !== photoRequest.current) return;

      console.error("사진 주소 발급 오류", error);
      toast.error("사진을 열지 못했습니다. 다시 눌러주세요.");
    }
  };

  return (
    <main className="w-full space-y-6 pb-8">
      <div className="mx-auto max-w-7xl px-4 pt-8">
        <Link to={`/paper-hanger/companies/${companyId}`} className="underline">
          ← 업체 상세로 돌아가기
        </Link>
      </div>

      {bannerUrl && (
        <div
          ref={bannerRef}
          className="relative w-full scroll-mt-24 overflow-hidden bg-muted"
        >
          {selectedPhoto && (
            <img
              src={bannerUrl}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-3xl"
            />
          )}

          <img
            src={bannerUrl}
            alt={
              selectedPhoto?.alt ?? `${project?.title ?? "시공 사례"} 대표 사진`
            }
            className={
              selectedPhoto
                ? "relative block h-[85dvh] w-full object-contain"
                : "block h-56 w-full object-cover sm:h-80 lg:h-115"
            }
          />
        </div>
      )}

      <div className="mx-auto max-w-7xl space-y-6 px-4">
        {project ? (
          <>
            <section className="space-y-3 rounded-2xl border bg-card p-6">
              <p className="text-sm text-muted-foreground">
                {project.location} · {project.category}
              </p>
              <h1 className="text-3xl font-bold">{project.title}</h1>
              <h2 className="text-xl font-semibold">시공 내용</h2>
              {project.content?.length ? <ProjectContentEditor key={JSON.stringify(project.content)} content={project.content} description={project.description ?? ""} readonly /> : <p className="whitespace-pre-wrap leading-7">{project.description || "등록된 시공 설명이 없습니다."}</p>}
            </section>

            <section className="space-y-4 rounded-2xl border bg-card p-6">
              <h2 className="text-xl font-semibold">시공 사진</h2>
              <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {result.page?.items.map((item, index) =>
                  item.url ? (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => void openPhoto(item.storage_path, index)}
                      aria-label={`시공 사진 ${index + 1} 상단에 크게 보기`}
                      className="block w-full max-w-[320px] cursor-zoom-in justify-self-center"
                    >
                      <img
                        src={item.url}
                        alt={`시공 사진 ${index + 1}`}
                        loading="lazy"
                        className="block h-auto w-full rounded-xl"
                      />
                    </button>
                  ) : (
                    <p key={item.id} className="rounded-xl bg-muted p-4">
                      사진을 불러올 수 없습니다.
                    </p>
                  ),
                )}
              </div>
              <PageActions result={result} moreLabel="사진 더 보기" />
            </section>

            <section className="space-y-4 rounded-2xl border bg-card p-6">
              <h2 className="text-xl font-semibold">업체 문의</h2>
              <CompanyContact phone={result.page?.phone ?? null} />
            </section>
          </>
        ) : result.loading || result.failed ? (
          <PageActions result={result} moreLabel="사진 더 보기" />
        ) : (
          <p>현재 공개된 시공 사례를 확인할 수 없습니다.</p>
        )}
      </div>
    </main>
  );
}

export default function PublicProjectDetail() {
  const { id, projectId } = useParams();

  if (!id || !projectId) return null;

  return (
    <ProjectDetailContent
      key={`${id}:${projectId}`}
      companyId={id}
      projectId={projectId}
    />
  );
}
