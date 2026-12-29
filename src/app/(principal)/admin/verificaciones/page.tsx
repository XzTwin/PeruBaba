import type { Metadata } from "next";
import Link from "next/link";

import { Aviso } from "@/components/aviso";
import { buttonVariants } from "@/components/ui/button";
import { exigirAdministrador, obtenerPorVerificar } from "@/lib/datos/administrar";
import { nacidoAntesDe } from "@/lib/formato";
import { rutaPerfilPublico } from "@/lib/rutas";

import { Pantalla, TodoAlDia } from "../piezas";
import { Decidir, VerDocumento } from "./revisar";

export const metadata: Metadata = { title: "Verificaciones" };

type Props = PageProps<"/admin/verificaciones">;

export default function PaginaVerificaciones({ searchParams }: Props) {
  return (
    <Pantalla volver="/admin" titulo="Verificaciones">
      <Contenido searchParams={searchParams} />
    </Pantalla>
  );
}

async function Contenido({ searchParams }: Pick<Props, "searchParams">) {
  await exigirAdministrador("/admin/verificaciones");
  const pedido = await obtenerPorVerificar(Math.max(0, Number((await searchParams).salto) || 0));
  if (!pedido) return <TodoAlDia>Nadie espera el sello.</TodoAlDia>;

  const { id, persona, cuando, foto, lugar, total } = pedido;
  return (
    <>
      <p className="mt-2 text-muted-foreground">
        {lugar + 1} de {total} · enviada {cuando}
      </p>

      <h2 className="mt-5 text-2xl font-bold wrap-anywhere">{persona.nombre}</h2>
      <Link
        href={rutaPerfilPublico(persona.codigo)}
        className={buttonVariants({ variant: "link", size: "texto" })}
      >
        Ver su perfil
      </Link>

      {foto ? (
        <VerDocumento key={id} src={foto} nombre={persona.nombre} />
      ) : (
        <Aviso tipo="error" className="mt-3">
          No pudimos abrir la foto. Actualiza la página. Si sigue igual, elige «No se lee bien» para
          que envíe otra.
        </Aviso>
      )}

      <p className="mt-6 font-semibold">Antes de dar el sello, mira que:</p>
      <ul className="mt-1.5 list-disc space-y-1 pl-5 marker:text-primary">
        <li>Sea el frente de un DNI de verdad, y se lea.</li>
        <li>
          El nombre sea el mismo. Vale con un nombre y un apellido:{" "}
          <b className="wrap-anywhere">{persona.nombre}</b>.
        </li>
        <li>No esté vencido.</li>
        <li>Haya nacido el {nacidoAntesDe(18)} o antes.</li>
      </ul>

      <Decidir key={`decidir-${id}`} verificacion={id} nombre={persona.nombre} />

      {total > 1 && (
        <p className="mt-8 border-t pt-4 text-center">
          <Link
            href={`/admin/verificaciones?salto=${(lugar + 1) % total}`}
            className={buttonVariants({ variant: "link", size: "texto" })}
          >
            Dejarla para después y ver otra
          </Link>
        </p>
      )}
    </>
  );
}
