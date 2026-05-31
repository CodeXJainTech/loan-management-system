"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

const firstRoute: Record<string, string> = {
  admin: "/dashboard/sales",
  sales: "/dashboard/sales",
  sanction: "/dashboard/sanction",
  disbursement: "/dashboard/disbursement",
  collection: "/dashboard/collection",
};

export default function DashboardIndex() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading || !user) return;
    const route = firstRoute[user.role] || "/login";
    router.replace(route);
  }, [user, loading, router]);

  return <div className="text-slate-400 text-sm">Redirecting...</div>;
}
