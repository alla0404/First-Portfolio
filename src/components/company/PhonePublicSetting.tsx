import { useState } from "react";
import { Phone, Eye, EyeOff } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

interface Props {
  companyId: string;
  phonePublic: boolean;
  onChange: (value: boolean) => void;
}

export function PhonePublicSetting({
  companyId,
  phonePublic,
  onChange,
}: Props) {
  const [loading, setLoading] = useState(false);

  const handleToggle = async () => {
    if (loading) return;

    const nextValue = !phonePublic;

    setLoading(true);

    try {
      const { data, error } = await supabase.rpc(
        "update_company_phone_public",
        {
          p_company_id: companyId,
          p_phone_public: nextValue,
        },
      );

      if (error) throw error;

      if (data !== true) {
        throw new Error("연락처 공개 설정 변경 실패");
      }

      onChange(nextValue);

      toast.success(
        nextValue ? "연락처가 공개되었습니다." : "연락처가 비공개되었습니다.",
      );
    } catch (error) {
      console.error(error);
      toast.error("연락처 공개 설정을 변경하지 못했습니다.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="space-y-4 rounded-2xl border bg-card p-5">
      <div className="flex items-center gap-2">
        <Phone size={20} className="text-primary" />

        <h3 className="text-lg font-bold">연락처 공개 설정</h3>
      </div>

      <p className="text-sm leading-relaxed text-muted-foreground">
        연락처를 공개하면 전문가 찾기 페이지에서 고객이 전화번호를 확인하고 직접
        문의할 수 있습니다.
      </p>

      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {phonePublic ? (
            <Eye size={20} className="text-green-600" />
          ) : (
            <EyeOff size={20} className="text-muted-foreground" />
          )}

          <span className="font-semibold">
            {phonePublic ? "연락처 공개" : "연락처 비공개"}
          </span>
        </div>

        <button
          type="button"
          role="switch"
          aria-label="연락처 공개 설정"
          aria-checked={phonePublic}
          disabled={loading}
          onClick={handleToggle}
          className={`
            relative h-7 w-12 shrink-0
            rounded-full transition-colors
            cursor-pointer disabled:opacity-50
            ${phonePublic ? "bg-primary" : "bg-gray-400"}
          `}
        >
          <span
            className={`
              absolute left-1 top-1
              h-5 w-5 rounded-full bg-white
              transition-transform
              ${phonePublic ? "translate-x-5" : "translate-x-0"}
            `}
          />
        </button>
      </div>

      <p className="text-xs text-muted-foreground">
        {loading
          ? "설정을 저장하는 중입니다."
          : phonePublic
            ? "현재 공개에 동의한 상태입니다."
            : "현재 고객에게 연락처가 표시되지 않습니다."}
      </p>
    </section>
  );
}
