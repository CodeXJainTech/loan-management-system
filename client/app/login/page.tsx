"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post("/auth/login", form);
      login(data.token, data.user);
      if (data.user.role === "borrower") router.replace("/apply");
      else router.replace("/dashboard");
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md bg-white rounded-lg border border-slate-200 p-8">
        <h1 className="text-2xl font-bold text-slate-800 mb-1">LMS - Login</h1>
        <p className="text-sm text-slate-500 mb-6">Loan Management System</p>

        {error && (
          <div className="mb-4 rounded bg-red-50 border border-red-200 text-red-700 px-4 py-2 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Email
            </label>
            <input
              type="email"
              className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Password
            </label>
            <input
              type="password"
              className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-2 rounded text-sm transition"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="mt-4 text-sm text-slate-500 text-center">
          New borrower?{" "}
          <Link href="/signup" className="text-blue-600 hover:underline">
            Create account
          </Link>
        </p>

        <div className="mt-6 border-t border-slate-200 pt-4">
          <p className="text-xs text-slate-400 mb-3 font-medium">
            Quick login (Demo):
          </p>
          <div className="flex flex-wrap gap-2">
            {[
              { role: "Admin", email: "admin@lms.com", pass: "Admin@123" },
              { role: "Sales", email: "sales@lms.com", pass: "Sales@123" },
              {
                role: "Sanction",
                email: "sanction@lms.com",
                pass: "Sanction@123",
              },
              {
                role: "Disburse",
                email: "disburse@lms.com",
                pass: "Disburse@123",
              },
              {
                role: "Collection",
                email: "collection@lms.com",
                pass: "Collection@123",
              },
              {
                role: "Borrower",
                email: "borrower@lms.com",
                pass: "Borrower@123",
              },
            ].map((c) => (
              <button
                key={c.role}
                type="button"
                onClick={() => setForm({ email: c.email, password: c.pass })}
                className="px-2 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs rounded border border-slate-200 transition"
              >
                {c.role}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
