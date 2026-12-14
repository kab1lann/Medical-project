import React from "react";
import Link from "next/link";
import { User } from "lucide-react";

export default function PatientLogin() {
  return (
    <div className="flex min-h-screen bg-[#0B1220] items-center justify-center">
      <div className="w-full max-w-md p-6 glass-panel rounded-xl shadow-xl">
        <div className="flex items-center mb-4">
          <User className="w-6 h-6 text-green-500 mr-2" />
          <h2 className="text-xl font-bold text-white">Patient Login</h2>
        </div>
        <form className="space-y-4">
          <input type="email" placeholder="Email" className="w-full px-3 py-2 bg-slate-800/60 text-white rounded" />
          <input type="password" placeholder="Password" className="w-full px-3 py-2 bg-slate-800/60 text-white rounded" />
          <button type="submit" className="w-full py-2 bg-green-600 hover:bg-green-500 text-white font-semibold rounded transition">
            Sign In
          </button>
        </form>
        <p className="mt-4 text-sm text-slate-400">
          New patient? <Link href="/patient/register" className="text-green-400 hover:underline">Register</Link>
        </p>
      </div>
    </div>
  );
}
