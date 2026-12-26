"use client";

import { io } from "socket.io-client";
import { useEffect, useRef, useState } from "react";

type Provider = {
  code: string;
  name: string;
  email: string;
  serviceCodes: string[];
  isActive: boolean;
  monthlyQuota: number;
  monthlyLeadCount: number;
};
type ServiceOption = { code: string; name: string };
type Lead = {
  _id: string;
  name: string;
  mobile: string;
  city: string;
  serviceName: string;
  assignments: Array<{
    providerCode: string;
    mandatory: boolean;
  }>;
  createdAt: string;
};
type DashboardData = {
  providers: Provider[];
  services: ServiceOption[];
  leads: Lead[];
  metrics: {
    totalLeads: number;
    activeProviders: number;
    monthlyAssignments: number;
    failedNotifications: number;
    pendingNotifications: number;
  };
  pagination: { page: number; limit: number; total: number; pages: number };
};

function MetricCard({
  label,
  value,
  detail,
  accent,
}: {
  label: string;
  value: string | number;
  detail: string;
  accent: string;
}) {
  return (
    <div className="surface p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-semibold text-[#728078]">{label}</span>
        <span className={`h-2 w-2 rounded-full ${accent}`} />
      </div>
      <div className="mt-3 text-[28px] font-semibold leading-none tracking-[-0.05em]">{value}</div>
      <div className="mt-2 text-[11px] text-[#8a968e]">{detail}</div>
    </div>
  );
}

function ProviderCard({ provider }: { provider: Provider }) {
  const usage = Math.min(100, (provider.monthlyLeadCount / provider.monthlyQuota) * 100);
  return (
    <article className="surface p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#edf4ee] text-xs font-extrabold text-[#316a50]">
            {provider.code}
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-[13px] font-bold">{provider.name}</h3>
            <p className="mt-0.5 truncate text-[11px] text-[#88948c]">{provider.email}</p>
          </div>
        </div>
        <span className={`status-pill ${provider.isActive ? "status-active" : "status-inactive"}`}>
          {provider.isActive ? "Active" : "Inactive"}
        </span>
      </div>
      <div className="mt-4 flex items-center justify-between text-[11px]">
        <span className="font-semibold text-[#59685f]">Monthly leads</span>
        <span className="font-bold text-[#283b30]">{provider.monthlyLeadCount} <span className="font-medium text-[#94a098]">/ {provider.monthlyQuota}</span></span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#edf1ed]">
        <div
          className={`h-full rounded-full transition-all ${usage >= 100 ? "bg-[#db8550]" : "bg-[#4c9876]"}`}
          style={{ width: `${usage}%` }}
        />
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {provider.serviceCodes.map((code) => (
          <span key={code} className="rounded-md bg-[#f5f7f4] px-2 py-1 text-[10px] font-semibold text-[#748178]">{code}</span>
        ))}
      </div>
    </article>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [service, setService] = useState("");
  const [providerStatus, setProviderStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const refreshRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    let current = true;
    const fetchDashboard = async () => {
      const params = new URLSearchParams({ page: String(page), limit: "8" });
      if (service) params.set("service", service);
      if (searchInput.trim()) params.set("search", searchInput.trim());
      try {
        const response = await fetch(`/api/dashboard?${params.toString()}`, {
          cache: "no-store",
        });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || "Dashboard could not be loaded.");
        if (!current) return;
        setData(body);
        setError("");
      } catch (loadError) {
        if (current) {
          setError(loadError instanceof Error ? loadError.message : "Dashboard could not be loaded.");
        }
      } finally {
        if (current) setLoading(false);
      }
    };
    refreshRef.current = fetchDashboard;
    void fetchDashboard();
    return () => {
      current = false;
    };
  }, [page, retryCount, searchInput, service]);

  useEffect(() => {
    const socket = io({
      path: "/socket.io",
      transports: ["websocket", "polling"],
      reconnection: true,
    });
    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));
    socket.on("dashboard:update", () => void refreshRef.current());
    return () => {
      socket.disconnect();
    };
  }, []);

  const providers = (data?.providers ?? []).filter((provider) => {
    if (providerStatus === "active") return provider.isActive;
    if (providerStatus === "inactive") return !provider.isActive;
    return true;
  });

  function updateFilter(setter: (value: string) => void, value: string) {
    setLoading(true);
    setError("");
    setter(value);
    setPage(1);
  }

  return (
    <main className="page-wrap pb-14 pt-8 sm:pt-11">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow">Operations overview</div>
          <h1 className="mt-2 text-[30px] font-semibold tracking-[-0.045em] sm:text-[36px]">Provider dashboard</h1>
          <p className="mt-2 text-sm text-[#78857d]">Track provider capacity and every incoming enquiry.</p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-[#e5ebe5] bg-white px-3 py-2 text-[11px] font-semibold text-[#708077]">
          <span className={`h-2 w-2 rounded-full ${connected ? "bg-[#42a576]" : "bg-[#c8a46d]"}`} />
          {connected ? "Live updates connected" : "Connecting to live updates"}
        </div>
      </div>

      {error && (
        <div role="alert" className="mt-6 rounded-xl border border-[#efd4cc] bg-[#fff7f4] px-4 py-3 text-sm text-[#984d3f]">
          {error}
          <button className="ml-3 font-bold underline" onClick={() => { setLoading(true); setRetryCount((count) => count + 1); }}>Retry</button>
        </div>
      )}

      <section aria-label="Overview metrics" className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <MetricCard label="Total enquiries" value={data?.metrics.totalLeads ?? "—"} detail="Across all service types" accent="bg-[#5a9a7b]" />
        <MetricCard label="Active providers" value={data ? `${data.metrics.activeProviders}/8` : "—"} detail="Currently eligible for leads" accent="bg-[#e5a466]" />
        <MetricCard label="Monthly assignments" value={data?.metrics.monthlyAssignments ?? "—"} detail="Provider quota usage this month" accent="bg-[#7595c2]" />
        <MetricCard label="Notifications" value={data?.metrics.failedNotifications ?? "—"} detail={`${data?.metrics.pendingNotifications ?? 0} awaiting delivery`} accent="bg-[#bd8663]" />
      </section>

      <section className="mt-9">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="eyebrow">The network</div>
            <h2 className="mt-1 text-[19px] font-bold tracking-[-0.03em]">Providers <span className="ml-1 text-sm font-medium text-[#99a39d]">{data ? `(${data.providers.length})` : ""}</span></h2>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-[#718078]">
            Show
            <select className="field min-h-9 w-auto py-1.5 text-xs" value={providerStatus} onChange={(event) => setProviderStatus(event.target.value)}>
              <option value="all">All providers</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </label>
        </div>
        {loading && !data ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 8 }, (_, index) => <div key={index} className="surface h-[145px] animate-pulse bg-white" />)}</div>
        ) : providers.length ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {providers.map((provider) => <ProviderCard key={provider.code} provider={provider} />)}
          </div>
        ) : (
          <div className="surface p-8 text-center text-sm text-[#7c8981]">No providers match this status.</div>
        )}
      </section>

      <section className="mt-9">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="eyebrow">Recent activity</div>
            <h2 className="mt-1 text-[19px] font-bold tracking-[-0.03em]">Assigned enquiries</h2>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <input
              className="field min-h-10 sm:w-[220px]"
              value={searchInput}
              onChange={(event) => updateFilter(setSearchInput, event.target.value)}
              placeholder="Search name, mobile or city"
              aria-label="Search leads"
            />
            <select
              className="field min-h-10 sm:w-[190px]"
              value={service}
              onChange={(event) => updateFilter(setService, event.target.value)}
              aria-label="Filter by service"
            >
              <option value="">All services</option>
              {(data?.services ?? []).map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
            </select>
          </div>
        </div>

        <div className="surface overflow-hidden">
          {loading && !data ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 4 }, (_, index) => <div key={index} className="h-12 animate-pulse rounded-lg bg-[#f3f6f3]" />)}
            </div>
          ) : data?.leads.length ? (
            <>
              <div className="table-scroll">
                <table className="data-table min-w-[850px]">
                  <thead>
                    <tr>
                      <th>Customer</th>
                      <th>Service / city</th>
                      <th>Assigned providers</th>
                      <th>Received</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.leads.map((lead) => (
                      <tr key={lead._id}>
                        <td>
                          <div className="text-[13px] font-bold">{lead.name}</div>
                          <div className="mt-1 text-[11px] text-[#859189]">{lead.mobile}</div>
                        </td>
                        <td>
                          <div className="text-[12px] font-semibold">{lead.serviceName}</div>
                          <div className="mt-1 text-[11px] text-[#859189]">{lead.city}</div>
                        </td>
                        <td>
                          <div className="flex max-w-[310px] flex-wrap gap-1.5">
                            {lead.assignments.map((assignment) => (
                              <span key={assignment.providerCode} title={assignment.mandatory ? "Mandatory assignment" : "Rotated assignment"} className={`rounded-md px-2 py-1 text-[10px] font-semibold ${assignment.mandatory ? "bg-[#eaf3ed] text-[#32684f]" : "bg-[#f4f5f1] text-[#6f7b73]"}`}>
                                {assignment.providerCode}{assignment.mandatory ? " · required" : ""}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="whitespace-nowrap text-[11px] text-[#78857d]">
                          {new Date(lead.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#edf1ed] px-4 py-3">
                <span className="text-[11px] text-[#859189]">
                  {data.pagination.total ? `Showing ${(page - 1) * data.pagination.limit + 1}–${Math.min(page * data.pagination.limit, data.pagination.total)} of ${data.pagination.total}` : "No enquiries"}
                </span>
                <div className="flex gap-2">
                  <button className="secondary-button" disabled={page <= 1 || loading} onClick={() => { setLoading(true); setPage((value) => value - 1); }}>Previous</button>
                  <button className="secondary-button" disabled={page >= data.pagination.pages || loading} onClick={() => { setLoading(true); setPage((value) => value + 1); }}>Next</button>
                </div>
              </div>
            </>
          ) : (
            <div className="p-10 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#edf4ee] text-lg text-[#3b7659]">↗</div>
              <h3 className="mt-3 text-sm font-bold">No enquiries yet</h3>
              <p className="mt-1 text-xs text-[#87938b]">Incoming service requests will appear here once assigned.</p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}










