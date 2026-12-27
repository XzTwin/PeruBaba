import type { Metadata } from "next";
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

  return (
    <Asistente
      usuarioId={perfil.id}
      distrito={perfil.distrito.nombre}
      categorias={await obtenerCategorias()}
    />
  );
}
