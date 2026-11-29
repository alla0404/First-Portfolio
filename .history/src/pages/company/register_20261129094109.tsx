import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { ArrowLeft, Building2, Hammer, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/stores";
import { supabase } from "@/lib/supabase";

// 1. 업체 유형 타입 정의
type CompanyType = "specialist" | "general";

// 2. 업체 유형별 월 회비
const MEMBERSHIP_FEE = {
  specialist: 30_000,
  general: 100_000,
};

// 3. 전문 시공 분야
const SPECIALTIES = [
  "도배",
  "장판",
  "마루",
  "목공",
  "타일",
  "욕실",
  "전기",
  "인테리어 필름",
  "도장",
  "설비",
  "기타",
];

export default function CompanyRegister() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  // 4. 상태 관리
  const [companyType, setCompanyType] = useState<CompanyType>("specialist");

  const [specialty, setSpecialty] = useState("");
  const [agree, setAgree] = useState(false);
  const [loading, setLoading] = useState(false);

  // ★ 연락처 공개 동의 상태 추가
  const [phonePublic, setPhonePublic] = useState(false);

  // 5. 선택한 업체 유형에 따른 월 회비
  const monthlyFee = MEMBERSHIP_FEE[companyType];

  // 6. 업체 유형 변경
  const handleCompanyTypeChange = (type: CompanyType) => {
    setCompanyType(type);
    setSpecialty("");
    setAgree(false);
  };

  // 7. 업체 등록 신청
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (loading) return;

    if (!user?.id) {
      toast.error("로그인이 필요한 서비스입니다.");
      navigate("/sign-in");
      return;
    }

    if (companyType === "specialist" && !specialty) {
      toast.error("전문 시공 분야를 선택해 주세요.");
      return;
    }

    if (!agree) {
      toast.error("회비 및 등록 절차에 동의해 주세요.");
      return;
    }

    const formData = new FormData(e.currentTarget);

    const companyData = {
      owner_id: user.id,

      company_name: String(formData.get("company_name") || "").trim(),

      representative_name: String(
        formData.get("representative_name") || "",
      ).trim(),

      business_number:
        String(formData.get("business_number") || "").trim() || null,

      phone: String(formData.get("phone") || "").trim(),

      // ★ 연락처 공개 여부를 Supabase에 저장
      phone_public: phonePublic,

      service_area: String(formData.get("service_area") || "").trim(),

      specialty: companyType === "general" ? "종합 인테리어" : specialty,

      description: String(formData.get("description") || "").trim(),

      // 새롭게 추가된 컬럼
      company_type: companyType,
      monthly_fee: monthlyFee,

      // 관리자 승인 대기
      status: "pending",
    };

    if (
      !companyData.company_name ||
      !companyData.representative_name ||
      !companyData.phone ||
      !companyData.service_area ||
      !companyData.description
    ) {
      toast.error("필수 항목을 모두 입력해 주세요.");
      return;
    }

    try {
      setLoading(true);

      const { error } = await supabase.from("companies").insert(companyData);

      if (error) throw error;

      toast.success("업체 등록 신청이 완료되었습니다.");

      navigate("/paper-hanger");
    } catch (error) {
      console.error("업체 등록 오류:", error);
      toast.error("업체 등록 신청에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border bg-background px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500";

  return (
    <section className="max-w-3xl mx-auto px-4 py-10">
      {/* 뒤로 가기 */}
      <button
        type="button"
        onClick={() => navigate("/paper-hanger")}
        className="flex items-center gap-2 mb-8 text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft size={20} />
        돌아가기
      </button>

      {/* 페이지 제목 */}
      <div className="mb-10">
        <div className="flex items-center gap-3">
          <Building2 size={32} className="text-blue-500" />

          <h1 className="text-3xl font-bold">업체 등록 신청</h1>
        </div>

        <p className="mt-3 text-muted-foreground">
          고객에게 당신의 기술과 경험을 알려보세요.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* 업체 유형 선택 */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">업체 유형 선택</h2>

          <div className="grid sm:grid-cols-2 gap-4">
            {/* 전문 시공업체 */}
            <button
              type="button"
              aria-pressed={companyType === "specialist"}
              onClick={() => handleCompanyTypeChange("specialist")}
              className={`relative rounded-2xl border-2 p-6 text-left transition-all ${
                companyType === "specialist"
                  ? "border-blue-500 bg-blue-500/10"
                  : "border-border hover:border-blue-400"
              }`}
            >
              {companyType === "specialist" && (
                <CheckCircle2
                  className="absolute top-4 right-4 text-blue-500"
                  size={22}
                />
              )}

              <Hammer size={30} className="text-blue-500 mb-4" />

              <h3 className="text-xl font-bold">전문 시공업체</h3>

              <p className="text-sm text-muted-foreground mt-2">
                한 가지 분야를 전문으로 시공하는 업체
              </p>

              <p className="text-2xl font-bold mt-5">
                {MEMBERSHIP_FEE.specialist.toLocaleString()}원
                <span className="text-sm font-normal text-muted-foreground">
                  {" "}
                  / 월
                </span>
              </p>
            </button>

            {/* 종합 인테리어 업체 */}
            <button
              type="button"
              aria-pressed={companyType === "general"}
              onClick={() => handleCompanyTypeChange("general")}
              className={`relative rounded-2xl border-2 p-6 text-left transition-all ${
                companyType === "general"
                  ? "border-blue-500 bg-blue-500/10"
                  : "border-border hover:border-blue-400"
              }`}
            >
              {companyType === "general" && (
                <CheckCircle2
                  className="absolute top-4 right-4 text-blue-500"
                  size={22}
                />
              )}

              <Building2 size={30} className="text-blue-500 mb-4" />

              <h3 className="text-xl font-bold">종합 인테리어 업체</h3>

              <p className="text-sm text-muted-foreground mt-2">
                전체 인테리어 및 종합 시공 업체
              </p>

              <p className="text-2xl font-bold mt-5">
                {MEMBERSHIP_FEE.general.toLocaleString()}원
                <span className="text-sm font-normal text-muted-foreground">
                  {" "}
                  / 월
                </span>
              </p>
            </button>
          </div>
        </div>

        {/* 업체 기본 정보 */}
        <div className="space-y-5">
          <h2 className="text-xl font-semibold">업체 기본 정보</h2>

          <div className="grid sm:grid-cols-2 gap-5">
            {/* 업체명 */}
            <div className="space-y-2">
              <label htmlFor="company_name">
                업체명 <span className="text-red-500">*</span>
              </label>

              <input
                id="company_name"
                name="company_name"
                placeholder="업체명을 입력하세요"
                className={inputClass}
                required
              />
            </div>

            {/* 대표자명 */}
            <div className="space-y-2">
              <label htmlFor="representative_name">
                대표자명 <span className="text-red-500">*</span>
              </label>

              <input
                id="representative_name"
                name="representative_name"
                placeholder="대표자 이름"
                className={inputClass}
                required
              />
            </div>

            {/* 사업자등록번호 */}
            <div className="space-y-2">
              <label htmlFor="business_number">사업자등록번호</label>

              <input
                id="business_number"
                name="business_number"
                placeholder="000-00-00000"
                className={inputClass}
              />
            </div>

            {/* 연락처 */}
            <div className="space-y-2">
              <label htmlFor="phone">
                연락처 <span className="text-red-500">*</span>
              </label>

              <input
                id="phone"
                name="phone"
                type="tel"
                placeholder="010-0000-0000"
                className={inputClass}
                required
              />
            </div>
          </div>

          {/* 활동 지역 */}
          <div className="space-y-2">
            <label htmlFor="service_area">
              활동 지역 <span className="text-red-500">*</span>
            </label>

            <input
              id="service_area"
              name="service_area"
              placeholder="예: 남양주시, 서울, 경기"
              className={inputClass}
              required
            />
          </div>

          {/* 전문 시공 분야 */}
          <div className="space-y-2">
            <label htmlFor="specialty">
              전문 시공 분야
              <span className="text-red-500"> *</span>
            </label>

            {companyType === "specialist" ? (
              <select
                id="specialty"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                className={inputClass}
                required
              >
                <option value="">전문 분야를 선택해 주세요</option>

                {SPECIALTIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="specialty"
                value="종합 인테리어"
                className={inputClass}
                readOnly
              />
            )}
          </div>

          {/* 업체 소개 */}
          <div className="space-y-2">
            <label htmlFor="description">
              업체 소개 <span className="text-red-500">*</span>
            </label>

            <textarea
              id="description"
              name="description"
              rows={6}
              placeholder="업체의 경력과 기술, 시공 경험을 소개해 주세요."
              className={`${inputClass} resize-y`}
              required
            />
          </div>
        </div>

        {/* 월 회비 안내 */}
        {/* ★ 연락처 공개 동의 */}
        <div className="rounded-2xl border bg-card p-5 space-y-3">
          <h2 className="text-lg font-semibold">연락처 공개 설정</h2>

          <p className="text-sm leading-relaxed text-muted-foreground">
            연락처 공개에 동의하면 업체 승인 및 회비 납부 후 전문가 찾기
            페이지에 전화번호가 공개됩니다. 로그인하지 않은 고객도 확인할 수
            있습니다.
          </p>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={phonePublic}
              onChange={(e) => setPhonePublic(e.target.checked)}
              className="size-5 accent-green-600"
            />

            <span className="text-sm font-medium">
              업체 연락처 공개에 동의합니다. (선택)
            </span>
          </label>

          <p className="text-xs text-muted-foreground">
            공개에 동의하지 않아도 업체 등록이 가능하며, 나의 업체 관리
            페이지에서 언제든 변경할 수 있습니다. 업체 소개에는 공개를 원하지
            않는 개인정보를 입력하지 마세요.
          </p>
        </div>

        <div className="rounded-2xl border border-blue-500/30 bg-blue-500/5 p-6 space-y-4">
          <h2 className="text-xl font-semibold">월 회비 안내</h2>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              {companyType === "specialist"
                ? "전문 시공업체"
                : "종합 인테리어 업체"}
            </span>

            <p className="text-3xl font-bold text-blue-500">
              {monthlyFee.toLocaleString()}원
              <span className="text-sm font-normal"> / 월</span>
            </p>
          </div>

          <hr className="border-border" />

          <div className="space-y-2 text-sm text-muted-foreground">
            <p>① 업체 등록 신청</p>
            <p>② 관리자의 업체 정보 확인</p>
            <p>③ 월 회비 입금 방법 안내</p>
            <p>④ 입금 확인 후 최종 승인</p>
            <p>⑤ 업체 홍보 및 시공 사례 등록</p>
          </div>
        </div>

        {/* 등록 동의 */}
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={agree}
            onChange={(e) => setAgree(e.target.checked)}
            className="size-5 accent-blue-600"
          />

          <span className="text-sm">
            월 회비 및 업체 등록 절차에 동의합니다.
          </span>
        </label>

        {/* 등록 신청 버튼 */}
        <button
          type="submit"
          disabled={loading || !agree}
          className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? "업체 등록 신청 중..." : "업체 등록 신청하기"}
        </button>
      </form>
    </section>
  );
}
