"use client";

import { Fragment, useState } from "react";

import CategoryIcon from "@/components/CategoryIcon";
import FormCard, { FormField, inputClassName } from "@/components/FormCard";
import { daysUntil, parseDateString } from "@/utils/dates";
import { formatQuantity } from "@/utils/format";
import { api } from "@/utils/trpc/api";

const CATEGORIES = [
  "Produce",
  "Dairy",
  "Meat",
  "Seafood",
  "Bakery",
  "Beverages",
  "Frozen",
  "Pantry",
  "Other",
];
const UNITS = [
  { value: "pieces", label: "Pieces" },
  { value: "bags", label: "Bags" },
  { value: "bottles", label: "Bottles" },
  { value: "cartons", label: "Cartons" },
  { value: "containers", label: "Containers" },
  { value: "loaves", label: "Loaves" },
  { value: "lbs", label: "Pounds" },
  { value: "oz", label: "Ounces" },
  { value: "g", label: "Grams" },
  { value: "kg", label: "Kilograms" },
  { value: "cups", label: "Cups" },
];
const LOCATIONS = ["Refrigerator", "Freezer", "Pantry", "Counter"];
const WASTE_REASONS = ["Expired", "Spoiled", "Leftovers", "Other"];

type GroceryDetails = {
  quantity: string;
  unit: string;
  location: string;
  purchaseDate: string;
  expirationDate: string;
};

const EMPTY_GROCERY = {
  name: "",
  category: "Produce",
  quantity: "1",
  unit: "pieces",
  location: "Refrigerator",
  purchaseDate: "",
  expirationDate: "",
};

function formatExpirationDate(date: string | null) {
  if (!date) return "Not specified";

  return parseDateString(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getExpirationStatus(date: string | null) {
  if (!date) return "No expiration date";

  const daysUntilExpiration = daysUntil(date);

  if (daysUntilExpiration < 0) return "Expired";
  if (daysUntilExpiration === 0) return "Expires today";
  if (daysUntilExpiration <= 3) return "Expiring soon";

  return "Fresh";
}

type GroceryDetailFieldsProps = {
  values: GroceryDetails;
  onChange: (values: GroceryDetails) => void;
};

function GroceryDetailFields({ values, onChange }: GroceryDetailFieldsProps) {
  const set = (field: keyof GroceryDetails, value: string) =>
    onChange({ ...values, [field]: value });

  return (
    <>
      <FormField label="Quantity">
        <input
          type="number"
          min="0.01"
          step="0.01"
          required
          value={values.quantity}
          onChange={(e) => set("quantity", e.target.value)}
          className={inputClassName}
        />
      </FormField>

      <FormField label="Unit">
        <select
          value={values.unit}
          onChange={(e) => set("unit", e.target.value)}
          className={inputClassName}
        >
          {UNITS.map((unit) => (
            <option key={unit.value} value={unit.value}>
              {unit.label}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Storage location">
        <select
          value={values.location}
          onChange={(e) => set("location", e.target.value)}
          className={inputClassName}
        >
          {LOCATIONS.map((location) => (
            <option key={location} value={location}>
              {location}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Purchase date">
        <input
          type="date"
          value={values.purchaseDate}
          onChange={(e) => set("purchaseDate", e.target.value)}
          className={inputClassName}
        />
      </FormField>

      <FormField label="Expiration date">
        <input
          type="date"
          value={values.expirationDate}
          onChange={(e) => set("expirationDate", e.target.value)}
          className={inputClassName}
        />
      </FormField>
    </>
  );
}

export default function InventoryClient() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const [showAddForm, setShowAddForm] = useState(false);
  const [newItem, setNewItem] = useState(EMPTY_GROCERY);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editItem, setEditItem] = useState<GroceryDetails>(EMPTY_GROCERY);

  const [wastingId, setWastingId] = useState<string | null>(null);
  const [wasteReason, setWasteReason] = useState("Expired");

  const utils = api.useUtils();

  const {
    data: inventoryItems = [],
    isLoading,
    error,
  } = api.inventory.list.useQuery();

  const { data: expiringItems = [], isLoading: isLoadingExpiring } =
    api.inventory.getExpiring.useQuery();

  const refreshInventory = async () => {
    await utils.inventory.list.invalidate();
    await utils.inventory.getExpiring.invalidate();
  };

  const createInventory = api.inventory.create.useMutation({
    onSuccess: async () => {
      await refreshInventory();
      setShowAddForm(false);
      setNewItem(EMPTY_GROCERY);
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

  function handleAddGrocery() {
    createInventory.mutate({
      ...newItem,
      quantity: Number(newItem.quantity),
      purchaseDate: newItem.purchaseDate || null,
      expirationDate: newItem.expirationDate || null,
    });
  }

  function startEditing(item: (typeof inventoryItems)[number]) {
    setEditingId(item.id);
    setEditItem({
      quantity: String(item.quantity),
      unit: item.unit,
      location: item.location ?? "Refrigerator",
      purchaseDate: item.purchaseDate ?? "",
      expirationDate: item.expirationDate ?? "",
    });
    setShowAddForm(false);
    setWastingId(null);
  }

  function handleUpdateGrocery() {
    if (!editingId) return;

    updateInventory.mutate({
      id: editingId,
      ...editItem,
      quantity: Number(editItem.quantity),
      purchaseDate: editItem.purchaseDate || null,
      expirationDate: editItem.expirationDate || null,
    });
  }

  function handleDeleteGrocery(id: string, name: string) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${name} from your inventory?`,
    );

    if (confirmed) deleteInventory.mutate({ id });
  }

  function handleMarkWasted(item: (typeof inventoryItems)[number]) {
    const confirmed = window.confirm(
      `Are you sure you want to discard all ${formatQuantity(item.quantity, item.unit)} of ${item.name}?`,
    );

    if (confirmed) markWasted.mutate({ id: item.id, reason: wasteReason });
  }

  const categories = [
    "All",
    ...new Set(
      inventoryItems
        .map((item) => item.category)
        .filter((category): category is string => Boolean(category)),
    ),
  ];

  const filteredGroceries = inventoryItems.filter(
    (item) =>
      item.name.toLowerCase().includes(search.toLowerCase()) &&
      (category === "All" || item.category === category),
  );

  if (isLoading) {
    return (
      <p className="py-20 text-center text-gray-500">
        Loading your groceries...
      </p>
    );
  }

  if (error) {
    return (
      <p className="py-20 text-center text-red-600">
        Unable to load your inventory. Please try again.
      </p>
    );
  }

  return (
    <>
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">My Inventory</h2>
        </div>

        <button
          onClick={() => {
            setShowAddForm(!showAddForm);
            setEditingId(null);
            setWastingId(null);
          }}
          className="rounded-xl bg-coral-500 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-coral-600"
        >
          {showAddForm ? "Cancel" : "+ Add groceries"}
        </button>
      </div>

      {showAddForm && (
        <FormCard
          title="Add groceries"
          onSubmit={handleAddGrocery}
          onCancel={() => setShowAddForm(false)}
          submitLabel="Save grocery"
          pendingLabel="Adding..."
          pending={createInventory.isPending}
          error={createInventory.error?.message}
        >
          <FormField label="Grocery name">
            <input
              type="text"
              required
              value={newItem.name}
              onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
              placeholder="e.g. Avocados"
              className={inputClassName}
            />
          </FormField>

          <FormField label="Category">
            <select
              value={newItem.category}
              onChange={(e) =>
                setNewItem({ ...newItem, category: e.target.value })
              }
              className={inputClassName}
            >
              {CATEGORIES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </FormField>

          <GroceryDetailFields
            values={newItem}
            onChange={(details) => setNewItem({ ...newItem, ...details })}
          />
        </FormCard>
      )}

      <section className="mt-8 grid gap-5 sm:grid-cols-3">
        <div className="rounded-2xl border border-cream-400 bg-white p-5">
          <p className="text-sm text-gray-500">Total items</p>
          <p className="mt-2 text-2xl font-bold">{inventoryItems.length}</p>
        </div>

        <div className="rounded-2xl border border-cream-400 bg-white p-5">
          <p className="text-sm text-gray-500">Expiring soon</p>
          <p className="mt-2 text-2xl font-bold text-honey-500">
            {isLoadingExpiring
              ? "..."
              : expiringItems.filter((item) => {
                  const status = getExpirationStatus(item.expirationDate);
                  return (
                    status === "Expires today" || status === "Expiring soon"
                  );
                }).length}
          </p>
        </div>

        <div className="rounded-2xl border border-cream-400 bg-white p-5">
          <p className="text-sm text-gray-500">Categories</p>
          <p className="mt-2 text-2xl font-bold">{categories.length - 1}</p>
        </div>
      </section>

      <section className="mt-8 rounded-2xl border border-cream-400 bg-white p-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-lg font-bold">Expiration Alerts</h3>
          </div>

          <span className="w-fit rounded-full bg-honey-50 px-3 py-1.5 text-xs font-semibold text-honey-600">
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
          <div className="mt-5 rounded-xl bg-sage-50 p-5 text-center">
            <p className="text-sm font-semibold text-sage-700">
              Your groceries are looking fresh! 🌱
            </p>
            <p className="mt-1 text-xs text-sage-500">
              No expired or soon-to-expire groceries.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {expiringItems.map((item) => {
              const status = getExpirationStatus(item.expirationDate);

              const statusStyle =
                status === "Expired"
                  ? "bg-coral-150 text-coral-800"
                  : status === "Expires today"
                    ? "bg-coral-50 text-coral-650"
                    : "bg-honey-50 text-honey-600";

              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-cream-300 p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-3">
                    <CategoryIcon category={item.category} />

                    <div>
                      <p className="text-sm font-semibold">{item.name}</p>
                      <p className="mt-1 text-xs text-gray-400">
                        {formatQuantity(item.quantity, item.unit)}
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
                      className={`inline-block rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap ${statusStyle}`}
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

      <section className="mt-8 rounded-2xl border border-cream-400 bg-white p-6">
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
            className="w-full rounded-xl border border-cream-500 bg-cream-50 px-4 py-2.5 text-sm transition outline-none focus:border-coral-500 lg:w-64"
          />
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {categories.map((item) => (
            <button
              key={item}
              onClick={() => setCategory(item)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                category === item
                  ? "bg-coral-500 text-white"
                  : "bg-cream-100 text-gray-500 hover:bg-cream-400"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[950px] text-left">
            <thead>
              <tr className="border-b border-cream-300 text-xs text-gray-400">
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
                  <Fragment key={item.id}>
                    <tr className="border-b border-cream-150 last:border-0">
                      <td className="py-4">
                        <div className="flex items-center gap-3">
                          <CategoryIcon category={item.category} />
                          <div>
                            <p className="text-sm font-semibold">{item.name}</p>
                            <p className="mt-1 text-xs text-gray-400">
                              {item.category ?? "Uncategorized"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 text-sm text-gray-600">
                        {formatQuantity(item.quantity, item.unit)}
                      </td>

                      <td className="py-4 text-sm text-gray-600">
                        {item.location ?? "Not specified"}
                      </td>

                      <td className="py-4 text-sm text-gray-600">
                        {formatExpirationDate(item.expirationDate)}
                      </td>

                      <td className="py-4">
                        <span
                          className={`inline-block rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                            status === "Fresh"
                              ? "bg-leaf-50 text-leaf-600"
                              : status === "Expires today" ||
                                  status === "Expired"
                                ? "bg-coral-150 text-coral-800"
                                : "bg-honey-50 text-honey-600"
                          }`}
                        >
                          {status}
                        </span>
                      </td>

                      <td className="py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() =>
                              editingId === item.id
                                ? setEditingId(null)
                                : startEditing(item)
                            }
                            className="rounded-lg border border-cream-500 px-3 py-2 text-xs font-semibold text-gray-600 transition hover:border-coral-500 hover:text-coral-650"
                          >
                            {editingId === item.id ? "Cancel" : "Edit"}
                          </button>

                          <button
                            onClick={() => {
                              setWastingId(
                                wastingId === item.id ? null : item.id,
                              );
                              setWasteReason("Expired");
                              setEditingId(null);
                            }}
                            className="rounded-lg border border-honey-200 px-3 py-2 text-xs font-semibold text-honey-700 transition hover:bg-honey-50"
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
                          <div className="mt-3 min-w-48 rounded-xl border border-cream-500 bg-cream-50 p-3">
                            <label className="mb-2 block text-xs font-semibold text-gray-600">
                              Why are you discarding this?
                            </label>

                            <select
                              value={wasteReason}
                              onChange={(e) => setWasteReason(e.target.value)}
                              className="w-full rounded-lg border border-cream-500 bg-white px-3 py-2 text-xs outline-none focus:border-coral-500"
                            >
                              {WASTE_REASONS.map((reason) => (
                                <option key={reason} value={reason}>
                                  {reason}
                                </option>
                              ))}
                            </select>

                            <button
                              onClick={() => handleMarkWasted(item)}
                              disabled={markWasted.isPending}
                              className="mt-3 w-full rounded-lg bg-coral-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-coral-600 disabled:cursor-not-allowed disabled:opacity-60"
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

                    {editingId === item.id && (
                      <tr className="border-b border-cream-150 last:border-0">
                        <td colSpan={6} className="pb-4">
                          <FormCard
                            className=""
                            title={`Edit ${item.name}`}
                            onSubmit={handleUpdateGrocery}
                            onCancel={() => setEditingId(null)}
                            submitLabel="Save changes"
                            pendingLabel="Saving..."
                            pending={updateInventory.isPending}
                            error={updateInventory.error?.message}
                          >
                            <GroceryDetailFields
                              values={editItem}
                              onChange={setEditItem}
                            />
                          </FormCard>
                        </td>
                      </tr>
                    )}
                  </Fragment>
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
    </>
  );
}
