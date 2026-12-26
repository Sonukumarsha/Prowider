import Link from "next/link";

const features = [
  {
    number: "01",
    title: "Capture every enquiry",
    description: "A simple service request form keeps customer details structured and actionable.",
  },
  {
    number: "02",
    title: "Distribute with care",
    description: "Rules balance provider rotation while respecting subscriptions and monthly limits.",
  },
  {
    number: "03",
    title: "Stay in sync",
    description: "Live dashboard updates keep provider capacity and assigned enquiries current.",
  },
];

export default function Home() {
  return (
    <main className="page-wrap pb-16 pt-12 sm:pt-20">
      <section className="relative overflow-hidden rounded-[24px] bg-[#183f32] px-7 py-12 text-white sm:px-14 sm:py-16">
        <div className="absolute -right-20 -top-28 h-80 w-80 rounded-full border-[1px] border-white/10 sm:right-6 sm:top-[-170px] sm:h-[540px] sm:w-[540px]" />
        <div className="absolute right-20 top-20 h-36 w-36 rounded-full bg-[#e99c56]/20 blur-3xl sm:right-40 sm:h-52 sm:w-52" />
        <div className="relative max-w-[620px]">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 text-[11px] font-semibold text-[#cfe3d7]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#e99c56]" />
            Lead generation, made dependable
          </div>
          <h1 className="text-[38px] font-semibold leading-[1.08] tracking-[-0.045em] sm:text-[56px]">
            Better leads.
            <br />
            <span className="text-[#e8b477]">Fairer distribution.</span>
          </h1>
          <p className="mt-5 max-w-[490px] text-[15px] leading-7 text-[#d1dfd6] sm:text-[16px]">
            Prowider connects customer enquiries with the right service providers
            using transparent rules, real-time capacity and monthly quotas.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/request-service"
              className="inline-flex min-h-11 items-center rounded-lg bg-[#e99c56] px-5 text-sm font-bold text-[#213b30] transition hover:bg-[#f1ac6d]"
            >
              Request a service <span className="ml-2" aria-hidden="true">→</span>
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex min-h-11 items-center rounded-lg border border-white/20 px-5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Explore dashboard
            </Link>
          </div>
        </div>
        <div className="relative mt-12 grid max-w-[680px] grid-cols-3 border-t border-white/15 pt-5 sm:mt-16">
          {[
            ["03", "service categories"],
            ["08", "verified providers"],
            ["10", "leads per monthly quota"],
          ].map(([value, label]) => (
            <div key={label} className="pr-3">
              <div className="text-2xl font-semibold tracking-tight sm:text-[28px]">{value}</div>
              <div className="mt-1 text-[10px] leading-4 text-[#c1d4c8] sm:text-xs">{label}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 py-10 sm:grid-cols-3 sm:py-12">
        {features.map((feature) => (
          <article key={feature.number} className="surface p-5 sm:p-6">
            <div className="mb-7 flex h-9 w-9 items-center justify-center rounded-xl bg-[#e9f3ed] text-xs font-extrabold text-[#1d604a]">
              {feature.number}
            </div>
            <h2 className="text-[16px] font-bold tracking-[-0.02em]">{feature.title}</h2>
            <p className="mt-2 text-[13px] leading-6 text-[#728078]">{feature.description}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
