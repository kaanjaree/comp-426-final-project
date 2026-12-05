"use client";

import { api } from "@/utils/trpc/api";

export default function HouseholdLabel() {
  const { data: household } = api.household.getCurrent.useQuery();

  return (
    <div className="hidden text-right sm:block">
      <p className="text-sm font-semibold">
        {household?.name ?? "My Household"}
      </p>
      <p className="text-xs text-gray-400">
        {household ? (household.role === "owner" ? "Owner" : "Member") : ""}
      </p>
    </div>
  );
}
