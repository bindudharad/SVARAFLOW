"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

const DEMO_ACCOUNTS = [
  { label: "Field Technician", email: "tech@svaraflow.demo", password: "DemoUser123!" },
  { label: "System Operator", email: "operator@svaraflow.demo", password: "DemoUser123!" },
  { label: "Maintenance Lead", email: "lead@svaraflow.demo", password: "DemoUser123!" },
  { label: "Administrator", email: "admin@svaraflow.demo", password: "DemoUser123!" },
];

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      router.push("/");
    } catch (err: any) {
      setError(err?.message || "Invalid credentials");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoFill = async (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
    setSubmitting(true);
    try {
      await login(demoEmail, demoPassword);
      router.push("/");
    } catch (err: any) {
      setError(err?.message || "Demo login failed. Ensure seed_demo_data.py has been run.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md neu-card p-8">
        <div className="flex items-center gap-3 mb-6">
          <span
            className="w-11 h-11 rounded-[14px] neu-raised-sm grid place-items-center text-[#5278ed]"
            style={{ background: "linear-gradient(145deg,#f8fbff,#dce4f1)" }}
          >
            <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6">
              <path
                d="M3 12h3.3l2.1-5.2L12 18l2.9-8 2 2H21"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <div>
            <h1 className="text-xl font-extrabold text-[#1d2b40]">SVARAFLOW</h1>
            <p className="text-[11px] text-[#77859a]">Team FOXGLITCH · Prasunex Innovathon 2026</p>
          </div>
        </div>

        <h2 className="text-base font-extrabold text-[#1d2b40] mb-1">Sign in to Operations Console</h2>
        <p className="text-xs text-[#77859a] mb-5">
          Community water pump acoustic screening & maintenance prioritization.
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-[12px] bg-[#f6e5e5] text-[#be6769] text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-extrabold text-[#66758c] mb-1.5">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@organization.org"
              className="neu-input"
            />
          </div>
          <div>
            <label className="block text-[11px] font-extrabold text-[#66758c] mb-1.5">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="neu-input"
            />
          </div>
          <button type="submit" disabled={submitting} className="w-full neu-btn-primary">
            {submitting ? "Signing in..." : "Sign In →"}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#d5dce7]">
          <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#506078] mb-3">
            <ShieldCheck className="w-4 h-4 text-[#5278ed]" />
            Development / Demo Accounts (Seeded)
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={submitting}
                onClick={() => handleDemoFill(acc.email, acc.password)}
                className="text-left p-2.5 rounded-[13px] neu-inset hover:text-[#5278ed] transition-colors"
              >
                <div className="text-xs font-extrabold text-[#1d2b40]">{acc.label}</div>
                <div className="text-[10px] text-[#77859a] truncate">{acc.email}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
