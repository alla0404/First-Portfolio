const CATEGORIES = [
  "전체",
  "도배",
  "장판",
  "타일",
  "목공",
  "필름",
  "전기",
  "설비",
  "페인트",
  "종합 인테리어",
];

interface Props {
  selected: string;
  onChange: (value: string) => void;
}

export function CompanyFilter({ selected, onChange }: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      {CATEGORIES.map((category) => (
        <button
          key={category}
          type="button"
          onClick={() => onChange(category)}
          className={`
            rounded-full border
            px-4 py-2 text-sm font-medium
            transition-colors cursor-pointer
            ${
              selected === category
                ? "bg-primary text-primary-foreground"
                : "bg-card hover:bg-accent"
            }
          `}
        >
          {category}
        </button>
      ))}
    </div>
  );
}
