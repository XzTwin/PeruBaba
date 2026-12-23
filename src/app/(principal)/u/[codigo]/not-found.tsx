import { UserCircleIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";

import { EstadoVacio } from "@/components/estado-vacio";
import { buttonVariants } from "@/components/ui/button";

export default function PerfilNoEncontrado() {
  return (
    <div className="contenedor py-14 md:py-24">
      <EstadoVacio
        Icono={UserCircleIcon}
        titulo="No encontramos este perfil"
        accion={
          <Link href="/" className={buttonVariants()}>
            Ir al inicio
          </Link>
        }
      >
        <p>El enlace puede estar incompleto, o la persona cerró su cuenta.</p>
      </EstadoVacio>
    </div>
  );
}
