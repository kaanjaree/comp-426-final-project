"use client";

import { useState } from "react";
import ProfileMenu from "@/components/ProfileMenu";
import { api } from "@/utils/trpc/api";

function getCategoryEmoji(category: string | null) {
  const emojis: Record<string, string> = {
    Produce: "🥑",
    Dairy: "🥛",
    Meat: "🍗",
    Beverages: "🍊",
    Bakery: "🍞",
    Frozen: "🧊",
    Pantry: "🥫",
  };

  return emojis[category ?? ""] ?? "🥬";
}

function getExpirationStatus(date: Date | null) {
  if (!date) return "No expiration date";

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expiration = new Date(date);
  expiration.setHours(0, 0, 0, 0);

  const daysUntilExpiration = Math.ceil(
    (expiration.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (daysUntilExpiration < 0) return "Expired";
  if (daysUntilExpiration === 0) return "Today";
  if (daysUntilExpiration === 1) return "Tomorrow";
  if (daysUntilExpiration <= 3) return `In ${daysUntilExpiration} days`;

  return "Fresh";
}

function getStatusStyle(status: string) {
  if (status === "Expired") {
    return "bg-[#FCE9E7] text-[#C76E64]";
  }

  if (status === "Today") {
    return "bg-[#FFF0ED] text-[#E66F6F]";
  }

  return "bg-[#FFF4E5] text-[#B77A37]";
}

export default function DashboardClient() {
  const [inviteEmail, setInviteEmail] = useState("");
  const [foundUser, setFoundUser] = useState<{
    id: string;
    displayName: string;
  } | null>(null);
  const [inviteMessage, setInviteMessage] = useState("");
  const [inviteError, setInviteError] = useState("");

  const utils = api.useUtils();

  const { data: household } = api.household.getCurrent.useQuery();

  const {
    data: householdMembers = [],
    isLoading: membersLoading,
    error: membersError,
  } = api.household.listMembers.useQuery();

  const findUser = api.profiles.findByEmail.useQuery(
    { email: inviteEmail },
    {
      enabled: false,
      retry: false,
    },
  );

  const addMember = api.household.addMember.useMutation({
    onSuccess: async () => {
      setInviteMessage(
        `${foundUser?.displayName ?? "User"} was added to your household!`,
      );
      setInviteError("");
      setInviteEmail("");
      setFoundUser(null);

      await utils.household.listMembers.invalidate();
    },
    onError: (error) => {
      setInviteError(error.message);
      setInviteMessage("");
    },
  });

  const handleFindUser = async () => {
    setFoundUser(null);
    setInviteMessage("");
    setInviteError("");

    if (!inviteEmail.trim()) {
      setInviteError("Please enter an email address.");
      return;
    }

    const result = await findUser.refetch();

    if (result.error) {
      setInviteError(result.error.message);
      return;
    }

    if (!result.data?.user) {
      setInviteError("No registered user was found with that email.");
      return;
    }

    setFoundUser(result.data.user);
  };

  const handleAddMember = () => {
    if (!household?.id || !foundUser) return;

    setInviteError("");
    setInviteMessage("");

    addMember.mutate({
      householdId: household.id,
      userId: foundUser.id,
    });
  };

  const {
    data: inventoryItems = [],
    isLoading: isLoadingInventory,
    error: inventoryError,
  } = api.inventory.list.useQuery();

  const {
    data: expiringItems = [],
    isLoading: isLoadingExpiring,
    error: expiringError,
  } = api.inventory.getExpiring.useQuery();

  const {
    data: foodWasteData,
    isLoading: isLoadingFoodWaste,
    error: foodWasteError,
  } = api.analytics.getFoodWaste.useQuery();

  const {
    data: savedRecipes = [],
    isLoading: isLoadingSavedRecipes,
    error: savedRecipesError,
  } = api.recipes.listSaved.useQuery();

  const foodWasteSummary =
    foodWasteData?.quantitiesByUnit
      .map((item) => `${item.quantity} ${item.unit}`)
      .join(", ") ?? "";

  const expiringSoonCount = expiringItems.filter((item) => {
    const status = getExpirationStatus(item.expirationDate);

    return (
      status === "Today" ||
      status === "Tomorrow" ||
      status === "In 2 days" ||
      status === "In 3 days"
    );
  }).length;

  return (
    <main className="min-h-screen bg-[#FAF9F6] text-[#292D29]">
      {/* Navigation */}
      <aside className="fixed left-0 top-0 z-10 hidden h-screen w-64 border-r border-[#EAE8E1] bg-white px-6 py-8 md:flex md:flex-col">
        <a href="/" className="mb-12 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FD7979] text-xl">
            🥬
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">FridgeFriend</h1>
            <p className="text-xs text-gray-400">
              A fresher way to manage food
            </p>
          </div>
        </a>

        <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-widest text-gray-400">
          Workspace
        </p>

        <nav className="space-y-2">
          <a
            href="/"
            className="flex items-center gap-3 rounded-xl bg-[#FFF0ED] px-4 py-3 font-semibold text-[#E66F6F]"
          >
            <span>▦</span> Dashboard
          </a>

          <a
            href="/inventory"
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-600 transition hover:bg-gray-50"
          >
            <span>▤</span> My Inventory
          </a>

          <a
            href="/recipes"
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-600 transition hover:bg-gray-50"
          >
            <span>♨</span> Recipes
          </a>

          <a
            href="/meal-planner"
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-600 transition hover:bg-gray-50"
          >
            <span>▣</span> Meal Planner
          </a>
        </nav>

        <div className="mt-auto rounded-2xl bg-[#F3F6EE] p-5">
          <p className="text-sm font-semibold text-[#53634B]">
            A little less waste 🌱
          </p>
          <p className="mt-2 text-xs leading-5 text-[#77846F]">
            Keep track of what you have and make the most of every ingredient.
          </p>
        </div>
      </aside>

      {/* Main content */}
      <div className="md:ml-64">
        <header className="flex items-center justify-between border-b border-[#EAE8E1] bg-white px-6 py-5 md:px-10">
          <div>
            <p className="text-xs text-gray-400">HOUSEHOLD WORKSPACE</p>
            <p className="mt-1 text-sm font-semibold">My Kitchen</p>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold">My Household</p>
              <p className="text-xs text-gray-400">Personal workspace</p>
            </div>
            <ProfileMenu />
          </div>
        </header>

        <div className="mx-auto max-w-7xl px-6 py-10 md:px-10">
          {/* Welcome */}
          <section className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-medium text-[#D47D6C]">
                YOUR KITCHEN AT A GLANCE
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
                Good morning! 👋
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-gray-500">
                Here's what's happening in your kitchen. Stay organized, use
                ingredients before they expire, and find something delicious to
                make.
              </p>
            </div>

            <a
              href="/inventory"
              className="inline-flex items-center justify-center rounded-xl bg-[#FD7979] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#EB6868]"
            >
              + Add groceries
            </a>
          </section>

          {/* Statistics */}
          <section className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-[#ECEAE3] bg-white p-6">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">Total items</p>
                <span className="rounded-lg bg-[#F0F3EA] p-2">🧺</span>
              </div>
              <p className="mt-4 text-3xl font-bold">
                {isLoadingInventory ? "..." : inventoryItems.length}
              </p>
              <p className="mt-2 text-xs text-gray-400">
                Items in your inventory
              </p>
            </div>

            <div className="rounded-2xl border border-[#ECEAE3] bg-white p-6">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">Expiring soon</p>
                <span className="rounded-lg bg-[#FFF2DF] p-2">⏳</span>
              </div>
              <p className="mt-4 text-3xl font-bold">
                {isLoadingExpiring ? "..." : expiringSoonCount}
              </p>
              <p className="mt-2 text-xs text-[#D69A51]">
                Within the next 3 days
              </p>
            </div>

            {/* Saved recipes */}
            <div className="rounded-2xl border border-[#ECEAE3] bg-white p-6">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">Saved recipes</p>
                <span className="rounded-lg bg-[#FCEBEC] p-2">♡</span>
              </div>
              <p className="mt-4 text-3xl font-bold">
                {isLoadingSavedRecipes
                  ? "..."
                  : savedRecipesError
                    ? "—"
                    : savedRecipes.length}
              </p>
              <p className="mt-2 text-xs text-gray-400">
                {savedRecipesError
                  ? "Unable to load saved recipes."
                  : "Recipes bookmarked"}
              </p>
            </div>

            {/* Food waste */}
            <div className="rounded-2xl border border-[#ECEAE3] bg-white p-6">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">Food waste</p>
                <span className="rounded-lg bg-[#EAF3E9] p-2">🌱</span>
              </div>
              <p className="mt-4 text-3xl font-bold">
                {isLoadingFoodWaste
                  ? "..."
                  : foodWasteError
                    ? "—"
                    : (foodWasteData?.totalEntries ?? 0)}
              </p>
              <p className="mt-2 text-xs text-[#6E9870]">
                {isLoadingFoodWaste
                  ? "Loading waste data..."
                  : foodWasteError
                    ? "Unable to load waste data."
                    : foodWasteSummary
                      ? `Wasted: ${foodWasteSummary}`
                      : "No food waste recorded yet."}
              </p>
            </div>
          </section>

          {/* Household members and invitation */}
          {household?.role === "owner" && (
            <section className="mt-8 rounded-2xl border border-[#ECEAE3] bg-white p-6 md:p-8">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-[#D47D6C]">
                    SHARE YOUR KITCHEN
                  </p>
                  <h3 className="mt-1 text-xl font-bold">Household Members</h3>
                  <p className="mt-1 text-sm text-gray-400">
                    Manage the people who share your kitchen.
                  </p>
                </div>
                <span className="w-fit rounded-full bg-[#F0F3EA] px-3 py-1.5 text-xs font-semibold text-[#53634B]">
                  Owner
                </span>
              </div>

              {/* Current members */}
              <div className="mt-6">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-gray-700">
                    Current members
                  </h4>
                  <span className="rounded-full bg-[#FAF9F6] px-3 py-1 text-xs text-gray-500">
                    {householdMembers.length}{" "}
                    {householdMembers.length === 1 ? "member" : "members"}
                  </span>
                </div>

                {membersLoading ? (
                  <p className="mt-4 text-sm text-gray-400">
                    Loading household members...
                  </p>
                ) : membersError ? (
                  <p className="mt-4 rounded-xl bg-[#FCE9E7] p-3 text-sm text-[#C76E64]">
                    Unable to load household members.
                  </p>
                ) : householdMembers.length === 0 ? (
                  <p className="mt-4 rounded-xl bg-[#FAF9F6] p-4 text-sm text-gray-500">
                    No household members found.
                  </p>
                ) : (
                  <div className="mt-4 divide-y divide-[#F0EEE9] rounded-xl border border-[#F0EEE9]">
                    {householdMembers.map((member) => (
                      <div
                        key={member.id}
                        className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FCEBEC] font-semibold text-[#D47D6C]">
                            {member.displayName.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-gray-800">
                              {member.displayName}
                            </p>
                            <p className="truncate text-xs text-gray-400">
                              {member.email}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 sm:justify-end">
                          <span
                            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                              member.role === "owner"
                                ? "bg-[#F0F3EA] text-[#53634B]"
                                : "bg-[#FFF4E5] text-[#B77A37]"
                            }`}
                          >
                            {member.role === "owner" ? "Owner" : "Member"}
                          </span>
                          <span className="text-xs text-gray-400">
                            Joined{" "}
                            {new Date(member.joinedAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Invite a member */}
              <div className="mt-8 border-t border-[#F0EEE9] pt-6">
                <h4 className="text-sm font-semibold text-gray-700">
                  Add a household member
                </h4>
                <p className="mt-1 text-sm text-gray-400">
                  Add another registered FridgeFriend user to your household.
                </p>

                <div className="mt-5 max-w-2xl">
                  <label
                    htmlFor="invite-email"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    User's email address
                  </label>

                  <div className="flex flex-col gap-3 sm:flex-row">
                    <input
                      id="invite-email"
                      type="email"
                      value={inviteEmail}
                      onChange={(event) => {
                        setInviteEmail(event.target.value);
                        setFoundUser(null);
                        setInviteMessage("");
                        setInviteError("");
                      }}
                      placeholder="Enter their FridgeFriend email"
                      className="min-w-0 flex-1 rounded-xl border border-[#E5E2DA] bg-[#FAF9F6] px-4 py-3 text-sm outline-none transition focus:border-[#FD7979] focus:ring-2 focus:ring-[#FD7979]/20"
                    />

                    <button
                      type="button"
                      onClick={handleFindUser}
                      disabled={findUser.isFetching || !inviteEmail.trim()}
                      className="rounded-xl bg-[#FD7979] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#EB6868] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {findUser.isFetching ? "Searching..." : "Find user"}
                    </button>
                  </div>

                  {foundUser && (
                    <div className="mt-5 flex flex-col justify-between gap-4 rounded-xl border border-[#DCE8D6] bg-[#F3F6EE] p-4 sm:flex-row sm:items-center">
                      <div>
                        <p className="text-sm font-semibold text-[#53634B]">
                          User found!
                        </p>
                        <p className="mt-1 text-sm text-gray-700">
                          {foundUser.displayName}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          Ready to add to your household
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={handleAddMember}
                        disabled={addMember.isPending}
                        className="rounded-xl bg-[#637B59] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#506848] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {addMember.isPending ? "Adding..." : "Add member"}
                      </button>
                    </div>
                  )}

                  {inviteMessage && (
                    <p className="mt-4 rounded-xl bg-[#F0F3EA] p-3 text-sm font-medium text-[#53634B]">
                      ✓ {inviteMessage}
                    </p>
                  )}

                  {inviteError && (
                    <p className="mt-4 rounded-xl bg-[#FCE9E7] p-3 text-sm text-[#C76E64]">
                      {inviteError}
                    </p>
                  )}

                  <p className="mt-4 text-xs leading-5 text-gray-400">
                    Only existing FridgeFriend users can be added. The person
                    you add will become a member of your household.
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Main dashboard sections */}
          <section className="mt-8 grid gap-6 xl:grid-cols-5">
            {/* Expiring items */}
            <div className="rounded-2xl border border-[#ECEAE3] bg-white p-6 xl:col-span-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold">Expiration alerts</h3>
                  <p className="mt-1 text-sm text-gray-400">
                    Use these ingredients before they're gone.
                  </p>
                </div>

                <a
                  href="/inventory"
                  className="text-sm font-semibold text-[#E57972] hover:underline"
                >
                  View all
                </a>
              </div>

              {isLoadingExpiring ? (
                <p className="py-10 text-center text-sm text-gray-400">
                  Checking expiration dates...
                </p>
              ) : expiringError ? (
                <p className="py-10 text-center text-sm text-red-500">
                  Unable to load expiration alerts.
                </p>
              ) : expiringItems.length === 0 ? (
                <div className="mt-6 rounded-xl bg-[#F3F6EE] p-6 text-center">
                  <p className="text-sm font-semibold text-[#53634B]">
                    Your groceries are looking fresh! 🌱
                  </p>
                  <p className="mt-1 text-xs text-[#77846F]">
                    No expired or soon-to-expire groceries.
                  </p>
                </div>
              ) : (
                <div className="mt-6 space-y-3">
                  {expiringItems.map((item) => {
                    const status = getExpirationStatus(item.expirationDate);

                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#F0EEE9] p-4"
                      >
                        <div className="flex items-center gap-4">
                          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F5F4F0] text-2xl">
                            {getCategoryEmoji(item.category)}
                          </div>

                          <div>
                            <p className="text-sm font-semibold">{item.name}</p>
                            <p className="mt-1 text-xs text-gray-400">
                              {item.category ?? "Uncategorized"} ·{" "}
                              {Number(item.quantity).toLocaleString()}{" "}
                              {item.unit}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ${getStatusStyle(status)}`}
                        >
                          {status}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Quick actions */}
            <div className="rounded-2xl border border-[#ECEAE3] bg-white p-6 xl:col-span-2">
              <h3 className="text-lg font-bold">Quick actions</h3>
              <p className="mt-1 text-sm text-gray-400">
                What would you like to do?
              </p>

              <div className="mt-6 space-y-3">
                <a
                  href="/inventory"
                  className="flex items-center gap-4 rounded-xl bg-[#FAF9F6] p-4 transition hover:bg-[#F3F1EB]"
                >
                  <span className="text-2xl">🛒</span>
                  <div>
                    <p className="text-sm font-semibold">Add groceries</p>
                    <p className="mt-1 text-xs text-gray-400">
                      Update your kitchen inventory
                    </p>
                  </div>
                  <span className="ml-auto text-gray-400">→</span>
                </a>

                <a
                  href="/recipes"
                  className="flex items-center gap-4 rounded-xl bg-[#FAF9F6] p-4 transition hover:bg-[#F3F1EB]"
                >
                  <span className="text-2xl">🍳</span>
                  <div>
                    <p className="text-sm font-semibold">Find a recipe</p>
                    <p className="mt-1 text-xs text-gray-400">
                      Cook with what you already have
                    </p>
                  </div>
                  <span className="ml-auto text-gray-400">→</span>
                </a>

                <a
                  href="/meal-planner"
                  className="flex items-center gap-4 rounded-xl bg-[#FAF9F6] p-4 transition hover:bg-[#F3F1EB]"
                >
                  <span className="text-2xl">📅</span>
                  <div>
                    <p className="text-sm font-semibold">Plan a meal</p>
                    <p className="mt-1 text-xs text-gray-400">
                      Organize your meals for the week
                    </p>
                  </div>
                  <span className="ml-auto text-gray-400">→</span>
                </a>
              </div>
            </div>
          </section>

          {/* Bottom banner */}
          <section className="mt-8 flex flex-col justify-between gap-4 rounded-2xl bg-[#EAF0E4] p-7 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-[#607455]">
                MAKE THE MOST OF YOUR GROCERIES
              </p>
              <h3 className="mt-2 text-xl font-bold text-[#354B35]">
                Your next favorite meal might already be in your fridge.
              </h3>
              <p className="mt-2 text-sm text-[#71816B]">
                Discover recipes based on the ingredients you have.
              </p>
            </div>

            <a
              href="/recipes"
              className="shrink-0 rounded-xl bg-[#637B59] px-5 py-3 text-center text-sm font-semibold text-white transition hover:bg-[#506848]"
            >
              Explore recipes →
            </a>
          </section>

          <footer className="py-8 text-center text-xs text-gray-400">
            FridgeFriend · A fresher way to manage food
          </footer>
        </div>
      </div>
    </main>
  );
}
