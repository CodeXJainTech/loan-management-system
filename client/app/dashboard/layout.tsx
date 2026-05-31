"use client";
import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { Role } from "@/lib/types";

const NAV_ITEMS: { label: string; href: string; roles: Role[] }[] = [
  { label: "Sales", href: "/dashboard/sales", roles: ["sales", "admin"] },
  {
    label: "Sanction",
    href: "/dashboard/sanction",
    roles: ["sanction", "admin"],
  },
  {
    label: "Disbursement",
    href: "/dashboard/disbursement",
    roles: ["disbursement", "admin"],
  },
  {
    label: "Collection",
    href: "/dashboard/collection",
    roles: ["collection", "admin"],
  },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, logout, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role === "borrower") {
      router.replace("/apply");
      return;
    }
  }, [user, loading, router]);

  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  if (loading || !user) {
    return (
      <div className="flex items-center justify-center h-screen text-slate-400">
        Loading...
      </div>
    );
  }

  const visibleNav = NAV_ITEMS.filter((n) =>
    n.roles.includes(user.role as Role),
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* topbar */}
      <header className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between">
        <div>
          <span className="font-bold text-slate-800 text-lg">LMS</span>
          <span className="ml-2 text-xs bg-slate-100 text-slate-500 rounded px-2 py-0.5 capitalize">
            {user.role}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-slate-500">{user.name}</span>
          <button
            onClick={handleLogout}
            className="text-xs text-slate-400 hover:text-red-500 underline transition"
          >
            Logout
          </button>
        </div>
      </header>

      <div className="flex flex-1">
        {/* sidebar */}
        <aside className="w-48 bg-white border-r border-slate-200 py-4">
          <nav className="space-y-0.5 px-2">
            {visibleNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`block px-3 py-2 rounded text-sm font-medium transition
                  ${
                    pathname === item.href
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </aside>

        {/* main */}
        <main className="flex-1 p-6 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
