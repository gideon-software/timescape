"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  Download,
  Filter,
  Link2,
  Lock,
  LogOut,
  Printer,
  RefreshCw,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { TimescapeLogo } from "@/components/TimescapeLogo";
import { getThemeById } from "@/lib/calendar/themes";

interface BreakdownItem {
  label: string;
  count: number;
}

interface AdminStats {
  isLiveDb: boolean;
  excludeAdmins: boolean;
  totals: { total: number; pdf: number; print: number; share: number };
  monthlyTrend: Array<{ month: string; count: number }>;
  themeBreakdown: BreakdownItem[];
  presetBreakdown: BreakdownItem[];
  paperBreakdown: BreakdownItem[];
  orientationBreakdown: BreakdownItem[];
  columnsBreakdown: BreakdownItem[];
  weekStartBreakdown: BreakdownItem[];
  fontBreakdown: BreakdownItem[];
  optionsAdoption: {
    total: number;
    showHolidays: number;
    showFoldLines: number;
    weekendShading: number;
    showOverflowDays: number;
  };
  recent: Array<{
    id: number;
    eventType: string;
    preset: string;
    spanDays: number;
    paperSize: string;
    orientation: string;
    columns: number;
    themeId: string;
    fontFamily: string;
    weekStart: string;
    weekdayStyle: string;
    isAdmin: boolean;
    createdAt: string;
  }>;
}

function pct(count: number, total: number): number {
  if (!total) return 0;
  return Math.round((count / total) * 100);
}

export default function AdminPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [configured, setConfigured] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [excludeAdmins, setExcludeAdmins] = useState(true);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadStats = useCallback(async (excludeFlag: boolean) => {
    setRefreshing(true);
    try {
      const res = await fetch(
        `/api/admin/stats?excludeAdmins=${excludeFlag ? "true" : "false"}`
      );
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as AdminStats;
        setStats(data);
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    async function init() {
      try {
        const res = await fetch("/api/admin/auth");
        const data = (await res.json()) as {
          authenticated: boolean;
          configured: boolean;
        };
        if (ignore) return;
        setConfigured(data.configured);
        setAuthenticated(data.authenticated);
        if (data.authenticated) {
          await loadStats(true);
        }
      } finally {
        if (!ignore) setAuthChecked(true);
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, [loadStats]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setAuthError(data.error || "Sign in failed.");
        return;
      }
      setPasscode("");
      setAuthenticated(true);
      await loadStats(excludeAdmins);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
    setStats(null);
  };

  const toggleExcludeAdmins = async () => {
    const next = !excludeAdmins;
    setExcludeAdmins(next);
    await loadStats(next);
  };

  if (!authChecked) {
    return (
      <div className="admin-container" style={{ textAlign: "center", paddingTop: "6rem" }}>
        <RefreshCw size={26} className="spin" color="var(--primary)" />
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="admin-container" style={{ maxWidth: 460, paddingTop: "5rem" }}>
        <div
          className="glass-panel"
          style={{
            padding: "2.25rem 2rem",
            display: "flex",
            flexDirection: "column",
            gap: "1.25rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <TimescapeLogo size={36} />
            <div>
              <h1 style={{ fontSize: "1.2rem", fontWeight: 800 }}>Admin access</h1>
              <p style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                Timescape usage &amp; settings stats
              </p>
            </div>
          </div>

          {!configured ? (
            <div className="error-banner">
              Set <code>ADMIN_SECRET</code> in your environment variables to enable admin sign in.
            </div>
          ) : (
            <form
              onSubmit={handleLogin}
              style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}
            >
              <div className="field-group">
                <label className="field-label" htmlFor="ts-admin-pass">
                  Passcode
                </label>
                <input
                  id="ts-admin-pass"
                  type="password"
                  className="field-input"
                  autoComplete="current-password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  required
                />
              </div>
              {authError && <div className="error-banner">{authError}</div>}
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
              >
                <Lock size={15} /> {submitting ? "Signing in..." : "Sign in"}
              </button>
            </form>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Link href="/" className="btn btn-ghost btn-sm">
              <ArrowLeft size={14} /> Back to Timescape
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </div>
    );
  }

  const totals = stats?.totals ?? { total: 0, pdf: 0, print: 0, share: 0 };
  const opts = stats?.optionsAdoption;
  const maxTheme = Math.max(...(stats?.themeBreakdown.map((t) => t.count) ?? [1]), 1);
  const maxPreset = Math.max(...(stats?.presetBreakdown.map((p) => p.count) ?? [1]), 1);
  const maxMonth = Math.max(...(stats?.monthlyTrend.map((m) => m.count) ?? [1]), 1);

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <header className="app-header">
        <div className="app-header-inner admin-header-inner">
          <div className="brand">
            <TimescapeLogo size={40} />
            <div>
              <h1>Admin stats</h1>
              <p>Usage analytics &amp; calendar settings breakdown</p>
            </div>
          </div>

          <div className="header-actions" style={{ flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={toggleExcludeAdmins}
              style={{
                borderColor: excludeAdmins ? "var(--primary)" : undefined,
                background: excludeAdmins ? "rgba(2, 132, 199, 0.14)" : undefined,
              }}
            >
              <Filter size={13} />
              {excludeAdmins ? "Excluding admin runs" : "Including admin runs"}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => loadStats(excludeAdmins)}
              disabled={refreshing}
            >
              <RefreshCw size={13} className={refreshing ? "spin" : ""} /> Refresh
            </button>
            <ThemeToggle />
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleLogout}
            >
              <LogOut size={13} /> Sign out
            </button>
            <Link href="/" className="btn btn-primary btn-sm">
              <ArrowLeft size={13} /> Back to Timescape
            </Link>
          </div>
        </div>
        <div className="header-accent-strip" aria-hidden="true" />
      </header>
      <div className="admin-container" style={{ paddingTop: "1.5rem" }}>

      {!stats?.isLiveDb && (
        <div
          className="glass-panel"
          style={{
            padding: "0.85rem 1.1rem",
            marginBottom: "1.25rem",
            fontSize: "0.84rem",
            color: "var(--accent-amber)",
          }}
        >
          Database not configured (<code>DATABASE_URL</code> is unset). Showing empty preview metrics.
        </div>
      )}

      {/* KPI cards */}
      <div className="admin-metrics-grid">
        <div className="glass-panel metric-card">
          <span className="metric-label">
            <Activity size={14} color="var(--primary)" /> Total actions
          </span>
          <span className="metric-value">{totals.total.toLocaleString()}</span>
        </div>
        <div className="glass-panel metric-card">
          <span className="metric-label">
            <Download size={14} color="var(--accent-emerald)" /> PDF downloads
          </span>
          <span className="metric-value">{totals.pdf.toLocaleString()}</span>
        </div>
        <div className="glass-panel metric-card">
          <span className="metric-label">
            <Printer size={14} color="var(--accent-cyan)" /> Direct prints
          </span>
          <span className="metric-value">{totals.print.toLocaleString()}</span>
        </div>
        <div className="glass-panel metric-card">
          <span className="metric-label">
            <Link2 size={14} color="var(--accent-amber)" /> Share links copied
          </span>
          <span className="metric-value">{totals.share.toLocaleString()}</span>
        </div>
      </div>

      {/* Charts */}
      <div className="admin-grid-2">
        <section className="glass-panel control-card">
          <h2 className="section-heading">Monthly trend</h2>
          {stats?.monthlyTrend.length ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {stats.monthlyTrend.map((m) => (
                <div className="bar-row" key={m.month}>
                  <div className="bar-label-line">
                    <span>{m.month}</span>
                    <strong>{m.count}</strong>
                  </div>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{ width: `${(m.count / maxMonth) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="field-hint">No events recorded yet.</p>
          )}
        </section>

        <section className="glass-panel control-card">
          <h2 className="section-heading">Popular themes</h2>
          {stats?.themeBreakdown.length ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {stats.themeBreakdown.map((t) => {
                const theme = getThemeById(t.label);
                return (
                  <div className="bar-row" key={t.label}>
                    <div className="bar-label-line">
                      <span style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                        <span
                          className="swatch-dot"
                          style={{ backgroundColor: theme.accent, width: 11, height: 11 }}
                        />
                        {theme.name}
                      </span>
                      <strong>{t.count}</strong>
                    </div>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{
                          width: `${(t.count / maxTheme) * 100}%`,
                          background: theme.accent,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="field-hint">No events recorded yet.</p>
          )}
        </section>
      </div>

      <div className="admin-grid-2">
        <section className="glass-panel control-card">
          <h2 className="section-heading">Date presets</h2>
          {stats?.presetBreakdown.length ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {stats.presetBreakdown.map((p) => (
                <div className="bar-row" key={p.label}>
                  <div className="bar-label-line">
                    <span>{p.label.replace(/_/g, " ")}</span>
                    <strong>{p.count}</strong>
                  </div>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{ width: `${(p.count / maxPreset) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="field-hint">No events recorded yet.</p>
          )}
        </section>

        <section className="glass-panel control-card">
          <h2 className="section-heading">Options adoption</h2>
          {opts && opts.total > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {[
                { label: "Overflow days", val: opts.showOverflowDays },
                { label: "Subtle fold lines", val: opts.showFoldLines },
                { label: "US federal holidays", val: opts.showHolidays },
                { label: "Weekend shading", val: opts.weekendShading },
              ].map((item) => (
                <div className="bar-row" key={item.label}>
                  <div className="bar-label-line">
                    <span>{item.label}</span>
                    <strong>{pct(item.val, opts.total)}%</strong>
                  </div>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{ width: `${pct(item.val, opts.total)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="field-hint">No events recorded yet.</p>
          )}
        </section>
      </div>

      {/* Layout breakdown & Recent events */}
      <section className="glass-panel control-card" style={{ overflowX: "auto" }}>
        <h2 className="section-heading">Recent exports</h2>
        {stats?.recent.length ? (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Action</th>
                <th>Preset</th>
                <th>Layout</th>
                <th>Theme</th>
                <th>Font</th>
                <th>Week</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent.map((row) => (
                <tr key={row.id}>
                  <td>{new Date(row.createdAt).toLocaleString()}</td>
                  <td>{row.eventType.toUpperCase()}</td>
                  <td>{row.preset.replace(/_/g, " ")}</td>
                  <td>
                    {row.paperSize} {row.orientation}, {row.columns} col
                  </td>
                  <td>{getThemeById(row.themeId).name}</td>
                  <td>{row.fontFamily}</td>
                  <td>
                    {row.weekStart === "sunday" ? "Sun" : "Mon"} ({row.weekdayStyle})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="field-hint">No recent exports yet.</p>
        )}
      </section>
      </div>
    </div>
  );
}
