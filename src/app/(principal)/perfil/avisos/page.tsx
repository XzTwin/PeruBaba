import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BotonAtras } from "@/components/boton-atras";
import { Skeleton } from "@/components/ui/skeleton";
import { clavesDePush, cuentaDeCorreo } from "@/lib/avisos/entorno";
import { exigirPerfil, obtenerSesion } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/servidor";

import { AvisosEnEsteEquipo, AvisosPorCorreo } from "./interruptores";

export const metadata: Metadata = { title: "Avisos" };

export default function PaginaAvisos() {
  return (
    <div className="contenedor max-w-xl pt-4 md:pt-12">
      <div className="flex items-center gap-1">
        <BotonAtras href="/perfil" />
        <h1 className="text-3xl font-extrabold">Avisos</h1>
      </div>
      <p className="mt-3">Elige cómo enterarte cuando te escriben.</p>
      <Suspense fallback={<Skeleton className="mt-6 h-48" />}>
        <Contenido />
      </Suspense>
    </div>
  );
}

async function Contenido() {
  const { id } = await exigirPerfil("/perfil/avisos", "perfil");
  const claves = clavesDePush();
  const conCorreo = cuentaDeCorreo() !== null;
  if (!claves && !conCorreo) notFound();

  const supabase = await crearClienteServidor();
  const [navegador, { data: preferencias }, sesion] = await Promise.all([
    headers(),
    supabase.from("perfiles_privados").select("avisos_correo").eq("id", id).single().throwOnError(),
    obtenerSesion(),
  ]);
  const esCelular = /Android|iPhone|iPad|Mobile/i.test(navegador.get("user-agent") ?? "");

  return (
    <div className="mt-5 divide-y border-y">
      {claves && (
        <AvisosEnEsteEquipo
          clave={claves.publica}
          titulo={esCelular ? "En este celular" : "En esta computadora"}
        />
      )}
      {conCorreo && <AvisosPorCorreo encendido={preferencias.avisos_correo} correo={sesion?.correo} />}
    </div>
  );
}
