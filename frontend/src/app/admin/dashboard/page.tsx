"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Shield,
  Brain,
  Lock,
  Activity,
  Cpu,
  Cloud,
  Calendar,
  Users,
  Upload,
  FileText,
  CheckCircle,
  AlertTriangle,
  LogOut,
  RefreshCw,
  Plus,
  Search,
  Download,
  Fingerprint,
  TrendingUp,
  AlertCircle,
  Clock,
  ExternalLink,
  ChevronRight,
  BookOpen
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar
} from "recharts";


export default function AdminDashboard() {
  const router = useRouter();
  
  // App states
  const [adminName, setAdminName] = useState("System Administrator");
  const [activeTab, setActiveTab] = useState("diagnostics");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Data states
  const [patients, setPatients] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [s3Files, setS3Files] = useState<any[]>([]);
  const [blockchainLedger, setBlockchainLedger] = useState<any[]>([]);
  const [driftMetrics, setDriftMetrics] = useState<any>(null);
  const [federatedMetrics, setFederatedMetrics] = useState<any>({
    round_completed: false,
    nodes: {
      Hospital_Saint_Jude: [0.32, 0.45, 0.12, 0.11],
      Mayo_Clinic_East: [0.30, 0.46, 0.13, 0.11],
      Johns_Hopkins_A2: [0.35, 0.44, 0.11, 0.10]
    },
    global_aggregated: [0.323, 0.450, 0.120, 0.107],
    accuracy: 0.954,
    loss: 0.112
  });

  // Action states - Patient / Appointment
  const [newPatient, setNewPatient] = useState({ name: "", age: "", gender: "Male", blood_group: "A+", history: "" });
  const [newAppt, setNewAppt] = useState({ patient_name: "", doctor: "Dr. Gregory House", date: "", time: "" });
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [patientTimeline, setPatientTimeline] = useState<any[]>([]);
  const [newTimelineEvent, setNewTimelineEvent] = useState({ event: "", description: "" });
  const [addingPatient, setAddingPatient] = useState(false);
  const [addingAppt, setAddingAppt] = useState(false);

  // Action states - Diagnostics
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<any>(null);
  
  const [diagnosing, setDiagnosing] = useState(false);
  const [diagnosisResult, setDiagnosisResult] = useState<any>(null);
  const [selectedDisease, setSelectedDisease] = useState("Pneumonia");
  const [selectedModel, setSelectedModel] = useState("EfficientNetB0");
  
  const [blockchainRegLoading, setBlockchainRegLoading] = useState(false);
  const [blockchainRegResult, setBlockchainRegResult] = useState<any>(null);

  const [pdfGenerating, setPdfGenerating] = useState(false);
  const [pdfResult, setPdfResult] = useState<any>(null);
  const [doctorComments, setDoctorComments] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Authenticate user check
  useEffect(() => {
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");
    const name = localStorage.getItem("userName");
    
    if (!token || role !== "Admin") {
      router.push("/admin/login");
      return;
    }
    if (name) {
      setAdminName(name);
    }

    // Fetch initial datasets
    fetchPatients();
    fetchAppointments();
    fetchS3Files();
    fetchBlockchainLedger();
    fetchDriftMetrics();
  }, []);

  // Show a temporary success alert helper
  const triggerSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(""), 4000);
  };

  // Show a temporary error alert helper
  const triggerError = (msg: string) => {
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(""), 5000);
  };

  // API Callers
  const fetchPatients = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/patients");
      if (res.ok) {
        const data = await res.json();
        setPatients(data);
        if (data.length > 0 && !selectedPatientId) {
          setSelectedPatientId(data[0].id);
        }
      }
    } catch (e) {
      console.error("Error fetching patients:", e);
    }
  };

  const fetchAppointments = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/appointments");
      if (res.ok) {
        setAppointments(await res.json());
      }
    } catch (e) {
      console.error("Error fetching appointments:", e);
    }
  };

  const fetchS3Files = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/cloud/s3");
      if (res.ok) {
        setS3Files(await res.json());
      }
    } catch (e) {
      console.error("Error fetching S3 files:", e);
    }
  };

  const fetchBlockchainLedger = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/blockchain/ledger");
      if (res.ok) {
        setBlockchainLedger(await res.json());
      }
    } catch (e) {
      console.error("Error fetching ledger:", e);
    }
  };

  const fetchDriftMetrics = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/monitoring/drift");
      if (res.ok) {
        setDriftMetrics(await res.json());
      }
    } catch (e) {
      console.error("Error fetching drift metrics:", e);
    }
  };

  // Fetch specific patient's timeline when changed
  useEffect(() => {
    if (selectedPatientId) {
      fetchPatientTimeline(selectedPatientId);
    }
  }, [selectedPatientId]);

  const fetchPatientTimeline = async (patientId: string) => {
    try {
      const res = await fetch(`http://localhost:8000/api/patients/${patientId}/timeline`);
      if (res.ok) {
        setPatientTimeline(await res.json());
      }
    } catch (e) {
      console.error("Error fetching timeline:", e);
    }
  };

  // Actions
  const handleAddPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingPatient(true);
    try {
      const res = await fetch("http://localhost:8000/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newPatient.name,
          age: parseInt(newPatient.age) || 30,
          gender: newPatient.gender,
          blood_group: newPatient.blood_group,
          history: newPatient.history
        })
      });
      if (res.ok) {
        triggerSuccess("Patient registered successfully!");
        setNewPatient({ name: "", age: "", gender: "Male", blood_group: "A+", history: "" });
        fetchPatients();
      } else {
        triggerError("Failed to register patient.");
      }
    } catch (e) {
      triggerError("Network error registering patient.");
    } finally {
      setAddingPatient(false);
    }
  };

  const handleAddAppt = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingAppt(true);
    try {
      const res = await fetch("http://localhost:8000/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newAppt)
      });
      if (res.ok) {
        triggerSuccess("Appointment scheduled successfully!");
        setNewAppt({ patient_name: "", doctor: "Dr. Gregory House", date: "", time: "" });
        fetchAppointments();
      } else {
        triggerError("Failed to schedule appointment.");
      }
    } catch (e) {
      triggerError("Network error scheduling appointment.");
    } finally {
      setAddingAppt(false);
    }
  };

  const handleAddTimelineEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId) return;
    try {
      const res = await fetch(`http://localhost:8000/api/patients/${selectedPatientId}/timeline`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTimelineEvent)
      });
      if (res.ok) {
        triggerSuccess("Timeline event logged!");
        setNewTimelineEvent({ event: "", description: "" });
        fetchPatientTimeline(selectedPatientId);
      }
    } catch (e) {
      triggerError("Network error logging timeline event.");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFile(e.target.files[0]);
      // Reset diagnostic steps
      setUploadResult(null);
      setDiagnosisResult(null);
      setBlockchainRegResult(null);
      setPdfResult(null);
    }
  };

  const handleUploadScan = async () => {
    if (!selectedFile) return;
    setUploading(true);
    setUploadResult(null);
    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      const res = await fetch("http://localhost:8000/api/upload", {
        method: "POST",
        body: formData
      });
      if (res.ok) {
        const data = await res.json();
        setUploadResult(data);
        triggerSuccess("Scan uploaded and forensic checks completed!");
        fetchS3Files(); // Refresh cloud files list
      } else {
        triggerError("Failed to upload scan.");
      }
    } catch (e) {
      triggerError("Network error uploading scan.");
    } finally {
      setUploading(false);
    }
  };

  const handleDiagnose = async () => {
    if (!uploadResult) return;
    setDiagnosing(true);
    setDiagnosisResult(null);

    const formData = new FormData();
    formData.append("modality", uploadResult.modality_guess);
    formData.append("disease", selectedDisease);
    formData.append("model", selectedModel);

    try {
      const res = await fetch("http://localhost:8000/api/diagnose", {
        method: "POST",
        body: formData
      });
      if (res.ok) {
        const data = await res.json();
        setDiagnosisResult(data);
        triggerSuccess("AI diagnosis generated with explainable saliency map!");
      } else {
        triggerError("Diagnosis failed.");
      }
    } catch (e) {
      triggerError("Network error running diagnosis.");
    } finally {
      setDiagnosing(false);
    }
  };

  const handleRegisterBlockchain = async () => {
    if (!uploadResult) return;
    setBlockchainRegLoading(true);
    setBlockchainRegResult(null);
    try {
      const res = await fetch("http://localhost:8000/api/blockchain/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hash: uploadResult.hash,
          filename: uploadResult.filename,
          type: uploadResult.modality_guess
        })
      });
      if (res.ok) {
        const data = await res.json();
        setBlockchainRegResult(data);
        triggerSuccess("Report successfully registered on-chain!");
        fetchBlockchainLedger(); // Refresh ledger view
      } else {
        triggerError("Blockchain registration failed.");
      }
    } catch (e) {
      triggerError("Network error connecting to ledger.");
    } finally {
      setBlockchainRegLoading(false);
    }
  };

  const handleGeneratePdfReport = async () => {
    if (!selectedPatientId || !uploadResult || !diagnosisResult) return;
    setPdfGenerating(true);
    setPdfResult(null);

    const activePatient = patients.find(p => p.id === selectedPatientId);
    
    const formData = new FormData();
    formData.append("patient_id", selectedPatientId);
    formData.append("patient_name", activePatient?.name || "John Doe");
    formData.append("age", String(activePatient?.age || 40));
    formData.append("gender", activePatient?.gender || "Male");
    formData.append("disease", diagnosisResult.disease);
    formData.append("confidence", String(diagnosisResult.confidence));
    formData.append("risk_level", diagnosisResult.risk_level);
    formData.append("comments", doctorComments);
    formData.append("explanation", diagnosisResult.generative_report);

    try {
      const res = await fetch("http://localhost:8000/api/report/generate", {
        method: "POST",
        body: formData
      });
      if (res.ok) {
        const data = await res.json();
        setPdfResult(data);
        triggerSuccess("Cryptographic PDF report compiled!");
        fetchS3Files(); // Refresh files list
      } else {
        triggerError("Failed to generate PDF.");
      }
    } catch (e) {
      triggerError("Network error generating PDF report.");
    } finally {
      setPdfGenerating(false);
    }
  };

  const simulateFederatedRound = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/federated/simulate", {
        method: "POST"
      });
      if (res.ok) {
        const data = await res.json();
        setFederatedMetrics(data);
        triggerSuccess("Federated model round complete. Synchronized weights across hospitals!");
      }
    } catch (e) {
      triggerError("Could not simulate federated round.");
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    router.push("/admin/login");
  };

  return (
    <div className="flex h-screen bg-[#070b13] overflow-hidden text-slate-100 font-sans">
      
      {/* Dynamic Alerts */}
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

      {/* Sidebar Nav */}
      <aside className="w-64 bg-[#0d1527]/90 border-r border-slate-800/60 flex flex-col justify-between shrink-0">
        <div>
          {/* Logo */}
          <div className="p-6 border-b border-slate-800/40 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center border border-blue-400/20 shadow-md">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <div>
              <span className="font-bold text-base tracking-tight text-white flex items-center gap-1">
                MedTrust <span className="text-blue-500 font-extrabold text-[10px] px-1.5 py-0.2 rounded bg-blue-500/10 border border-blue-500/20">AI</span>
              </span>
              <span className="text-[9px] text-slate-400 block tracking-widest uppercase">Admin Terminal</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1">
            {[
              { id: "diagnostics", label: "Diagnostic Core", icon: <Brain className="w-4 h-4" /> },
              { id: "patients", label: "Patients & Schedule", icon: <Users className="w-4 h-4" /> },
              { id: "drift", label: "AI Drift Monitor", icon: <Activity className="w-4 h-4" /> },
              { id: "federated", label: "Federated Learning", icon: <Cpu className="w-4 h-4" /> },
              { id: "ledger", label: "Blockchain Ledger", icon: <Lock className="w-4 h-4" /> },
              { id: "cloud", label: "Cloud S3 Browser", icon: <Cloud className="w-4 h-4" /> },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id === "drift") fetchDriftMetrics();
                  if (tab.id === "ledger") fetchBlockchainLedger();
                  if (tab.id === "cloud") fetchS3Files();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-blue-600 text-white shadow-md shadow-blue-600/10 border border-blue-400/20"
                    : "text-slate-400 hover:bg-slate-800/40 hover:text-white"
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* User Card */}
        <div className="p-4 border-t border-slate-800/40 space-y-3 bg-[#0a0f1c]/40">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-blue-600/25 border border-blue-500/30 flex items-center justify-center font-bold text-xs text-blue-400">
              AD
            </div>
            <div className="overflow-hidden">
              <span className="block text-xs font-bold text-white truncate">{adminName}</span>
              <span className="block text-[9px] text-slate-400 uppercase tracking-wide">Administrator</span>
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

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 bg-[#070b13] overflow-y-auto">
        {/* Top bar */}
        <header className="h-14 border-b border-slate-800/60 px-6 flex items-center justify-between bg-[#0B1220]/60 backdrop-blur-md sticky top-0 z-40">
          <div className="flex items-center gap-3">
            <h1 className="text-sm font-bold text-white capitalize tracking-wide">{activeTab.replace("-", " ")}</h1>
            <div className="h-4 w-px bg-slate-800" />
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Activity className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
              <span>Diagnostic System Online</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                fetchPatients();
                fetchAppointments();
                fetchS3Files();
                fetchBlockchainLedger();
                fetchDriftMetrics();
                triggerSuccess("All data tables refreshed!");
              }}
              className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
              title="Refresh Global Data"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <span className="text-[10px] font-mono bg-slate-950 px-2.5 py-1 rounded border border-slate-800 text-slate-400">
              LATENCY: 4ms
            </span>
          </div>
        </header>

        {/* Tab view handler */}
        <div className="p-6 max-w-7xl w-full mx-auto space-y-6">
          
          {/* TAB 1: DIAGNOSTIC CORE */}
          {activeTab === "diagnostics" && (
            <div className="space-y-6">
              <div className="bg-[#0b1220]/40 border border-slate-800/60 p-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 backdrop-blur-sm">
                <div>
                  <h2 className="text-base font-bold text-white tracking-wide">Verify & Analyze Scans</h2>
                  <p className="text-slate-400 text-xs mt-0.5">Upload patient images for multi-modality forgery checks, explainable classification, and blockchain ledger registration.</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex flex-col text-right">
                    <span className="text-[10px] text-slate-400 uppercase tracking-widest">Active Model</span>
                    <select
                      value={selectedModel}
                      onChange={(e) => setSelectedModel(e.target.value)}
                      className="bg-slate-900 border border-slate-800 rounded px-2 py-1 text-xs text-blue-400 font-bold focus:outline-none"
                    >
                      <option value="EfficientNetB0">EfficientNetB0 (Champion)</option>
                      <option value="ResNet50">ResNet50</option>
                      <option value="DenseNet121">DenseNet121</option>
                      <option value="VGG19">VGG19</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Left Side: Upload Controls & Diagnostic Progress */}
                <div className="lg:col-span-4 space-y-6">
                  {/* File Selector Card */}
                  <div className="p-5 glass-panel rounded-2xl border border-slate-800/60 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-blue-600/5 rounded-full blur-2xl pointer-events-none" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-4 flex items-center gap-2">
                      <Upload className="w-3.5 h-3.5 text-blue-400" />
                      Step 1: Scan Selection
                    </h3>
                    
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="border border-dashed border-slate-800 hover:border-blue-500/50 bg-[#090f1a]/60 hover:bg-[#0c1424]/80 p-6 rounded-xl text-center cursor-pointer transition-all duration-200"
                    >
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        className="hidden"
                        accept="image/*"
                      />
                      <div className="w-10 h-10 rounded-full bg-slate-900 flex items-center justify-center mx-auto mb-3 border border-slate-800">
                        <Upload className="w-5 h-5 text-slate-400" />
                      </div>
                      <span className="block text-xs font-bold text-white">
                        {selectedFile ? selectedFile.name : "Select Image Scan File"}
                      </span>
                      <span className="block text-[10px] text-slate-400 mt-1">
                        Supports JPEG, PNG, or DICOM simulator formats
                      </span>
                    </div>

                    {selectedFile && (
                      <button
                        onClick={handleUploadScan}
                        disabled={uploading}
                        className="w-full mt-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg text-xs transition disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {uploading ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Running Forensics (ELA/Noise)...</span>
                          </>
                        ) : (
                          <span>Perform Forensic Upload</span>
                        )}
                      </button>
                    )}
                  </div>

                  {/* Diagnosis Configuration */}
                  {uploadResult && (
                    <div className="p-5 glass-panel rounded-2xl border border-slate-800/60 relative animate-fade-in">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-4 flex items-center gap-2">
                        <Brain className="w-3.5 h-3.5 text-indigo-400" />
                        Step 2: Diagnosis Engine
                      </h3>

                      <div className="space-y-4 text-xs">
                        <div>
                          <label className="block font-semibold text-slate-400 mb-1">Target Modality</label>
                          <span className="block p-2 bg-[#090f1a] rounded text-slate-200 border border-slate-800 font-mono">
                            {uploadResult.modality_guess}
                          </span>
                        </div>

                        <div>
                          <label className="block font-semibold text-slate-400 mb-1">Target Pathology</label>
                          <select
                            value={selectedDisease}
                            onChange={(e) => setSelectedDisease(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 rounded p-2 text-slate-200 focus:outline-none"
                          >
                            <option value="Pneumonia">Pneumonia</option>
                            <option value="Tuberculosis">Tuberculosis</option>
                            <option value="Covid-19">Covid-19</option>
                            <option value="Brain Tumor">Brain Tumor</option>
                            <option value="Stroke Detection">Stroke Detection</option>
                            <option value="Alzheimer's Detection">Alzheimer's Detection</option>
                            <option value="Lung Cancer">Lung Cancer</option>
                            <option value="Liver Disease">Liver Disease</option>
                          </select>
                        </div>

                        <button
                          onClick={handleDiagnose}
                          disabled={diagnosing}
                          className="w-full py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold rounded-lg transition disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                        >
                          {diagnosing ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              <span>Running CNN Models & Grad-CAM...</span>
                            </>
                          ) : (
                            <span>Run AI Diagnostics</span>
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Blockchain & PDF Reports */}
                  {diagnosisResult && (
                    <div className="p-5 glass-panel rounded-2xl border border-slate-800/60 space-y-4 animate-fade-in">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                        <Lock className="w-3.5 h-3.5 text-emerald-400" />
                        Step 3: Verification & Output
                      </h3>

                      <div className="space-y-3">
                        {/* Blockchain block submission */}
                        {!blockchainRegResult ? (
                          <button
                            onClick={handleRegisterBlockchain}
                            disabled={blockchainRegLoading}
                            className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition flex items-center justify-center gap-2 cursor-pointer"
                          >
                            {blockchainRegLoading ? (
                              <RefreshCw className="w-3 h-3 animate-spin" />
                            ) : (
                              <Fingerprint className="w-3.5 h-3.5" />
                            )}
                            <span>Register File on Blockchain Ledger</span>
                          </button>
                        ) : (
                          <div className="p-3 bg-emerald-950/20 border border-emerald-500/20 text-emerald-400 rounded-lg text-xs space-y-1">
                            <span className="font-bold flex items-center gap-1">
                              <CheckCircle className="w-3.5 h-3.5" /> Recorded on Blockchain
                            </span>
                            <span className="block font-mono text-[9px] truncate">Block: {blockchainRegResult.block_hash}</span>
                          </div>
                        )}

                        {/* PDF compilation */}
                        <div className="border-t border-slate-800 pt-3 space-y-3">
                          <label className="block text-[11px] font-semibold text-slate-400">Doctor Verification Notes</label>
                          <textarea
                            value={doctorComments}
                            onChange={(e) => setDoctorComments(e.target.value)}
                            placeholder="Add secondary doctor annotations, clinical remarks..."
                            className="w-full h-16 bg-slate-900 border border-slate-800 rounded p-2 text-xs text-slate-200 focus:outline-none resize-none"
                          />
                          
                          <div className="flex items-center gap-3">
                            <span className="text-[10px] text-slate-400 font-semibold uppercase">Assign Patient ID:</span>
                            <select
                              value={selectedPatientId}
                              onChange={(e) => setSelectedPatientId(e.target.value)}
                              className="bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-200 focus:outline-none"
                            >
                              {patients.map(p => (
                                <option key={p.id} value={p.id}>{p.name} ({p.id})</option>
                              ))}
                            </select>
                          </div>

                          {!pdfResult ? (
                            <button
                              onClick={handleGeneratePdfReport}
                              disabled={pdfGenerating}
                              className="w-full py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold rounded-lg transition flex items-center justify-center gap-2 cursor-pointer"
                            >
                              {pdfGenerating ? (
                                <RefreshCw className="w-3 h-3 animate-spin" />
                              ) : (
                                <FileText className="w-3.5 h-3.5" />
                              )}
                              <span>Compile Cryptographic PDF Report</span>
                            </button>
                          ) : (
                            <a
                              href={`http://localhost:8000${pdfResult.pdf_download_url}`}
                              target="_blank"
                              rel="noreferrer"
                              className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition flex items-center justify-center gap-2 cursor-pointer text-center text-decoration-none"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download PDF Report</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                </div>

                {/* Right Side: Scan Rendering, ELA, Grad-CAM Overlay, Reports */}
                <div className="lg:col-span-8 space-y-6">
                  {/* Image Renderings Grid */}
                  {uploadResult && (
                    <div className="p-5 glass-panel rounded-2xl border border-slate-800/60 space-y-4">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                        <Fingerprint className="w-3.5 h-3.5 text-blue-400" />
                        Forensic Modality Analysis (ELA & High Frequency Noise)
                      </h3>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* Original */}
                        <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-900 text-center">
                          <span className="block text-[10px] font-bold text-slate-400 mb-2 uppercase">Original Scan</span>
                          <div className="aspect-square relative flex items-center justify-center bg-slate-950 rounded-lg overflow-hidden border border-slate-900">
                            <img src={uploadResult.original_b64} alt="Original Scan" className="max-w-full max-h-full object-contain" />
                          </div>
                          <span className="block text-[10px] text-slate-400 font-mono mt-2 truncate">Hash: {uploadResult.hash.slice(0, 12)}...</span>
                        </div>

                        {/* ELA */}
                        <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-900 text-center">
                          <span className="block text-[10px] font-bold text-slate-400 mb-2 uppercase">Error Level Analysis</span>
                          <div className="aspect-square relative flex items-center justify-center bg-slate-950 rounded-lg overflow-hidden border border-slate-900">
                            <img src={uploadResult.ela_b64} alt="Error Level Analysis" className="max-w-full max-h-full object-contain" />
                          </div>
                          <div className="mt-2 flex items-center justify-between text-[9px] text-slate-400">
                            <span>Variance check</span>
                            <span className={uploadResult.forgery_detection.authentic ? "text-emerald-400 font-bold" : "text-red-400 font-bold"}>
                              {uploadResult.forgery_detection.authentic ? "Healthy" : "Tampering Detected"}
                            </span>
                          </div>
                        </div>

                        {/* Noise */}
                        <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-900 text-center">
                          <span className="block text-[10px] font-bold text-slate-400 mb-2 uppercase">Noise Extraction</span>
                          <div className="aspect-square relative flex items-center justify-center bg-slate-950 rounded-lg overflow-hidden border border-slate-900">
                            <img src={uploadResult.noise_b64} alt="Noise Analysis" className="max-w-full max-h-full object-contain" />
                          </div>
                          <div className="mt-2 flex items-center justify-between text-[9px] text-slate-400">
                            <span>Splicing indicator</span>
                            <span className="font-mono">{uploadResult.dimensions}</span>
                          </div>
                        </div>
                      </div>

                      {/* Forgery metrics notification */}
                      <div className={`p-4 rounded-xl border flex items-center justify-between text-xs gap-3 ${
                        uploadResult.forgery_detection.authentic 
                          ? "bg-emerald-950/10 border-emerald-500/20 text-emerald-400"
                          : "bg-red-950/10 border-red-500/20 text-red-400"
                      }`}>
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4" />
                          <div>
                            <span className="font-bold block">
                              {uploadResult.forgery_detection.authentic 
                                ? "Authenticity Verified: 100% Secure"
                                : "Tampering Warning: File forgery suspected!"}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {uploadResult.forgery_detection.authentic 
                                ? "High frequency noise and error rates conform to standard camera matrices."
                                : `Double compression anomaly localized. Estimated copy-paste spliced ratio: ${uploadResult.forgery_detection.forgery_percentage}%`}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="block font-mono font-bold text-sm">{uploadResult.forgery_detection.confidence}%</span>
                          <span className="block text-[8px] text-slate-400 uppercase tracking-widest">Confidence</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Diagnosis results */}
                  {diagnosisResult && (
                    <div className="p-5 glass-panel rounded-2xl border border-slate-800/60 space-y-4 animate-fade-in">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                        <Brain className="w-3.5 h-3.5 text-indigo-400" />
                        AI Diagnosis & Grad-CAM Visualization
                      </h3>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        
                        {/* Grad-CAM map renders */}
                        <div className="space-y-4">
                          <div className="grid grid-cols-2 gap-3">
                            <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-900 text-center">
                              <span className="block text-[9px] font-bold text-slate-400 mb-1.5 uppercase">Grad-CAM Overlay</span>
                              <div className="aspect-square relative flex items-center justify-center bg-slate-950 rounded-lg overflow-hidden border border-slate-900">
                                <img src={diagnosisResult.gradcam_b64} alt="Grad-CAM" className="max-w-full max-h-full object-contain" />
                              </div>
                            </div>

                            <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-900 text-center">
                              <span className="block text-[9px] font-bold text-slate-400 mb-1.5 uppercase">Grad-CAM++ Overlay</span>
                              <div className="aspect-square relative flex items-center justify-center bg-slate-950 rounded-lg overflow-hidden border border-slate-900">
                                <img src={diagnosisResult.gradcam_plus_b64} alt="Grad-CAM++" className="max-w-full max-h-full object-contain" />
                              </div>
                            </div>
                          </div>

                          {/* Confidence Indicator */}
                          <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-900 space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-slate-400">Diagnosis outcome</span>
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                diagnosisResult.status === "Positive" ? "bg-red-500/10 text-red-400 border border-red-500/20" : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                              }`}>
                                {diagnosisResult.status} ({diagnosisResult.disease})
                              </span>
                            </div>

                            {/* Custom linear progress bar */}
                            <div>
                              <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                                <span>Model Confidence Score</span>
                                <span>{diagnosisResult.confidence}%</span>
                              </div>
                              <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all duration-500 ${
                                    diagnosisResult.confidence > 75 
                                      ? "bg-red-500" 
                                      : (diagnosisResult.confidence > 40 ? "bg-orange-500" : "bg-emerald-500")
                                  }`}
                                  style={{ width: `${diagnosisResult.confidence}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Generative AI synthesis & explainability weights */}
                        <div className="space-y-4 flex flex-col justify-between">
                          <div className="p-4 bg-blue-950/10 border border-blue-500/10 text-blue-300 rounded-xl text-xs leading-relaxed space-y-2">
                            <span className="font-bold flex items-center gap-1 text-[11px] text-blue-400">
                              <FileText className="w-3.5 h-3.5" /> Generative Clinician Summary
                            </span>
                            <p className="text-slate-300 text-[11px]">
                              {diagnosisResult.generative_report}
                            </p>
                          </div>

                          {/* SHAP Weights */}
                          <div className="space-y-2">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Explainability Feature Weights (SHAP)</span>
                            <div className="space-y-1.5">
                              {diagnosisResult.shap.map((feat: any) => (
                                <div key={feat.name} className="flex items-center justify-between text-[10px]">
                                  <span className="text-slate-400 truncate max-w-[160px]">{feat.name}</span>
                                  <div className="flex items-center gap-2">
                                    <div className="w-24 h-1.5 bg-slate-900 rounded-full overflow-hidden">
                                      <div 
                                        className={`h-full ${feat.weight > 0 ? "bg-blue-500" : "bg-red-500"}`} 
                                        style={{ width: `${Math.min(Math.abs(feat.weight) * 200, 100)}%` }}
                                      />
                                    </div>
                                    <span className="font-mono text-slate-300">{feat.weight > 0 ? `+${feat.weight}` : feat.weight}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                        </div>
                      </div>
                    </div>
                  )}

                  {/* Empty state dashboard visual */}
                  {!uploadResult && (
                    <div className="h-[420px] rounded-3xl border border-dashed border-slate-800 flex flex-col items-center justify-center text-center p-6 bg-[#0a0f1c]/20">
                      <div className="w-16 h-16 rounded-full bg-slate-950 flex items-center justify-center border border-slate-800 text-slate-600 mb-4 animate-float">
                        <Shield className="w-7 h-7" />
                      </div>
                      <h4 className="text-sm font-bold text-slate-300">Awaiting Upload</h4>
                      <p className="text-xs text-slate-400 max-w-sm mt-1">
                        Please upload a patient scan image file in the left sidebar to execute forgery analysis and diagnostic verification.
                      </p>
                    </div>
                  )}

                </div>

              </div>

            </div>
          )}

          {/* TAB 2: PATIENTS & SCHEDULE */}
          {activeTab === "patients" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Left Column: Manage Patients List & Appointments */}
              <div className="lg:col-span-8 space-y-6">
                
                {/* Patients Table */}
                <div className="p-5 glass-panel rounded-2xl border border-slate-800/60">
                  <div className="flex justify-between items-center mb-4">
                    <div>
                      <h3 className="text-sm font-bold text-white tracking-wide">Patient Database</h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">List of clinical records stored inside the FastAPI database.</p>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-widest text-[9px]">
                          <th className="py-2.5 px-3">Patient ID</th>
                          <th className="py-2.5 px-3">Name</th>
                          <th className="py-2.5 px-3">Age / Gender</th>
                          <th className="py-2.5 px-3">Blood Group</th>
                          <th className="py-2.5 px-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40">
                        {patients.map(p => (
                          <tr
                            key={p.id}
                            onClick={() => setSelectedPatientId(p.id)}
                            className={`hover:bg-slate-800/30 transition cursor-pointer ${
                              selectedPatientId === p.id ? "bg-blue-600/10 border-l-2 border-blue-500" : ""
                            }`}
                          >
                            <td className="py-3 px-3 font-mono font-bold text-blue-400">{p.id}</td>
                            <td className="py-3 px-3 font-semibold text-white">{p.name}</td>
                            <td className="py-3 px-3 text-slate-300">{p.age} years / {p.gender}</td>
                            <td className="py-3 px-3 text-slate-300">{p.blood_group}</td>
                            <td className="py-3 px-3 text-right">
                              <button
                                onClick={() => setSelectedPatientId(p.id)}
                                className="px-2.5 py-1 bg-slate-900 border border-slate-800 text-slate-400 hover:text-white rounded text-[10px] font-bold cursor-pointer"
                              >
                                View Timeline
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Appointments Schedule */}
                <div className="p-5 glass-panel rounded-2xl border border-slate-800/60">
                  <div>
                    <h3 className="text-sm font-bold text-white tracking-wide">Appointments Schedule</h3>
                    <p className="text-[11px] text-slate-400 mb-4 mt-0.5">Pending and scheduled scans with practitioners.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {appointments.map((a: any) => (
                      <div key={a.id} className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-900 flex justify-between items-start">
                        <div className="space-y-1">
                          <span className="text-[9px] font-bold uppercase font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-blue-400">{a.id}</span>
                          <span className="block font-bold text-white text-xs mt-1">{a.patient_name}</span>
                          <span className="block text-[10px] text-slate-400">{a.doctor}</span>
                        </div>
                        <div className="text-right space-y-1">
                          <span className="block text-[10px] text-slate-300 font-mono flex items-center justify-end gap-1">
                            <Clock className="w-3 h-3 text-slate-400" /> {a.time}
                          </span>
                          <span className="block text-[10px] text-slate-400">{a.date}</span>
                          <span className={`inline-block text-[9px] font-semibold px-2 py-0.5 rounded ${
                            a.status === "Confirmed" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-orange-500/10 text-orange-400 border border-orange-500/20"
                          }`}>
                            {a.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* Right Column: Register Patient & Book Appointments Forms */}
              <div className="lg:col-span-4 space-y-6">
                
                {/* Add Patient Form */}
                <div className="p-5 glass-panel rounded-2xl border border-slate-800/60">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-4 flex items-center gap-2">
                    <Plus className="w-3.5 h-3.5 text-blue-400" />
                    Register New Patient
                  </h3>

                  <form onSubmit={handleAddPatient} className="space-y-3.5 text-xs">
                    <div>
                      <label className="block text-slate-400 mb-1">Full Name</label>
                      <input
                        type="text"
                        value={newPatient.name}
                        onChange={(e) => setNewPatient({ ...newPatient, name: e.target.value })}
                        required
                        placeholder="Johnathan Doe"
                        className="w-full bg-slate-900 border border-slate-800 rounded p-2 text-slate-200 focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-400 mb-1">Age</label>
                        <input
                          type="number"
                          value={newPatient.age}
                          onChange={(e) => setNewPatient({ ...newPatient, age: e.target.value })}
                          required
                          placeholder="45"
                          className="w-full bg-slate-900 border border-slate-800 rounded p-2 text-slate-200 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">Gender</label>
                        <select
                          value={newPatient.gender}
                          onChange={(e) => setNewPatient({ ...newPatient, gender: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-800 rounded p-2 text-slate-200 focus:outline-none"
                        >
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-400 mb-1">Blood Group</label>
                        <select
                          value={newPatient.blood_group}
                          onChange={(e) => setNewPatient({ ...newPatient, blood_group: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-800 rounded p-2 text-slate-200 focus:outline-none"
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
                    </div>

                    <div>
                      <label className="block text-slate-400 mb-1">Clinical History Notes</label>
                      <textarea
                        value={newPatient.history}
                        onChange={(e) => setNewPatient({ ...newPatient, history: e.target.value })}
                        placeholder="e.g. Minor asthma, allergy to penicillin..."
                        className="w-full h-16 bg-slate-900 border border-slate-800 rounded p-2 text-slate-200 focus:outline-none resize-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={addingPatient}
                      className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded transition disabled:opacity-50 cursor-pointer"
                    >
                      {addingPatient ? "Adding..." : "Add Patient Record"}
                    </button>
                  </form>
                </div>

                {/* Patient Timeline / Details view */}
                {selectedPatientId && (
                  <div className="p-5 glass-panel rounded-2xl border border-slate-800/60 space-y-4">
                    <div className="border-b border-slate-800 pb-3">
                      <span className="text-[10px] text-slate-400 uppercase tracking-widest font-mono">Patient Timeline Tracker</span>
                      <h4 className="text-sm font-bold text-white mt-1">
                        {patients.find(p => p.id === selectedPatientId)?.name || "Patient Info"}
                      </h4>
                    </div>

                    {/* Timeline Event list */}
                    <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
                      {patientTimeline.length === 0 ? (
                        <p className="text-[11px] text-slate-400 italic">No timeline entries logged for this patient yet.</p>
                      ) : (
                        patientTimeline.map((evt, idx) => (
                          <div key={idx} className="relative pl-4 border-l border-slate-800 pb-2 text-[11px]">
                            <div className="absolute left-[-4.5px] top-1 w-2.5 h-2.5 rounded-full bg-blue-500 border border-[#070b13]" />
                            <span className="block font-semibold text-slate-300 font-mono text-[9px]">{evt.date}</span>
                            <span className="block font-bold text-white">{evt.event}</span>
                            <span className="block text-slate-400">{evt.description}</span>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Add Event Form */}
                    <form onSubmit={handleAddTimelineEvent} className="space-y-2 pt-2 border-t border-slate-800 text-xs">
                      <input
                        type="text"
                        value={newTimelineEvent.event}
                        onChange={(e) => setNewTimelineEvent({ ...newTimelineEvent, event: e.target.value })}
                        placeholder="Event (e.g. Heart Monitor Check)"
                        required
                        className="w-full bg-slate-900 border border-slate-800 rounded p-1.5 text-slate-200 text-xs focus:outline-none"
                      />
                      <textarea
                        value={newTimelineEvent.description}
                        onChange={(e) => setNewTimelineEvent({ ...newTimelineEvent, description: e.target.value })}
                        placeholder="Description..."
                        required
                        className="w-full h-12 bg-slate-900 border border-slate-800 rounded p-1.5 text-slate-200 text-xs focus:outline-none resize-none"
                      />
                      <button type="submit" className="w-full py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded font-bold transition text-xs cursor-pointer">
                        Add Timeline Event
                      </button>
                    </form>
                  </div>
                )}

                {/* Schedule Appointment Form */}
                <div className="p-5 glass-panel rounded-2xl border border-slate-800/60">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-4 flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                    Schedule Appointment
                  </h3>

                  <form onSubmit={handleAddAppt} className="space-y-3.5 text-xs">
                    <div>
                      <label className="block text-slate-400 mb-1">Select Patient</label>
                      <select
                        value={newAppt.patient_name}
                        onChange={(e) => setNewAppt({ ...newAppt, patient_name: e.target.value })}
                        required
                        className="w-full bg-slate-900 border border-slate-800 rounded p-2 text-slate-200 focus:outline-none"
                      >
                        <option value="">-- Choose Patient --</option>
                        {patients.map(p => (
                          <option key={p.id} value={p.name}>{p.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-400 mb-1">Doctor / Diagnostic Specialist</label>
                      <input
                        type="text"
                        value={newAppt.doctor}
                        onChange={(e) => setNewAppt({ ...newAppt, doctor: e.target.value })}
                        required
                        placeholder="Dr. Gregory House"
                        className="w-full bg-slate-900 border border-slate-800 rounded p-2 text-slate-200 focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-400 mb-1">Date</label>
                        <input
                          type="date"
                          value={newAppt.date}
                          onChange={(e) => setNewAppt({ ...newAppt, date: e.target.value })}
                          required
                          className="w-full bg-slate-900 border border-slate-800 rounded p-2 text-slate-200 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">Time</label>
                        <input
                          type="text"
                          value={newAppt.time}
                          onChange={(e) => setNewAppt({ ...newAppt, time: e.target.value })}
                          required
                          placeholder="e.g. 10:30 AM"
                          className="w-full bg-slate-900 border border-slate-800 rounded p-2 text-slate-200 focus:outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={addingAppt}
                      className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded transition disabled:opacity-50 cursor-pointer"
                    >
                      {addingAppt ? "Scheduling..." : "Schedule Scan Run"}
                    </button>
                  </form>
                </div>

              </div>

            </div>
          )}

          {/* TAB 3: AI DRIFT MONITOR */}
          {activeTab === "drift" && (
            <div className="space-y-6">
              
              {/* Drift Overview */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
                
                <div className="p-4 bg-slate-900/50 border border-slate-800 rounded-2xl">
                  <span className="block text-[10px] text-slate-400 uppercase tracking-widest font-semibold">Active Models Monitored</span>
                  <span className="block text-xl font-bold text-white mt-1">3 CNN Cores</span>
                  <span className="block text-[10px] text-slate-400 mt-1">EfficientNetB0, DenseNet, ResNet</span>
                </div>

                <div className="p-4 bg-slate-900/50 border border-slate-800 rounded-2xl">
                  <span className="block text-[10px] text-slate-400 uppercase tracking-widest font-semibold">Dataset Shift Threshold</span>
                  <span className="block text-xl font-bold text-blue-400 mt-1">KS p-val &lt; 0.05</span>
                  <span className="block text-[10px] text-slate-400 mt-1">Kolmogorov-Smirnov feature check</span>
                </div>

                {driftMetrics && (
                  <>
                    <div className="p-4 bg-slate-900/50 border border-slate-800 rounded-2xl">
                      <span className="block text-[10px] text-slate-400 uppercase tracking-widest font-semibold">Current Drift Status</span>
                      <span className={`block text-base font-bold mt-1 ${
                        driftMetrics.alert ? "text-red-400" : "text-emerald-400"
                      }`}>
                        {driftMetrics.history[driftMetrics.history.length - 1].status}
                      </span>
                      <span className="block text-[10px] text-slate-400 mt-1">
                        Score: {driftMetrics.history[driftMetrics.history.length - 1].drift_score}
                      </span>
                    </div>

                    <div className="p-4 bg-slate-900/50 border border-slate-800 rounded-2xl">
                      <span className="block text-[10px] text-slate-400 uppercase tracking-widest font-semibold">AI Baseline Accuracy</span>
                      <span className="block text-xl font-bold text-white mt-1">
                        {(driftMetrics.history[driftMetrics.history.length - 1].accuracy * 100).toFixed(1)}%
                      </span>
                      <span className="block text-[10px] text-slate-400 mt-1">Target benchmark: 98%</span>
                    </div>
                  </>
                )}

              </div>

              {/* Alert Status Banner */}
              {driftMetrics && driftMetrics.alert && (
                <div className="p-4 bg-red-950/20 border border-red-500/20 text-red-400 rounded-xl flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="w-5 h-5 shrink-0" />
                    <div>
                      <span className="block font-bold text-xs">Critical Dataset Shift Warning!</span>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {driftMetrics.alert_message || "The input image distribution profile deviates significantly from the training baseline."}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={fetchDriftMetrics}
                    className="px-3 py-1 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 font-bold rounded text-[10px] cursor-pointer"
                  >
                    Re-Analyze Distribution
                  </button>
                </div>
              )}

              {/* Live Drift Metrics Graph (HTML simulated bars for high rendering assurance) */}
              {driftMetrics && (
                <div className="p-5 glass-panel rounded-2xl border border-slate-800/60">
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">Continuous Drift & Accuracy History</h3>
                      <p className="text-[10px] text-slate-400 mt-0.5">Real-time telemetry showing loss of performance over consecutive training epochs.</p>
                    </div>
                    <span className="text-[9px] bg-slate-900 border border-slate-800 text-slate-400 px-2 py-0.5 rounded font-mono">
                      Telemetry Sync: Online
                    </span>
                  </div>

                  <div className="space-y-4">
                    {driftMetrics.history.map((pt: any) => (
                      <div key={pt.epoch} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span className="text-slate-400 font-bold">Epoch {pt.epoch}</span>
                          <div className="flex gap-4">
                            <span className="text-slate-400">Drift score: <strong className={pt.drift_score > 0.2 ? "text-red-400" : "text-blue-400"}>{pt.drift_score}</strong></span>
                            <span className="text-slate-400">Accuracy: <strong>{(pt.accuracy * 100).toFixed(1)}%</strong></span>
                            <span className={`font-semibold ${pt.status.includes("Critical") ? "text-red-400" : (pt.status.includes("Warning") ? "text-orange-400" : "text-emerald-400")}`}>
                              {pt.status}
                            </span>
                          </div>
                        </div>
                        <div className="w-full h-3 bg-slate-950/80 rounded border border-slate-900 overflow-hidden flex gap-0.5">
                          {/* Accuracy bar */}
                          <div className="h-full bg-blue-600" style={{ width: `${pt.accuracy * 80}%` }} title={`Accuracy: ${pt.accuracy}`} />
                          {/* Drift score indicator (orange/red bar starting from end) */}
                          <div
                            className={`h-full ${pt.drift_score > 0.2 ? "bg-red-500" : "bg-orange-500"}`}
                            style={{ width: `${pt.drift_score * 100}%` }}
                            title={`Drift Score: ${pt.drift_score}`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Feature-Level KS Test Details */}
              {driftMetrics && (
                <div className="p-5 glass-panel rounded-2xl border border-slate-800/60">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-4">Deep Feature Drift Breakdown</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {Object.entries(driftMetrics.features_monitored).map(([feat, stat]: any) => (
                      <div key={feat} className="p-4 bg-slate-950/40 rounded-xl border border-slate-900 text-xs">
                        <span className="block font-bold text-white mb-2">{feat}</span>
                        <span className="font-mono text-slate-400 block">{stat}</span>
                        <div className="mt-3 flex items-center justify-between text-[10px] text-slate-400 border-t border-slate-900 pt-2">
                          <span>Stat Method</span>
                          <span className="text-blue-400 font-bold">Kolmogorov-Smirnov</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          )}

          {/* TAB 4: FEDERATED LEARNING */}
          {activeTab === "federated" && (
            <div className="space-y-6">
              
              {/* Federated status cards */}
              <div className="bg-[#0b1220]/40 border border-slate-800/60 p-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-white tracking-wide">Multi-Hospital Federated Learning</h2>
                  <p className="text-slate-400 text-xs mt-0.5">Aggregate local model parameters securely using Federated Averaging without exporting sensitive patient scan files.</p>
                </div>
                <button
                  onClick={simulateFederatedRound}
                  className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-lg text-xs transition shadow-lg shadow-blue-500/20 cursor-pointer"
                >
                  Trigger Federated Sync Round
                </button>
              </div>

              {/* Live metrics indicator */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                <div className="p-4 bg-slate-900/50 border border-slate-800 rounded-2xl flex items-center justify-between">
                  <div>
                    <span className="block text-[10px] text-slate-400 uppercase tracking-widest font-semibold">Aggregated Accuracy</span>
                    <span className="block text-xl font-bold text-emerald-400 mt-1">{(federatedMetrics.accuracy * 100).toFixed(2)}%</span>
                  </div>
                  <TrendingUp className="w-8 h-8 text-emerald-500/20" />
                </div>

                <div className="p-4 bg-slate-900/50 border border-slate-800 rounded-2xl flex items-center justify-between">
                  <div>
                    <span className="block text-[10px] text-slate-400 uppercase tracking-widest font-semibold">Federated Convergence Loss</span>
                    <span className="block text-xl font-bold text-blue-400 mt-1">{federatedMetrics.loss}</span>
                  </div>
                  <Cpu className="w-8 h-8 text-blue-500/20" />
                </div>

                <div className="p-4 bg-slate-900/50 border border-slate-800 rounded-2xl flex items-center justify-between">
                  <div>
                    <span className="block text-[10px] text-slate-400 uppercase tracking-widest font-semibold">Active Client Nodes</span>
                    <span className="block text-xl font-bold text-white mt-1">3 Hospital Servers</span>
                  </div>
                  <Cloud className="w-8 h-8 text-slate-500/20" />
                </div>

              </div>

              {/* Hospital Nodes Details */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Node Weight lists */}
                <div className="p-5 glass-panel rounded-2xl border border-slate-800/60">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-4">Client Model Weight Vectors</h3>

                  <div className="space-y-4 text-xs">
                    {Object.entries(federatedMetrics.nodes).map(([hospital, weights]: any) => (
                      <div key={hospital} className="p-3 bg-slate-950/60 border border-slate-900 rounded-xl space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-white capitalize">{hospital.replace(/_/g, " ")}</span>
                          <span className="text-[9px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Synced</span>
                        </div>
                        <div className="flex gap-2">
                          {weights.map((w: number, i: number) => (
                            <span key={i} className="flex-1 text-center py-1 bg-slate-900 border border-slate-800 text-slate-300 font-mono rounded text-[10px]">
                              {w.toFixed(3)}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Global Aggregation averages */}
                <div className="p-5 glass-panel rounded-2xl border border-slate-800/60 flex flex-col justify-between">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">Global Model Aggregation Matrix</h3>
                    <p className="text-[10px] text-slate-400 mb-4">Aggregated global model weights generated using standard Federated Averaging (FedAvg).</p>
                    
                    <div className="p-4 bg-blue-950/10 border border-blue-500/10 text-blue-300 rounded-xl space-y-3">
                      <span className="block font-bold text-xs text-blue-400">FedAvg Target Weights:</span>
                      <div className="flex gap-3">
                        {federatedMetrics.global_aggregated.map((w: number, i: number) => (
                          <div key={i} className="flex-1 text-center">
                            <span className="block text-[8px] text-slate-400 uppercase tracking-widest mb-1">Layer {i+1}</span>
                            <span className="block py-1.5 bg-slate-950 border border-slate-800 text-white font-mono rounded text-[11px] font-bold">
                              {w.toFixed(3)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-900/50 border border-slate-800 rounded-xl text-[10px] text-slate-400 leading-relaxed mt-4">
                    The federated training cycle securely updates these target weights dynamically every time a new training round is triggered, improving diagnostic safety without local data leaks.
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* TAB 5: BLOCKCHAIN LEDGER */}
          {activeTab === "ledger" && (
            <div className="space-y-6">
              
              {/* Ledger Summary info */}
              <div className="p-5 glass-panel rounded-2xl border border-slate-800/60 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">MedTrust Blockchain Registry Ledger</h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Secure, cryptographic tamper-proof index log of generated diagnostic report hashes.</p>
                </div>
                {blockchainLedger.length > 0 && (
                  <div className="flex gap-4 text-xs">
                    <div className="text-right">
                      <span className="block text-[9px] text-slate-400 uppercase font-bold">Total Blocks</span>
                      <span className="block font-bold text-white">{blockchainLedger.length}</span>
                    </div>
                    <div className="text-right">
                      <span className="block text-[9px] text-slate-400 uppercase font-bold">Mining Difficulty</span>
                      <span className="block font-bold text-blue-400 font-mono">D_2 (SHA-256 Prefix)</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Blockchain timeline blocks */}
              <div className="space-y-4">
                {blockchainLedger.map((block: any, idx: number) => (
                  <div key={block.index} className="p-4 bg-[#0a0f1c]/80 border border-slate-850 rounded-2xl relative overflow-hidden animate-fade-in">
                    
                    {/* Glowing side accent */}
                    <div className={`absolute top-0 bottom-0 left-0 w-1.5 ${
                      idx === 0 ? "bg-blue-600" : "bg-emerald-500"
                    }`} />

                    <div className="flex flex-col md:flex-row justify-between gap-4 text-xs pl-3">
                      {/* Left: Block indexing & timestamp */}
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-extrabold uppercase font-mono px-2 py-0.5 bg-slate-900 border border-slate-800 text-blue-400">Block #{block.index}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{new Date(block.timestamp * 1000).toLocaleString()}</span>
                        </div>
                        <div className="mt-3 space-y-1">
                          <span className="block text-slate-400">Hash: <strong className="font-mono text-white text-[11px]">{block.hash}</strong></span>
                          <span className="block text-slate-400">Prev Hash: <strong className="font-mono text-slate-500 text-[10px]">{block.previous_hash}</strong></span>
                        </div>
                      </div>

                      {/* Right: Transactions list */}
                      <div className="md:w-96 p-3 bg-slate-950/60 rounded-xl border border-slate-900 space-y-2 shrink-0">
                        <span className="block text-[9px] text-slate-400 uppercase tracking-widest font-semibold">Block Transactions</span>
                        {block.transactions.length === 0 ? (
                          <span className="block text-[10px] text-slate-400 italic">Genesis Block</span>
                        ) : (
                          block.transactions.map((tx: any, tIdx: number) => (
                            <div key={tIdx} className="space-y-1 text-[10px]">
                              <div className="flex justify-between items-center text-slate-300">
                                <span className="font-bold truncate max-w-[140px]">{tx.filename}</span>
                                <span className="px-1.5 py-0.2 bg-blue-900/10 text-blue-400 border border-blue-500/20 rounded text-[8px] font-mono font-bold uppercase">{tx.file_type}</span>
                              </div>
                              <span className="block text-[9px] text-slate-400 font-mono truncate">SHA-256: {tx.file_hash}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                  </div>
                ))}
              </div>

            </div>
          )}

          {/* TAB 6: CLOUD S3 BROWSER */}
          {activeTab === "cloud" && (
            <div className="space-y-6">
              
              {/* Storage Overview */}
              <div className="p-5 glass-panel rounded-2xl border border-slate-800/60">
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-white tracking-wide">AWS S3 Medical Storage Browser</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">Secure, HIPAA-compliant simulated image and diagnostic report buckets.</p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-widest text-[9px]">
                        <th className="py-2.5 px-3">File Name</th>
                        <th className="py-2.5 px-3">Target Bucket</th>
                        <th className="py-2.5 px-3">File Size</th>
                        <th className="py-2.5 px-3">Uploaded Date</th>
                        <th className="py-2.5 px-3 text-right">Privacy Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/40 font-mono text-[11px]">
                      {s3Files.map((file: any, idx: number) => (
                        <tr key={idx} className="hover:bg-slate-800/25 transition">
                          <td className="py-3 px-3 font-semibold text-slate-200 flex items-center gap-2">
                            <Cloud className="w-3.5 h-3.5 text-blue-500" />
                            {file.name}
                          </td>
                          <td className="py-3 px-3 text-slate-400">{file.bucket}</td>
                          <td className="py-3 px-3 text-slate-300">{file.size}</td>
                          <td className="py-3 px-3 text-slate-400">{file.time}</td>
                          <td className="py-3 px-3 text-right">
                            <span className="inline-block text-[9px] font-semibold px-2 py-0.5 bg-blue-900/10 text-blue-400 border border-blue-500/20 rounded-full font-sans uppercase">
                              Encrypted (AES-256)
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

        </div>
      </main>
    </div>
  );
}
