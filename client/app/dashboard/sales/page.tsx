"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { User } from "@/lib/types";

export default function SalesPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [leads, setLeads] = useState<User[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (!["admin", "sales"].includes(user.role)) {
      router.replace("/dashboard");
      return;
    }

    api
      .get("/ops/sales")
      .then((r) => setLeads(r.data))
      .catch(() => setError("Failed to load leads"))
      .finally(() => setFetching(false));
  }, [user, loading, router]);

  if (fetching)
    return <div className="text-slate-400 text-sm">Loading leads...</div>;
  if (error) return <div className="text-red-500 text-sm">{error}</div>;

  return (
    <div>
      <h1 className="text-xl font-bold text-slate-800 mb-1">
        Sales - Lead Tracking
      </h1>
      <p className="text-sm text-slate-500 mb-4">
        Borrowers who registered but haven&apos;t applied yet.
      </p>

      {leads.length === 0 ? (
        <div className="text-sm text-slate-400 bg-white rounded border p-6 text-center">
          No pending leads.
        </div>
      ) : (
        <div className="bg-white rounded border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-4 py-2 text-left text-xs font-semibold text-slate-500 uppercase">
                  Name
                </th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-slate-500 uppercase">
                  Email
                </th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-slate-500 uppercase">
                  Registered
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leads.map((lead) => (
                <tr key={lead.email} className="hover:bg-slate-50">
                  <td className="px-4 py-2 font-medium text-slate-800">
                    {lead.name}
                  </td>
                  <td className="px-4 py-2 text-slate-600">{lead.email}</td>
                  <td className="px-4 py-2 text-slate-400">
                    {lead.createdAt
                      ? new Date(lead.createdAt).toLocaleDateString("en-IN")
                      : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-4 py-2 text-xs text-slate-400 border-t">
            Total: {leads.length}
          </div>
        </div>
      )}
    </div>
  );
}
