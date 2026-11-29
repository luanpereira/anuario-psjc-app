import Link from "next/link";

const LINKS = [
  { href: "/admin", label: "Painel" },
  { href: "/admin/diretorio", label: "Diretório" },
  { href: "/admin/grades", label: "Grades" },
  { href: "/admin/eventos", label: "Eventos" },
  { href: "/admin/paginas", label: "Páginas" },
];

export function AdminNav({ current }: { current: string }) {
  return (
    <nav className="mb-8 flex flex-wrap gap-2 border-b border-line pb-4">
      {LINKS.map((link) => {
        const active = current === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
              active
                ? "bg-brand text-white"
                : "border border-line bg-white/70 text-ink hover:border-brand hover:text-brand"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
