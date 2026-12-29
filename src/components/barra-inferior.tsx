"use client";

import {
  ChatCircleIcon,
  HouseIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  UserIcon,
} from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useListo } from "@/lib/use-listo";
import { cn } from "@/lib/utils";

import { ContadorSinLeer } from "./contador-sin-leer";

const SECCIONES = [
  { href: "/", texto: "Inicio", Icono: HouseIcon },
  { href: "/buscar", texto: "Buscar", Icono: MagnifyingGlassIcon },
  { href: "/vender", texto: "Vender", Icono: PlusIcon },
  { href: "/mensajes", texto: "Mensajes", Icono: ChatCircleIcon },
  { href: "/perfil", texto: "Perfil", Icono: UserIcon },
];

export function BarraInferior() {
  const ruta = usePathname();
  // Alguien puede buscar antes de que la barra termine de cargar. Si ya viniera
  // marcada desde el servidor, se quedaría señalando la pantalla anterior.
  return <Barra ruta={useListo() ? ruta : null} />;
}

/** Se muestra igual, sin sección marcada, mientras se conoce la ruta. */
export function BarraInferiorCargando() {
  return <Barra ruta={null} />;
}

function Barra({ ruta }: { ruta: string | null }) {
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {SECCIONES.map(({ href, texto, Icono }) => {
          const activa = ruta === href || (href !== "/" && ruta?.startsWith(`${href}/`));
          const esVender = href === "/vender";
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={activa ? "page" : undefined}
                className={cn(
                  // Entran cinco: en un celular angosto con la letra grande, crece hasta donde cabe.
                  "relative flex h-(--alto-barra) flex-col items-center justify-end gap-0.5 rounded-lg pb-1.5 text-[min(0.8125rem,4.2vw)]/[1.4]",
                  activa ? "font-bold text-marca-texto" : "text-muted-foreground",
                  esVender && "font-bold",
                  esVender && !activa && "text-foreground",
                )}
              >
                {esVender ? (
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-[background-color,scale] duration-150 active:scale-95">
                    <Icono aria-hidden weight="bold" className="size-6" />
                  </span>
                ) : (
                  <Icono aria-hidden weight={activa ? "fill" : "regular"} className="size-6.5" />
                )}
                {texto}
                {href === "/mensajes" && (
                  <ContadorSinLeer className="absolute top-1 left-1/2 ml-1 ring-2 ring-background" />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
