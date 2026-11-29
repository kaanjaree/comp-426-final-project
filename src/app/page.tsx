
const inventory = [
  { name: "Avocados", detail: "Produce · 3 items", date: "Today", color: "bg-green-100", emoji: "🥑" },
  { name: "Whole Milk", detail: "Dairy · 1 carton", date: "Tomorrow", color: "bg-blue-100", emoji: "🥛" },
  { name: "Strawberries", detail: "Produce · 1 container", date: "In 2 days", color: "bg-rose-100", emoji: "🍓" },
];

export default function Home() {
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
            <p className="text-xs text-gray-400">A fresher way to manage food</p>
          </div>
        </a>

        <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-widest text-gray-400">
          Workspace
        </p>

        <nav className="space-y-2">
          <a href="/" className="flex items-center gap-3 rounded-xl bg-[#FFF0ED] px-4 py-3 font-semibold text-[#E66F6F]">
            <span>▦</span> Dashboard
          </a>
          <a href="/inventory" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-600 transition hover:bg-gray-50">
            <span>▤</span> My Inventory
          </a>
          <a href="/recipes" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-600 transition hover:bg-gray-50">
            <span>♨</span> Recipes
          </a>
          <a href="/meal-planner" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-600 transition hover:bg-gray-50">
            <span>▣</span> Meal Planner
          </a>
        </nav>

        <div className="mt-auto rounded-2xl bg-[#F3F6EE] p-5">
          <p className="text-sm font-semibold text-[#53634B]">A little less waste 🌱</p>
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
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FCE5DB] font-semibold text-[#BD7660]">
              M
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-7xl px-6 py-10 md:px-10">
          {/* Welcome */}
          <section className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-medium text-[#D47D6C]">YOUR KITCHEN AT A GLANCE</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
                Good morning! 👋
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-gray-500">
                Here's what's happening in your kitchen. Stay organized,
                use ingredients before they expire, and find something
                delicious to make.
              </p>
            </div>
            <a href="/inventory" className="inline-flex items-center justify-center rounded-xl bg-[#FD7979] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#EB6868]">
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
              <p className="mt-4 text-3xl font-bold">24</p>
              <p className="mt-2 text-xs text-gray-400">Items in your inventory</p>
            </div>

            <div className="rounded-2xl border border-[#ECEAE3] bg-white p-6">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">Expiring soon</p>
                <span className="rounded-lg bg-[#FFF2DF] p-2">⏳</span>
              </div>
              <p className="mt-4 text-3xl font-bold">3</p>
              <p className="mt-2 text-xs text-[#D69A51]">Within the next 3 days</p>
            </div>

            <div className="rounded-2xl border border-[#ECEAE3] bg-white p-6">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">Saved recipes</p>
                <span className="rounded-lg bg-[#FCEBEC] p-2">♡</span>
              </div>
              <p className="mt-4 text-3xl font-bold">8</p>
              <p className="mt-2 text-xs text-gray-400">Recipes to try</p>
            </div>

            <div className="rounded-2xl border border-[#ECEAE3] bg-white p-6">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">Food waste</p>
                <span className="rounded-lg bg-[#EAF3E9] p-2">🌱</span>
              </div>
              <p className="mt-4 text-3xl font-bold">2</p>
              <p className="mt-2 text-xs text-[#6E9870]">Items discarded this month</p>
            </div>
          </section>

          {/* Main dashboard sections */}
          <section className="mt-8 grid gap-6 xl:grid-cols-5">
            {/* Expiring items */}
            <div className="rounded-2xl border border-[#ECEAE3] bg-white p-6 xl:col-span-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold">Expiring soon</h3>
                  <p className="mt-1 text-sm text-gray-400">Use these ingredients before they're gone.</p>
                </div>
                <a href="/inventory" className="text-sm font-semibold text-[#E57972] hover:underline">
                  View all
                </a>
              </div>

              <div className="mt-6 space-y-3">
                {inventory.map((item) => (
                  <div key={item.name} className="flex items-center justify-between rounded-xl border border-[#F0EEE9] p-4">
                    <div className="flex items-center gap-4">
                      <div className={`flex h-12 w-12 items-center justify-center rounded-xl text-2xl ${item.color}`}>
                        {item.emoji}
                      </div>
                      <div>
                        <p className="text-sm font-semibold">{item.name}</p>
                        <p className="mt-1 text-xs text-gray-400">{item.detail}</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-[#FFF4E5] px-3 py-1.5 text-xs font-medium text-[#B77A37]">
                      {item.date}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick actions */}
            <div className="rounded-2xl border border-[#ECEAE3] bg-white p-6 xl:col-span-2">
              <h3 className="text-lg font-bold">Quick actions</h3>
              <p className="mt-1 text-sm text-gray-400">What would you like to do?</p>

              <div className="mt-6 space-y-3">
                <a href="/inventory" className="flex items-center gap-4 rounded-xl bg-[#FAF9F6] p-4 transition hover:bg-[#F3F1EB]">
                  <span className="text-2xl">🛒</span>
                  <div>
                    <p className="text-sm font-semibold">Add groceries</p>
                    <p className="mt-1 text-xs text-gray-400">Update your kitchen inventory</p>
                  </div>
                  <span className="ml-auto text-gray-400">→</span>
                </a>

                <a href="/recipes" className="flex items-center gap-4 rounded-xl bg-[#FAF9F6] p-4 transition hover:bg-[#F3F1EB]">
                  <span className="text-2xl">🍳</span>
                  <div>
                    <p className="text-sm font-semibold">Find a recipe</p>
                    <p className="mt-1 text-xs text-gray-400">Cook with what you already have</p>
                  </div>
                  <span className="ml-auto text-gray-400">→</span>
                </a>

                <a href="/meal-planner" className="flex items-center gap-4 rounded-xl bg-[#FAF9F6] p-4 transition hover:bg-[#F3F1EB]">
                  <span className="text-2xl">📅</span>
                  <div>
                    <p className="text-sm font-semibold">Plan a meal</p>
                    <p className="mt-1 text-xs text-gray-400">Organize your meals for the week</p>
                  </div>
                  <span className="ml-auto text-gray-400">→</span>
                </a>
              </div>
            </div>
          </section>

          {/* Bottom banner */}
          <section className="mt-8 flex flex-col justify-between gap-4 rounded-2xl bg-[#EAF0E4] p-7 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-[#607455]">MAKE THE MOST OF YOUR GROCERIES</p>
              <h3 className="mt-2 text-xl font-bold text-[#354B35]">
                Your next favorite meal might already be in your fridge.
              </h3>
              <p className="mt-2 text-sm text-[#71816B]">
                Discover recipes based on the ingredients you have.
              </p>
            </div>
            <a href="/recipes" className="shrink-0 rounded-xl bg-[#637B59] px-5 py-3 text-center text-sm font-semibold text-white transition hover:bg-[#506848]">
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
