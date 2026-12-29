import { SealCheckIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Aviso } from "@/components/aviso";
import { BotonAtras } from "@/components/boton-atras";
import { Skeleton } from "@/components/ui/skeleton";
import { obtenerMiVerificacion } from "@/lib/datos/verificacion";
import { MARCA } from "@/lib/marca";
import { exigirPerfil } from "@/lib/sesion";
import { esRechazo, RECHAZOS } from "@/lib/verificaciones";
import { hayVerificacion } from "@/lib/verificar";

import { EnviarDni } from "./enviar-dni";
import { DejarDePedirlo } from "./dejar-de-pedirlo";

export const metadata: Metadata = { title: "Verificar mi identidad" };

export default function PaginaVerificacion() {
  return (
    <div className="contenedor max-w-xl pt-4 md:pt-12">
      <div className="flex items-center gap-1">
        <BotonAtras href="/perfil" />
        <h1 className="text-3xl leading-tight font-extrabold">Verificar mi identidad</h1>
      </div>
      <Suspense fallback={<Skeleton className="mt-6 h-64" />}>
        <Contenido />
      </Suspense>
    </div>
  );
}

async function Contenido() {
  const perfil = await exigirPerfil("/perfil/verificacion", "perfil");
  if (!hayVerificacion()) notFound();

  if (perfil.verificado_en) {
    return (
      <Aviso tipo="exito" className="mt-6">
        <p className="font-bold">Ya tienes el sello Verificado</p>
        <p>Se ve junto a tu nombre en tu perfil, en lo que vendes y en tus chats.</p>
      </Aviso>
    );
  }

  const mia = await obtenerMiVerificacion();
  if (mia?.situacion === "pendiente") {
    return (
      <div className="mt-6 rounded-2xl bg-secondary p-5">
        <h2 className="text-xl font-bold">Estamos revisando tu DNI</h2>
        <p className="mt-1">
          Suele tomar uno o dos días. Te escribiremos a tu correo cuando esté listo, y también lo
          verás aquí.
        </p>
        <p className="mt-3">Apenas terminemos, borramos la foto.</p>
        <DejarDePedirlo />
      </div>
    );
  }

  return (
    <>
      {mia?.motivo && esRechazo(mia.motivo) ? (
        <Aviso tipo="error" className="mt-6">
          <p className="font-bold">Todavía no pudimos verificarte</p>
          <p>{RECHAZOS[mia.motivo].explica}</p>
        </Aviso>
      ) : (
        <p className="mt-4 flex gap-3 text-lg">
          <SealCheckIcon aria-hidden weight="fill" className="mt-0.5 size-7 shrink-0 text-hoja" />
          <span>
            Comparamos tu nombre con tu DNI y ponemos el sello <b>Verificado</b> junto a él. Da más
            confianza al comprar y al vender.
          </span>
        </p>
      )}

      <dl className="mt-6 rounded-xl border px-4 py-3">
        <dt className="text-sm text-muted-foreground">Tu nombre en {MARCA.nombre}</dt>
        <dd className="flex flex-wrap items-center justify-between gap-x-4">
          <span className="font-heading text-lg font-bold wrap-anywhere">{perfil.nombre}</span>
          <Link
            href="/perfil/editar?volver=/perfil/verificacion"
            className="flex min-h-11 items-center font-bold text-marca-texto underline underline-offset-4"
          >
            Cambiar
          </Link>
        </dd>
      </dl>
      <p className="mt-2 text-sm text-muted-foreground">
        Tiene que ser el de tu DNI. Puedes usar un solo nombre y un solo apellido. Con el sello ya no
        se puede cambiar.
      </p>

      <EnviarDni usuarioId={perfil.id} />

      <p className="mt-6 text-sm text-muted-foreground">
        La foto solo la ve quien la revisa, y la borramos apenas termina. Guardamos el resultado, la
        fecha y una marca que no permite conocer tu número. Más en la{" "}
        <Link href="/privacidad" className="font-semibold underline underline-offset-4">
          Política de privacidad
        </Link>
        .
      </p>
    </>
  );
}
