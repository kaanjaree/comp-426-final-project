import Link from "next/link";

type StatCardProps = {
  label: string;
  value: React.ReactNode;
  loading?: boolean;
  failed?: boolean;
  note: React.ReactNode;
  noteClassName?: string;
  icon?: string;
  iconClassName?: string;
  // Label row as tall as one with a badge, so numbers line up with badge cards
  matchIconHeight?: boolean;
  href?: string;
  className?: string;
};

export default function StatCard({
  label,
  value,
  loading = false,
  failed = false,
  note,
  noteClassName = "text-gray-400",
  icon,
  iconClassName,
  matchIconHeight = false,
  href,
  className = "",
}: StatCardProps) {
  const content = (
    <>
      <div
        className={`flex items-center justify-between ${icon || matchIconHeight ? "h-10" : ""}`}
      >
        <p className="text-sm text-gray-500">{label}</p>
        {icon && (
          <span className={`rounded-lg p-2 ${iconClassName}`}>{icon}</span>
        )}
      </div>
      <p className="mt-4 text-3xl font-bold">
        {loading ? "..." : failed ? "—" : value}
      </p>
      <p className={`mt-2 text-xs ${noteClassName}`}>{note}</p>
    </>
  );

  const cardClassName = `rounded-2xl border border-cream-400 bg-white p-6 ${className}`;

  return href ? (
    <Link
      href={href}
      className={`${cardClassName} transition hover:border-coral-200`}
    >
      {content}
    </Link>
  ) : (
    <div className={cardClassName}>{content}</div>
  );
}
