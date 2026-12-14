"use client";

import React from "react";
import Link from "next/link";
import { Shield, User, Stethoscope, ArrowRight } from "lucide-react";

export default function PortalSelection() {
  const portals = [
    {
      role: "Admin",
      href: "/admin/login",
      icon: <Shield className="w-8 h-8 text-blue-400 group-hover:text-blue-300 transition-colors" />,
      description: "Manage system security, view data drift metrics, federated learning nodes, and blockchain ledgers.",
      color: "from-blue-600/20 to-indigo-600/10 border-blue-500/20 hover:border-blue-500/50 shadow-blue-500/5"
    },
    {
      role: "Doctor",
      href: "/doctor/login",
      icon: <Stethoscope className="w-8 h-8 text-emerald-400 group-hover:text-emerald-300 transition-colors" />,
      description: "Upload scans, configuration AI diagnostic runs, view explainability maps, and commit reports on-chain.",
      color: "from-emerald-600/20 to-teal-600/10 border-emerald-500/20 hover:border-emerald-500/50 shadow-emerald-500/5"
    },
    {
      role: "Patient",
      href: "/patient/login",
      icon: <User className="w-8 h-8 text-purple-400 group-hover:text-purple-300 transition-colors" />,
      description: "Access diagnostic records, check scan cryptographic hashes against the blockchain, and request appointments.",
      color: "from-purple-600/20 to-pink-600/10 border-purple-500/20 hover:border-purple-500/50 shadow-purple-500/5"
    }
  ];

  return (
    <div className="relative flex min-h-screen bg-[#0B1220] items-center justify-center p-6 overflow-hidden">
      {/* Background Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-600/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="relative z-10 w-full max-w-5xl">
        <div className="text-center mb-12">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Select Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-300">MedTrust AI</span> Portal
          </h1>
          <p className="mt-3 text-slate-400 text-sm max-w-md mx-auto">
            Choose your role to access specialized medical authentication, cryptographic verification, and clinical diagnostics.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {portals.map((p) => (
            <Link key={p.role} href={p.href} className="group">
              <div className={`h-full p-8 rounded-2xl border bg-slate-900/40 backdrop-blur-xl bg-gradient-to-br ${p.color} transition-all duration-300 transform hover:-translate-y-1.5 flex flex-col justify-between shadow-2xl`}>
                <div>
                  <div className="w-14 h-14 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-center mb-6 shadow-inner">
                    {p.icon}
                  </div>
                  <h3 className="text-xl font-bold text-white mb-3 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-white group-hover:to-slate-300 transition-all">
                    {p.role} Portal
                  </h3>
                  <p className="text-slate-400 text-sm leading-relaxed mb-8">
                    {p.description}
                  </p>
                </div>
                
                <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-400 group-hover:text-white transition-colors">
                  <span>ENTER PORTAL</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1.5" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

