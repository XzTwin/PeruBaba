import { TagIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";

import { EstadoVacio } from "@/components/estado-vacio";
import { buttonVariants } from "@/components/ui/button";

export default function PublicacionNoEncontrada() {
  return (
    <div className="contenedor py-14 md:py-24">
      <EstadoVacio
        Icono={TagIcon}
        titulo="Esta publicación ya no está"
        accion={
          <Link href="/buscar" className={buttonVariants()}>
            Ver qué se vende
          </Link>
        }
      >
        <p>Puede que se haya vendido, o que quien la publicó la haya quitado.</p>
      </EstadoVacio>
    </div>
  );
}
