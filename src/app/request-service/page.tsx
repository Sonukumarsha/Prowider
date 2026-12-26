"use client";

import { useEffect, useState, type FormEvent } from "react";

type ServiceOption = { code: string; name: string };
type EnquiryResult = {
  message: string;
  leadId: string;
  assignments: Array<{ providerCode: string; providerName: string }>;
};

export default function RequestServicePage() {
  const [services, setServices] = useState<ServiceOption[]>([]);
  const [serviceError, setServiceError] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<EnquiryResult | null>(null);

  useEffect(() => {
    fetch("/api/services")
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || "Services could not be loaded.");
        setServices(body.services);
      })
      .catch((loadError: unknown) => {
        setServiceError(loadError instanceof Error ? loadError.message : "Services could not be loaded.");
      });
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setBusy(true);
    setError("");
    setResult(null);
    const form = new FormData(formElement);
    const payload = Object.fromEntries(form.entries());

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Your enquiry could not be submitted.");
      setResult(body);
      formElement.reset();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Your enquiry could not be submitted.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page-wrap pb-16 pt-8 sm:pt-12">
      <div className="mb-7">
        <div className="eyebrow">Find the right team</div>
        <h1 className="mt-2 text-[30px] font-semibold tracking-[-0.045em] sm:text-[38px]">Request a service</h1>
        <p className="mt-2 max-w-[540px] text-sm leading-6 text-[#718078]">
          Tell us what you need. We’ll route your enquiry to available providers in your area.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_310px]">
        <section className="surface p-5 sm:p-8">
          {result && (
            <div role="status" className="mb-6 rounded-xl border border-[#d0e8d8] bg-[#f0f8f2] p-4">
              <div className="font-bold text-[#286345]">Enquiry received</div>
              <p className="mt-1 text-sm text-[#587363]">{result.message}</p>
              <p className="mt-2 text-xs text-[#587363]">Reference: {result.leadId}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {result.assignments.map((assignment) => (
                  <span key={assignment.providerCode} className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#37634d]">
                    {assignment.providerName}
                  </span>
                ))}
              </div>
            </div>
          )}
          {error && (
            <div role="alert" className="mb-5 rounded-lg border border-[#f0d1c9] bg-[#fff6f3] px-4 py-3 text-sm text-[#9a4838]">
              {error}
            </div>
          )}
          {serviceError && (
            <div role="alert" className="mb-5 rounded-lg border border-[#f0d1c9] bg-[#fff6f3] px-4 py-3 text-sm text-[#9a4838]">
              {serviceError}
            </div>
          )}
          <form onSubmit={submit} className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
            <label className="grid gap-2 text-[13px] font-semibold text-[#39483f]">
              Full name
              <input className="field" name="name" autoComplete="name" maxLength={100} placeholder="e.g. Riya Sharma" required />
            </label>
            <label className="grid gap-2 text-[13px] font-semibold text-[#39483f]">
              Mobile number
              <input className="field" name="mobile" type="tel" inputMode="tel" autoComplete="tel" maxLength={24} placeholder="+91 98765 43210" required />
            </label>
            <label className="grid gap-2 text-[13px] font-semibold text-[#39483f]">
              City
              <input className="field" name="city" autoComplete="address-level2" maxLength={100} placeholder="Your city" required />
            </label>
            <label className="grid gap-2 text-[13px] font-semibold text-[#39483f]">
              Service
              <select className="field" name="serviceCode" defaultValue="" required disabled={!services.length}>
                <option value="" disabled>{services.length ? "Select a service" : "Loading services…"}</option>
                {services.map((service) => (
                  <option key={service.code} value={service.code}>{service.name}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-2 text-[13px] font-semibold text-[#39483f] sm:col-span-2">
              Tell us a little more
              <textarea className="field min-h-32 resize-y" name="description" maxLength={2000} placeholder="What would you like help with?" required />
              <span className="text-[11px] font-normal text-[#8a978f]">Please avoid sharing sensitive or payment information.</span>
            </label>
            <div className="sm:col-span-2">
              <button className="primary-button w-full sm:w-auto" type="submit" disabled={busy || !services.length}>
                {busy ? "Sending enquiry…" : "Send enquiry"}
                {!busy && <span aria-hidden="true">→</span>}
              </button>
            </div>
          </form>
        </section>

        <aside className="surface h-fit p-5 sm:p-6">
          <div className="eyebrow">What happens next</div>
          <ol className="mt-5 grid gap-5">
            {[
              ["01", "We check availability", "Only active providers with quota are considered."],
              ["02", "Your enquiry is shared", "A fair rotation sends it to the right provider group."],
              ["03", "The team follows up", "Your selected providers can reach out about your request."],
            ].map(([number, title, text]) => (
              <li key={number} className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#edf5ef] text-[10px] font-extrabold text-[#28634b]">{number}</span>
                <div>
                  <div className="text-[13px] font-bold">{title}</div>
                  <p className="mt-1 text-xs leading-5 text-[#7a877f]">{text}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-6 rounded-xl bg-[#f6f8f5] p-4 text-xs leading-5 text-[#77847c]">
            Enquiries are limited to one per mobile number and service. Your details are shared only with assigned providers.
          </div>
        </aside>
      </div>
    </main>
  );
}
