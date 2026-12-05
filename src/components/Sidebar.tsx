"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_LINKS = [
  { href: "/", icon: "▦", label: "Dashboard" },
  { href: "/inventory", icon: "▤", label: "My Inventory" },
  { href: "/recipes", icon: "♨", label: "Recipes" },
  { href: "/meal-planner", icon: "▣", label: "Meal Planner" },
  { href: "/spending", icon: "$", label: "Spending" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed top-0 left-0 z-10 hidden h-screen w-64 flex-col border-r border-cream-500 bg-white px-6 py-8 md:flex">
      <Link href="/" className="mb-12 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-coral-500 text-xl">
          🥬
        </div>
        <h1 className="text-xl font-bold tracking-tight">FridgeFriend</h1>
      </Link>

      <p className="mb-4 px-3 text-xs font-semibold tracking-widest text-gray-400 uppercase">
        Workspace
      </p>

      <nav className="space-y-2">
        {NAV_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm ${
              pathname === link.href || pathname.startsWith(`${link.href}/`)
                ? "bg-coral-50 font-semibold text-coral-650"
                : "text-gray-600 transition hover:bg-gray-50"
            }`}
          >
            <span>{link.icon}</span> {link.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
