import { ChatCircleDotsIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";

import { EstadoVacio } from "@/components/estado-vacio";
import { buttonVariants } from "@/components/ui/button";

export default function ConversacionNoEncontrada() {
  return (
    <div className="flex flex-1 items-center px-4">
      <EstadoVacio
        Icono={ChatCircleDotsIcon}
        titulo="No encontramos esta conversación"
        accion={
          <Link href="/mensajes" className={buttonVariants()}>
            Ver mis mensajes
          </Link>
        }
      >
        <p>Puede que sea de otra cuenta. Revisa con cuál entraste.</p>
      </EstadoVacio>
    </div>
  );
}
