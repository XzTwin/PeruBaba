"use server";

import { after } from "next/server";
import { z } from "zod";

import { cuentaDeCorreo } from "@/lib/avisos/entorno";
import { enviarCorreosDeReclamos } from "@/lib/avisos/reclamos";
import type { HojaDeReclamo } from "@/lib/reclamos";
import { crearClientePublico } from "@/lib/supabase/servidor";
import { esquemaReclamo, type DatosReclamo } from "@/lib/validaciones";

import { explicar, FALLA_NUESTRA, type Fallo } from "./motivos";

/** La hoja ya presentada. `copia` dice si le llega por correo. */
export type Presentada = { hoja: HojaDeReclamo; copia: boolean };

/** No pide cuenta ni mira si la hay. El id lo pone el celular: repetirlo no crea otra hoja. */
export async function presentarReclamo(
  id: string,
  datos: DatosReclamo,
): Promise<({ ok: true } & Presentada) | Fallo> {
  const { data: hoja } = esquemaReclamo.safeParse(datos);
  if (!hoja || !z.uuid().safeParse(id).success) return FALLA_NUESTRA;

  const { data, error } = await crearClientePublico()
    .rpc("presentar_reclamo", {
      p_id: id,
      p_tipo: hoja.tipo,
      p_nombre: hoja.nombre,
      p_documento_tipo: hoja.documento_tipo,
      p_documento: hoja.documento,
      p_correo: hoja.correo,
      p_detalle: hoja.detalle,
      p_bien: hoja.bien,
      p_telefono: hoja.telefono ?? undefined,
      p_domicilio: hoja.domicilio ?? undefined,
      p_apoderado: hoja.apoderado ?? undefined,
      p_monto_centimos: hoja.monto_centimos ?? undefined,
      p_descripcion: hoja.descripcion ?? undefined,
      p_pedido: hoja.pedido ?? undefined,
      p_por_carta: hoja.por_carta,
    })
    .single();
  if (error) return explicar("presentar reclamo", error);

  after(() => enviarCorreosDeReclamos().catch((falla) => console.error("correos de reclamos", falla)));
  return {
    ok: true,
    hoja: { ...hoja, ...data, respuesta: null, respondido_en: null },
    copia: cuentaDeCorreo() !== null,
  };
}
