"use client";

import React from "react";
import Link from "next/link";

export default function Dashboard() {
  return (
    <div className="flex min-h-screen bg-[#0B1220] items-center justify-center text-white">
      <div className="text-center">
        <h1 className="text-3xl font-bold mb-4">Role-Specific Portal Required</h1>
        <p className="mb-6">Please select your role from the portal selection page.</p>
        <Link href="/portal-selection" className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded transition">
          Choose Portal
        </Link>
      </div>
    </div>
  );
}
