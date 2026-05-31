"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { Loan, User } from "@/lib/types";

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

export default function DisbursementPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [loans, setLoans] = useState<Loan[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");
  const [disbursing, setDisbursing] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (!["admin", "disbursement"].includes(user.role)) {
      router.replace("/dashboard");
      return;
    }
    fetchLoans();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, loading]);

  const fetchLoans = () => {
    setFetching(true);
    api
      .get("/ops/disbursement")
      .then((r) => setLoans(r.data))
      .catch(() => setError("Failed to load queue"))
      .finally(() => setFetching(false));
  };

  const disburse = async (id: string) => {
    setDisbursing(id);
    setActionError("");
    try {
      await api.post(`/ops/disbursement/${id}`);
      fetchLoans();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setActionError(e.response?.data?.message || "Action failed");
    } finally {
      setDisbursing(null);
    }
  };

  if (fetching)
    return <div className="text-slate-400 text-sm">Loading queue...</div>;
  if (error) return <div className="text-red-500 text-sm">{error}</div>;

  return (
    <div>
      <h1 className="text-xl font-bold text-slate-800 mb-1">
        Disbursement Queue
      </h1>
      <p className="text-sm text-slate-500 mb-4">
        Sanctioned loans ready for fund release.
      </p>

      {actionError && (
        <div className="mb-3 text-red-600 text-sm">{actionError}</div>
      )}

      {loans.length === 0 ? (
        <div className="text-sm text-slate-400 bg-white rounded border p-6 text-center">
          No loans pending disbursement.
        </div>
      ) : (
        <div className="space-y-4">
          {loans.map((loan) => {
            const borrower = loan.borrowerId as User;
            return (
              <div
                key={loan._id}
                className="bg-white rounded border border-slate-200 p-4 flex items-center justify-between gap-4"
              >
                <div className="space-y-0.5 text-sm">
                  <div className="font-semibold text-slate-800">
                    {borrower?.name || "-"}
                  </div>
                  <div className="text-slate-500">{borrower?.email}</div>
                  <div className="text-slate-500">
                    {fmt(loan.amount)} · {loan.tenure} days · Total Repayment:{" "}
                    {fmt(loan.totalRepayment)}
                  </div>
                  <div className="text-slate-400 text-xs">
                    Sanctioned:{" "}
                    {new Date(loan.updatedAt).toLocaleDateString("en-IN")}
                  </div>
                </div>
                <button
                  onClick={() => disburse(loan._id)}
                  disabled={disbursing === loan._id}
                  className="shrink-0 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-xs font-semibold px-4 py-2 rounded"
                >
                  {disbursing === loan._id ? "Processing..." : "Mark Disbursed"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
