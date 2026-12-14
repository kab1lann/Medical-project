"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Shield, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";

export default function AdminRegister() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
          role: "Admin",
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        const detail = errData?.detail || `Registration failed (status ${res.status})`;
        setError(detail);
        setLoading(false);
        return;
      }

      setRegistered(true);
      setTimeout(() => {
        router.push("/admin/login");
      }, 2000);
    } catch (err) {
      console.error(err);
      setError("Failed to connect to backend server. Please verify the backend is running on port 8000.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#0B1220] items-center justify-center p-4">
      <div className="w-full max-w-md p-6 glass-panel rounded-xl shadow-xl border border-blue-500/25">
        <div className="flex items-center mb-6">
          <div className="p-2 bg-blue-600/10 rounded-lg mr-3 border border-blue-500/20">
            <Shield className="w-6 h-6 text-blue-500" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white tracking-wide">Admin Registration</h2>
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
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg text-xs flex flex-col items-center gap-2 text-center">
            <CheckCircle2 className="w-8 h-8 mb-1" />
            <span className="font-bold text-sm">Account Created Successfully!</span>
            <span>Redirecting to admin login...</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Full Name</label>
              <input
                type="text"
                placeholder="e.g. System Administrator"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-slate-900/60 text-slate-100 rounded-lg border border-slate-800 focus:border-blue-500 focus:outline-none transition text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Email Address</label>
              <input
                type="email"
                placeholder="e.g. admin@medtrust.ai"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-slate-900/60 text-slate-100 rounded-lg border border-slate-800 focus:border-blue-500 focus:outline-none transition text-sm"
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
                className="w-full px-3.5 py-2.5 bg-slate-900/60 text-slate-100 rounded-lg border border-slate-800 focus:border-blue-500 focus:outline-none transition text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold rounded-lg shadow-lg shadow-blue-600/20 transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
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
            Already have an account? <Link href="/admin/login" className="text-blue-400 hover:underline hover:text-blue-300 font-medium">Sign In</Link>
          </p>
        )}
      </div>
    </div>
  );
}
