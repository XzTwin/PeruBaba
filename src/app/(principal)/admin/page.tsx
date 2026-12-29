import { BookOpenTextIcon, CaretRightIcon, FlagIcon, SealCheckIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";

import { Pendiente } from "@/components/pendiente";
import { contarPendientes, exigirAdministrador } from "@/lib/datos/administrar";
import { diasHasta, formatearFecha } from "@/lib/formato";

import { Pantalla } from "./piezas";

export default function PaginaAdmin() {
  return (
    <Pantalla volver="/perfil" titulo="Administrar">
      <Contenido />
    </Pantalla>
  );
}

async function Contenido() {
  await exigirAdministrador("/admin");
  const { verificaciones, reportes, reclamos, vence } = await contarPendientes();
  const secciones = [
    {
      href: "/admin/verificaciones",
      titulo: "Verificaciones",
      detalle: "Personas que enviaron su DNI",
      Icono: SealCheckIcon,
      cuantas: verificaciones,
    },
    {
      href: "/admin/reportes",
      titulo: "Reportes",
      detalle: "Publicaciones, chats, reseñas y personas",
      Icono: FlagIcon,
      cuantas: reportes,
    },
    {
      href: "/admin/reclamos",
      titulo: "Reclamos",
      detalle: vence
        ? diasHasta(vence) < 0
          ? `¡Ojo! El primero venció el ${formatearFecha(vence)}`
          : `El primero se responde hasta el ${formatearFecha(vence)}`
        : "Lo que llega por el Libro de Reclamaciones",
      Icono: BookOpenTextIcon,
      cuantas: reclamos,
    },
  ];

  return (
    <ul className="mt-5 divide-y border-y">
      {secciones.map(({ href, titulo, detalle, Icono, cuantas }) => (
        <li key={href}>
          <Link href={href} className="flex min-h-20 items-center gap-4 py-3">
            <Icono aria-hidden className="size-7 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 leading-snug">
              <span className="block text-lg font-semibold">{titulo}</span>
              <span className="block text-sm text-muted-foreground">{detalle}</span>
            </span>
            {cuantas > 0 && <Pendiente>{cuantas}</Pendiente>}
            <CaretRightIcon aria-hidden weight="bold" className="size-4.5 text-muted-foreground" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
