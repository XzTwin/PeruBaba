import type { Metadata } from "next";

import { exigirAdministrador, obtenerReportes } from "@/lib/datos/administrar";
import { MOTIVOS_EN_CORTO } from "@/lib/reportes";

import { Fila, Lista, Pantalla, TodoAlDia } from "../piezas";
import { describirMedida, describirReporte } from "./describir";

export const metadata: Metadata = { title: "Reportes" };

export default function PaginaReportes() {
  return (
    <Pantalla volver="/admin" titulo="Reportes">
      <Contenido />
    </Pantalla>
  );
}

async function Contenido() {
  await exigirAdministrador("/admin/reportes");
  const { pendientes, resueltos } = await obtenerReportes();
  return (
    <>
      {pendientes.length === 0 ? (
        <TodoAlDia>No hay reportes por revisar.</TodoAlDia>
      ) : (
        <Lista>
          {pendientes.map((reporte) => (
            <Fila
              key={reporte.id}
              href={`/admin/reportes/${reporte.id}`}
              titulo={describirReporte(reporte)}
              detalle={[
                MOTIVOS_EN_CORTO[reporte.motivo],
                reporte.cuando,
                ...(reporte.veces > 1 ? [`${reporte.veces} reportes`] : []),
              ].join(" · ")}
            />
          ))}
        </Lista>
      )}
      {resueltos.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-bold">Ya revisados</h2>
          <Lista>
            {resueltos.map((reporte) => (
              <Fila
                key={reporte.id}
                href={`/admin/reportes/${reporte.id}`}
                titulo={describirReporte(reporte)}
                detalle={`${MOTIVOS_EN_CORTO[reporte.motivo]} · ${describirMedida(reporte)}`}
              />
            ))}
          </Lista>
        </section>
      )}
    </>
  );
}
