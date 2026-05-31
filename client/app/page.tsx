"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role === "borrower") router.replace("/apply");
    else router.replace("/dashboard");
  }, [user, loading, router]);

  return (
    <div className="flex items-center justify-center h-screen text-gray-500">
      Redirecting...
    </div>
  );
}
