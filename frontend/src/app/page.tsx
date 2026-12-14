"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Shield, Brain, HeartPulse, Activity, Lock, Cpu, ArrowRight } from "lucide-react";

export default function Home() {
  const [activeVisual, setActiveVisual] = useState<"brain" | "lung">("brain");
  const [liveCounter, setLiveCounter] = useState(142095);
  const [isMounted, setIsMounted] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Live counter animation
  useEffect(() => {
    const interval = setInterval(() => {
      setLiveCounter((prev) => prev + Math.floor(Math.random() * 3) + 1);
    }, 3000);
    return () => clearInterval(interval);
  }, []);
  // Mark component as mounted for client‑only rendering
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Background particles canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      alpha: number;
    }> = [];

    for (let i = 0; i < 45; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        r: Math.random() * 2 + 1,
        alpha: Math.random() * 0.5 + 0.1,
      });
    }

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener("resize", handleResize);

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      
      // Draw grid lines
      ctx.strokeStyle = "rgba(37, 99, 235, 0.03)";
      ctx.lineWidth = 1;
      const gridSize = 60;
      for (let x = 0; x < width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Draw particles
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(59, 130, 246, ${p.alpha})`;
        ctx.fill();
      });

      // Connect particles
      ctx.strokeStyle = "rgba(59, 130, 246, 0.05)";
      ctx.lineWidth = 0.5;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dist = Math.hypot(particles[i].x - particles[j].x, particles[i].y - particles[j].y);
          if (dist < 150) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }

      animationId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <div className="relative min-h-screen bg-[#0B1220] text-slate-100 flex flex-col overflow-hidden">
      {/* Background canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 z-0 pointer-events-none" />

      {/* Glow shapes */}
      <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none animate-pulse-glow" />
      <div className="absolute bottom-[-15%] left-[-5%] w-[45%] h-[45%] bg-emerald-600/5 rounded-full blur-[100px] pointer-events-none" />

      {/* Nav */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-6 py-5 flex items-center justify-between border-b border-slate-800/40">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/25 border border-blue-400/20">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-bold text-xl tracking-tight text-white flex items-center gap-1.5">
              MedTrust <span className="text-blue-500 font-extrabold text-xs px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/20">AI</span>
            </span>
            <span className="text-[10px] text-slate-400 block tracking-widest uppercase">Clinical Integrity</span>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="hidden md:flex items-center gap-2 text-xs text-slate-400 bg-slate-900/50 px-3 py-1.5 rounded-full border border-slate-800">
            <Activity className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
            <span>AI Core: Online</span>
          </div>
          <Link
            href="/portal-selection"
            className="flex items-center gap-2 text-sm bg-blue-600 hover:bg-blue-500 text-white font-medium px-5 py-2.5 rounded-lg transition-all border border-blue-400/20 shadow-lg shadow-blue-600/20"
          >
            Enter Portal <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/dashboard"
            className="flex items-center gap-2 text-sm bg-purple-600 hover:bg-purple-500 text-white font-medium px-5 py-2.5 rounded-lg transition-all border border-purple-400/20 shadow-lg shadow-purple-600/20"
          >
            Launch Platform <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 flex-1 max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center py-12 lg:py-24">
        {/* Left info */}
        <div className="lg:col-span-7 flex flex-col space-y-6">
          <div className="inline-flex items-center gap-2 bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs px-3.5 py-1.5 rounded-full font-medium w-fit">
            <Cpu className="w-3.5 h-3.5" /> Next-Generation Medical Trust Framework
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
            AI-Powered Scan <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-300 to-indigo-500">Authentication</span> & Diagnostics
          </h1>
          <p className="text-slate-400 text-base sm:text-lg max-w-xl leading-relaxed">
            Hospitals face increasing vulnerabilities to manipulated scans, wrong diagnoses, and black-box AI results. MedTrust AI authenticates scans on-chain, diagnoses disease pathways, and provides visual Grad-CAM transparency.
          </p>

          {/* Stats ticker */}
      <div className="grid grid-cols-3 gap-4 bg-slate-950/40 p-4 rounded-xl border border-slate-800/60 max-w-xl backdrop-blur-sm">
        <div>
          <span className="text-2xl font-bold text-white font-mono block">
            {isMounted ? liveCounter.toLocaleString('en-US') : '-'}
          </span>
          <span className="text-[10px] text-slate-400 uppercase tracking-wider">Scans Processed</span>
        </div>
        <div>
          <span className="text-2xl font-bold text-emerald-400 font-mono block">98.4%</span>
          <span className="text-[10px] text-slate-400 uppercase tracking-wider">AI Confidence</span>
        </div>
        <div>
          <span className="text-2xl font-bold text-indigo-400 font-mono block">100%</span>
          <span className="text-[10px] text-slate-400 uppercase tracking-wider">Block Verifications</span>
        </div>
      </div>

          <div className="flex flex-col sm:flex-row gap-4 pt-2">
            <Link
              href="/dashboard"
              className="flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold px-8 py-3.5 rounded-lg shadow-lg shadow-blue-500/20 transition-all text-center"
            >
              Sign In to Portal
            </Link>
            <a
              href="#features"
              className="flex items-center justify-center gap-2 border border-slate-800 hover:border-slate-700 bg-slate-900/40 hover:bg-slate-900/80 px-8 py-3.5 rounded-lg transition-all text-center font-medium"
            >
              Learn More
            </a>
          </div>
        </div>

        {/* Right 3D Visualizer */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="relative w-full max-w-[420px] aspect-square rounded-3xl glass-panel-glow flex flex-col items-center justify-center p-6 border-glow-blue">
            {/* Visualizer selector */}
            <div className="absolute top-4 left-4 right-4 flex justify-between bg-slate-900/60 p-1 rounded-lg border border-slate-800">
              <button
                onClick={() => setActiveVisual("brain")}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center justify-center gap-2 ${
                  activeVisual === "brain" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"
                }`}
              >
                <Brain className="w-3.5 h-3.5" /> 3D Brain Core
              </button>
              <button
                onClick={() => setActiveVisual("lung")}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center justify-center gap-2 ${
                  activeVisual === "lung" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"
                }`}
              >
                <HeartPulse className="w-3.5 h-3.5" /> 3D Lung System
              </button>
            </div>

            {/* Interactive SVG Renderings simulating 3D wireframes */}
            <div className="w-full flex-1 flex items-center justify-center relative">
              {activeVisual === "brain" ? (
                <svg viewBox="0 0 200 200" className="w-[85%] h-[85%] text-blue-500/80 animate-spin-slow">
                  <defs>
                    <radialGradient id="brainGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#2563EB" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
                    </radialGradient>
                  </defs>
                  <circle cx="100" cy="100" r="45" fill="url(#brainGlow)" className="animate-pulse" />
                  
                  {/* Outer cortex mapping lines */}
                  <path
                    d="M100 20 C60 20, 30 50, 30 100 C30 140, 50 170, 100 180 C150 170, 170 140, 170 100 C170 50, 140 20, 100 20 Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeDasharray="6 3"
                  />
                  {/* Internal structure (simulated neural networks) */}
                  <circle cx="100" cy="100" r="25" fill="none" stroke="currentColor" strokeWidth="1" />
                  <path d="M75 100 Q100 80 125 100 Q100 120 75 100" fill="none" stroke="#22D3EE" strokeWidth="1" />
                  <path d="M100 75 Q120 100 100 125 Q80 100 100 75" fill="none" stroke="#22D3EE" strokeWidth="1" />

                  {/* Neural nodes */}
                  <circle cx="100" cy="75" r="4" fill="#3B82F6" className="animate-ping" />
                  <circle cx="100" cy="75" r="3.5" fill="#3B82F6" />
                  <circle cx="100" cy="125" r="3.5" fill="#3B82F6" />
                  <circle cx="75" cy="100" r="3.5" fill="#22D3EE" />
                  <circle cx="125" cy="100" r="3.5" fill="#22D3EE" />
                  <circle cx="60" cy="70" r="2.5" fill="#60A5FA" />
                  <circle cx="140" cy="70" r="2.5" fill="#60A5FA" />
                  <circle cx="60" cy="130" r="2.5" fill="#60A5FA" />
                  <circle cx="140" cy="130" r="2.5" fill="#60A5FA" />
                  
                  {/* Rotating scanning line */}
                  <line x1="20" y1="100" x2="180" y2="100" stroke="rgba(34, 211, 238, 0.4)" strokeWidth="2" strokeDasharray="3 3" />
                </svg>
              ) : (
                <svg viewBox="0 0 200 200" className="w-[85%] h-[85%] text-emerald-500/80 animate-float">
                  <defs>
                    <radialGradient id="lungGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#10B981" stopOpacity="0.3" />
                      <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
                    </radialGradient>
                  </defs>
                  <circle cx="100" cy="100" r="50" fill="url(#lungGlow)" className="animate-pulse" />

                  {/* Trachea and Lungs Outline */}
                  <path d="M100 30 L100 80" fill="none" stroke="currentColor" strokeWidth="3" />
                  
                  {/* Left Lung */}
                  <path
                    d="M100 80 C80 60, 40 70, 35 110 C30 150, 70 175, 95 155 C98 153, 98 110, 100 80"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  {/* Right Lung */}
                  <path
                    d="M100 80 C120 60, 160 70, 165 110 C170 150, 130 175, 105 155 C102 153, 102 110, 100 80"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />

                  {/* Internal alveoli network grid */}
                  <path d="M85 95 Q65 105 50 120" fill="none" stroke="currentColor" strokeWidth="0.75" strokeDasharray="4 2" />
                  <path d="M80 120 Q60 135 55 150" fill="none" stroke="currentColor" strokeWidth="0.75" strokeDasharray="4 2" />
                  <path d="M115 95 Q135 105 150 120" fill="none" stroke="currentColor" strokeWidth="0.75" strokeDasharray="4 2" />
                  <path d="M120 120 Q140 135 145 150" fill="none" stroke="currentColor" strokeWidth="0.75" strokeDasharray="4 2" />

                  {/* Hotspots */}
                  <circle cx="55" cy="130" r="4.5" fill="#EF4444" className="animate-ping" />
                  <circle cx="55" cy="130" r="3.5" fill="#EF4444" />
                  <circle cx="140" cy="115" r="3" fill="#10B981" />
                  <circle cx="75" cy="150" r="2.5" fill="#10B981" />
                </svg>
              )}
            </div>

            {/* Visualizer status */}
            <div className="w-full text-center mt-2 border-t border-slate-800/80 pt-4 flex items-center justify-between text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Modality Layer: Active
              </span>
              <span className="font-mono text-[10px]">
                {activeVisual === "brain" ? "GRID_MRI_3D_v2.0" : "GRID_CT_LUNG_v1.5"}
              </span>
            </div>
          </div>
        </div>
      </main>

      {/* Features Grid */}
      <section id="features" className="relative z-10 w-full max-w-7xl mx-auto px-6 py-20 border-t border-slate-800/40">
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <h2 className="text-3xl font-extrabold tracking-tight text-white">
            Comprehensive Suite of Trust Modules
          </h2>
          <p className="text-slate-400 text-sm">
            Tackling fraud, visual explainability, and multi-hospital collaboration in a single integrated terminal.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Card 1 */}
          <div className="p-6 rounded-2xl glass-card space-y-4">
            <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-500">
              <Shield className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">Medical Image Forgery</h3>
            <p className="text-slate-400 text-xs leading-relaxed">
              Examine digital scan files using Error Level Analysis (ELA) and High-Frequency Noise Extraction. Detect copy-paste operations, content deletions, and metadata tempering instantly.
            </p>
          </div>

          {/* Card 2 */}
          <div className="p-6 rounded-2xl glass-card space-y-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Brain className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">Explainable AI (Grad-CAM)</h3>
            <p className="text-slate-400 text-xs leading-relaxed">
              Say goodbye to black-box models. MedTrust overlay maps visually represent which parts of a Chest X-ray or Brain MRI contributed to the diagnosis. Cross-verifiable using SHAP and LIME details.
            </p>
          </div>

          {/* Card 3 */}
          <div className="p-6 rounded-2xl glass-card space-y-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Lock className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">Blockchain Cryptography</h3>
            <p className="text-slate-400 text-xs leading-relaxed">
              Once an AI diagnostic report is created, its unique SHA-256 hash is recorded onto a blockchain ledger. Patients and doctors can independently verify the PDF hash to guarantee zero tampering.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 w-full border-t border-slate-800/40 bg-slate-950/20 py-8 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-blue-500" />
            <span>MedTrust AI © 2026. Enterprise Healthcare Security.</span>
          </div>
          <div className="flex items-center gap-4">
            <span>FDA Regulatory Simulator</span>
            <span>•</span>
            <span>Security Compliance Sandbox</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
