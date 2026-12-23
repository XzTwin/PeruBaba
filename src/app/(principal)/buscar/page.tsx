import { BinocularsIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";

import { EstadoVacio } from "@/components/estado-vacio";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Buscar" };

export default function Buscar() {
  return (
    <div className="contenedor py-14 md:py-24">
      <EstadoVacio
        Icono={BinocularsIcon}
        titulo="Todavía no hay nada que buscar"
        accion={
          <Link href="/vender" className={buttonVariants()}>
            Quiero vender algo
          </Link>
        }
      >
        <p>
          Aquí vas a encontrar lo que la gente vende en Lima y Callao, por distrito, precio y
          estado.
        </p>
      </EstadoVacio>
    </div>
  );
}
