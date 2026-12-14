"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, Loader2, AlertCircle, CheckCircle } from "lucide-react";

export default function PatientRegister() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("Male");
  const [bloodGroup, setBloodGroup] = useState("A+");
  const [history, setHistory] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      // Step 1: Create user account for login
      const registerRes = await fetch("http://localhost:8000/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password: password,
          role: "Patient",
        }),
      });

      if (!registerRes.ok) {
        const errData = await registerRes.json().catch(() => null);
        const detail = errData?.detail || `Registration failed (status ${registerRes.status})`;
        setError(detail);
        setLoading(false);
        return;
      }

      // Step 2: Also create the patient medical record
      try {
        await fetch("http://localhost:8000/api/patients", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: name.trim(),
            age: parseInt(age) || 30,
            gender: gender,
            blood_group: bloodGroup,
            history: history.trim(),
          }),
        });
      } catch {
        // Patient record creation is optional — user account was already created
        console.warn("Patient medical record creation failed, but account was created.");
      }

      setSuccess("Account created successfully! Redirecting to login...");
      setTimeout(() => {
        router.push("/patient/login");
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
      <div className="w-full max-w-md p-6 glass-panel rounded-xl shadow-xl border border-emerald-500/25">
        <div className="flex items-center mb-6">
          <div className="p-2 bg-emerald-600/10 rounded-lg mr-3 border border-emerald-500/20">
            <User className="w-6 h-6 text-emerald-500" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white tracking-wide">Patient Registration</h2>
            <p className="text-slate-400 text-xs mt-0.5">Register for MedTrust AI Ledger</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-4 p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg text-xs flex items-start gap-2">
            <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Full Name</label>
            <input
              type="text"
              placeholder="e.g. John Doe"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-3.5 py-2 bg-slate-900/60 text-slate-100 rounded-lg border border-slate-800 focus:border-emerald-500 focus:outline-none transition text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Email Address</label>
            <input
              type="email"
              placeholder="e.g. john@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-3.5 py-2 bg-slate-900/60 text-slate-100 rounded-lg border border-slate-800 focus:border-emerald-500 focus:outline-none transition text-sm"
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
              className="w-full px-3.5 py-2 bg-slate-900/60 text-slate-100 rounded-lg border border-slate-800 focus:border-emerald-500 focus:outline-none transition text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Age</label>
              <input
                type="number"
                placeholder="45"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                required
                className="w-full px-3.5 py-2 bg-slate-900/60 text-slate-100 rounded-lg border border-slate-800 focus:border-emerald-500 focus:outline-none transition text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-900/60 text-slate-100 rounded-lg border border-slate-800 focus:border-emerald-500 focus:outline-none transition text-sm"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Blood Group</label>
            <select
              value={bloodGroup}
              onChange={(e) => setBloodGroup(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-900/60 text-slate-100 rounded-lg border border-slate-800 focus:border-emerald-500 focus:outline-none transition text-sm"
            >
              <option value="A+">A+</option>
              <option value="A-">A-</option>
              <option value="B+">B+</option>
              <option value="B-">B-</option>
              <option value="O+">O+</option>
              <option value="O-">O-</option>
              <option value="AB+">AB+</option>
              <option value="AB-">AB-</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Medical History Notes</label>
            <textarea
              placeholder="e.g. History of asthma, allergic to penicillin..."
              value={history}
              onChange={(e) => setHistory(e.target.value)}
              rows={3}
              className="w-full px-3.5 py-2 bg-slate-900/60 text-slate-100 rounded-lg border border-slate-800 focus:border-emerald-500 focus:outline-none transition text-sm resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold rounded-lg shadow-lg shadow-emerald-600/20 transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Registering Account...</span>
              </>
            ) : (
              <span>Create Account</span>
            )}
          </button>
        </form>

        <p className="mt-6 text-xs text-center text-slate-400">
          Already registered? <Link href="/patient/login" className="text-emerald-400 hover:underline hover:text-emerald-300 font-medium">Login</Link>
        </p>
      </div>
    </div>
  );
}
