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

export default function SanctionPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [loans, setLoans] = useState<Loan[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");
  const [actionLoanId, setActionLoanId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (!["admin", "sanction"].includes(user.role)) {
      router.replace("/dashboard");
      return;
    }
    fetchLoans();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, loading]);

  const fetchLoans = () => {
    setFetching(true);
    api
      .get("/ops/sanction")
      .then((r) => setLoans(r.data))
      .catch(() => setError("Failed to load queue"))
      .finally(() => setFetching(false));
  };

  const decide = async (id: string, decision: "approve" | "reject") => {
    if (decision === "reject" && !rejectionReason.trim()) {
      setActionError("Please enter a rejection reason");
      return;
    }
    setActionLoading(true);
    setActionError("");
    try {
      await api.post(`/ops/sanction/${id}`, { decision, rejectionReason });
      setActionLoanId(null);
      setRejectionReason("");
      fetchLoans();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setActionError(e.response?.data?.message || "Action failed");
    } finally {
      setActionLoading(false);
    }
  };

  if (fetching)
    return <div className="text-slate-400 text-sm">Loading queue...</div>;
  if (error) return <div className="text-red-500 text-sm">{error}</div>;

  return (
    <div>
      <h1 className="text-xl font-bold text-slate-800 mb-1">Sanction Queue</h1>
      <p className="text-sm text-slate-500 mb-4">
        Review and approve or reject applied loans.
      </p>

      {loans.length === 0 ? (
        <div className="text-sm text-slate-400 bg-white rounded border p-6 text-center">
          No loans pending sanction.
        </div>
      ) : (
        <div className="space-y-4">
          {loans.map((loan) => {
            const borrower = loan.borrowerId as User;
            return (
              <div
                key={loan._id}
                className="bg-white rounded border border-slate-200 p-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-0.5 text-sm">
                    <div className="font-semibold text-slate-800">
                      {borrower?.name || "-"}
                    </div>
                    <div className="text-slate-500">{borrower?.email}</div>
                    <div className="text-slate-500">
                      {fmt(loan.amount)} · {loan.tenure} days · Total:{" "}
                      {fmt(loan.totalRepayment)}
                    </div>
                    <div className="text-slate-400 text-xs">
                      PAN: {borrower?.pan || "-"} | Salary:{" "}
                      {borrower?.monthlySalary
                        ? fmt(borrower.monthlySalary)
                        : "-"}
                      /mo | {borrower?.employmentMode}
                    </div>
                    <div className="text-slate-400 text-xs">
                      Applied:{" "}
                      {new Date(loan.createdAt).toLocaleDateString("en-IN")}
                    </div>
                  </div>

                  {actionLoanId !== loan._id && (
                    <div className="flex gap-2 shrink-0">
                      <button
                        onClick={() => {
                          setActionLoanId(loan._id);
                          setRejectionReason("");
                          setActionError("");
                        }}
                        className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded"
                      >
                        Review
                      </button>
                    </div>
                  )}
                </div>

                {actionLoanId === loan._id && (
                  <div className="mt-3 border-t pt-3 space-y-2">
                    {actionError && (
                      <div className="text-red-600 text-xs">{actionError}</div>
                    )}
                    <div>
                      <label className="text-xs font-medium text-slate-600">
                        Rejection Reason (if rejecting)
                      </label>
                      <input
                        className="mt-1 w-full border border-slate-300 rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter reason..."
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => decide(loan._id, "approve")}
                        disabled={actionLoading}
                        className="bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white text-xs font-semibold px-4 py-1.5 rounded"
                      >
                        {actionLoading ? "..." : "Approve"}
                      </button>
                      <button
                        onClick={() => decide(loan._id, "reject")}
                        disabled={actionLoading}
                        className="bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white text-xs font-semibold px-4 py-1.5 rounded"
                      >
                        {actionLoading ? "..." : "Reject"}
                      </button>
                      <button
                        onClick={() => setActionLoanId(null)}
                        className="text-xs text-slate-400 hover:text-slate-600 px-2"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
