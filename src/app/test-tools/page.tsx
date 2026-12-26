"use client";

import { useEffect, useState } from "react";

type Service = { code: string; name: string };
type Provider = { code: string; name: string; isActive: boolean; monthlyLeadCount: number; monthlyQuota: number };
type Result = Record<string, unknown>;

export default function TestToolsPage() {
  const [token, setToken] = useState("");
  const [services, setServices] = useState<Service[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [serviceCode, setServiceCode] = useState("SVC-1");
  const [providerCode, setProviderCode] = useState("P01");
  const [concurrency, setConcurrency] = useState<10 | 20>(10);
  const [busyAction, setBusyAction] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [accessGranted, setAccessGranted] = useState(false);

  useEffect(() => {
    fetch("/api/services")
      .then((response) => response.json())
      .then((body) => setServices(body.services ?? []))
      .catch(() => setServices([]));
  }, []);

  async function api<T>(path: string, method = "GET", payload?: unknown): Promise<T> {
    const response = await fetch(path, {
      method,
      headers: {
        "content-type": "application/json",
        "x-test-tools-token": token,
      },
      ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || `Request failed (${response.status}).`);
    return body as T;
  }

  async function run(action: string, operation: () => Promise<Result>) {
    setBusyAction(action);
    setError("");
    try {
      const response = await operation();
      setResult(response);
      if (action === "health" || action === "status") {
        const quotaData = await api<{ providers: Provider[] }>("/api/test-tools/quotas");
        setProviders(quotaData.providers ?? []);
        setAccessGranted(true);
      }
      if (action === "provider") {
        const quotaData = await api<{ providers: Provider[] }>("/api/test-tools/quotas");
        setProviders(quotaData.providers ?? []);
      }
    } catch (runError) {
      setError(runError instanceof Error ? runError.message : "The test operation failed.");
      if (action === "health") setAccessGranted(false);
    } finally {
      setBusyAction("");
    }
  }

  function authAction() {
    void run("health", () => api<Result>("/api/test-tools/health"));
  }

  const actions = [
    {
      key: "lead",
      title: "Generate one test lead",
      description: "Creates a real lead and runs the normal assignment transaction.",
      label: "Generate lead",
      onClick: () => run("lead", () => api<Result>("/api/test-tools/leads", "POST", { serviceCode })),
    },
    {
      key: "concurrency",
      title: "Concurrency test",
      description: "Submit 10 or 20 simultaneous, unique customer enquiries.",
      label: `Run ${concurrency} requests`,
      onClick: () => run("concurrency", () => api<Result>("/api/test-tools/concurrency", "POST", { serviceCode, count: concurrency })),
    },
    {
      key: "payment",
      title: "Payment simulation",
      description: "Creates a monthly subscription and applies a signed success event.",
      label: "Simulate payment",
      onClick: () => run("payment", () => api<Result>("/api/test-tools/payments", "POST", { providerCode })),
    },
    {
      key: "quota",
      title: "Quota check",
      description: "Refresh provider usage and inspect this month’s persisted limits.",
      label: "Check quotas",
      onClick: () =>
        run("status", async () => {
          const body = await api<{ providers: Provider[] }>("/api/test-tools/quotas");
          setProviders(body.providers ?? []);
          return {
            providers: body.providers.map((provider) => ({
              code: provider.code,
              active: provider.isActive,
              assigned: provider.monthlyLeadCount,
              quota: provider.monthlyQuota,
            })),
          };
        }),
    },
    {
      key: "retry",
      title: "Retry notifications",
      description: "Retry due pending or failed provider notifications from the outbox.",
      label: "Retry due deliveries",
      onClick: () => run("retry", () => api<Result>("/api/test-tools/notifications/retry", "POST")),
    },
  ];

  return (
    <main className="page-wrap pb-14 pt-8 sm:pt-11">
      <div className="mb-7">
        <div className="eyebrow">Protected utilities</div>
        <h1 className="mt-2 text-[30px] font-semibold tracking-[-0.045em] sm:text-[36px]">Test tools</h1>
        <p className="mt-2 max-w-[600px] text-sm leading-6 text-[#78857d]">
          Run real distribution, quota, payment and notification checks against your configured MongoDB database.
        </p>
      </div>

      <section className="surface p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <label className="grid flex-1 gap-2 text-[12px] font-bold text-[#46564c]">
            Test-tools access token
            <input className="field" type="password" autoComplete="off" value={token} onChange={(event) => { setToken(event.target.value); setAccessGranted(false); }} placeholder="Enter TEST_TOOLS_ACCESS_TOKEN" />
          </label>
          <button className="primary-button" onClick={authAction} disabled={!token || Boolean(busyAction)}>
            {busyAction === "health" ? "Checking…" : "Verify access"}
          </button>
        </div>
        <p className="mt-3 text-[11px] leading-5 text-[#86928a]">
          The token is used only for these requests and is not stored. Configure a random token of at least 24 characters on the server.
        </p>
        {accessGranted && <div className="mt-3 text-xs font-semibold text-[#327150]">Access verified. Test operations are enabled.</div>}
        {error && <div role="alert" className="mt-4 rounded-lg border border-[#efd4cc] bg-[#fff7f4] px-4 py-3 text-sm text-[#984d3f]">{error}</div>}
      </section>

      <section className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="surface p-5 sm:p-6">
          <div className="eyebrow">Scenario settings</div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-[12px] font-bold text-[#46564c]">
              Service
              <select className="field" value={serviceCode} onChange={(event) => setServiceCode(event.target.value)}>
                {services.map((service) => <option key={service.code} value={service.code}>{service.name}</option>)}
              </select>
            </label>
            <label className="grid gap-2 text-[12px] font-bold text-[#46564c]">
              Provider
              <select className="field" value={providerCode} onChange={(event) => setProviderCode(event.target.value)}>
                {(providers.length ? providers : Array.from({ length: 8 }, (_, index) => ({ code: `P0${index + 1}`, name: `Provider ${index + 1}` }))).map((provider) => (
                  <option key={provider.code} value={provider.code}>{provider.code} · {provider.name}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-2 text-[12px] font-bold text-[#46564c] sm:col-span-2">
              Simultaneous requests
              <select className="field sm:max-w-[220px]" value={concurrency} onChange={(event) => setConcurrency(Number(event.target.value) as 10 | 20)}>
                <option value={10}>10 simultaneous requests</option>
                <option value={20}>20 simultaneous requests</option>
              </select>
            </label>
          </div>
        </div>
        <div className="surface p-5 sm:p-6">
          <div className="eyebrow">Provider capacity</div>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {providers.length ? providers.map((provider) => (
              <button
                key={provider.code}
                className={`rounded-xl border p-3 text-left transition ${providerCode === provider.code ? "border-[#79aa8c] bg-[#f1f7f2]" : "border-[#e9eee9] hover:bg-[#f8faf8]"}`}
                onClick={() => setProviderCode(provider.code)}
              >
                <div className="text-[11px] font-extrabold">{provider.code}</div>
                <div className={`mt-1 text-[10px] font-semibold ${provider.isActive ? "text-[#31714f]" : "text-[#9a6c47]"}`}>
                  {provider.isActive ? "Active" : "Inactive"}
                </div>
                <div className="mt-2 text-[10px] text-[#7e8a82]">{provider.monthlyLeadCount}/{provider.monthlyQuota} leads</div>
              </button>
            )) : <p className="col-span-2 text-xs leading-5 text-[#87938b] sm:col-span-4">Verify access to inspect live provider status and quotas.</p>}
          </div>
        </div>
      </section>

      <section className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {actions.map((action) => (
          <article key={action.key} className="surface flex flex-col p-5">
            <h2 className="text-sm font-bold">{action.title}</h2>
            <p className="mt-2 min-h-10 text-xs leading-5 text-[#7d8981]">{action.description}</p>
            <button className="secondary-button mt-4 w-full" disabled={!accessGranted || Boolean(busyAction)} onClick={action.onClick}>
              {busyAction === action.key ? "Working…" : action.label}
            </button>
          </article>
        ))}
        <article className="surface flex flex-col p-5">
          <h2 className="text-sm font-bold">Provider availability</h2>
          <p className="mt-2 min-h-10 text-xs leading-5 text-[#7d8981]">Enable or deactivate a provider to verify availability rules.</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              className="secondary-button"
              disabled={!accessGranted || Boolean(busyAction)}
              onClick={() => run("provider", () => api<Result>("/api/test-tools/providers/status", "POST", { providerCode, isActive: false }))}
            >
              Set inactive
            </button>
            <button
              className="secondary-button"
              disabled={!accessGranted || Boolean(busyAction)}
              onClick={() => run("provider", () => api<Result>("/api/test-tools/providers/status", "POST", { providerCode, isActive: true }))}
            >
              Set active
            </button>
          </div>
        </article>
      </section>

      <section className="surface mt-6 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf1ed] px-5 py-4">
          <div>
            <div className="eyebrow">Execution output</div>
            <h2 className="mt-1 text-sm font-bold">Latest result</h2>
          </div>
          {result && <button className="text-xs font-semibold text-[#738178] underline" onClick={() => setResult(null)}>Clear</button>}
        </div>
        <pre className="min-h-[120px] overflow-x-auto p-5 text-[11px] leading-5 text-[#466052]">
          {result ? JSON.stringify(result, null, 2) : "No test has been run yet. Verify access and choose an operation above."}
        </pre>
      </section>
    </main>
  );
}
