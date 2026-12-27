import { CaretRightIcon, PlusIcon } from "@phosphor-icons/react/dist/ssr";
import { cookies } from "next/headers";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";

import { Aviso } from "@/components/aviso";
import { Buscador } from "@/components/buscador";
import { Cuadricula, CuadriculaCargando } from "@/components/cuadricula";
import { IconoCategoria } from "@/components/icono-categoria";
import { OpcionesDistrito } from "@/components/opciones-distrito";
import { Button, buttonVariants } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { elegirDistrito } from "@/lib/acciones/distrito";
import { rutaBuscar, SIN_FILTROS } from "@/lib/busqueda";
import { obtenerCategorias } from "@/lib/datos/categorias";
import { obtenerDistritos } from "@/lib/datos/distritos";
import { buscarPublicaciones } from "@/lib/datos/publicaciones";
import { MARCA } from "@/lib/marca";
import { obtenerMiPerfil } from "@/lib/sesion";

const PASOS = [
  { titulo: "Toma las fotos", texto: "Con tu celular. Entran hasta ocho." },
  { titulo: "Ponle precio", texto: "Un título, cuánto pides y en qué estado está." },
  { titulo: "Compártela", texto: "Mándala por WhatsApp o espera a que te encuentren." },
];

export default function Inicio() {
  return (
    <>
      <section className="contenedor pt-3 md:pt-10">
        <h1 className="text-[2rem] leading-[1.02] font-extrabold tracking-[-0.015em] md:text-[3.25rem]">
          {MARCA.lema}.
        </h1>
        <div className="mt-5 max-w-2xl md:mt-6">
          <Buscador />
        </div>
      </section>

      <Suspense fallback={<div aria-hidden className="mt-6 h-32 md:mt-8 md:h-34" />}>
        <Categorias />
      </Suspense>

      <Suspense fallback={<SeccionCargando titulo="Cerca de ti" cantidad={4} />}>
        <CercaDeTi />
      </Suspense>

      <Suspense fallback={<SeccionCargando titulo="Recién publicado" cantidad={12} />}>
        <Recientes />
      </Suspense>

      <section className="contenedor mt-16 md:mt-24">
        <div className="rounded-2xl bg-secondary px-5 py-7 md:px-10 md:py-10">
          <h2 className="text-3xl font-extrabold">Vender toma tres pasos</h2>
          <ol className="mt-6 grid gap-x-10 gap-y-5 md:grid-cols-3">
            {PASOS.map(({ titulo, texto }, i) => (
              <li key={titulo} className="flex gap-4">
                <span
                  aria-hidden
                  className="etiqueta-precio min-w-12 shrink-0 pl-3.5 text-marca-texto [--etiqueta:2rem]"
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="text-lg leading-snug font-bold">{titulo}</h3>
                  <p className="text-muted-foreground">{texto}</p>
                </div>
              </li>
            ))}
          </ol>
          <Link href="/vender" className={buttonVariants({ className: "mt-7 max-sm:w-full" })}>
            <PlusIcon aria-hidden weight="bold" />
            Vender algo
          </Link>
        </div>
        <Aviso className="mt-6">
          <strong>Compra con calma.</strong> Reúnanse en un lugar público, revisa el producto y
          recién ahí paga. No adelantes dinero a alguien que no conoces.
        </Aviso>
      </section>
    </>
  );
}

function Seccion({
  titulo,
  bajada,
  verTodo,
  children,
}: {
  titulo: string;
  bajada?: ReactNode;
  verTodo?: string;
  children: ReactNode;
}) {
  return (
    <section className="contenedor mt-9 md:mt-12">
      <div className="mb-4 md:mb-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl leading-tight font-extrabold md:text-3xl">{titulo}</h2>
          {verTodo && (
            <Link
              href={verTodo}
              aria-label={`Ver todo: ${titulo}`}
              className="-my-2 flex min-h-11 shrink-0 items-center gap-1 font-heading font-bold text-marca-texto"
            >
              Ver todo
              <CaretRightIcon aria-hidden weight="bold" className="size-4" />
            </Link>
          )}
        </div>
        {bajada}
      </div>
      {children}
    </section>
  );
}

function SeccionCargando({ titulo, cantidad }: { titulo: string; cantidad: number }) {
  return (
    <Seccion titulo={titulo}>
      <CuadriculaCargando cantidad={cantidad} />
    </Seccion>
  );
}

async function Categorias() {
  // Sin esto, compilar la web necesitaría la base encendida.
  await connection();
  const categorias = await obtenerCategorias();

  return (
    <nav aria-label="Categorías" className="contenedor mt-6 px-0 md:mt-8 md:px-8">
      <ul className="flex overflow-x-auto px-2 [scrollbar-width:none] md:grid md:grid-cols-9 md:px-0">
        {categorias.map(({ id, nombre, icono }) => (
          <li key={id} className="w-22 shrink-0 md:w-auto">
            <Link
              href={rutaBuscar({ categoria: id })}
              className="group flex h-full flex-col items-center gap-2 rounded-lg px-0.5 py-1.5 text-center text-sm leading-tight font-semibold"
            >
              <span className="flex size-16 items-center justify-center rounded-full bg-secondary text-marca-texto transition-colors group-hover:bg-accent md:size-20">
                <IconoCategoria trazo={icono} className="md:size-10" />
              </span>
              {nombre}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

async function CercaDeTi() {
  const [perfil, galletas, distritos] = await Promise.all([
    obtenerMiPerfil(),
    cookies(),
    obtenerDistritos(),
  ]);
  const elegido = perfil?.distrito.id ?? galletas.get("distrito")?.value;
  const distrito = distritos.find(({ id }) => id === elegido);

  if (!distrito) {
    return (
      <Seccion titulo="Cerca de ti">
        <form action={elegirDistrito} className="flex max-w-xl gap-2.5">
          <div className="min-w-0 flex-1">
            <NativeSelect
              name="distrito"
              aria-label="¿En qué distrito estás?"
              defaultValue=""
              required
              className="h-13"
            >
              <option value="" disabled>
                ¿En qué distrito estás?
              </option>
              <OpcionesDistrito distritos={distritos} />
            </NativeSelect>
          </div>
          <Button type="submit" variant="outline">
            Ver
          </Button>
        </form>
      </Seccion>
    );
  }

  const cercanas = { ...SIN_FILTROS, distrito: distrito.id, cercanos: true };
  const { lista, total } = await buscarPublicaciones(cercanas);
  return (
    <Seccion
      titulo="Cerca de ti"
      verTodo={total > 4 ? rutaBuscar(cercanas) : undefined}
      bajada={
        <form action={elegirDistrito} className="flex flex-wrap items-center gap-x-2.5">
          <p className="text-muted-foreground">{distrito.nombre} y alrededores</p>
          {!perfil && (
            <button
              type="submit"
              className="min-h-11 font-semibold text-marca-texto underline underline-offset-4"
            >
              Cambiar
            </button>
          )}
        </form>
      }
    >
      {lista.length > 0 ? (
        <Cuadricula lista={lista.slice(0, 4)} primeras={2} />
      ) : (
        <p className="rounded-2xl bg-secondary p-5">
          Por aquí todavía no hay nada. Publica algo y serás la primera persona de{" "}
          {distrito.nombre}.
        </p>
      )}
    </Seccion>
  );
}

async function Recientes() {
  await connection();
  const { lista, total } = await buscarPublicaciones(SIN_FILTROS);
  if (total === 0) return null;

  return (
    <Seccion titulo="Recién publicado" verTodo={total > 12 ? "/buscar" : undefined}>
      <Cuadricula lista={lista.slice(0, 12)} />
    </Seccion>
  );
}
