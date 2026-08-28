"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { authService } from "@/services/authService";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@nextudio.local");
  const [password, setPassword] = useState("Nextudio123!");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const user = await authService.login(email, password);
      router.replace(user.role === "EMPLOYEE" ? "/work" : "/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to login");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="grid min-h-screen grid-cols-1 bg-[#f7f6f3] text-neutral-950 lg:grid-cols-[1.1fr_0.9fr]">
      <section className="flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-16">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-neutral-500">Nextudio</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-normal sm:text-6xl">Control</h1>
        </div>
        <div className="max-w-xl py-16">
          <p className="text-sm uppercase tracking-[0.22em] text-neutral-500">Management dashboard</p>
          <h2 className="mt-5 text-3xl font-semibold tracking-normal sm:text-5xl">
            Separate survival cash from safely distributable profit.
          </h2>
          <p className="mt-6 text-lg leading-8 text-neutral-600">
            Track projects, payments, operating reserve, and a 90-day cash outlook from one quiet control room.
          </p>
        </div>
        <p className="text-sm text-neutral-500">Demo: admin@nextudio.local / Nextudio123!</p>
      </section>
      <section className="flex items-center border-t border-neutral-200 bg-white px-6 py-12 sm:px-12 lg:border-l lg:border-t-0">
        <form onSubmit={submit} className="w-full max-w-md">
          <h2 className="text-2xl font-semibold tracking-normal">Sign in</h2>
          <div className="mt-8 space-y-4">
            <label className="block text-sm font-medium text-neutral-700">
              Email
              <input
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-2 w-full rounded-md border border-neutral-300 px-3 py-3 text-neutral-950"
                type="email"
              />
            </label>
            <label className="block text-sm font-medium text-neutral-700">
              Password
              <input
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-2 w-full rounded-md border border-neutral-300 px-3 py-3 text-neutral-950"
                type="password"
              />
            </label>
          </div>
          {error ? <p className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-800">{error}</p> : null}
          <button
            disabled={loading}
            className="mt-6 w-full rounded-md bg-neutral-950 px-4 py-3 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </section>
    </main>
  );
}
