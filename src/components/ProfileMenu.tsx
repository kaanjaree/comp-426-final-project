
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";

export default function ProfileMenu() {
  const router = useRouter();
  const supabase = createSupabaseComponentClient();

  const [isOpen, setIsOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Logout failed:", error.message);
      setIsLoggingOut(false);
      return;
    }

    router.push("/login");
    router.refresh();
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Open profile menu"
        aria-expanded={isOpen}
        className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FCE5DB] font-semibold text-[#BD7660] transition hover:ring-2 hover:ring-[#FD7979]"
      >
        M
      </button>

      {isOpen && (
        <div className="absolute right-0 z-50 mt-3 w-52 rounded-xl border border-[#ECEAE3] bg-white p-2 shadow-lg">
          <div className="border-b border-[#F0EEE9] px-3 py-3">
            <p className="text-sm font-semibold text-gray-800">
              My Account
            </p>
            <p className="mt-1 text-xs text-gray-400">
              FridgeFriend
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="mt-2 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-60"
          >
            <span>↪</span>
            {isLoggingOut ? "Logging out..." : "Log out"}
          </button>
        </div>
      )}
    </div>
  );
}
