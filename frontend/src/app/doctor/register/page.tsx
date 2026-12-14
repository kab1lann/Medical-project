"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Stethoscope, Loader2, CheckCircle2, AlertCircle } from "lucide-react";

export default function DoctorRegister() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [medicalCouncilNumber, setMedicalCouncilNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("http://localhost:8000/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password: password,
          role: "Doctor",
          medical_council_number: medicalCouncilNumber.trim(),
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        const detail = errData?.detail || `Registration failed (status ${res.status})`;
        setError(detail);
        setLoading(false);
        return;
      }

      const data = await res.json();
      setRegistered(true);

      // If the doctor account is pending approval, show that info
      if (data.status === "pending") {
        setTimeout(() => {
          router.push("/doctor/login");
        }, 3000);
      } else {
        setTimeout(() => {
          router.push("/doctor/login");
        }, 1500);
      }
    } catch (err) {
      console.error(err);
      setError("Failed to connect to backend server. Please verify the backend is running on port 8000.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#0B1220] items-center justify-center p-4">
      <div className="w-full max-w-md p-6 glass-panel rounded-xl shadow-xl border border-indigo-500/25">
        <div className="flex items-center mb-6">
          <div className="p-2 bg-indigo-600/10 rounded-lg mr-3 border border-indigo-500/20">
            <Stethoscope className="w-6 h-6 text-indigo-500" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white tracking-wide">Doctor Registration</h2>
            <p className="text-slate-400 text-xs mt-0.5">MedTrust Authentication System</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {registered ? (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg text-xs flex flex-col items-center gap-2 text-center animate-fade-in">
            <CheckCircle2 className="w-8 h-8 mb-1" />
            <span className="font-bold text-sm">Account Created Successfully!</span>
            <span>Your account is pending admin approval. You will be able to log in once approved.</span>
            <span className="text-slate-400 mt-1">Redirecting to login page...</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Full Name</label>
              <input
                type="text"
                placeholder="e.g. Dr. Gregory House"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-slate-900/60 text-slate-100 rounded-lg border border-slate-800 focus:border-indigo-500 focus:outline-none transition text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Email Address</label>
              <input
                type="email"
                placeholder="e.g. doctor@medtrust.ai"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-slate-900/60 text-slate-100 rounded-lg border border-slate-800 focus:border-indigo-500 focus:outline-none transition text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Medical Council Number</label>
              <input
                type="text"
                placeholder="e.g. D-12345"
                value={medicalCouncilNumber}
                onChange={(e) => setMedicalCouncilNumber(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-900/60 text-slate-100 rounded-lg border border-slate-800 focus:border-indigo-500 focus:outline-none transition text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Password</label>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-slate-900/60 text-slate-100 rounded-lg border border-slate-800 focus:border-indigo-500 focus:outline-none transition text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-semibold rounded-lg shadow-lg shadow-indigo-600/20 transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Creating Account...</span>
                </>
              ) : (
                <span>Register Account</span>
              )}
            </button>
          </form>
        )}

        {!registered && (
          <p className="mt-6 text-xs text-center text-slate-400">
            Already have an account? <Link href="/doctor/login" className="text-indigo-400 hover:underline hover:text-indigo-300 font-medium">Sign In</Link>
          </p>
        )}
      </div>
    </div>
  );
}
