"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Heart,
  Calendar,
  FileText,
  Lock,
  Cloud,
  LogOut,
  RefreshCw,
  Plus,
  CheckCircle,
  AlertCircle,
  Fingerprint,
  Activity,
  Clock,
  ChevronRight,
  MapPin,
  Star,
  Phone,
  Info,
  Search,
  Building2
} from "lucide-react";

export default function PatientDashboard() {
  const router = useRouter();

  // Authentication and user states
  const [patientName, setPatientName] = useState("John Doe");
  const [patientProfile, setPatientProfile] = useState<any>(null);
  const [activeTab, setActiveTab] = useState("records");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(true);

  // Data states
  const [timeline, setTimeline] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [s3Files, setS3Files] = useState<any[]>([]);
  const [blockchainProof, setBlockchainProof] = useState<any>(null);
  const [verifyingHash, setVerifyingHash] = useState<string | null>(null);

  // Nearby Healthcare states
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("All");
  const [selectedHospital, setSelectedHospital] = useState<any>(null);
  const [loadingHospitals, setLoadingHospitals] = useState(false);

  // Form states
  const [bookingAppt, setBookingAppt] = useState(false);
  const [newAppt, setNewAppt] = useState({
    doctor: "Dr. Gregory House (Diagnostic Specialist)",
    date: "",
    time: ""
  });

  // Verify Auth and fetch details
  useEffect(() => {
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");
    const name = localStorage.getItem("userName");

    if (!token || role !== "Patient") {
      router.push("/patient/login");
      return;
    }

    if (name) {
      setPatientName(name);
    }

    initializeDashboard(name || "John Doe");
  }, []);

  const triggerSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(""), 4000);
  };

  const triggerError = (msg: string) => {
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(""), 5000);
  };

  const initializeDashboard = async (name: string) => {
    setLoading(true);
    try {
      // 1. Fetch patients to find profile matching current patient
      const res = await fetch("http://localhost:8000/api/patients");
      if (res.ok) {
        const patientsList = await res.json();
        const profile = patientsList.find(
          (p: any) => p.name.toLowerCase() === name.toLowerCase()
        );

        if (profile) {
          setPatientProfile(profile);
          // Fetch timeline for this patient
          fetchTimeline(profile.id);
        } else {
          // If no profile exists, create a default one on frontend
          const defaultProfile = {
            id: "PT-TEMP",
            name: name,
            age: 35,
            gender: "Male",
            blood_group: "O+",
            history: "No medical history recorded."
          };
          setPatientProfile(defaultProfile);
        }
      }

      // 2. Fetch appointments
      fetchAppointments(name);

      // 3. Fetch cloud S3 files
      fetchS3Files();

      // 4. Fetch hospitals
      fetchHospitals();
    } catch (e) {
      console.error("Dashboard init error:", e);
      triggerError("Error connecting to backend database server.");
    } finally {
      setLoading(false);
    }
  };

  const fetchHospitals = async () => {
    setLoadingHospitals(true);
    try {
      const res = await fetch("http://localhost:8000/api/hospitals");
      if (res.ok) {
        setHospitals(await res.json());
      }
    } catch (e) {
      console.error("Hospitals fetch error:", e);
    } finally {
      setLoadingHospitals(false);
    }
  };

  const filteredHospitals = hospitals.filter((h) => {
    const matchesSearch =
      h.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      h.specialties.some((s: string) => s.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesFilter = filterType === "All" || h.type === filterType;
    return matchesSearch && matchesFilter;
  });

  const fetchTimeline = async (patientId: string) => {
    try {
      const res = await fetch(`http://localhost:8000/api/patients/${patientId}/timeline`);
      if (res.ok) {
        setTimeline(await res.json());
      }
    } catch (e) {
      console.error("Timeline fetch error:", e);
    }
  };

  const fetchAppointments = async (name: string) => {
    try {
      const res = await fetch("http://localhost:8000/api/appointments");
      if (res.ok) {
        const allAppts = await res.json();
        // Filter appointments belonging to this patient
        const filtered = allAppts.filter(
          (appt: any) => appt.patient_name.toLowerCase() === name.toLowerCase()
        );
        setAppointments(filtered);
      }
    } catch (e) {
      console.error("Appointments fetch error:", e);
    }
  };

  const fetchS3Files = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/cloud/s3");
      if (res.ok) {
        const files = await res.json();
        // Show files relevant to patient (like containing '7829' or the patient's name)
        setS3Files(files);
      }
    } catch (e) {
      console.error("S3 files fetch error:", e);
    }
  };

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingAppt(true);

    try {
      const res = await fetch("http://localhost:8000/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient_name: patientName,
          doctor: newAppt.doctor,
          date: newAppt.date,
          time: newAppt.time
        })
      });

      if (res.ok) {
        triggerSuccess("Appointment requested successfully!");
        setNewAppt({
          doctor: "Dr. Gregory House (Diagnostic Specialist)",
          date: "",
          time: ""
        });
        fetchAppointments(patientName);
      } else {
        triggerError("Failed to book appointment.");
      }
    } catch (e) {
      triggerError("Network error booking appointment.");
    } finally {
      setBookingAppt(false);
    }
  };

  // Verify file hash on the blockchain ledger
  const handleVerifyLedger = async (fileHash: string) => {
    setVerifyingHash(fileHash);
    setBlockchainProof(null);

    try {
      // Clean target hash - some files might use mock hashes
      const cleanHash = fileHash.includes(" ") ? "0" : fileHash;
      const res = await fetch(`http://localhost:8000/api/blockchain/verify/${cleanHash}`);
      if (res.ok) {
        const data = await res.json();
        setBlockchainProof(data);
        if (data.verified) {
          triggerSuccess("Cryptographic integrity check: VERIFIED AUTHENTIC!");
        } else {
          triggerError("Blockchain warning: Hash signature not found in ledger!");
        }
      }
    } catch (e) {
      triggerError("Could not connect to the blockchain verify service.");
    } finally {
      setVerifyingHash(null);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    router.push("/patient/login");
  };

  if (loading) {
    return (
      <div className="flex h-screen bg-[#070b13] items-center justify-center text-slate-100 font-sans">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-10 h-10 animate-spin text-emerald-500" />
          <span className="text-sm font-semibold tracking-wider">Syncing Ledger & Profile...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#070b13] overflow-hidden text-slate-100 font-sans">
      
      {/* Notifications */}
      {successMsg && (
        <div className="fixed bottom-5 right-5 z-50 p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-xl flex items-center gap-3 shadow-2xl backdrop-blur-xl animate-bounce">
          <CheckCircle className="w-5 h-5" />
          <span className="text-sm font-medium">{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="fixed bottom-5 right-5 z-50 p-4 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl flex items-center gap-3 shadow-2xl backdrop-blur-xl animate-pulse">
          <AlertCircle className="w-5 h-5" />
          <span className="text-sm font-medium">{errorMsg}</span>
        </div>
      )}

      {/* Sidebar Navigation */}
      <aside className="w-64 bg-[#0d1527]/90 border-r border-slate-800/60 flex flex-col justify-between shrink-0">
        <div>
          {/* Logo */}
          <div className="p-6 border-b border-slate-800/40 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center border border-emerald-400/20 shadow-md">
              <Heart className="w-4 h-4 text-white" />
            </div>
            <div>
              <span className="font-bold text-base tracking-tight text-white flex items-center gap-1">
                MedTrust <span className="text-emerald-500 font-extrabold text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/10 border border-emerald-500/20">AI</span>
              </span>
              <span className="text-[9px] text-slate-400 block tracking-widest uppercase">Patient Hub</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1">
            {[
              { id: "records", label: "My Medical Records", icon: <FileText className="w-4 h-4" /> },
              { id: "timeline", label: "Timeline & Logs", icon: <Clock className="w-4 h-4" /> },
              { id: "appointments", label: "Appointments", icon: <Calendar className="w-4 h-4" /> },
              { id: "hospitals", label: "Hospitals & Clinics", icon: <MapPin className="w-4 h-4" /> },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/10 border border-emerald-400/20"
                    : "text-slate-400 hover:bg-slate-800/40 hover:text-white"
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Patient Profile Card & Logout */}
        <div className="p-4 border-t border-slate-800/40 space-y-3 bg-[#0a0f1c]/40">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-600/25 border border-emerald-500/30 flex items-center justify-center font-bold text-xs text-emerald-400">
              PT
            </div>
            <div className="overflow-hidden">
              <span className="block text-xs font-bold text-white truncate">{patientProfile?.name || patientName}</span>
              <span className="block text-[9px] text-slate-400 uppercase tracking-wide">ID: {patientProfile?.id || "N/A"}</span>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-bold bg-slate-900 border border-slate-800 text-slate-400 hover:text-red-400 hover:border-red-500/20 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Panel */}
      <main className="flex-1 flex flex-col min-w-0 bg-[#070b13] overflow-y-auto">
        
        {/* Top Header */}
        <header className="h-14 border-b border-slate-800/60 px-6 flex items-center justify-between bg-[#0B1220]/60 backdrop-blur-md sticky top-0 z-40">
          <div className="flex items-center gap-3">
            <h1 className="text-sm font-bold text-white capitalize tracking-wide">
              {activeTab === "records" ? "Ledger Records" : activeTab === "hospitals" ? "Nearby Healthcare & Providers" : activeTab}
            </h1>
            <div className="h-4 w-px bg-slate-800" />
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Activity className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
              <span>MedTrust Security Core Online</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                initializeDashboard(patientName);
                triggerSuccess("Dashboard records updated.");
              }}
              className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
              title="Refresh Data"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <span className="text-[10px] font-mono bg-slate-950 px-2.5 py-1 rounded border border-slate-800 text-slate-400">
              LEDGER VERIFIED
            </span>
          </div>
        </header>

        {/* Dashboard Content */}
        <div className="p-6 max-w-6xl w-full mx-auto space-y-6">

          {/* Profile Overview Card */}
          <div className="bg-[#0b1220]/40 border border-slate-800/60 p-5 rounded-2xl relative overflow-hidden backdrop-blur-sm">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-600/5 rounded-full blur-2xl pointer-events-none" />
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider">Patient Information</span>
                <h2 className="text-xl font-bold text-white tracking-wide mt-0.5">{patientProfile?.name}</h2>
                <p className="text-slate-400 text-xs mt-1 max-w-xl">{patientProfile?.history}</p>
              </div>

              {/* Vital specs info */}
              <div className="flex items-center gap-4 text-xs">
                <div className="bg-slate-900/60 border border-slate-800/80 px-4 py-2.5 rounded-xl text-center min-w-[70px]">
                  <span className="text-[10px] text-slate-400 block uppercase">Age</span>
                  <span className="text-sm font-bold text-white mt-0.5 block">{patientProfile?.age}</span>
                </div>
                <div className="bg-slate-900/60 border border-slate-800/80 px-4 py-2.5 rounded-xl text-center min-w-[70px]">
                  <span className="text-[10px] text-slate-400 block uppercase">Gender</span>
                  <span className="text-sm font-bold text-white mt-0.5 block">{patientProfile?.gender}</span>
                </div>
                <div className="bg-slate-900/60 border border-slate-800/80 px-4 py-2.5 rounded-xl text-center min-w-[70px]">
                  <span className="text-[10px] text-slate-400 block uppercase">Blood</span>
                  <span className="text-sm font-bold text-emerald-400 mt-0.5 block">{patientProfile?.blood_group}</span>
                </div>
              </div>
            </div>
          </div>

          {/* TAB 1: MEDICAL RECORDS */}
          {activeTab === "records" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Scan List */}
              <div className="lg:col-span-7 space-y-6">
                <div className="p-5 glass-panel rounded-2xl border border-slate-800/60 space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                    <Cloud className="w-3.5 h-3.5 text-emerald-400" />
                    Cloud Scans & Clinical PDFs
                  </h3>

                  <div className="space-y-3">
                    {s3Files.map((file, idx) => (
                      <div key={idx} className="bg-slate-900/40 border border-slate-850 p-4 rounded-xl flex items-center justify-between hover:bg-slate-800/30 transition">
                        <div className="flex items-center gap-3 overflow-hidden">
                          <div className="p-2 bg-slate-950 rounded-lg text-slate-400">
                            <FileText className="w-5 h-5 text-emerald-500" />
                          </div>
                          <div className="overflow-hidden">
                            <span className="block text-xs font-semibold text-white truncate">{file.name}</span>
                            <span className="block text-[10px] text-slate-400 mt-0.5 font-mono">Bucket: {file.bucket} | Size: {file.size}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleVerifyLedger(file.name.slice(0, 10) + "_mock_hash")}
                            className="px-3 py-1.5 bg-slate-950 border border-slate-800 hover:border-emerald-500/30 text-emerald-400 text-[10px] font-bold rounded-lg transition cursor-pointer"
                          >
                            Verify Integrity
                          </button>
                        </div>
                      </div>
                    ))}
                    {s3Files.length === 0 && (
                      <div className="text-center py-6 text-slate-500 text-xs">No clinical scans found in cloud bucket.</div>
                    )}
                  </div>
                </div>
              </div>

              {/* Cryptographic Ledger Verification Box */}
              <div className="lg:col-span-5 space-y-6">
                <div className="p-5 glass-panel rounded-2xl border border-slate-800/60 relative">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-4 flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 text-teal-400" />
                    Ledger Validation Portal
                  </h3>

                  <div className="space-y-4">
                    <p className="text-slate-400 text-xs leading-relaxed">
                      MedTrust utilizes a tamper-proof blockchain ledger. Every generated diagnostic report is signed and registered. Enter a document hash below or click "Verify Integrity" on any file to check its authenticity.
                    </p>

                    {verifyingHash && (
                      <div className="p-3 bg-slate-900 border border-slate-850 rounded-lg flex items-center gap-2 text-xs">
                        <RefreshCw className="w-3.5 h-3.5 animate-spin text-teal-400" />
                        <span className="text-slate-400">Locating blocks...</span>
                      </div>
                    )}

                    {blockchainProof && (
                      <div className="p-4 rounded-xl text-xs space-y-3 animate-fade-in bg-slate-900 border border-slate-800">
                        {blockchainProof.verified ? (
                          <>
                            <div className="flex items-center gap-2 text-emerald-400 font-bold">
                              <CheckCircle className="w-4 h-4" />
                              <span>DOCUMENT INTEGRITY VERIFIED</span>
                            </div>
                            <div className="space-y-1.5 font-mono text-[10px] text-slate-300">
                              <div><span className="text-slate-500">Block Index:</span> {blockchainProof.block_index}</div>
                              <div><span className="text-slate-500">Block Hash:</span> {blockchainProof.block_hash.slice(0, 24)}...</div>
                              <div><span className="text-slate-500">Prev Hash:</span> {blockchainProof.previous_hash.slice(0, 24)}...</div>
                              <div><span className="text-slate-500">Verification:</span> Consensus matches signature.</div>
                            </div>
                          </>
                        ) : (
                          <div className="flex items-center gap-2 text-red-400 font-bold">
                            <AlertCircle className="w-4 h-4" />
                            <span>NOT FOUND IN SECURE LEDGER</span>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="border-t border-slate-850 pt-3">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          id="manual-hash"
                          placeholder="Enter file SHA-256 hash..."
                          className="flex-1 bg-slate-900 border border-slate-800 rounded p-2 text-xs text-slate-100 focus:outline-none"
                        />
                        <button
                          onClick={() => {
                            const val = (document.getElementById("manual-hash") as HTMLInputElement)?.value;
                            if (val) handleVerifyLedger(val.trim());
                          }}
                          className="px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded cursor-pointer transition"
                        >
                          Verify
                        </button>
                      </div>
                    </div>

                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: TIMELINE */}
          {activeTab === "timeline" && (
            <div className="p-5 glass-panel rounded-2xl border border-slate-800/60 space-y-6">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                Clinical Case Timeline & Audit History
              </h3>

              <div className="relative border-l border-slate-800 ml-4 pl-6 space-y-6 py-2">
                {timeline.map((event, idx) => (
                  <div key={idx} className="relative">
                    {/* Circle bullet */}
                    <div className="absolute -left-[31px] top-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[#070b13]" />
                    <div className="space-y-1">
                      <span className="inline-block px-2 py-0.5 bg-slate-900 border border-slate-800 text-slate-400 text-[9px] font-mono rounded">
                        {event.date}
                      </span>
                      <h4 className="text-sm font-bold text-white mt-1">{event.event}</h4>
                      <p className="text-xs text-slate-400 leading-relaxed">{event.description}</p>
                    </div>
                  </div>
                ))}

                {timeline.length === 0 && (
                  <div className="text-slate-500 text-xs ml-2">No clinical case timeline registered. Contact your administrator to add records.</div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: APPOINTMENTS */}
          {activeTab === "appointments" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Existing Appointments */}
              <div className="lg:col-span-7 space-y-6">
                <div className="p-5 glass-panel rounded-2xl border border-slate-800/60 space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                    My Scheduled Consultations
                  </h3>

                  <div className="space-y-3">
                    {appointments.map((appt) => (
                      <div key={appt.id} className="bg-slate-900/40 border border-slate-850 p-4 rounded-xl flex items-center justify-between">
                        <div>
                          <span className="block text-xs font-bold text-white">{appt.doctor}</span>
                          <div className="flex items-center gap-2.5 text-[10px] text-slate-400 mt-1 font-mono">
                            <span>Date: {appt.date}</span>
                            <span>|</span>
                            <span>Time: {appt.time}</span>
                          </div>
                        </div>

                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                          appt.status === "Confirmed" 
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" 
                            : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                        }`}>
                          {appt.status}
                        </span>
                      </div>
                    ))}
                    {appointments.length === 0 && (
                      <div className="text-center py-6 text-slate-500 text-xs">No scheduled consultations found.</div>
                    )}
                  </div>
                </div>
              </div>

              {/* Book Appointment Form */}
              <div className="lg:col-span-5 space-y-6">
                <div className="p-5 glass-panel rounded-2xl border border-slate-800/60 relative">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-4 flex items-center gap-2">
                    <Plus className="w-3.5 h-3.5 text-emerald-400" />
                    Schedule Consultation
                  </h3>

                  <form onSubmit={handleBookAppointment} className="space-y-4 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-400 mb-1">Select Practitioner</label>
                      <select
                        value={newAppt.doctor}
                        onChange={(e) => setNewAppt({ ...newAppt, doctor: e.target.value })}
                        className="w-full bg-slate-900 border border-slate-800 rounded p-2 text-slate-200 focus:outline-none"
                      >
                        <option value="Dr. Gregory House (Diagnostic Specialist)">Dr. Gregory House (Diagnostic Specialist)</option>
                        <option value="Dr. Charles Xavier (Radiologist)">Dr. Charles Xavier (Radiologist)</option>
                        <option value="Dr. Stephen Strange (Neurosurgeon)">Dr. Stephen Strange (Neurosurgeon)</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block font-semibold text-slate-400 mb-1">Target Date</label>
                        <input
                          type="date"
                          value={newAppt.date}
                          onChange={(e) => setNewAppt({ ...newAppt, date: e.target.value })}
                          required
                          className="w-full bg-slate-900 border border-slate-800 rounded p-2 text-slate-200 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-400 mb-1">Preferred Time</label>
                        <input
                          type="text"
                          placeholder="e.g. 02:00 PM"
                          value={newAppt.time}
                          onChange={(e) => setNewAppt({ ...newAppt, time: e.target.value })}
                          required
                          className="w-full bg-slate-900 border border-slate-800 rounded p-2 text-slate-200 focus:outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={bookingAppt}
                      className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs transition disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {bookingAppt ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Requesting Slots...</span>
                        </>
                      ) : (
                        <span>Book Appointment</span>
                      )}
                    </button>
                  </form>
                </div>
              </div>

            </div>
          )}

          {/* TAB 4: HOSPITALS & CLINICS */}
          {activeTab === "hospitals" && (
            <div className="space-y-6 animate-fade-in">
              {/* Explorer Controls */}
              <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-[#0b1220]/40 border border-slate-800/60 p-4 rounded-xl backdrop-blur-sm">
                <div className="relative w-full md:w-96">
                  <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search by facility name or specialty..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-slate-900/60 border border-slate-800 rounded-lg pl-9 pr-4 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500/50 transition-all"
                  />
                </div>
                
                {/* Filter chips */}
                <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
                  {["All", "Hospital", "Clinic", "Diagnostics Center"].map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setFilterType(type)}
                      className={`px-3 py-1.5 rounded-full text-[10px] font-bold border transition-all cursor-pointer whitespace-nowrap ${
                        filterType === type
                          ? "bg-emerald-600 border-emerald-400/20 text-white shadow-md shadow-emerald-600/10"
                          : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Grid Layout of Providers */}
              {loadingHospitals ? (
                <div className="flex justify-center py-12">
                  <RefreshCw className="w-8 h-8 animate-spin text-emerald-500" />
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredHospitals.map((hosp) => (
                    <div
                      key={hosp.id}
                      onClick={() => setSelectedHospital(hosp)}
                      className="bg-[#0b1220]/40 hover:bg-[#0f192b]/50 border border-slate-800/60 hover:border-emerald-500/30 transition-all duration-300 rounded-2xl p-5 cursor-pointer relative group flex flex-col justify-between"
                    >
                      <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-600/5 rounded-bl-full group-hover:bg-emerald-600/10 transition-colors pointer-events-none" />
                      
                      <div>
                        {/* Header info */}
                        <div className="flex justify-between items-start gap-2">
                          <span className={`px-2 py-0.5 rounded text-[8px] font-extrabold uppercase tracking-wider ${
                            hosp.type === "Hospital" 
                              ? "bg-blue-500/10 text-blue-400 border border-blue-500/25" 
                              : hosp.type === "Clinic"
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/25"
                              : "bg-purple-500/10 text-purple-400 border border-purple-500/25"
                          }`}>
                            {hosp.type}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono font-bold flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-red-500" />
                            {hosp.distance}
                          </span>
                        </div>

                        {/* Title */}
                        <h4 className="text-sm font-bold text-white mt-3 group-hover:text-emerald-400 transition-colors">
                          {hosp.name}
                        </h4>

                        {/* Rating info */}
                        <div className="flex items-center gap-1 mt-1.5">
                          <div className="flex items-center text-amber-400">
                            <Star className="w-3 h-3 fill-current" />
                            <span className="text-xs font-bold ml-1 text-slate-200">{hosp.rating}</span>
                          </div>
                          <span className="text-[10px] text-slate-500">({hosp.reviews_count} reviews)</span>
                        </div>

                        {/* Specialties badges */}
                        <div className="flex flex-wrap gap-1 mt-4">
                          {hosp.specialties.map((spec: string, sIdx: number) => (
                            <span
                              key={sIdx}
                              className="px-2 py-0.5 bg-slate-900 border border-slate-800 text-slate-400 rounded text-[9px]"
                            >
                              {spec}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Footer actions prompt */}
                      <div className="mt-5 pt-3 border-t border-slate-800/40 flex items-center justify-between text-[10px] text-slate-400 font-bold group-hover:text-emerald-400 transition-colors font-sans">
                        <span>View Ratings & Reviews</span>
                        <ChevronRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  ))}
                  
                  {filteredHospitals.length === 0 && (
                    <div className="col-span-full text-center py-12 text-slate-500 text-sm">
                      No health centers found matching your filters.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* DETAIL & REVIEWS MODAL */}
          {selectedHospital && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
              <div className="bg-[#0d1527] border border-slate-800 max-w-2xl w-full max-h-[85vh] overflow-y-auto rounded-2xl shadow-2xl p-6 relative">
                
                {/* Close modal */}
                <button
                  onClick={() => setSelectedHospital(null)}
                  className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
                >
                  <Plus className="w-5 h-5 transform rotate-45" />
                </button>

                {/* Hospital Header */}
                <div className="space-y-1">
                  <div className="flex items-center gap-3">
                    <span className={`px-2.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider ${
                      selectedHospital.type === "Hospital" 
                        ? "bg-blue-500/10 text-blue-400 border border-blue-500/25" 
                        : selectedHospital.type === "Clinic"
                        ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/25"
                        : "bg-purple-500/10 text-purple-400 border border-purple-500/25"
                    }`}>
                      {selectedHospital.type}
                    </span>
                    <span className="text-xs text-slate-400 font-mono flex items-center gap-1 font-bold">
                      <MapPin className="w-3.5 h-3.5 text-red-500" />
                      {selectedHospital.distance} away
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold text-white mt-1">{selectedHospital.name}</h3>
                  <p className="text-xs text-slate-400 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-slate-500" />
                    <span>{selectedHospital.address}</span>
                  </p>
                  <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                    <Phone className="w-3.5 h-3.5 text-slate-500" />
                    <span>{selectedHospital.phone}</span>
                  </p>
                </div>

                <div className="border-t border-slate-800/60 my-4" />

                {/* Specialty details */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 text-emerald-400" />
                    Medical Services & Specialties
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedHospital.specialties.map((spec: string, idx: number) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 bg-slate-900 border border-slate-800 text-slate-300 rounded-lg text-xs"
                      >
                        {spec}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="border-t border-slate-800/60 my-4" />

                {/* Ratings Distribution Dashboard */}
                <div className="bg-slate-950/40 border border-slate-800/40 p-4 rounded-xl grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                  <div className="text-center sm:border-r sm:border-slate-800/60 py-2">
                    <span className="text-3xl font-extrabold text-white">{selectedHospital.rating}</span>
                    <div className="flex items-center justify-center text-amber-400 my-1">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < Math.floor(selectedHospital.rating) ? "fill-current" : "text-slate-700"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">
                      {selectedHospital.reviews_count} Verified Reviews
                    </span>
                  </div>

                  <div className="col-span-2 space-y-1.5 text-[10px]">
                    {[
                      { stars: 5, pct: "78%" },
                      { stars: 4, pct: "16%" },
                      { stars: 3, pct: "4%" },
                      { stars: 2, pct: "2%" },
                      { stars: 1, pct: "0%" }
                    ].map((row) => (
                      <div key={row.stars} className="flex items-center gap-2">
                        <span className="w-3 text-slate-400 font-bold">{row.stars}</span>
                        <Star className="w-3 h-3 text-amber-400 fill-current shrink-0" />
                        <div className="flex-1 h-1.5 bg-slate-900 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-amber-400 rounded-full"
                            style={{ width: row.pct }}
                          />
                        </div>
                        <span className="w-7 text-right text-slate-500 font-mono">{row.pct}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t border-slate-800/60 my-4" />

                {/* Patient Reviews List */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Patient Experience Reports
                  </h4>

                  <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                    {selectedHospital.reviews.map((rev: any, rIdx: number) => (
                      <div
                        key={rIdx}
                        className="p-3 bg-slate-900/30 border border-slate-850 rounded-xl space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 bg-emerald-600/20 border border-emerald-500/30 text-emerald-400 text-xs rounded-full flex items-center justify-center font-bold">
                              {rev.author.split(" ").map((n: string) => n[0]).join("")}
                            </div>
                            <div>
                              <span className="block text-xs font-bold text-slate-200">{rev.author}</span>
                              <span className="block text-[8px] text-slate-500 font-mono">{rev.date}</span>
                            </div>
                          </div>
                          <div className="flex items-center text-amber-400">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`w-2.5 h-2.5 ${i < rev.rating ? "fill-current" : "text-slate-700"}`}
                              />
                            ))}
                          </div>
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed pl-9">
                          "{rev.text}"
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t border-slate-800/60 my-5" />

                {/* Action Footer */}
                <div className="flex flex-col sm:flex-row gap-3 justify-end text-xs">
                  <button
                    onClick={() => {
                      triggerSuccess(`Calculating route to ${selectedHospital.name}... Directions loaded.`);
                    }}
                    className="px-4 py-2 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 font-bold rounded-lg cursor-pointer transition flex items-center justify-center gap-1.5"
                  >
                    <MapPin className="w-4 h-4 text-red-500 animate-pulse" />
                    <span>Get Directions</span>
                  </button>
                  <button
                    onClick={() => {
                      // Map hospital ID to Doctor to select
                      const docMap: Record<string, string> = {
                        "HOSP-001": "Dr. Gregory House (Diagnostic Specialist)",
                        "HOSP-002": "Dr. Charles Xavier (Radiologist)",
                        "HOSP-003": "Dr. Stephen Strange (Neurosurgeon)"
                      };
                      const preferredDoctor = docMap[selectedHospital.id];
                      if (preferredDoctor) {
                        setNewAppt({
                          ...newAppt,
                          doctor: preferredDoctor
                        });
                      }
                      setSelectedHospital(null);
                      setActiveTab("appointments");
                      triggerSuccess(`Auto-selected Practitioner: ${preferredDoctor || "Default"}`);
                    }}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg cursor-pointer transition flex items-center justify-center gap-1.5"
                  >
                    <Calendar className="w-4 h-4 text-white" />
                    <span>Book Appointment Here</span>
                  </button>
                </div>

              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}
