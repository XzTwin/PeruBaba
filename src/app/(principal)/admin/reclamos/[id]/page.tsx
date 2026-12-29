import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Aviso } from "@/components/aviso";
import { BotonImprimir } from "@/components/boton-imprimir";
import { HojaReclamo } from "@/components/hoja-reclamo";
import { cuentaDeCorreo } from "@/lib/avisos/entorno";
import { exigirAdministrador } from "@/lib/datos/administrar";
import { obtenerReclamo } from "@/lib/datos/reclamos";

import { Pantalla } from "../../piezas";
import { Responder } from "./responder";

export const metadata: Metadata = { title: "Reclamo" };

type Props = PageProps<"/admin/reclamos/[id]">;

export default function PaginaReclamo({ params }: Props) {
  return (
    <Pantalla volver="/admin/reclamos" titulo="Reclamo">
      <Contenido params={params} />
    </Pantalla>
  );
}

async function Contenido({ params }: Pick<Props, "params">) {
  const { id } = await params;
  await exigirAdministrador(`/admin/reclamos/${id}`);
  const reclamo = await obtenerReclamo(id);
  if (!reclamo) notFound();

  const { respuesta, correo, por_carta, domicilio, respuesta_enviada_en } = reclamo;
  return (
    <>
      {respuesta && (
        <Aviso tipo={respuesta_enviada_en ? "exito" : "consejo"} className="mt-5 print:hidden">
          {respuesta_enviada_en ? (
            <p>Ya le enviamos tu respuesta a {correo}.</p>
          ) : cuentaDeCorreo() ? (
            <p>
              El correo con tu respuesta todavía no sale. Lo volvemos a intentar cada pocos minutos,
              hasta por tres días. Si sigue así, escríbele tú a {correo}.
            </p>
          ) : (
            <p>El envío de correos no está activado. Escríbele tú a {correo}.</p>
          )}
        </Aviso>
      )}
      {por_carta && (
        <Aviso className="mt-4 print:hidden">
          Pidió la respuesta también por carta. {respuesta ? "Imprime" : "Cuando respondas, imprime"}{" "}
          esta hoja y envíala a: {domicilio}.
        </Aviso>
      )}
      <div className="mt-6">
        <HojaReclamo hoja={reclamo} />
      </div>
      <div className="mt-5">
        <BotonImprimir>Imprimir la hoja</BotonImprimir>
      </div>
      {!respuesta && <Responder reclamo={id} correo={correo} />}
    </>
  );
}
