const CATEGORY_EMOJIS: Record<string, string> = {
  Produce: "🥑",
  Dairy: "🥛",
  Meat: "🍗",
  Beverages: "🍊",
  Bakery: "🍞",
  Frozen: "🧊",
  Pantry: "🥫",
};

type CategoryIconProps = {
  category: string | null;
  large?: boolean;
};

export default function CategoryIcon({
  category,
  large = false,
}: CategoryIconProps) {
  return (
    <span
      className={`flex items-center justify-center rounded-xl bg-cream-100 ${
        large ? "h-12 w-12 text-2xl" : "h-10 w-10 text-xl"
      }`}
    >
      {CATEGORY_EMOJIS[category ?? ""] ?? "🥬"}
    </span>
  );
}
