"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Stethoscope, Loader2, AlertCircle, Info } from "lucide-react";

export default function DoctorLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const username = email.trim().toLowerCase();

      const res = await fetch("http://localhost:8000/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: username,
          password: password,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        const detail = errData?.detail || `Login failed (status ${res.status})`;
        setError(detail);
        setLoading(false);
        return;
      }

      const data = await res.json();

      // Handle MFA flow
      if (data.mfa_required) {
        localStorage.setItem("temp_token", data.temp_token);
        localStorage.setItem("pending_role", "Doctor");
        router.push("/verify-otp");
        return;
      }

      // Store token and role information
      localStorage.setItem("token", data.token);
      localStorage.setItem("role", data.role);
      localStorage.setItem("userName", data.name);

      // Verify if role is Doctor. If not, alert the user but proceed.
      if (data.role !== "Doctor") {
        setError(`Warning: Logged in as ${data.role}, redirecting to portal selection.`);
        setTimeout(() => {
          router.push("/portal-selection");
        }, 1500);
        return;
      }

      router.push("/doctor/dashboard");
    } catch (err) {
      console.error(err);
      setError("Failed to connect to backend server. Please verify the backend is running on port 8000.");
    } finally {
      setLoading(false);
    }
  };

  const fillDemoCredentials = () => {
    setEmail("doctor");
    setPassword("password");
  };

  return (
    <div className="flex min-h-screen bg-[#0B1220] items-center justify-center p-4">
      <div className="w-full max-w-md p-6 glass-panel rounded-xl shadow-xl border border-indigo-500/25">
        <div className="flex items-center mb-6">
          <div className="p-2 bg-indigo-600/10 rounded-lg mr-3 border border-indigo-500/20">
            <Stethoscope className="w-6 h-6 text-indigo-500" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white tracking-wide">Doctor Portal Login</h2>
            <p className="text-slate-400 text-xs mt-0.5">MedTrust Authentication System</p>
          </div>
        </div>

        {/* Demo Credentials Info */}
        <div className="mb-4 p-3 bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 rounded-lg text-xs flex items-start gap-2">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <span>Demo credentials: <strong>doctor</strong> / <strong>password</strong></span>
            <button
              type="button"
              onClick={fillDemoCredentials}
              className="ml-2 text-indigo-400 hover:text-indigo-200 underline cursor-pointer"
            >
              Auto-fill
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Username</label>
            <input
              type="text"
              placeholder="doctor"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 bg-slate-900/60 text-slate-100 rounded-lg border border-slate-800 focus:border-indigo-500 focus:outline-none transition text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Password</label>
            <input
              type="password"
              placeholder="password"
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
                <span>Authenticating...</span>
              </>
            ) : (
              <span>Sign In to Doctor Portal</span>
            )}
          </button>
        </form>

        <p className="mt-6 text-xs text-center text-slate-400">
          New doctor? <Link href="/doctor/register" className="text-indigo-400 hover:underline hover:text-indigo-300 font-medium">Create an Account</Link>
        </p>
      </div>
    </div>
  );
}
