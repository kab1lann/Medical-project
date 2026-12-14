"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Shield,
  Brain,
  Users,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  FileText,
  Download,
  LogOut
} from "lucide-react";

export default function DoctorDashboard() {
  const router = useRouter();

  // Auth check
  useEffect(() => {
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");
    if (!token || role !== "Doctor") {
      router.push("/doctor/login");
    }
  }, []);

  // State
  const [doctorName, setDoctorName] = useState("Doctor");
  const [activeTab, setActiveTab] = useState("diagnostics");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [uploadResult, setUploadResult] = useState<any>(null);
  const [diagnosisResult, setDiagnosisResult] = useState<any>(null);
  const [selectedDisease, setSelectedDisease] = useState("Pneumonia");
  const [selectedModel, setSelectedModel] = useState("EfficientNetB0");
  const [doctorComments, setDoctorComments] = useState("");
  const [pdfResult, setPdfResult] = useState<any>(null);
  const [uploading, setUploading] = useState(false);
  const [diagnosing, setDiagnosing] = useState(false);
  const [pdfGenerating, setPdfGenerating] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Helper alerts
  const triggerSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(""), 4000);
  };
  const triggerError = (msg: string) => {
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(""), 5000);
  };

  // API calls
  const fetchPatients = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/patients");
      if (res.ok) {
        const data = await res.json();
        setPatients(data);
        if (data.length > 0 && !selectedPatientId) setSelectedPatientId(data[0].id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setUploadResult(null);
      setDiagnosisResult(null);
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleUploadScan = async () => {
    if (!selectedFile) return;
    setUploading(true);
    const formData = new FormData();
    formData.append("file", selectedFile);
    try {
      const res = await fetch("http://localhost:8000/api/upload", { method: "POST", body: formData });
      if (res.ok) {
        const data = await res.json();
        setUploadResult(data);
        triggerSuccess("Scan uploaded!");
      } else {
        triggerError("Upload failed.");
      }
    } catch {
      triggerError("Network error during upload.");
    } finally {
      setUploading(false);
    }
  };

  const handleDiagnose = async () => {
    if (!uploadResult) return;
    setDiagnosing(true);
    const formData = new FormData();
    formData.append("modality", uploadResult.modality_guess);
    formData.append("disease", selectedDisease);
    formData.append("model", selectedModel);
    try {
      const res = await fetch("http://localhost:8000/api/diagnose", { method: "POST", body: formData });
      if (res.ok) {
        const data = await res.json();
        setDiagnosisResult(data);
        triggerSuccess("Diagnosis complete.");
      } else {
        triggerError("Diagnosis failed.");
      }
    } catch {
      triggerError("Network error during diagnosis.");
    } finally {
      setDiagnosing(false);
    }
  };

  const handleGeneratePdfReport = async () => {
    if (!selectedPatientId || !uploadResult || !diagnosisResult) return;
    setPdfGenerating(true);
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
      const res = await fetch("http://localhost:8000/api/report/generate", { method: "POST", body: formData });
      if (res.ok) {
        const data = await res.json();
        setPdfResult(data);
        triggerSuccess("PDF generated.");
      } else {
        triggerError("PDF generation failed.");
      }
    } catch {
      triggerError("Network error during PDF generation.");
    } finally {
      setPdfGenerating(false);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    router.push("/doctor/login");
  };

  return (
    <div className="flex h-screen bg-[#070b13] overflow-hidden text-slate-100 font-sans">
      {/* Alerts */}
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
      {/* Sidebar */}
      <aside className="w-64 bg-[#0d1527]/90 border-r border-slate-800/60 flex flex-col justify-between shrink-0">
        <div>
          <div className="p-6 border-b border-slate-800/40 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center border border-blue-400/20 shadow-md">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <div>
              <span className="font-bold text-base tracking-tight text-white flex items-center gap-1">
                MedTrust <span className="text-blue-500 font-extrabold text-[10px] px-1.5 py-0.2 rounded bg-blue-500/10 border border-blue-500/20">AI</span>
              </span>
              <span className="text-[9px] text-slate-400 block tracking-widest uppercase">Doctor Portal</span>
            </div>
          </div>
          <nav className="p-4 space-y-2">
            {[{ id: "diagnostics", label: "Diagnostic Core", icon: <Brain className="w-4 h-4" /> },
               { id: "patients", label: "Patients & Schedule", icon: <Users className="w-4 h-4" /> }].map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold transition-all ${activeTab===tab.id ? "bg-blue-600 text-white" : "text-slate-400 hover:bg-slate-800/40 hover:text-white"}`}>
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>
        <div className="p-4 border-t border-slate-800/40">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-blue-600/25 border border-blue-500/30 flex items-center justify-center font-bold text-xs text-blue-400">DO</div>
            <div className="overflow-hidden">
              <span className="block text-xs font-bold text-white">{doctorName}</span>
              <span className="block text-[9px] text-slate-400 uppercase">Doctor</span>
            </div>
          </div>
          <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 px-3 py-2 mt-3 rounded-lg text-xs font-bold bg-slate-900 border border-slate-800 text-slate-400 hover:text-red-400 hover:border-red-500/20">
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>
      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-y-auto bg-[#070b13]">
        <header className="h-14 border-b border-slate-800/60 px-6 flex items-center justify-between bg-[#0B1220]/60 backdrop-blur-md sticky top-0">
          <h1 className="text-sm font-bold text-white capitalize">{activeTab.replace("-", " ")}</h1>
          <button onClick={() => { fetchPatients(); triggerSuccess("Data refreshed"); }} className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white" title="Refresh Data">
            <RefreshCw className="w-4 h-4" />
          </button>
        </header>
        <div className="p-6 max-w-7xl mx-auto space-y-6">
          {/* Diagnostics Tab */}
          {activeTab === "diagnostics" && (
            <div className="space-y-6">
              {/* Upload */}
              <div className="p-5 glass-panel rounded-2xl border border-slate-800/60">
                <h3 className="text-xs font-bold uppercase text-slate-300 mb-4">Step 1: Upload Scan</h3>
                <div onClick={() => fileInputRef?.current?.click()} className="border border-dashed border-slate-800 hover:border-blue-500/50 bg-[#090f1a]/60 p-6 rounded-xl text-center cursor-pointer">
                  <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
                  <span className="block text-xs font-bold text-white">{selectedFile ? selectedFile.name : "Select Image Scan File"}</span>
                </div>
                {selectedFile && (
                  <button onClick={handleUploadScan} disabled={uploading} className="w-full mt-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-2">
                    {uploading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : "Upload Scan"}
                  </button>
                )}
              </div>
              {/* Diagnosis */}
              {uploadResult && (
                <div className="p-5 glass-panel rounded-2xl border border-slate-800/60">
                  <h3 className="text-xs font-bold uppercase text-slate-300 mb-4">Step 2: Run Diagnosis</h3>
                  <select value={selectedDisease} onChange={e => setSelectedDisease(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded p-2 text-slate-200 mb-2">
                    <option value="Pneumonia">Pneumonia</option>
                    <option value="Tuberculosis">Tuberculosis</option>
                    <option value="Covid-19">Covid-19</option>
                    <option value="Brain Tumor">Brain Tumor</option>
                  </select>
                  <button onClick={handleDiagnose} disabled={diagnosing} className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-2">
                    {diagnosing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : "Run Diagnosis"}
                  </button>
                </div>
              )}
              {/* PDF Report */}
              {diagnosisResult && (
                <div className="p-5 glass-panel rounded-2xl border border-slate-800/60">
                  <h3 className="text-xs font-bold uppercase text-slate-300 mb-4">Step 3: Generate Report</h3>
                  <textarea value={doctorComments} onChange={e => setDoctorComments(e.target.value)} placeholder="Add doctor notes..." className="w-full h-24 bg-slate-900 border border-slate-800 rounded p-2 text-xs text-slate-200 mb-2" />
                  <button onClick={handleGeneratePdfReport} disabled={pdfGenerating} className="w-full py-2 bg-green-600 hover:bg-green-500 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-2">
                    {pdfGenerating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
                    {pdfGenerating ? "Generating PDF..." : "Generate PDF Report"}
                  </button>
                  {pdfResult && (
                    <a href={`http://localhost:8000${pdfResult.pdf_download_url}`} target="_blank" rel="noreferrer" className="block mt-2 text-center text-blue-400 underline">Download Report</a>
                  )}
                </div>
              )}
            </div>
          )}
          {/* Patients Tab */}
          {activeTab === "patients" && (
            <div className="space-y-4">
              <button onClick={fetchPatients} className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold" >Refresh Patients</button>
              <ul className="list-disc list-inside">
                {patients.map(p => (
                  <li key={p.id}>{p.name} (ID: {p.id})</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
