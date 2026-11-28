import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import {
  ShieldCheck,
  Building2,
  Clock,
  CheckCircle2,
  Ban,
  RefreshCw,
} from "lucide-react";

// 1. 업체 정보 타입 정의
interface Company {
  id: string;
  owner_id: string;
  company_name: string;
  representative_name: string;
  business_number: string | null;
  phone: string;
  service_area: string;
  specialty: string;
  description: string;
  company_type: "specialist" | "general";
  monthly_fee: number;
  status: "pending" | "active" | "rejected" | "suspended";
  created_at: string;
  updated_at: string;
}

// 2. 업체 상태 한글 표시
const STATUS_LABEL = {
  pending: "승인 대기",
  active: "승인 완료",
  rejected: "등록 거절",
  suspended: "이용 정지",
};

// 3. 업체 상태별 색상
const STATUS_COLOR = {
  pending: "bg-yellow-500/10 text-yellow-500",
  active: "bg-green-500/10 text-green-500",
  rejected: "bg-red-500/10 text-red-500",
  suspended: "bg-gray-500/10 text-gray-500",
};

export default function AdminCompanies() {
  const navigate = useNavigate();

  // 4. 상태 관리
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  // 5. 관리자 권한 확인 및 업체 목록 불러오기
  const fetchCompanies = async () => {
    try {
      setLoading(true);

      // Supabase에서 현재 로그인 사용자 확인
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setIsAdmin(false);
        setCompanies([]);
        toast.error("로그인이 필요합니다.");
        navigate("/sign-in", { replace: true });
        return;
      }

      // 관리자 권한 확인
      if (user.app_metadata?.role !== "admin") {
        setIsAdmin(false);
        setCompanies([]);
        toast.error("관리자만 접근할 수 있습니다.");
        navigate("/", { replace: true });
        return;
      }

      setIsAdmin(true);

      // 전체 업체 목록 조회
      const { data, error } = await supabase
        .from("companies")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      setCompanies(data || []);
    } catch (error) {
      console.error("업체 목록 조회 오류:", error);
      toast.error("업체 목록을 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  };

  // 6. 페이지 접속 시 업체 목록 불러오기
  useEffect(() => {
    void fetchCompanies();
  }, []);

  // 7. 업체 상태별 개수 계산
  const totalCount = companies.length;

  const pendingCount = companies.filter(
    (company) => company.status === "pending",
  ).length;

  const activeCount = companies.filter(
    (company) => company.status === "active",
  ).length;

  const suspendedCount = companies.filter(
    (company) => company.status === "suspended",
  ).length;

  // 8. 통계 카드 데이터
  const stats = [
    {
      label: "전체 등록 업체",
      count: totalCount,
      icon: Building2,
      color: "text-blue-500",
    },
    {
      label: "승인 대기",
      count: pendingCount,
      icon: Clock,
      color: "text-yellow-500",
    },
    {
      label: "승인 완료",
      count: activeCount,
      icon: CheckCircle2,
      color: "text-green-500",
    },
    {
      label: "이용 정지",
      count: suspendedCount,
      icon: Ban,
      color: "text-red-500",
    },
  ];

  // 9. 로딩 화면
  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-96">
        <RefreshCw className="animate-spin mr-3" />
        업체 정보를 불러오는 중입니다...
      </div>
    );
  }

  // 관리자 이외의 사용자에게 화면 표시 방지
  if (!isAdmin) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 py-10">
      {/* 관리자 페이지 제목 */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-10">
        <div>
          <div className="flex items-center gap-3">
            <ShieldCheck size={36} className="text-blue-500" />

            <h1 className="text-3xl font-bold">관리자 대시보드</h1>
          </div>

          <p className="text-muted-foreground mt-3">업체 등록 및 회원 관리</p>
        </div>

        <button
          type="button"
          onClick={fetchCompanies}
          className="flex items-center gap-2 rounded-xl border px-4 py-2 hover:bg-muted"
        >
          <RefreshCw size={18} />
          새로고침
        </button>
      </div>

      {/* 업체 통계 카드 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border p-5">
            <stat.icon size={26} className={stat.color} />

            <p className="text-sm text-muted-foreground mt-4">{stat.label}</p>

            <p className={`text-3xl font-bold mt-2 ${stat.color}`}>
              {stat.count}
              <span className="text-sm ml-1">개</span>
            </p>
          </div>
        ))}
      </div>

      {/* 업체 목록 */}
      <div className="space-y-5">
        <h2 className="text-2xl font-semibold">등록 신청 업체 목록</h2>

        {companies.length === 0 ? (
          <div className="rounded-2xl border p-12 text-center text-muted-foreground">
            등록된 업체가 없습니다.
          </div>
        ) : (
          companies.map((company) => (
            <div key={company.id} className="rounded-2xl border p-6 space-y-5">
              {/* 업체명 및 상태 */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-xl font-bold">{company.company_name}</h3>

                  <p className="text-sm text-muted-foreground mt-1">
                    {company.company_type === "specialist"
                      ? "전문 시공업체"
                      : "종합 인테리어 업체"}
                  </p>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-sm font-medium ${
                    STATUS_COLOR[company.status]
                  }`}
                >
                  {STATUS_LABEL[company.status]}
                </span>
              </div>

              <hr className="border-border" />

              {/* 업체 상세 정보 */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 text-sm">
                <div>
                  <p className="text-muted-foreground">대표자명</p>
                  <p className="font-medium mt-1">
                    {company.representative_name}
                  </p>
                </div>

                <div>
                  <p className="text-muted-foreground">연락처</p>
                  <p className="font-medium mt-1">{company.phone}</p>
                </div>

                <div>
                  <p className="text-muted-foreground">사업자등록번호</p>
                  <p className="font-medium mt-1">
                    {company.business_number || "미등록"}
                  </p>
                </div>

                <div>
                  <p className="text-muted-foreground">활동 지역</p>
                  <p className="font-medium mt-1">{company.service_area}</p>
                </div>

                <div>
                  <p className="text-muted-foreground">전문 시공 분야</p>
                  <p className="font-medium mt-1">{company.specialty}</p>
                </div>

                <div>
                  <p className="text-muted-foreground">월 회비</p>
                  <p className="text-lg font-bold text-blue-500 mt-1">
                    {company.monthly_fee?.toLocaleString("ko-KR") ?? "미설정"}원
                  </p>
                </div>
              </div>

              {/* 업체 소개 */}
              <div className="rounded-xl border p-4">
                <p className="text-sm text-muted-foreground mb-2">업체 소개</p>

                <p className="text-sm whitespace-pre-wrap">
                  {company.description}
                </p>
              </div>

              {/* 신청 날짜 */}
              <p className="text-xs text-muted-foreground">
                신청일:{" "}
                {new Date(company.created_at).toLocaleDateString("ko-KR")}
              </p>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
