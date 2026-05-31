"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { Loan, User, Payment } from "@/lib/types";

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(n);

interface LoanWithPayments extends Loan {
  payments: Payment[];
}

interface PaymentForm {
  utrNumber: string;
  amount: string;
  date: string;
}

export default function CollectionPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [loans, setLoans] = useState<LoanWithPayments[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");
  const [activeLoanId, setActiveLoanId] = useState<string | null>(null);
  const [payForm, setPayForm] = useState<PaymentForm>({
    utrNumber: "",
    amount: "",
    date: "",
  });
  const [payLoading, setPayLoading] = useState(false);
  const [payError, setPayError] = useState("");

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (!["admin", "collection"].includes(user.role)) {
      router.replace("/dashboard");
      return;
    }
    fetchLoans();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, loading]);

  const fetchLoans = () => {
    setFetching(true);
    api
      .get("/ops/collection")
      .then((r) => setLoans(r.data))
      .catch(() => setError("Failed to load collection queue"))
      .finally(() => setFetching(false));
  };

  const submitPayment = async (loanId: string) => {
    if (!payForm.utrNumber || !payForm.amount || !payForm.date) {
      setPayError("All fields are required");
      return;
    }
    setPayLoading(true);
    setPayError("");
    try {
      await api.post(`/ops/collection/${loanId}/payment`, {
        utrNumber: payForm.utrNumber,
        amount: Number(payForm.amount),
        date: payForm.date,
      });
      setActiveLoanId(null);
      setPayForm({ utrNumber: "", amount: "", date: "" });
      fetchLoans();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setPayError(e.response?.data?.message || "Payment failed");
    } finally {
      setPayLoading(false);
    }
  };

  if (fetching)
    return (
      <div className="text-slate-400 text-sm">Loading collection queue...</div>
    );
  if (error) return <div className="text-red-500 text-sm">{error}</div>;

  return (
    <div>
      <h1 className="text-xl font-bold text-slate-800 mb-1">Collection</h1>
      <p className="text-sm text-slate-500 mb-4">
        Record repayments for disbursed loans.
      </p>

      {loans.length === 0 ? (
        <div className="text-sm text-slate-400 bg-white rounded border p-6 text-center">
          No active loans in collection.
        </div>
      ) : (
        <div className="space-y-4">
          {loans.map((loan) => {
            const borrower = loan.borrowerId as User;
            const outstanding = parseFloat(
              (loan.totalRepayment - loan.amountPaid).toFixed(2),
            );
            const pct = Math.min(
              100,
              Math.round((loan.amountPaid / loan.totalRepayment) * 100),
            );

            return (
              <div
                key={loan._id}
                className="bg-white rounded border border-slate-200 p-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1 text-sm flex-1">
                    <div className="font-semibold text-slate-800">
                      {borrower?.name || "-"}
                    </div>
                    <div className="text-slate-500">{borrower?.email}</div>
                    <div className="text-slate-500">
                      Total: {fmt(loan.totalRepayment)} · Paid:{" "}
                      {fmt(loan.amountPaid)} · Outstanding: {fmt(outstanding)}
                    </div>

                    {/* progress bar */}
                    <div className="w-full bg-slate-100 rounded-full h-1.5 mt-1">
                      <div
                        className="bg-green-500 h-1.5 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="text-xs text-slate-400">{pct}% repaid</div>
                  </div>

                  {activeLoanId !== loan._id && (
                    <button
                      onClick={() => {
                        setActiveLoanId(loan._id);
                        setPayForm({ utrNumber: "", amount: "", date: "" });
                        setPayError("");
                      }}
                      className="shrink-0 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded"
                    >
                      Record Payment
                    </button>
                  )}
                </div>

                {/* payment history */}
                {loan.payments.length > 0 && (
                  <div className="mt-3 border-t pt-3">
                    <p className="text-xs font-semibold text-slate-500 mb-1.5">
                      Payment History
                    </p>
                    <div className="space-y-1">
                      {loan.payments.map((p) => (
                        <div
                          key={p._id}
                          className="flex justify-between text-xs text-slate-500"
                        >
                          <span>UTR: {p.utrNumber}</span>
                          <span>
                            {new Date(p.date).toLocaleDateString("en-IN")}
                          </span>
                          <span className="font-medium text-green-700">
                            {fmt(p.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* record payment form */}
                {activeLoanId === loan._id && (
                  <div className="mt-3 border-t pt-3 space-y-3">
                    <p className="text-xs font-semibold text-slate-600">
                      Record New Payment
                    </p>
                    {payError && (
                      <div className="text-red-600 text-xs">{payError}</div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div>
                        <label className="text-xs text-slate-500">
                          UTR Number
                        </label>
                        <input
                          className="mt-0.5 w-full border border-slate-300 rounded px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase"
                          placeholder="UTR123456"
                          value={payForm.utrNumber}
                          onChange={(e) =>
                            setPayForm({
                              ...payForm,
                              utrNumber: e.target.value.toUpperCase(),
                            })
                          }
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-500">
                          Amount (₹)
                        </label>
                        <input
                          type="number"
                          className="mt-0.5 w-full border border-slate-300 rounded px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder={`Max ${outstanding}`}
                          value={payForm.amount}
                          onChange={(e) =>
                            setPayForm({ ...payForm, amount: e.target.value })
                          }
                          min={1}
                          max={outstanding}
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-500">Date</label>
                        <input
                          type="date"
                          className="mt-0.5 w-full border border-slate-300 rounded px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                          value={payForm.date}
                          onChange={(e) =>
                            setPayForm({ ...payForm, date: e.target.value })
                          }
                        />
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => submitPayment(loan._id)}
                        disabled={payLoading}
                        className="bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white text-xs font-semibold px-4 py-1.5 rounded"
                      >
                        {payLoading ? "Saving..." : "Submit Payment"}
                      </button>
                      <button
                        onClick={() => setActiveLoanId(null)}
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
