import { useEffect, useState } from "react";
import { Building2, SearchX, LoaderCircle } from "lucide-react";

import { useNavigate } from "react-router";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

import {
  CompanyCard,
  CompanySearch,
  CompanyFilter,
} from "@/components/company";

import { CompanyAdvancedFilter } from "@/components/company/CompanyAdvancedFilter";
import type { CompanyType, PublicCompany } from "@/types/company.type";

const PAGE_SIZE = 50;

export default function CompanyList() {
  const navigate = useNavigate();

  const [companies, setCompanies] = useState<PublicCompany[]>([]);
  const [search, setSearch] = useState("");
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState("전체");
  const [region, setRegion] = useState("전체");
  const [companyType, setCompanyType] = useState<CompanyType | "all">("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  // 1. Supabase 공개 업체 조회
  useEffect(() => {
    let cancelled = false;

    const fetchCompanies = async () => {
      setLoading(true);
      setError(false);

      try {
        const allCompanies: PublicCompany[] = [];
        let offset = 0;

        while (true) {
          const { data, error } = await supabase.rpc("get_public_companies_v2", {
            p_search: keyword,
            p_region: region === "전체" ? "" : region,
            p_specialty: category === "전체" || category === "종합 인테리어" ? "" : category,
            p_company_type: category === "종합 인테리어" ? "general" : companyType,
            p_limit: PAGE_SIZE,
            p_offset: offset,
          });

          if (cancelled) return;
          if (error) throw error;

          const rows = (data ?? []) as PublicCompany[];

          allCompanies.push(...rows);

          if (rows.length < PAGE_SIZE) break;

          offset += PAGE_SIZE;
        }

        if (!cancelled) {
          setCompanies(allCompanies);
        }
      } catch (error) {
        if (!cancelled) {
          console.error(error);
          setCompanies([]);
          setError(true);
          toast.error("업체 정보를 불러오지 못했습니다.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchCompanies();

    return () => {
      cancelled = true;
    };
  }, [keyword, retry, region, category, companyType]);

  // 2. 검색 실행
  const handleSearch = () => {
    setKeyword(search.trim());
  };

  // 3. 검색 초기화
  const handleReset = () => {
    setSearch("");
    setKeyword("");
    setCategory("전체");
    setRegion("전체");
    setCompanyType("all");
  };

  // 4. 전문 분야 필터
  const filteredCompanies = companies;

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-8">
      {/* 페이지 소개 */}
      <section className="space-y-5 rounded-3xl border bg-card p-6 md:p-10">
        <div className="space-y-3">
          <p className="font-semibold tracking-widest text-primary">
            FIND YOUR EXPERT
          </p>

          <h1 className="text-3xl font-bold md:text-5xl">
            우리 지역의 인테리어 전문가
          </h1>

          <p className="text-muted-foreground">
            다양한 시공 전문가를 만나고 직접 문의해 보세요.
          </p>
        </div>

        {/* 검색창 */}
        <CompanySearch
          value={search}
          onChange={setSearch}
          onSearch={handleSearch}
          onReset={handleReset}
        />

        {/* 전문 분야 필터 */}
        <CompanyAdvancedFilter region={region} companyType={companyType} onRegionChange={setRegion} onCompanyTypeChange={(value) => { setCompanyType(value); if (category === "종합 인테리어" && value === "specialist") setCategory("전체"); }} />
        <CompanyFilter selected={category} onChange={(value) => { setCategory(value); if (value === "종합 인테리어") setCompanyType("general"); }} />
      </section>

      {/* 검색 결과 */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">등록된 전문가</h2>

          {!loading && !error && (
            <span className="text-sm text-muted-foreground">
              총 {filteredCompanies.length}개 업체
            </span>
          )}
        </div>

        {loading ? (
          <div className="flex flex-col items-center gap-3 py-20">
            <LoaderCircle size={32} className="animate-spin text-primary" />
            <p>전문가 정보를 불러오는 중입니다.</p>
          </div>
        ) : error ? (
          <div className="space-y-4 rounded-2xl border py-20 text-center">
            <p>업체 정보를 불러오지 못했습니다.</p>

            <button
              onClick={() => setRetry((prev) => prev + 1)}
              className="rounded-lg border px-5 py-2"
            >
              다시 시도
            </button>
          </div>
        ) : filteredCompanies.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-2xl border py-20">
            <SearchX size={48} className="text-muted-foreground" />

            <h3 className="text-lg font-semibold">검색된 업체가 없습니다.</h3>

            <p className="text-sm text-muted-foreground">
              다른 검색어나 전문 분야를 선택해 보세요.
            </p>

            <button
              onClick={handleReset}
              className="rounded-lg border px-5 py-2"
            >
              전체 업체 보기
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCompanies.map((company) => (
              <CompanyCard key={company.id} company={company} />
            ))}
          </div>
        )}
      </section>

      {/* 업체 등록 안내 */}
      <section className="flex flex-col items-center justify-between gap-5 rounded-2xl border bg-card p-6 md:flex-row">
        <div className="flex items-center gap-4">
          <Building2 size={36} className="shrink-0 text-primary" />

          <div>
            <h3 className="text-lg font-bold">인테리어 전문가이신가요?</h3>

            <p className="text-sm text-muted-foreground">
              당신의 기술과 경험을 고객에게 알려보세요.
            </p>
          </div>
        </div>

        <button
          onClick={() => navigate("/paper-hanger/company/register")}
          className="rounded-xl bg-primary px-6 py-3 font-semibold text-primary-foreground"
        >
          업체 등록하기
        </button>
      </section>
    </main>
  );
}
