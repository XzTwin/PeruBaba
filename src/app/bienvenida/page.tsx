import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { FormularioPerfil } from "@/components/formulario-perfil";
import { MarcoEntrada } from "@/components/marco-entrada";
import { Skeleton } from "@/components/ui/skeleton";
import { obtenerDistritos } from "@/lib/datos/distritos";
import { rutaEntrar, rutaInterna } from "@/lib/rutas";
import { obtenerMiPerfil, obtenerNombreDeGoogle, obtenerSesion } from "@/lib/sesion";

export const metadata: Metadata = { title: "Completa tu perfil" };

const enlace = "font-semibold text-foreground underline underline-offset-4";

export default function Bienvenida({ searchParams }: PageProps<"/bienvenida">) {
  return (
    <MarcoEntrada>
      <h1 className="text-[2.125rem] leading-[1.08] font-extrabold">Ya casi está</h1>
      <p className="mt-3 mb-7 text-muted-foreground">
        Así te verán las personas con las que compres o vendas.
      </p>
      <Suspense fallback={<Cargando />}>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </MarcoEntrada>
  );
}

async function Contenido({ searchParams }: Pick<PageProps<"/bienvenida">, "searchParams">) {
  const volver = rutaInterna((await searchParams).volver);
  const sesion = await obtenerSesion();
  if (!sesion) redirect(rutaEntrar({ volver }));
  if (await obtenerMiPerfil()) redirect(volver);

  const [distritos, nombre, galletas] = await Promise.all([
    obtenerDistritos(),
    obtenerNombreDeGoogle(),
    cookies(),
  ]);
  // Si ya dijo su distrito en el inicio, no se lo volvemos a preguntar.
  const elegido = galletas.get("distrito")?.value;
  const distritoId = distritos.find(({ id }) => id === elegido)?.id ?? "";
  return (
    <FormularioPerfil
      modo="crear"
      usuarioId={sesion.id}
      distritos={distritos}
      inicial={{ nombre, distritoId, fotoUrl: null }}
      volver={volver}
    >
      <p className="mt-4 text-sm text-muted-foreground">
        Al crear tu cuenta confirmas que tienes 18 años o más y que aceptas los{" "}
        <Link href="/terminos" target="_blank" className={enlace}>
          Términos y condiciones
        </Link>{" "}
        y la{" "}
        <Link href="/privacidad" target="_blank" className={enlace}>
          Política de privacidad
        </Link>
        .
      </p>
    </FormularioPerfil>
  );
}

function Cargando() {
  return (
    <div role="status" aria-label="Cargando">
      <Skeleton className="size-24 rounded-full" />
      <Skeleton className="mt-7 h-6 w-32" />
      <Skeleton className="mt-9 h-13.5" />
      <Skeleton className="mt-7 h-6 w-32" />
      <Skeleton className="mt-9 h-13.5" />
      <Skeleton className="mt-7 h-13 rounded-full" />
    </div>
  );
}
