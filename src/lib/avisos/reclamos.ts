import "server-only";

import { URL_SITIO } from "@/lib/marca";
import { leerHoja, NOTA_DE_INDECOPI, NOTA_DE_PLAZO, numerar, presentadaEl } from "@/lib/reclamos";
import { crearClienteDeServicio } from "@/lib/supabase/servicio";

import { mandarCorreo } from "./avisar";
import { cuentaDeCorreo } from "./entorno";
import { redactarNota } from "./plantilla";

/** Después, si el correo no existe o lo rechaza, no tiene sentido insistir. */
const DIAS_DE_INTENTOS = 3;

/**
 * La copia de cada hoja y su respuesta, a quien reclamó. Sale apenas se guarda y, si algo falla, la
 * vuelve a intentar el mismo reloj de los correos de mensajes.
 */
export async function enviarCorreosDeReclamos() {
  const cuenta = cuentaDeCorreo();
  if (!cuenta) return 0;
  const supabase = crearClienteDeServicio();
  const desde = new Date(Date.now() - DIAS_DE_INTENTOS * 86_400_000).toISOString();
  const [{ data: nuevos }, { data: respondidos }] = await Promise.all([
    supabase
      .from("reclamos").select("*").is("copia_enviada_en", null).gt("creado_en", desde).limit(20).throwOnError(),
    supabase
      .from("reclamos").select("*").is("respuesta_enviada_en", null).gt("respondido_en", desde).limit(20).throwOnError(),
  ]);

  let enviados = 0;
  const envios = [
    ...nuevos.map((hoja) => ({ hoja, anotar: "copia_enviada_en" as const })),
    ...respondidos.map((hoja) => ({ hoja, anotar: "respuesta_enviada_en" as const })),
  ];
  for (const { hoja, anotar } of envios) {
    const esCopia = anotar === "copia_enviada_en";
    const numero = numerar(hoja);
    const nombre = hoja.nombre.split(" ")[0];
    const nota = redactarNota(
      {
        asunto: esCopia ? `Recibimos tu ${hoja.tipo} N.° ${numero}` : `Respuesta a tu ${hoja.tipo} N.° ${numero}`,
        parrafos: esCopia
          ? [
              `Hola, ${nombre}. Esta es la copia de tu hoja del Libro de Reclamaciones.`,
              `Presentada el ${presentadaEl(hoja)}`,
              NOTA_DE_PLAZO,
            ]
          : [`Hola, ${nombre}. Respondimos tu ${hoja.tipo} del Libro de Reclamaciones:`, hoja.respuesta!],
        recuadros: esCopia
          ? leerHoja(hoja)
          : [{ titulo: `Tu ${hoja.tipo}`, datos: [["Detalle", hoja.detalle]] }],
        pie: esCopia
          ? `${NOTA_DE_INDECOPI}\n\n¿No la presentaste tú? Alguien escribió tu correo por error: puedes borrar este mensaje.`
          : NOTA_DE_INDECOPI,
      },
      URL_SITIO,
    );
    const respuesta = await mandarCorreo(cuenta, {
      para: hoja.correo,
      ...nota,
      intento: `${anotar}-${hoja.id}`,
    });
    if (!respuesta.ok) {
      console.error("correo de reclamo", numero, respuesta.status);
      if (respuesta.status === 429) break;
      continue;
    }
    enviados++;
    const ahora = new Date().toISOString();
    await supabase
      .from("reclamos")
      .update(esCopia ? { copia_enviada_en: ahora } : { respuesta_enviada_en: ahora })
      .eq("id", hoja.id)
      .throwOnError();
  }
  return enviados;
}
