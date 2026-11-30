
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";
import { api } from "@/utils/trpc/api";

export default function LoginPage() {
  const router = useRouter();
  const utils = api.useUtils();

  const supabase = createSupabaseComponentClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");
    setIsLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        throw error;
      }

      await utils.invalidate();

      router.push("/");
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to log in. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#FAF9F6] flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-block">
            <h1 className="text-3xl font-bold text-[#FD7979]">
              FridgeFriend
            </h1>
          </Link>

          <p className="text-gray-500 mt-2">
            A fresher way to manage your kitchen.
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          <div className="mb-7">
            <h2 className="text-2xl font-semibold text-gray-800">
              Welcome back!
            </h2>
            <p className="text-sm text-gray-500 mt-2">
              Log in to check your groceries and plan your meals.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Email address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
                className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm text-black outline-none transition focus:border-[#FD7979] focus:ring-2 focus:ring-[#FD7979]/20"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                required
                className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm text-black outline-none transition focus:border-[#FD7979] focus:ring-2 focus:ring-[#FD7979]/20"
              />
            </div>

            {errorMessage && (
              <p className="text-sm text-red-600 bg-red-50 rounded-lg p-3">
                {errorMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-lg bg-[#FD7979] text-white font-semibold py-3 transition hover:bg-[#f56b6b] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isLoading ? "Logging in..." : "Log in"}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-gray-500">
            Don't have an account?{" "}
            <Link
              href="/signup"
              className="font-semibold text-[#FD7979] hover:underline"
            >
              Sign up
            </Link>
          </div>
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          Less waste, more delicious meals.
        </p>
      </div>
    </main>
  );
}
