import Link from "next/link";

const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/request-service", label: "Request a service" },
  { href: "/test-tools", label: "Test tools" },
];

export function SiteHeader() {
  return (
    <header className="border-b border-[#e7ece7] bg-white">
      <div className="page-wrap flex min-h-[68px] items-center justify-between gap-5">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-[17px] font-extrabold tracking-[-0.04em] text-[#18251f]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#1d604a] text-sm font-black text-white">
            P
          </span>
          prowider<span className="ml-[-8px] text-[#e99c56]">.</span>
        </Link>
        <nav aria-label="Main navigation" className="flex items-center gap-1 sm:gap-2">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-2.5 py-2 text-[12px] font-semibold text-[#607067] transition hover:bg-[#f2f6f2] hover:text-[#1d604a] sm:px-3.5 sm:text-[13px]"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
