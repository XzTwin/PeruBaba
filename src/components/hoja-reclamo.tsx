import { leerHoja, numerar, presentadaEl, type HojaDeReclamo } from "@/lib/reclamos";

/** Una hoja del Libro de Reclamaciones, lista para leer o imprimir. */
export function HojaReclamo({ hoja }: { hoja: HojaDeReclamo }) {
  return (
    <article className="rounded-2xl border p-5 print:border-0 print:p-0 sm:p-7">
      <p className="hidden font-semibold print:block">Libro de Reclamaciones</p>
      <h2 className="text-2xl leading-tight font-bold">Hoja de reclamación</h2>
      <p className="mt-1 text-lg font-semibold">N.° {numerar(hoja)}</p>
      <p className="text-muted-foreground">{presentadaEl(hoja)}</p>
      {leerHoja(hoja).map(({ titulo, datos }) => (
        <section key={titulo} className="mt-5 border-t pt-4">
          <h3 className="text-lg font-bold">{titulo}</h3>
          <dl className="mt-1 space-y-2">
            {datos.map(([nombre, valor]) => (
              <div key={nombre}>
                <dt className="text-sm text-muted-foreground">{nombre}</dt>
                <dd className="wrap-anywhere whitespace-pre-line">{valor}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </article>
  );
}
