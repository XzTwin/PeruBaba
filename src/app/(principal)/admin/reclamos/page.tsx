import type { Metadata } from "next";

import { exigirAdministrador } from "@/lib/datos/administrar";
import { obtenerReclamos } from "@/lib/datos/reclamos";
import { diasHasta, formatearFecha } from "@/lib/formato";
import { numerar, TIPOS_DE_RECLAMO, type TipoReclamo } from "@/lib/reclamos";

import { Fila, Lista, Pantalla, TodoAlDia } from "../piezas";

export const metadata: Metadata = { title: "Reclamos" };

function describirPlazo(vence: string) {
  const dias = diasHasta(vence);
  if (dias < 0) return <b className="text-destructive">Venció el {formatearFecha(vence)}</b>;
  if (dias <= 5) {
    return (
      <b className="text-destructive">
        {dias === 0 ? "Vence hoy" : dias === 1 ? "Vence mañana" : `Vence en ${dias} días`}
      </b>
    );
  }
  return `Responder hasta el ${formatearFecha(vence)}`;
}

export default function PaginaReclamos() {
  return (
    <Pantalla volver="/admin" titulo="Reclamos">
      <Contenido />
    </Pantalla>
  );
}

async function Contenido() {
  await exigirAdministrador("/admin/reclamos");
  const { pendientes, respondidos } = await obtenerReclamos();
  return (
    <>
      {pendientes.length === 0 ? (
        <TodoAlDia>No hay reclamos por responder.</TodoAlDia>
      ) : (
        <Lista>
          {pendientes.map((reclamo) => (
            <Fila
              key={reclamo.id}
              href={`/admin/reclamos/${reclamo.id}`}
              titulo={`${TIPOS_DE_RECLAMO[reclamo.tipo as TipoReclamo].nombre} de ${reclamo.nombre}`}
              detalle={
                <>
                  N.° {numerar(reclamo)} · {describirPlazo(reclamo.responder_hasta)}
                </>
              }
            />
          ))}
        </Lista>
      )}
      {respondidos.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-bold">Ya respondidos</h2>
          <Lista>
            {respondidos.map((reclamo) => (
              <Fila
                key={reclamo.id}
                href={`/admin/reclamos/${reclamo.id}`}
                titulo={`${TIPOS_DE_RECLAMO[reclamo.tipo as TipoReclamo].nombre} de ${reclamo.nombre}`}
                detalle={`N.° ${numerar(reclamo)} · Respondido el ${formatearFecha(reclamo.respondido_en!)}`}
              />
            ))}
          </Lista>
        </section>
      )}
    </>
  );
}
