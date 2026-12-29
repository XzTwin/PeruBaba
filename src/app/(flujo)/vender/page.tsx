import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { obtenerCategorias } from "@/lib/datos/categorias";
import { exigirPerfil } from "@/lib/sesion";

import { Asistente } from "./asistente";
import { AsistenteCargando } from "./marco-asistente";

export const metadata: Metadata = { title: "Vender" };

export default function Vender() {
  return (
    <Suspense fallback={<AsistenteCargando />}>
      <Contenido />
    </Suspense>
  );
}

async function Contenido() {
  const perfil = await exigirPerfil("/vender", "vender");
  // Mejor antes de que llene todo: en su perfil dice por qué no puede.
  if (perfil.suspendido_en) redirect("/perfil");

  return (
    <Asistente
      usuarioId={perfil.id}
      distrito={perfil.distrito.nombre}
      categorias={await obtenerCategorias()}
    />
  );
}
