"use client";

import { FlagIcon, ProhibitIcon } from "@phosphor-icons/react/dist/ssr";
import { useRouter } from "next/navigation";

import { MenuOpciones } from "@/components/menu-opciones";
import { Button } from "@/components/ui/button";
import { rutaEntrar } from "@/lib/rutas";
import type { TipoReporte } from "@/lib/reportes";
import { useCapa } from "@/lib/use-capa";

import { ConfirmarBloqueo, useBloqueo, type Persona } from "./bloquear";
import { Reportar } from "./reportar";

/** Para volver justo a lo que quería hacer después de entrar. */
function usePedirCuenta(conCuenta: boolean, ruta: string) {
  const router = useRouter();
  return (parametro: string, hacer: () => void) => {
    if (conCuenta) return hacer();
    router.push(rutaEntrar({ volver: `${ruta}?${parametro}`, motivo: "reportar" }));
  };
}

/** En el perfil de otra persona. */
export function OpcionesPersona({
  persona,
  conCuenta,
  ruta,
}: {
  persona: Persona;
  conCuenta: boolean;
  ruta: string;
}) {
  const capa = useCapa("hacer");
  const nombre = persona.nombre.split(" ")[0];
  const conSuCuenta = usePedirCuenta(conCuenta, ruta);
  const { cambiar } = useBloqueo(persona, capa.cerrar);

  return (
    <>
      <MenuOpciones
        abierto={capa.valor === "opciones"}
        abrir={() => capa.abrir("opciones")}
        cerrar={capa.cerrar}
        opciones={[
          {
            texto: `Reportar a ${nombre}`,
            Icono: FlagIcon,
            alTocar: () => conSuCuenta("hacer=reportar", () => capa.cambiar("reportar")),
          },
          persona.bloqueada
            ? {
                texto: `Desbloquear a ${nombre}`,
                Icono: ProhibitIcon,
                alTocar: () => cambiar(false),
              }
            : {
                texto: `Bloquear a ${nombre}`,
                Icono: ProhibitIcon,
                alTocar: () => conSuCuenta("hacer=bloquear", () => capa.cambiar("bloquear")),
              },
        ]}
      />
      <Reportar
        tipo="persona"
        objeto={persona.id}
        persona={persona}
        abierto={conCuenta && capa.valor === "reportar"}
        cerrar={capa.cerrar}
      />
      <ConfirmarBloqueo
        persona={persona}
        abierto={conCuenta && capa.valor === "bloquear"}
        cerrar={capa.cerrar}
      />
    </>
  );
}

/** Un enlace discreto al pie de lo que se puede reportar. */
export function BotonReportar({
  tipo,
  objeto,
  persona,
  conCuenta = true,
  ruta = "",
  children,
}: {
  tipo: TipoReporte;
  objeto: string;
  persona: Persona;
  conCuenta?: boolean;
  /** A dónde volver si tiene que entrar. */
  ruta?: string;
  children: string;
}) {
  const capa = useCapa("reportar");
  const conSuCuenta = usePedirCuenta(conCuenta, ruta);
  return (
    <>
      <Button
        variant="link"
        size="texto"
        className="text-sm font-semibold text-muted-foreground"
        onClick={() => conSuCuenta(`reportar=${objeto}`, () => capa.abrir(objeto))}
      >
        <FlagIcon aria-hidden />
        {children}
      </Button>
      <Reportar
        tipo={tipo}
        objeto={objeto}
        persona={persona}
        abierto={conCuenta && capa.valor === objeto}
        cerrar={capa.cerrar}
      />
    </>
  );
}
