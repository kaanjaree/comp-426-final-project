
"use client";

import { useState } from "react";

const groceries = [
  { id: 1, name: "Avocados", category: "Produce", quantity: "3 pieces", location: "Refrigerator", expiration: "Nov 29, 2026", status: "Expiring soon", emoji: "🥑" },
  { id: 2, name: "Whole Milk", category: "Dairy", quantity: "1 carton", location: "Refrigerator", expiration: "Nov 29, 2026", status: "Expiring soon", emoji: "🥛" },
  { id: 3, name: "Strawberries", category: "Produce", quantity: "1 container", location: "Refrigerator", expiration: "Nov 30, 2026", status: "Fresh", emoji: "🍓" },
  { id: 4, name: "Eggs", category: "Dairy", quantity: "12 pieces", location: "Refrigerator", expiration: "Dec 5, 2026", status: "Fresh", emoji: "🥚" },
  { id: 5, name: "Spinach", category: "Produce", quantity: "1 bag", location: "Refrigerator", expiration: "Nov 28, 2026", status: "Expires today", emoji: "🥬" },
  { id: 6, name: "Chicken Breast", category: "Meat", quantity: "2 pieces", location: "Freezer", expiration: "Dec 10, 2026", status: "Fresh", emoji: "🍗" },
  { id: 7, name: "Orange Juice", category: "Beverages", quantity: "1 bottle", location: "Refrigerator", expiration: "Dec 8, 2026", status: "Fresh", emoji: "🍊" },
  { id: 8, name: "Bread", category: "Bakery", quantity: "1 loaf", location: "Pantry", expiration: "Dec 2, 2026", status: "Fresh", emoji: "🍞" },
];

const categories = ["All", "Produce", "Dairy", "Meat", "Beverages", "Bakery"];

export default function InventoryPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const filteredGroceries = groceries.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = category === "All" || item.category === category;
    return matchesSearch && matchesCategory;
  });

  return (
    <main className="min-h-screen bg-[#FAF9F6] text-[#292D29]">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 hidden h-screen w-64 flex-col border-r border-[#EAE8E1] bg-white px-6 py-8 md:flex">
        <a href="/" className="mb-12 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FD7979] text-xl">🥬</div>
          <div>
            <h1 className="text-xl font-bold">FridgeFriend</h1>
            <p className="text-xs text-gray-400">A fresher way to manage food</p>
          </div>
        </a>

        <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-widest text-gray-400">Workspace</p>

        <nav className="space-y-2">
          <a href="/" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-600 hover:bg-gray-50">▦ Dashboard</a>
          <a href="/inventory" className="flex items-center gap-3 rounded-xl bg-[#FFF0ED] px-4 py-3 text-sm font-semibold text-[#E66F6F]">▤ My Inventory</a>
          <a href="/recipes" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-600 hover:bg-gray-50">♨ Recipes</a>
          <a href="/meal-planner" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-600 hover:bg-gray-50">▣ Meal Planner</a>
        </nav>

        <div className="mt-auto rounded-2xl bg-[#F3F6EE] p-5">
          <p className="text-sm font-semibold text-[#53634B]">A little less waste 🌱</p>
          <p className="mt-2 text-xs leading-5 text-[#77846F]">Keep track of what you have and make the most of every ingredient.</p>
        </div>
      </aside>

      <div className="md:ml-64">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-[#EAE8E1] bg-white px-6 py-5 md:px-10">
          <div>
            <p className="text-xs text-gray-400">HOUSEHOLD WORKSPACE</p>
            <p className="mt-1 text-sm font-semibold">My Kitchen</p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FCE5DB] font-semibold text-[#BD7660]">M</div>
        </header>

        <div className="mx-auto max-w-7xl px-6 py-10 md:px-10">
          {/* Page heading */}
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-medium text-[#D47D6C]">YOUR KITCHEN</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight">My Inventory</h2>
              <p className="mt-2 text-sm text-gray-500">Manage your groceries and keep track of expiration dates.</p>
            </div>
            <button className="rounded-xl bg-[#FD7979] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#EB6868]">
              + Add groceries
            </button>
          </div>

          {/* Summary cards */}
          <section className="mt-8 grid gap-5 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#ECEAE3] bg-white p-5">
              <p className="text-sm text-gray-500">Total items</p>
              <p className="mt-2 text-2xl font-bold">24</p>
            </div>
            <div className="rounded-2xl border border-[#ECEAE3] bg-white p-5">
              <p className="text-sm text-gray-500">Expiring soon</p>
              <p className="mt-2 text-2xl font-bold text-[#D69A51]">3</p>
            </div>
            <div className="rounded-2xl border border-[#ECEAE3] bg-white p-5">
              <p className="text-sm text-gray-500">Categories</p>
              <p className="mt-2 text-2xl font-bold">5</p>
            </div>
          </section>

          {/* Inventory table */}
          <section className="mt-8 rounded-2xl border border-[#ECEAE3] bg-white p-6">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div>
                <h3 className="text-lg font-bold">All groceries</h3>
                <p className="mt-1 text-sm text-gray-400">{filteredGroceries.length} items displayed</p>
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
              <table className="w-full min-w-[650px] text-left">
                <thead>
                  <tr className="border-b border-[#F0EEE9] text-xs text-gray-400">
                    <th className="pb-4 font-medium">ITEM</th>
                    <th className="pb-4 font-medium">QUANTITY</th>
                    <th className="pb-4 font-medium">LOCATION</th>
                    <th className="pb-4 font-medium">EXPIRATION</th>
                    <th className="pb-4 font-medium">STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredGroceries.map((item) => (
                    <tr key={item.id} className="border-b border-[#F5F3EF] last:border-0">
                      <td className="py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5F4F0] text-xl">{item.emoji}</span>
                          <div>
                            <p className="text-sm font-semibold">{item.name}</p>
                            <p className="mt-1 text-xs text-gray-400">{item.category}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 text-sm text-gray-600">{item.quantity}</td>
                      <td className="py-4 text-sm text-gray-600">{item.location}</td>
                      <td className="py-4 text-sm text-gray-600">{item.expiration}</td>
                      <td className="py-4">
                        <span className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                          item.status === "Fresh"
                            ? "bg-[#EDF4EA] text-[#66835D]"
                            : item.status === "Expires today"
                            ? "bg-[#FCE9E7] text-[#C76E64]"
                            : "bg-[#FFF4E5] text-[#B77A37]"
                        }`}>
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredGroceries.length === 0 && (
                <p className="py-10 text-center text-sm text-gray-400">
                  No groceries found. Try another search or category.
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
