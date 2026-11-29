import { Search, X } from "lucide-react";

interface Props {
  value: string;
  onChange: (value: string) => void;
  onSearch: () => void;
  onReset: () => void;
}

export function CompanySearch({ value, onChange, onSearch, onReset }: Props) {
  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch();
      }}
    >
      <div className="flex flex-1 items-center gap-3 rounded-xl border bg-card px-4 py-3">
        <Search size={20} className="shrink-0 text-muted-foreground" />

        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="업체명, 지역, 전문 분야"
          aria-label="전문가 검색"
          className="w-full min-w-0 bg-transparent outline-none"
        />

        {value && (
          <button type="button" onClick={onReset} aria-label="검색어 지우기">
            <X size={18} />
          </button>
        )}
      </div>

      <button
        type="submit"
        className="
          shrink-0 rounded-xl
          bg-primary px-5 py-3
          font-semibold text-primary-foreground
        "
      >
        검색
      </button>
    </form>
  );
}
