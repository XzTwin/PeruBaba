import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { Aviso } from "@/components/aviso";
import { Estrellas } from "@/components/estrellas";
import { buttonVariants } from "@/components/ui/button";
import {
  exigirAdministrador,
  obtenerReporte,
  type CopiaReportada,
} from "@/lib/datos/administrar";
import { formatearCuando, formatearMes, formatearPrecio } from "@/lib/formato";
import { MOTIVOS_EN_CORTO, type MotivoReporte, type TipoReporte } from "@/lib/reportes";
import { rutaPerfilPublico } from "@/lib/rutas";
import type { Foto } from "@/lib/url-fotos";
import { cn } from "@/lib/utils";

import { Pantalla } from "../../piezas";
import { describirMedida, describirReporte } from "../describir";
import { Decidir, Deshacer } from "./decidir";

export const metadata: Metadata = { title: "Reporte" };

type Props = PageProps<"/admin/reportes/[id]">;

export default function PaginaReporte({ params }: Props) {
  return (
    <Pantalla volver="/admin/reportes" titulo="Reporte">
      <Contenido params={params} />
    </Pantalla>
  );
}

async function Contenido({ params }: Pick<Props, "params">) {
  const { id } = await params;
  await exigirAdministrador(`/admin/reportes/${id}`);
  const reporte = await obtenerReporte(id);
  if (!reporte) notFound();

  const { tipo, reportado, reporta, copia, nombre, medida } = reporte;
  const otros = [
    reporte.pendientesDeLaPersona > 0 && `${reporte.pendientesDeLaPersona} por otras cosas`,
    reporte.medidasAntes > 0 && `${reporte.medidasAntes} en que ya se tomaron medidas`,
  ].filter(Boolean);

  return (
    <>
      <p className="mt-1 text-lg wrap-anywhere">{describirReporte(reporte)}</p>

      {medida && (
        <Aviso tipo="exito" className="mt-5">
          <p className="font-bold">{describirMedida(reporte)}</p>
          {reporte.explicacion && <p className="wrap-anywhere">Motivo: {reporte.explicacion}</p>}
          {medida !== "ninguna" && reportado && <Deshacer reporte={id} />}
        </Aviso>
      )}

      <Parte titulo="Qué dice quien reporta">
        <Dicho
          motivo={reporte.motivo}
          detalle={reporte.detalle}
          pie={
            <>
              {reporta ? (
                <Persona {...reporta} />
              ) : (
                "Alguien que cerró su cuenta"
              )}
              , {reporte.cuando}
            </>
          }
        />
        {reporte.iguales.map((otro) => (
          <Dicho
            key={otro.id}
            motivo={otro.motivo as MotivoReporte}
            detalle={otro.detalle}
            pie={`Otra persona, ${formatearCuando(otro.creado_en)}`}
          />
        ))}
      </Parte>

      <Parte titulo="A quién reporta">
        <p>
          {reportado ? <Persona {...reportado} /> : <b>{nombre}</b>}
          {reportado
            ? `, desde ${formatearMes(reportado.creado_en)}${reportado.verificado_en ? ". Tiene el sello Verificado" : ""}.`
            : ". Ya cerró su cuenta."}
        </p>
        {reportado?.suspendido_en && <p className="font-semibold">Su cuenta está suspendida.</p>}
        {otros.length > 0 && <p>Tiene otros reportes: {otros.join(" y ")}.</p>}
      </Parte>

      {copia && tipo !== "persona" && (
        <Parte titulo={tipo === "chat" ? "Los últimos mensajes" : "Cómo estaba al reportarlo"}>
          <Copia tipo={tipo} copia={copia} fotos={reporte.fotos} />
          {reporte.rutaPublicacion && (
            <Link
              href={reporte.rutaPublicacion}
              className={buttonVariants({ variant: "link", size: "texto" })}
            >
              Ver cómo está ahora
            </Link>
          )}
        </Parte>
      )}

      {!medida && (
        <Parte titulo="¿Qué hacemos?">
          <Decidir reporte={id} tipo={tipo} persona={reportado?.nombre.split(" ")[0]} />
        </Parte>
      )}
    </>
  );
}

const Parte = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <section className="mt-7">
    <h2 className="text-xl font-bold">{titulo}</h2>
    <div className="mt-2 space-y-2">{children}</div>
  </section>
);

const Persona = ({ codigo, nombre }: { codigo: string; nombre: string }) => (
  <Link
    href={rutaPerfilPublico(codigo)}
    className="font-semibold wrap-anywhere underline underline-offset-4"
  >
    {nombre}
  </Link>
);

const Dicho = ({
  motivo,
  detalle,
  pie,
}: {
  motivo: MotivoReporte;
  detalle: string | null;
  pie: ReactNode;
}) => (
  <div className="rounded-lg bg-secondary px-4 py-3">
    <p className="font-bold">{MOTIVOS_EN_CORTO[motivo]}</p>
    {detalle && <p className="wrap-anywhere whitespace-pre-line">{detalle}</p>}
    <p className="mt-1 text-sm text-muted-foreground">{pie}</p>
  </div>
);

function Copia({ tipo, copia, fotos }: { tipo: TipoReporte; copia: CopiaReportada; fotos: Foto[] }) {
  if (tipo === "chat") {
    const primero = copia.nombre.split(" ")[0];
    return (
      <ol className="space-y-2 rounded-xl border p-4">
        {copia.mensajes?.map(({ suyo, texto, enviado_en }, i) => (
          <li
            key={i}
            className={cn("max-w-[85%] rounded-lg px-3.5 py-2", suyo ? "bg-secondary" : "ml-auto bg-accent")}
          >
            <p className="text-sm font-bold">{suyo ? primero : "Quien reporta"}</p>
            <p className="wrap-anywhere whitespace-pre-line">{texto}</p>
            <p className="text-sm text-muted-foreground">{formatearCuando(enviado_en)}</p>
          </li>
        ))}
      </ol>
    );
  }
  if (tipo === "resena") {
    return (
      <div className="rounded-xl border p-4">
        <Estrellas cuantas={copia.estrellas ?? 0} />
        {copia.texto && <p className="mt-1 wrap-anywhere">{copia.texto}</p>}
      </div>
    );
  }
  return (
    <div className="rounded-xl border p-4">
      {fotos.length > 0 && (
        <ul className="mb-3 flex flex-wrap gap-2">
          {fotos.map(({ nombre, grande, mini }, i) => (
            <li key={nombre}>
              <a href={grande} target="_blank" rel="noreferrer" aria-label={`Ver la foto ${i + 1} en grande`}>
                <Image
                  src={mini}
                  alt=""
                  width={96}
                  height={96}
                  unoptimized
                  className="size-20 rounded-lg bg-muted object-cover"
                />
              </a>
            </li>
          ))}
        </ul>
      )}
      <p className="font-semibold wrap-anywhere">{copia.titulo}</p>
      <p>{copia.precio_centimos !== undefined && formatearPrecio(copia.precio_centimos)}</p>
      {copia.detalle && <p className="mt-2 wrap-anywhere">Detalle: {copia.detalle}</p>}
      {copia.descripcion && (
        <p className="mt-2 wrap-anywhere whitespace-pre-line">{copia.descripcion}</p>
      )}
    </div>
  );
}
