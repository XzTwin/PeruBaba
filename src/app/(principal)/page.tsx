import { HandshakeIcon, MagnifyingGlassIcon, UserFocusIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { Suspense } from "react";

import { TarjetaProducto, type Producto } from "@/components/tarjeta-producto";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MARCA } from "@/lib/marca";
import { rutaEntrar } from "@/lib/rutas";
import { obtenerMiPerfil } from "@/lib/sesion";
import { cn } from "@/lib/utils";

const EJEMPLOS: Producto[] = [
  { titulo: "Lámpara de mesa", centimos: 6500, distrito: "Jesús María", estado: "Como nuevo", foto: "/ejemplos/lampara.svg" },
  { titulo: "Bicicleta aro 26", centimos: 42000, distrito: "Pueblo Libre", estado: "Buen estado", foto: "/ejemplos/bicicleta.svg" },
  { titulo: "Casaca de jean M", centimos: 7000, distrito: "Lince", estado: "Buen estado", foto: "/ejemplos/casaca.svg" },
  { titulo: "Sillón de un cuerpo", centimos: 28000, distrito: "Magdalena del Mar", estado: "Con detalles", foto: "/ejemplos/sillon.svg" },
];

const PASOS = [
  { titulo: "Toma las fotos", texto: "Con tu celular. Entran hasta ocho." },
  { titulo: "Ponle precio", texto: "Un título, cuánto pides y en qué estado está." },
  { titulo: "Coordina por chat", texto: "Acuerdan dónde verse sin dar tu número." },
];

const CONSEJOS = [
  {
    Icono: UserFocusIcon,
    titulo: "Mira quién vende",
    texto: "Cada perfil muestra su distrito, sus reseñas y si verificamos su identidad.",
  },
  {
    Icono: HandshakeIcon,
    titulo: "Reúnete en un lugar público",
    texto: "Un centro comercial o una estación con gente. De día, mejor.",
  },
  {
    Icono: MagnifyingGlassIcon,
    titulo: "Revisa antes de pagar",
    texto: "No adelantes dinero a alguien que no conoces.",
  },
];

export default function Inicio() {
  return (
    <>
      <div className="contenedor grid gap-x-16 gap-y-10 pt-4 md:pt-14 lg:grid-cols-[1.05fr_1fr] lg:items-start">
        <section className="lg:sticky lg:top-18 lg:pt-20">
          <h1 className="text-[clamp(2.5rem,1.6rem+4vw,4rem)] leading-[1.02] font-extrabold tracking-[-0.015em] lg:text-[min(4rem,5.5vw)]">
            {MARCA.lema}.
          </h1>
          <p className="mt-4 max-w-md text-xl leading-snug text-muted-foreground">
            Toma unas fotos, ponle precio y coordina por chat con alguien que vive cerca.
          </p>
          <div className="mt-7">
            <Suspense fallback={<Skeleton className="h-13 w-56 rounded-full" />}>
              <Invitacion />
            </Suspense>
          </div>
        </section>

        <section>
          <h2 className="sr-only">Ejemplos de publicaciones</h2>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-4 lg:grid-cols-2 lg:gap-x-5">
            {EJEMPLOS.map((ejemplo, i) => (
              <li key={ejemplo.titulo} className={cn(i % 2 === 1 && "lg:mt-10 lg:-mb-10")}>
                <TarjetaProducto {...ejemplo} primera={i < 2} />
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm text-muted-foreground lg:mt-14">
            Son ejemplos. Así se verán las publicaciones.
          </p>
        </section>
      </div>

      <section className="contenedor mt-16 md:mt-24">
        <h2 className="text-3xl font-extrabold md:text-4xl">Vender toma tres pasos</h2>
        <ol className="mt-7 grid gap-x-10 gap-y-7 md:grid-cols-3">
          {PASOS.map(({ titulo, texto }, i) => (
            <li key={titulo} className="flex gap-4 md:block">
              <span
                aria-hidden
                className="etiqueta-precio min-w-13 shrink-0 pl-3.5 text-primary-foreground [--etiqueta-fondo:var(--primary)]"
              >
                {i + 1}
              </span>
              <div className="md:mt-4">
                <h3 className="text-xl font-bold">{titulo}</h3>
                <p className="mt-1 text-muted-foreground">{texto}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="contenedor mt-16 md:mt-24">
        <div className="rounded-2xl bg-aviso px-5 py-7 text-aviso-tinta md:px-10 md:py-10">
          <h2 className="text-3xl font-extrabold md:text-4xl">Compra con calma</h2>
          <ul className="mt-6 grid gap-x-10 gap-y-6 md:grid-cols-3">
            {CONSEJOS.map(({ Icono, titulo, texto }) => (
              <li key={titulo}>
                <Icono aria-hidden className="size-8" />
                <h3 className="mt-2 text-xl font-bold">{titulo}</h3>
                <p className="mt-1">{texto}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

async function Invitacion() {
  const perfil = await obtenerMiPerfil();

  if (perfil) {
    return (
      <Link href="/vender" className={buttonVariants()}>
        Quiero vender algo
      </Link>
    );
  }

  return (
    <>
      <Link href={rutaEntrar()} className={buttonVariants()}>
        Crear mi cuenta
      </Link>
      <p className="mt-3 text-sm text-muted-foreground">Es gratis. Solo necesitas un correo.</p>
    </>
  );
}
