import "server-only";

import { avisarA } from "./avisos/avisar";
import { contarPorRevisar } from "./datos/administrar";
import { diasHasta, formatearFecha } from "./formato";
import { crearClienteDeServicio } from "./supabase/servicio";

const DIAS_DE_COPIA = 30;

/** Fotos que nunca se publicaron, documentos ya revisados y lo que quede de cuentas borradas. */
export async function borrarArchivosSueltos() {
  const supabase = crearClienteDeServicio();
  const { data: sueltos } = await supabase.rpc("archivos_sueltos").throwOnError();
  let borrados = 0;
  for (const [almacen, suyos] of Map.groupBy(sueltos, (archivo) => archivo.almacen)) {
    const { data, error } = await supabase.storage.from(almacen).remove(suyos.map(({ ruta }) => ruta));
    if (error) throw error;
    borrados += data.length;
  }
  return borrados;
}

/** Lo que decía algo reportado solo sirve para revisarlo, y un tiempo más por si nos equivocamos. */
export async function borrarCopiasDeReportes() {
  const limite = new Date(Date.now() - DIAS_DE_COPIA * 86_400_000).toISOString();
  const { data } = await crearClienteDeServicio()
    .from("reportes")
    .update({ copia: null })
    .lt("resuelto_en", limite)
    .not("copia", "is", null)
    .select("id")
    .throwOnError();
  return data.length;
}

const contar = (cuantos: number, uno: string, varios: string) =>
  cuantos > 0 ? [`${cuantos} ${cuantos === 1 ? uno : varios}`] : [];

/** Un correo al día para los administradores, solo si algo los espera. */
export async function recordarPendientes() {
  const { verificaciones, reportes, reclamos, vence } = await contarPorRevisar(crearClienteDeServicio());
  const total = verificaciones + reportes + reclamos;
  if (total === 0) return 0;

  const plazo =
    vence && (diasHasta(vence) < 0 ? "El primero ya venció el " : "El primero se responde hasta el ") + formatearFecha(vence);
  await avisarA(null, `pendientes-${new Date().toISOString().slice(0, 10)}`, (nombre) => ({
    asunto: total === 1 ? "Hay algo por revisar" : `Hay ${total} cosas por revisar`,
    parrafos: [
      `Hola, ${nombre}. Esto te espera:`,
      [
        ...contar(verificaciones, "DNI por verificar", "DNI por verificar"),
        ...contar(reportes, "reporte", "reportes"),
        ...contar(reclamos, "reclamo", "reclamos"),
        ...(plazo ? [`${plazo}.`] : []),
      ].join("\n"),
    ],
    boton: { texto: "Abrir el panel", ruta: "/admin" },
  }));
  return total;
}
