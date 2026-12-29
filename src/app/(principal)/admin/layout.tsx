import type { Metadata } from "next";

export const metadata: Metadata = { title: "Administrar", robots: { index: false } };

/** Cada página revisa además que quien mira sea administrador. */
export default function DisenoAdmin({ children }: { children: React.ReactNode }) {
  return <div className="contenedor max-w-2xl pt-4 md:pt-12">{children}</div>;
}
