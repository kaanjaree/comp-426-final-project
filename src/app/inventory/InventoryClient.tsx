
"use client";

import { useState } from "react";
import ProfileMenu from "@/components/ProfileMenu";
import { api } from "@/utils/trpc/api";

function formatExpirationDate(date: Date | null) {
  if (!date) return "Not specified";

  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDateInput(date: Date | null) {
  if (!date) return "";

  const value = new Date(date);
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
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
  if (daysUntilExpiration === 0) return "Expires today";
  if (daysUntilExpiration <= 3) return "Expiring soon";

  return "Fresh";
}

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

export default function InventoryClient() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  // Add grocery form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState("Produce");
  const [newQuantity, setNewQuantity] = useState("1");
  const [newUnit, setNewUnit] = useState("pieces");
  const [newLocation, setNewLocation] = useState("Refrigerator");
  const [newPurchaseDate, setNewPurchaseDate] = useState("");
  const [newExpirationDate, setNewExpirationDate] = useState("");

  // Edit grocery form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editQuantity, setEditQuantity] = useState("1");
  const [editUnit, setEditUnit] = useState("pieces");
  const [editLocation, setEditLocation] = useState("Refrigerator");
  const [editPurchaseDate, setEditPurchaseDate] = useState("");
  const [editExpirationDate, setEditExpirationDate] = useState("");

  // Food waste form state
  const [wastingId, setWastingId] = useState<string | null>(null);
  const [wasteReason, setWasteReason] = useState("Expired");

  const utils = api.useUtils();

  const refreshInventory = async () => {
    await Promise.all([
      utils.inventory.list.invalidate(),
      utils.inventory.getExpiring.invalidate(),
    ]);
  };

  const createInventory = api.inventory.create.useMutation({
    onSuccess: async () => {
      await refreshInventory();

      setShowAddForm(false);
      setNewName("");
      setNewCategory("Produce");
      setNewQuantity("1");
      setNewUnit("pieces");
      setNewLocation("Refrigerator");
      setNewPurchaseDate("");
      setNewExpirationDate("");
    },
  });

  const updateInventory = api.inventory.update.useMutation({
    onSuccess: async () => {
      await refreshInventory();
      setEditingId(null);
    },
  });

  const deleteInventory = api.inventory.delete.useMutation({
    onSuccess: async () => {
      await refreshInventory();
      setEditingId(null);
    },
  });

  const markWasted = api.inventory.markWasted.useMutation({
    onSuccess: async () => {
      await refreshInventory();
      setWastingId(null);
      setWasteReason("Expired");
    },
  });

  function handleAddGrocery(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    createInventory.mutate({
      name: newName,
      category: newCategory,
      quantity: Number(newQuantity),
      unit: newUnit,
      location: newLocation,
      purchaseDate: newPurchaseDate ? new Date(newPurchaseDate) : null,
      expirationDate: newExpirationDate
        ? new Date(newExpirationDate)
        : null,
    });
  }

  function startEditing(item: (typeof inventoryItems)[number]) {
    setEditingId(item.id);
    setEditQuantity(String(item.quantity));
    setEditUnit(item.unit);
    setEditLocation(item.location ?? "Refrigerator");
    setEditPurchaseDate(formatDateInput(item.purchaseDate));
    setEditExpirationDate(formatDateInput(item.expirationDate));
    setShowAddForm(false);
    setWastingId(null);
  }

  function handleUpdateGrocery(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editingId) return;

    updateInventory.mutate({
      id: editingId,
      quantity: Number(editQuantity),
      unit: editUnit,
      location: editLocation,
      purchaseDate: editPurchaseDate
        ? new Date(editPurchaseDate)
        : null,
      expirationDate: editExpirationDate
        ? new Date(editExpirationDate)
        : null,
    });
  }

  function handleDeleteGrocery(id: string, name: string) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${name} from your inventory?`,
    );

    if (!confirmed) return;

    deleteInventory.mutate({ id });
  }

  function handleMarkWasted(
    item: (typeof inventoryItems)[number],
  ) {
    const confirmed = window.confirm(
      `Are you sure you want to discard all ${Number(item.quantity).toLocaleString()} ${item.unit} of ${item.name}?`,
    );

    if (!confirmed) return;

    markWasted.mutate({
      id: item.id,
      reason: wasteReason,
    });
  }

  const {
    data: inventoryItems = [],
    isLoading,
    error,
  } = api.inventory.list.useQuery();

  const {
    data: expiringItems = [],
    isLoading: isLoadingExpiring,
  } = api.inventory.getExpiring.useQuery();

  const categories = [
    "All",
    ...Array.from(
      new Set(
        inventoryItems
          .map((item) => item.category)
          .filter((category): category is string => Boolean(category)),
      ),
    ),
  ];

  const filteredGroceries = inventoryItems.filter((item) => {
    const matchesSearch = item.name
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesCategory =
      category === "All" || item.category === category;

    return matchesSearch && matchesCategory;
  });

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FAF9F6]">
        <p className="text-gray-500">Loading your groceries...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FAF9F6]">
        <p className="text-red-600">
          Unable to load your inventory. Please try again.
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FAF9F6] text-[#292D29]">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 hidden h-screen w-64 flex-col border-r border-[#EAE8E1] bg-white px-6 py-8 md:flex">
        <a href="/" className="mb-12 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FD7979] text-xl">
            🥬
          </div>
          <div>
            <h1 className="text-xl font-bold">FridgeFriend</h1>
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
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-600 hover:bg-gray-50"
          >
            ▦ Dashboard
          </a>
          <a
            href="/inventory"
            className="flex items-center gap-3 rounded-xl bg-[#FFF0ED] px-4 py-3 text-sm font-semibold text-[#E66F6F]"
          >
            ▤ My Inventory
          </a>
          <a
            href="/recipes"
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-600 hover:bg-gray-50"
          >
            ♨ Recipes
          </a>
          <a
            href="/meal-planner"
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-600 hover:bg-gray-50"
          >
            ▣ Meal Planner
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

      <div className="md:ml-64">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-[#EAE8E1] bg-white px-6 py-5 md:px-10">
          <div>
            <p className="text-xs text-gray-400">HOUSEHOLD WORKSPACE</p>
            <p className="mt-1 text-sm font-semibold">My Kitchen</p>
          </div>
          <ProfileMenu />
        </header>

        <div className="mx-auto max-w-7xl px-6 py-10 md:px-10">
          {/* Page heading */}
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-medium text-[#D47D6C]">
                YOUR KITCHEN
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight">
                My Inventory
              </h2>
              <p className="mt-2 text-sm text-gray-500">
                Manage your groceries and keep track of expiration dates.
              </p>
            </div>

            <button
              onClick={() => {
                setShowAddForm(!showAddForm);
                setEditingId(null);
                setWastingId(null);
              }}
              className="rounded-xl bg-[#FD7979] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#EB6868]"
            >
              {showAddForm ? "Cancel" : "+ Add groceries"}
            </button>
          </div>

          {/* Add grocery form */}
          {showAddForm && (
            <section className="mt-8 rounded-2xl border border-[#ECEAE3] bg-white p-6">
              <h3 className="text-lg font-bold">Add groceries</h3>
              <p className="mt-1 text-sm text-gray-400">
                Add an item to your household inventory.
              </p>

              <form onSubmit={handleAddGrocery} className="mt-6">
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Grocery name
                    </label>
                    <input
                      type="text"
                      required
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="e.g. Avocados"
                      className="w-full rounded-xl border border-[#EAE8E1] bg-[#FAF9F6] px-4 py-3 text-sm outline-none focus:border-[#FD7979]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Category
                    </label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      className="w-full rounded-xl border border-[#EAE8E1] bg-[#FAF9F6] px-4 py-3 text-sm outline-none focus:border-[#FD7979]"
                    >
                      <option value="Produce">Produce</option>
                      <option value="Dairy">Dairy</option>
                      <option value="Meat">Meat</option>
                      <option value="Seafood">Seafood</option>
                      <option value="Bakery">Bakery</option>
                      <option value="Beverages">Beverages</option>
                      <option value="Frozen">Frozen</option>
                      <option value="Pantry">Pantry</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Quantity
                    </label>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      value={newQuantity}
                      onChange={(e) => setNewQuantity(e.target.value)}
                      className="w-full rounded-xl border border-[#EAE8E1] bg-[#FAF9F6] px-4 py-3 text-sm outline-none focus:border-[#FD7979]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Unit
                    </label>
                    <select
                      value={newUnit}
                      onChange={(e) => setNewUnit(e.target.value)}
                      className="w-full rounded-xl border border-[#EAE8E1] bg-[#FAF9F6] px-4 py-3 text-sm outline-none focus:border-[#FD7979]"
                    >
                      <option value="pieces">Pieces</option>
                      <option value="bags">Bags</option>
                      <option value="bottles">Bottles</option>
                      <option value="cartons">Cartons</option>
                      <option value="containers">Containers</option>
                      <option value="loaves">Loaves</option>
                      <option value="lbs">Pounds</option>
                      <option value="oz">Ounces</option>
                      <option value="g">Grams</option>
                      <option value="kg">Kilograms</option>
                      <option value="cups">Cups</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Storage location
                    </label>
                    <select
                      value={newLocation}
                      onChange={(e) => setNewLocation(e.target.value)}
                      className="w-full rounded-xl border border-[#EAE8E1] bg-[#FAF9F6] px-4 py-3 text-sm outline-none focus:border-[#FD7979]"
                    >
                      <option value="Refrigerator">Refrigerator</option>
                      <option value="Freezer">Freezer</option>
                      <option value="Pantry">Pantry</option>
                      <option value="Counter">Counter</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Purchase date
                    </label>
                    <input
                      type="date"
                      value={newPurchaseDate}
                      onChange={(e) => setNewPurchaseDate(e.target.value)}
                      className="w-full rounded-xl border border-[#EAE8E1] bg-[#FAF9F6] px-4 py-3 text-sm outline-none focus:border-[#FD7979]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Expiration date
                    </label>
                    <input
                      type="date"
                      value={newExpirationDate}
                      onChange={(e) => setNewExpirationDate(e.target.value)}
                      className="w-full rounded-xl border border-[#EAE8E1] bg-[#FAF9F6] px-4 py-3 text-sm outline-none focus:border-[#FD7979]"
                    />
                  </div>
                </div>

                {createInventory.error && (
                  <p className="mt-4 text-sm text-red-600">
                    {createInventory.error.message}
                  </p>
                )}

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="rounded-xl border border-[#EAE8E1] px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={createInventory.isPending}
                    className="rounded-xl bg-[#FD7979] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#EB6868] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {createInventory.isPending ? "Adding..." : "Save grocery"}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* Edit grocery form */}
          {editingId && (
            <section className="mt-8 rounded-2xl border border-[#ECEAE3] bg-white p-6">
              <h3 className="text-lg font-bold">Edit grocery</h3>
              <p className="mt-1 text-sm text-gray-400">
                Update the quantity, unit, storage location, or dates.
              </p>

              <form onSubmit={handleUpdateGrocery} className="mt-6">
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Quantity
                    </label>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      value={editQuantity}
                      onChange={(e) => setEditQuantity(e.target.value)}
                      className="w-full rounded-xl border border-[#EAE8E1] bg-[#FAF9F6] px-4 py-3 text-sm outline-none focus:border-[#FD7979]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Unit
                    </label>
                    <select
                      value={editUnit}
                      onChange={(e) => setEditUnit(e.target.value)}
                      className="w-full rounded-xl border border-[#EAE8E1] bg-[#FAF9F6] px-4 py-3 text-sm outline-none focus:border-[#FD7979]"
                    >
                      <option value="pieces">Pieces</option>
                      <option value="bags">Bags</option>
                      <option value="bottles">Bottles</option>
                      <option value="cartons">Cartons</option>
                      <option value="containers">Containers</option>
                      <option value="loaves">Loaves</option>
                      <option value="lbs">Pounds</option>
                      <option value="oz">Ounces</option>
                      <option value="g">Grams</option>
                      <option value="kg">Kilograms</option>
                      <option value="cups">Cups</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Storage location
                    </label>
                    <select
                      value={editLocation}
                      onChange={(e) => setEditLocation(e.target.value)}
                      className="w-full rounded-xl border border-[#EAE8E1] bg-[#FAF9F6] px-4 py-3 text-sm outline-none focus:border-[#FD7979]"
                    >
                      <option value="Refrigerator">Refrigerator</option>
                      <option value="Freezer">Freezer</option>
                      <option value="Pantry">Pantry</option>
                      <option value="Counter">Counter</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Purchase date
                    </label>
                    <input
                      type="date"
                      value={editPurchaseDate}
                      onChange={(e) => setEditPurchaseDate(e.target.value)}
                      className="w-full rounded-xl border border-[#EAE8E1] bg-[#FAF9F6] px-4 py-3 text-sm outline-none focus:border-[#FD7979]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Expiration date
                    </label>
                    <input
                      type="date"
                      value={editExpirationDate}
                      onChange={(e) => setEditExpirationDate(e.target.value)}
                      className="w-full rounded-xl border border-[#EAE8E1] bg-[#FAF9F6] px-4 py-3 text-sm outline-none focus:border-[#FD7979]"
                    />
                  </div>
                </div>

                {updateInventory.error && (
                  <p className="mt-4 text-sm text-red-600">
                    {updateInventory.error.message}
                  </p>
                )}

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="rounded-xl border border-[#EAE8E1] px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={updateInventory.isPending}
                    className="rounded-xl bg-[#FD7979] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#EB6868] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {updateInventory.isPending ? "Saving..." : "Save changes"}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* Summary cards */}
          <section className="mt-8 grid gap-5 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#ECEAE3] bg-white p-5">
              <p className="text-sm text-gray-500">Total items</p>
              <p className="mt-2 text-2xl font-bold">
                {inventoryItems.length}
              </p>
            </div>

            <div className="rounded-2xl border border-[#ECEAE3] bg-white p-5">
              <p className="text-sm text-gray-500">Expiring soon</p>
              <p className="mt-2 text-2xl font-bold text-[#D69A51]">
                {isLoadingExpiring
                  ? "..."
                  : expiringItems.filter((item) => {
                      const status = getExpirationStatus(item.expirationDate);
                      return (
                        status === "Expires today" ||
                        status === "Expiring soon"
                      );
                    }).length}
              </p>
            </div>

            <div className="rounded-2xl border border-[#ECEAE3] bg-white p-5">
              <p className="text-sm text-gray-500">Categories</p>
              <p className="mt-2 text-2xl font-bold">
                {categories.length - 1}
              </p>
            </div>
          </section>

          {/* Expiration Alerts */}
          <section className="mt-8 rounded-2xl border border-[#ECEAE3] bg-white p-6">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-lg font-bold">Expiration Alerts</h3>
                <p className="mt-1 text-sm text-gray-400">
                  Keep an eye on groceries that need your attention.
                </p>
              </div>

              <span className="w-fit rounded-full bg-[#FFF4E5] px-3 py-1.5 text-xs font-semibold text-[#B77A37]">
                {isLoadingExpiring
                  ? "Loading..."
                  : `${expiringItems.length} items need attention`}
              </span>
            </div>

            {isLoadingExpiring ? (
              <p className="py-8 text-center text-sm text-gray-400">
                Checking expiration dates...
              </p>
            ) : expiringItems.length === 0 ? (
              <div className="mt-5 rounded-xl bg-[#F3F6EE] p-5 text-center">
                <p className="text-sm font-semibold text-[#53634B]">
                  Your groceries are looking fresh! 🌱
                </p>
                <p className="mt-1 text-xs text-[#77846F]">
                  No expired or soon-to-expire groceries.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {expiringItems.map((item) => {
                  const status = getExpirationStatus(item.expirationDate);

                  const statusStyle =
                    status === "Expired"
                      ? "bg-[#FCE9E7] text-[#C76E64]"
                      : status === "Expires today"
                        ? "bg-[#FFF0ED] text-[#E66F6F]"
                        : "bg-[#FFF4E5] text-[#B77A37]";

                  return (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-[#F0EEE9] p-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5F4F0] text-xl">
                          {getCategoryEmoji(item.category)}
                        </span>

                        <div>
                          <p className="text-sm font-semibold">
                            {item.name}
                          </p>
                          <p className="mt-1 text-xs text-gray-400">
                            {Number(item.quantity).toLocaleString()} {item.unit}
                            {" · "}
                            {item.location ?? "Not specified"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 sm:justify-end">
                        <span className="text-xs text-gray-500">
                          {formatExpirationDate(item.expirationDate)}
                        </span>

                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-medium ${statusStyle}`}
                        >
                          {status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Inventory table */}
          <section className="mt-8 rounded-2xl border border-[#ECEAE3] bg-white p-6">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div>
                <h3 className="text-lg font-bold">All groceries</h3>
                <p className="mt-1 text-sm text-gray-400">
                  {filteredGroceries.length} items displayed
                </p>
              </div>

              <input
                type="text"
                placeholder="Search groceries..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-[#EAE8E1] bg-[#FAF9F6] px-4 py-2.5 text-sm outline-none transition focus:border-[#FD7979] lg:w-64"
              />
            </div>

            {/* Category filters */}
            <div className="mt-6 flex flex-wrap gap-2">
              {categories.map((item) => (
                <button
                  key={item}
                  onClick={() => setCategory(item)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                    category === item
                      ? "bg-[#FD7979] text-white"
                      : "bg-[#F5F4F0] text-gray-500 hover:bg-[#ECEAE3]"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>

            {/* Grocery rows */}
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[950px] text-left">
                <thead>
                  <tr className="border-b border-[#F0EEE9] text-xs text-gray-400">
                    <th className="pb-4 font-medium">ITEM</th>
                    <th className="pb-4 font-medium">QUANTITY</th>
                    <th className="pb-4 font-medium">LOCATION</th>
                    <th className="pb-4 font-medium">EXPIRATION</th>
                    <th className="pb-4 font-medium">STATUS</th>
                    <th className="pb-4 font-medium">ACTION</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredGroceries.map((item) => {
                    const status = getExpirationStatus(item.expirationDate);

                    return (
                      <tr
                        key={item.id}
                        className="border-b border-[#F5F3EF] last:border-0"
                      >
                        <td className="py-4">
                          <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5F4F0] text-xl">
                              {getCategoryEmoji(item.category)}
                            </span>
                            <div>
                              <p className="text-sm font-semibold">
                                {item.name}
                              </p>
                              <p className="mt-1 text-xs text-gray-400">
                                {item.category ?? "Uncategorized"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-4 text-sm text-gray-600">
                          {Number(item.quantity).toLocaleString()} {item.unit}
                        </td>

                        <td className="py-4 text-sm text-gray-600">
                          {item.location ?? "Not specified"}
                        </td>

                        <td className="py-4 text-sm text-gray-600">
                          {formatExpirationDate(item.expirationDate)}
                        </td>

                        <td className="py-4">
                          <span
                            className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                              status === "Fresh"
                                ? "bg-[#EDF4EA] text-[#66835D]"
                                : status === "Expires today" ||
                                    status === "Expired"
                                  ? "bg-[#FCE9E7] text-[#C76E64]"
                                  : "bg-[#FFF4E5] text-[#B77A37]"
                            }`}
                          >
                            {status}
                          </span>
                        </td>

                        <td className="py-4">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => startEditing(item)}
                              className="rounded-lg border border-[#EAE8E1] px-3 py-2 text-xs font-semibold text-gray-600 transition hover:border-[#FD7979] hover:text-[#E66F6F]"
                            >
                              Edit
                            </button>

                            <button
                              onClick={() => {
                                setWastingId(
                                  wastingId === item.id ? null : item.id,
                                );
                                setWasteReason("Expired");
                                setEditingId(null);
                              }}
                              className="rounded-lg border border-[#E8DCCB] px-3 py-2 text-xs font-semibold text-[#A47748] transition hover:bg-[#FFF4E5]"
                            >
                              {wastingId === item.id ? "Cancel" : "Waste"}
                            </button>

                            <button
                              onClick={() =>
                                handleDeleteGrocery(item.id, item.name)
                              }
                              disabled={deleteInventory.isPending}
                              className="rounded-lg border border-red-100 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {deleteInventory.isPending
                                ? "Deleting..."
                                : "Delete"}
                            </button>
                          </div>

                          {wastingId === item.id && (
                            <div className="mt-3 min-w-48 rounded-xl border border-[#EAE8E1] bg-[#FAF9F6] p-3">
                              <label className="mb-2 block text-xs font-semibold text-gray-600">
                                Why are you discarding this?
                              </label>

                              <select
                                value={wasteReason}
                                onChange={(e) =>
                                  setWasteReason(e.target.value)
                                }
                                className="w-full rounded-lg border border-[#EAE8E1] bg-white px-3 py-2 text-xs outline-none focus:border-[#FD7979]"
                              >
                                <option value="Expired">Expired</option>
                                <option value="Spoiled">Spoiled</option>
                                <option value="Leftovers">Leftovers</option>
                                <option value="Other">Other</option>
                              </select>

                              <button
                                onClick={() => handleMarkWasted(item)}
                                disabled={markWasted.isPending}
                                className="mt-3 w-full rounded-lg bg-[#FD7979] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#EB6868] disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                {markWasted.isPending
                                  ? "Recording..."
                                  : "Confirm waste"}
                              </button>

                              {markWasted.error && (
                                <p className="mt-2 text-xs text-red-600">
                                  {markWasted.error.message}
                                </p>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {deleteInventory.error && (
                <p className="mt-4 text-sm text-red-600">
                  Unable to delete grocery: {deleteInventory.error.message}
                </p>
              )}

              {markWasted.error && !wastingId && (
                <p className="mt-4 text-sm text-red-600">
                  Unable to record food waste: {markWasted.error.message}
                </p>
              )}

              {filteredGroceries.length === 0 && (
                <p className="py-10 text-center text-sm text-gray-400">
                  {inventoryItems.length === 0
                    ? "Your inventory is empty. Add groceries to get started!"
                    : "No groceries found. Try another search or category."}
                </p>
              )}
            </div>
          </section>

          <footer className="py-8 text-center text-xs text-gray-400">
            FridgeFriend · A fresher way to manage food
          </footer>
        </div>
      </div>
    </main>
  );
}
