"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, LogOut, Menu, Settings, Wifi, WifiOff, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/services/api";
import { listOfflineQueue, syncAllPendingOffline } from "@/lib/offlineQueue";

const NAV_ITEMS = [
  { href: "/", label: "Overview" },
  { href: "/assets", label: "Pump Assets" },
  { href: "/record", label: "Record" },
  { href: "/priority", label: "Priority Queue" },
  { href: "/inspections", label: "Inspections" },
  { href: "/work-orders", label: "Work Orders" },
  { href: "/anomalies", label: "Anomalies" },
  { href: "/analytics", label: "Analytics" },
  { href: "/settings", label: "Settings" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [pendingOfflineCount, setPendingOfflineCount] = useState(0);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user && pathname !== "/login") {
      router.replace("/login");
    }
  }, [loading, user, pathname, router]);

  useEffect(() => {
    const updateOnline = () => setIsOnline(navigator.onLine);
    updateOnline();
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);

    const checkQueue = async () => {
      try {
        const q = await listOfflineQueue();
        setPendingOfflineCount(
          q.filter((i) => i.status === "PENDING" || i.status === "RETRY REQUIRED").length
        );
      } catch {
        // ignore
      }
    };
    checkQueue();
    const timer = setInterval(checkQueue, 5000);
    return () => {
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (isOnline && pendingOfflineCount > 0 && user) {
      syncAllPendingOffline().then(() => {
        listOfflineQueue().then((q) =>
          setPendingOfflineCount(
            q.filter((i) => i.status === "PENDING" || i.status === "RETRY REQUIRED").length
          )
        );
      });
    }
  }, [isOnline, pendingOfflineCount, user]);

  useEffect(() => {
    if (!user) return;
    api.get<any[]>("/notifications").then(setNotifications).catch(() => {});
  }, [user, pathname]);

  if (pathname === "/login") {
    return <>{children}</>;
  }

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-[#77859a]">
        Loading SVARAFLOW workspace...
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const initials = user.full_name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="max-w-[1500px] mx-auto px-4 sm:px-7 lg:px-12 pt-6 pb-14">
      {/* Topbar matching svaraflow_dashboard.html */}
      <header className="flex items-center justify-between gap-5 mb-7 relative z-30">
        <Link
          href="/"
          className="flex items-center gap-3 font-display text-[19px] font-extrabold tracking-tight text-[#1d2b40] whitespace-nowrap"
        >
          <span
            className="w-10 h-10 rounded-[14px] neu-raised-sm grid place-items-center text-[#5278ed]"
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
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.1" opacity=".28" />
            </svg>
          </span>
          <span>
            SVARAFLOW
            <small className="block text-[8px] font-bold tracking-[1.9px] text-[#93a0b2] mt-0.5">
              PUMP INTELLIGENCE
            </small>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-6 text-[12px] font-bold text-[#78859a]" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`py-2.5 relative transition-colors hover:text-[#5278ed] ${
                  active ? "text-[#5278ed]" : ""
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute bottom-0.5 left-0 right-0 h-[2px] rounded bg-[#5278ed]" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Top Actions */}
        <div className="flex items-center gap-3">
          {/* Online / Offline Indicator */}
          <Link
            href="/record"
            title={isOnline ? "Online" : "Offline Mode"}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-[12px] neu-inset text-[11px] font-bold text-[#51627a]"
          >
            {isOnline ? (
              <Wifi className="w-3.5 h-3.5 text-[#53bba9]" />
            ) : (
              <WifiOff className="w-3.5 h-3.5 text-[#d99a4b]" />
            )}
            <span>{isOnline ? "Online" : "Offline"}</span>
            {pendingOfflineCount > 0 && (
              <span className="text-[#d99a4b]">· {pendingOfflineCount} queued</span>
            )}
          </Link>

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => setNotifOpen(!notifOpen)}
              className="w-10 h-10 rounded-[14px] neu-raised-sm grid place-items-center text-[#68788f] hover:-translate-y-0.5 transition relative"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute w-2 h-2 rounded-full bg-[#d76c70] right-2 top-2 border border-[#e9eef5]" />
              )}
            </button>
            {notifOpen && (
              <div className="absolute right-0 mt-3 w-80 neu-card p-4 z-50">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#d5dce7]">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#1d2b40]">
                    Notifications
                  </span>
                  <button
                    onClick={() => setNotifOpen(false)}
                    className="text-xs text-[#77859a] hover:text-[#1d2b40]"
                  >
                    Close
                  </button>
                </div>
                <div className="max-h-64 overflow-y-auto space-y-2">
                  {notifications.length === 0 ? (
                    <p className="text-xs text-[#77859a] py-3 text-center">No notifications</p>
                  ) : (
                    notifications.slice(0, 8).map((n) => (
                      <div
                        key={n.id}
                        onClick={async () => {
                          await api.post(`/notifications/${n.id}/read`).catch(() => {});
                          setNotifOpen(false);
                          if (n.link_url) router.push(n.link_url);
                        }}
                        className={`p-2.5 rounded-xl cursor-pointer text-xs ${
                          n.is_read ? "neu-inset text-[#77859a]" : "neu-raised-sm text-[#1d2b40]"
                        }`}
                      >
                        <div className="font-bold">{n.title}</div>
                        <div className="text-[11px] text-[#77859a] mt-0.5">{n.message}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User Avatar & Role */}
          <div className="hidden md:flex items-center gap-2.5">
            <div
              className="w-10 h-10 rounded-full neu-raised-sm grid place-items-center text-[#516bb4] font-extrabold text-xs"
              style={{ background: "linear-gradient(145deg,#d5e0ff,#f8faff)" }}
              title={`${user.full_name} (${user.role})`}
            >
              {initials}
            </div>
            <div className="text-left leading-tight">
              <div className="text-xs font-bold text-[#1d2b40]">{user.full_name}</div>
              <div className="text-[10px] font-bold text-[#5278ed]">{user.role.replace(/_/g, " ")}</div>
            </div>
          </div>

          <Link
            href="/settings"
            className="hidden sm:grid w-10 h-10 rounded-[14px] neu-raised-sm place-items-center text-[#68788f] hover:text-[#5278ed]"
            title="Settings"
          >
            <Settings className="w-4 h-4" />
          </Link>

          <button
            onClick={() => {
              logout();
              router.push("/login");
            }}
            className="hidden sm:grid w-10 h-10 rounded-[14px] neu-raised-sm place-items-center text-[#68788f] hover:text-[#d76c70]"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="lg:hidden w-10 h-10 rounded-[14px] neu-raised-sm grid place-items-center text-[#68788f]"
            aria-label="Open navigation"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Nav Drawer */}
        {menuOpen && (
          <div className="lg:hidden absolute top-14 left-0 right-0 neu-card p-4 flex flex-col gap-1 z-50">
            {NAV_ITEMS.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`px-3 py-2 rounded-xl text-sm font-bold ${
                    active ? "neu-inset text-[#5278ed]" : "text-[#506078]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <button
              onClick={() => {
                logout();
                router.push("/login");
              }}
              className="mt-2 px-3 py-2 rounded-xl text-left text-sm font-bold text-[#d76c70]"
            >
              Sign Out
            </button>
          </div>
        )}
      </header>

      <main>{children}</main>

      <footer className="flex flex-col sm:flex-row justify-between items-center mt-10 pt-4 text-[11px] text-[#9aa5b4] gap-3">
        <span>
          © 2026 <strong className="text-[#69778d]">SVARAFLOW</strong> · Built by Team FOXGLITCH (Prasunex Innovathon 2026)
        </span>
        <span className="flex items-center gap-4">
          <span>Anomaly screening supports—never replaces—physical technician inspection</span>
        </span>
      </footer>
    </div>
  );
}
