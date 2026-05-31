"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/api";
import { Loan } from "@/lib/types";

// helpers
const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

const calcSI = (p: number, t: number) =>
  parseFloat(((p * 12 * t) / (365 * 100)).toFixed(2));

// status banner - shown when loan already exists
function LoanStatusBanner({
  loan,
  onLogout,
  onReapply,
}: {
  loan: Loan;
  onLogout: () => void;
  onReapply: () => void;
}) {
  const statusColor: Record<string, string> = {
    APPLIED: "bg-yellow-50 border-yellow-300 text-yellow-800",
    SANCTIONED: "bg-blue-50 border-blue-300 text-blue-800",
    REJECTED: "bg-red-50 border-red-300 text-red-800",
    DISBURSED: "bg-green-50 border-green-300 text-green-800",
    CLOSED: "bg-slate-50 border-slate-300 text-slate-800",
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md">
        <div
          className={`rounded-lg border p-6 ${statusColor[loan.status] || ""}`}
        >
          <h2 className="text-xl font-bold mb-1">Loan Application</h2>
          <p className="text-sm mb-4">
            Status: <span className="font-semibold">{loan.status}</span>
          </p>
          <div className="text-sm space-y-1">
            <div>
              Amount: <span className="font-medium">{fmt(loan.amount)}</span>
            </div>
            <div>
              Tenure: <span className="font-medium">{loan.tenure} days</span>
            </div>
            <div>
              Interest:{" "}
              <span className="font-medium">{fmt(loan.simpleInterest)}</span>
            </div>
            <div>
              Total Repayment:{" "}
              <span className="font-medium">{fmt(loan.totalRepayment)}</span>
            </div>
            {loan.status === "DISBURSED" || loan.status === "CLOSED" ? (
              <div>
                Amount Paid:{" "}
                <span className="font-medium">{fmt(loan.amountPaid)}</span>
              </div>
            ) : null}
            {loan.rejectionReason && (
              <div className="mt-2 text-red-700">
                Reason: {loan.rejectionReason}
              </div>
            )}
          </div>
        </div>
        {loan.status === "REJECTED" && (
          <button
            onClick={onReapply}
            className="mt-3 w-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold py-2 rounded transition"
          >
            Apply Again
          </button>
        )}
        <button
          onClick={onLogout}
          className="mt-3 w-full text-sm text-slate-500 hover:text-slate-700 underline"
        >
          Logout
        </button>
      </div>
    </div>
  );
}

// main component
export default function ApplyPage() {
  const { user, logout, loading: authLoading } = useAuth();
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [existingLoan, setExistingLoan] = useState<Loan | null>(null);
  const [checkingLoan, setCheckingLoan] = useState(true);

  // step 2 state
  const [profile, setProfile] = useState({
    name: "",
    pan: "",
    dob: "",
    monthlySalary: "",
    employmentMode: "salaried",
  });
  const [breError, setBreError] = useState("");
  const [breLoading, setBreLoading] = useState(false);

  // step 3 state
  const [file, setFile] = useState<File | null>(null);
  const [uploadedPath, setUploadedPath] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [uploadLoading, setUploadLoading] = useState(false);

  // step 4 state
  const [amount, setAmount] = useState(50000);
  const [tenure, setTenure] = useState(30);
  const [applyError, setApplyError] = useState("");
  const [applyLoading, setApplyLoading] = useState(false);

  const si = calcSI(amount, tenure);
  const total = amount + si;

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "borrower") {
      router.replace("/dashboard");
      return;
    }

    // pre-fill name
    setProfile((p) => ({ ...p, name: user.name || "" }));

    api
      .get("/borrower/loan")
      .then((r) => setExistingLoan(r.data))
      .catch(() => {})
      .finally(() => setCheckingLoan(false));
  }, [user, authLoading, router]);

  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  // step 2: BRE
  const handleBRE = async (e: React.FormEvent) => {
    e.preventDefault();
    setBreError("");
    setBreLoading(true);
    try {
      await api.post("/borrower/check-eligibility", {
        pan: profile.pan,
        dob: profile.dob,
        monthlySalary: Number(profile.monthlySalary),
        employmentMode: profile.employmentMode,
      });
      setStep(3);
    } catch (err: unknown) {
      const e = err as {
        response?: { data?: { reason?: string; message?: string } };
      };
      setBreError(
        e.response?.data?.reason ||
          e.response?.data?.message ||
          "Eligibility check failed",
      );
    } finally {
      setBreLoading(false);
    }
  };

  // step 3: upload
  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setUploadError("Please select a file");
      return;
    }
    setUploadError("");
    setUploadLoading(true);
    try {
      const fd = new FormData();
      fd.append("salarySlip", file);
      const { data } = await api.post("/borrower/upload-salary-slip", fd);
      setUploadedPath(data.filePath);
      setStep(4);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setUploadError(e.response?.data?.message || "Upload failed");
    } finally {
      setUploadLoading(false);
    }
  };

  // step 4: apply
  const handleApply = async () => {
    setApplyError("");
    setApplyLoading(true);
    try {
      const { data } = await api.post("/borrower/apply", {
        amount,
        tenure,
        salarySlipPath: uploadedPath,
      });
      setExistingLoan(data);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setApplyError(e.response?.data?.message || "Application failed");
    } finally {
      setApplyLoading(false);
    }
  };

  if (authLoading || checkingLoan) {
    return (
      <div className="flex items-center justify-center h-screen text-slate-400">
        Loading...
      </div>
    );
  }

  if (existingLoan) {
    return (
      <LoanStatusBanner
        loan={existingLoan}
        onLogout={handleLogout}
        onReapply={() => {
          setExistingLoan(null);
          setStep(2);
          setBreError("");
          setUploadedPath("");
          setFile(null);
        }}
      />
    );
  }

  const steps = ["Auth", "Personal Details", "Salary Slip", "Loan Config"];

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="max-w-xl mx-auto">
        {/* header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-bold text-slate-800">Loan Application</h1>
          <button
            onClick={handleLogout}
            className="text-xs text-slate-400 hover:text-slate-600 underline"
          >
            Logout ({user?.name})
          </button>
        </div>

        {/* step indicator */}
        <div className="flex items-center mb-8">
          {steps.map((s, i) => (
            <div key={s} className="flex items-center flex-1 last:flex-none">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold
                ${i + 1 < step ? "bg-green-500 text-white" : i + 1 === step ? "bg-blue-600 text-white" : "bg-slate-200 text-slate-500"}`}
              >
                {i + 1}
              </div>
              <span
                className={`ml-1 text-xs hidden sm:inline ${i + 1 === step ? "text-blue-600 font-medium" : "text-slate-400"}`}
              >
                {s}
              </span>
              {i < steps.length - 1 && (
                <div
                  className={`flex-1 h-px mx-2 ${i + 1 < step ? "bg-green-400" : "bg-slate-200"}`}
                />
              )}
            </div>
          ))}
        </div>

        <div className="bg-white rounded-lg border border-slate-200 p-6">
          {/* Step 1: auth already done at login */}
          {step === 1 && (
            <div>
              <h2 className="text-lg font-semibold text-slate-700 mb-2">
                Welcome, {user?.name}!
              </h2>
              <p className="text-sm text-slate-500 mb-4">
                You are signed in. Proceed to fill your personal details.
              </p>
              <button
                onClick={() => setStep(2)}
                className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-6 py-2 rounded transition"
              >
                Continue
              </button>
            </div>
          )}

          {/* Step 2: personal details + BRE */}
          {step === 2 && (
            <form onSubmit={handleBRE} className="space-y-4">
              <h2 className="text-lg font-semibold text-slate-700">
                Personal Details
              </h2>

              {breError && (
                <div className="rounded bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
                  <strong>Not eligible:</strong> {breError}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={profile.name}
                  onChange={(e) =>
                    setProfile({ ...profile, name: e.target.value })
                  }
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  PAN Number
                </label>
                <input
                  className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase"
                  placeholder="ABCDE1234F"
                  value={profile.pan}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      pan: e.target.value.toUpperCase(),
                    })
                  }
                  maxLength={10}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Date of Birth
                </label>
                <input
                  type="date"
                  className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={profile.dob}
                  onChange={(e) =>
                    setProfile({ ...profile, dob: e.target.value })
                  }
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Monthly Salary (₹)
                </label>
                <input
                  type="number"
                  className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g. 35000"
                  value={profile.monthlySalary}
                  onChange={(e) =>
                    setProfile({ ...profile, monthlySalary: e.target.value })
                  }
                  min={0}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Employment Mode
                </label>
                <select
                  className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={profile.employmentMode}
                  onChange={(e) =>
                    setProfile({ ...profile, employmentMode: e.target.value })
                  }
                >
                  <option value="salaried">Salaried</option>
                  <option value="self-employed">Self-Employed</option>
                  <option value="unemployed">Unemployed</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={breLoading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-2 rounded text-sm transition"
              >
                {breLoading
                  ? "Checking eligibility..."
                  : "Check Eligibility & Continue"}
              </button>
            </form>
          )}

          {/* Step 3: salary slip upload */}
          {step === 3 && (
            <form onSubmit={handleUpload} className="space-y-4">
              <h2 className="text-lg font-semibold text-slate-700">
                Upload Salary Slip
              </h2>
              <p className="text-sm text-slate-500">
                Accepted: PDF, JPG, PNG. Max size: 5 MB.
              </p>

              {uploadError && (
                <div className="rounded bg-red-50 border border-red-200 text-red-700 px-4 py-2 text-sm">
                  {uploadError}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Salary Slip
                </label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="w-full border border-slate-300 rounded px-3 py-2 text-sm"
                  required
                />
                {file && (
                  <p className="text-xs text-slate-500 mt-1">
                    Selected: {file.name}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={uploadLoading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-2 rounded text-sm transition"
              >
                {uploadLoading ? "Uploading..." : "Upload & Continue"}
              </button>
            </form>
          )}

          {/* Step 4: loan config */}
          {step === 4 && (
            <div className="space-y-5">
              <h2 className="text-lg font-semibold text-slate-700">
                Loan Configuration
              </h2>

              {applyError && (
                <div className="rounded bg-red-50 border border-red-200 text-red-700 px-4 py-2 text-sm">
                  {applyError}
                </div>
              )}

              <div>
                <div className="flex justify-between text-sm mb-1">
                  <label className="font-medium text-slate-700">
                    Loan Amount
                  </label>
                  <span className="font-bold text-blue-600">{fmt(amount)}</span>
                </div>
                <input
                  type="range"
                  min={50000}
                  max={500000}
                  step={5000}
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
                <div className="flex justify-between text-xs text-slate-400 mt-0.5">
                  <span>₹50K</span>
                  <span>₹5L</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-sm mb-1">
                  <label className="font-medium text-slate-700">Tenure</label>
                  <span className="font-bold text-blue-600">{tenure} days</span>
                </div>
                <input
                  type="range"
                  min={30}
                  max={365}
                  step={1}
                  value={tenure}
                  onChange={(e) => setTenure(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
                <div className="flex justify-between text-xs text-slate-400 mt-0.5">
                  <span>30 days</span>
                  <span>365 days</span>
                </div>
              </div>

              {/* live calculation panel */}
              <div className="bg-slate-50 border border-slate-200 rounded p-4 text-sm space-y-1.5">
                <h3 className="font-semibold text-slate-700 mb-2">
                  Loan Summary
                </h3>
                <div className="flex justify-between">
                  <span className="text-slate-500">Principal</span>
                  <span className="font-medium">{fmt(amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Interest Rate</span>
                  <span className="font-medium">12% p.a.</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Tenure</span>
                  <span className="font-medium">{tenure} days</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Simple Interest</span>
                  <span className="font-medium">{fmt(si)}</span>
                </div>
                <div className="border-t pt-1.5 flex justify-between font-bold text-slate-800">
                  <span>Total Repayment</span>
                  <span>{fmt(total)}</span>
                </div>
              </div>

              <button
                onClick={handleApply}
                disabled={applyLoading}
                className="w-full bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white font-semibold py-2 rounded text-sm transition"
              >
                {applyLoading ? "Submitting..." : "Submit Application"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
