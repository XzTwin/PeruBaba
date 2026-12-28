"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Aviso } from "@/components/aviso";
import { Interruptor } from "@/components/interruptor";
import { cambiarAvisosPorCorreo } from "@/lib/acciones/avisos";
import { esIphone, useAvisos } from "@/lib/avisos/este-equipo";

const NO_SE_PUDO = "No se pudo. Revisa tu internet y vuelve a intentar.";

export function AvisosEnEsteEquipo({ clave, titulo }: { clave: string; titulo: string }) {
  const { estado, ocupado, cambiar } = useAvisos(clave);
  const puede = estado === "apagado" || estado === "encendido";

  return (
    <div>
      <Interruptor
        titulo={titulo}
        detalle="Al momento, aunque tengas la app cerrada."
        encendido={estado && estado === "encendido"}
        disabled={!puede || ocupado}
        alCambiar={(encender) => cambiar(encender).catch(() => toast.error(NO_SE_PUDO))}
      />
      {estado && !puede && (
        <Aviso className="mb-4">
          {estado === "bloqueado" && (esIphone() ? BLOQUEADO_EN_IPHONE : BLOQUEADO)}
          {estado === "instalar" && INSTALAR}
          {estado === "imposible" && IMPOSIBLE}
        </Aviso>
      )}
    </div>
  );
}

const BLOQUEADO = (
  <p>
    Bloqueaste los avisos de esta web. Para permitirlos, toca el ícono que está a la izquierda de la
    dirección, entra a «Permisos» y activa «Notificaciones».
  </p>
);
const BLOQUEADO_EN_IPHONE = (
  <p>
    Bloqueaste los avisos. Para permitirlos, abre los Ajustes de tu iPhone, entra a
    «Notificaciones», busca esta app y actívalas.
  </p>
);
const INSTALAR = (
  <>
    <p>En iPhone hay que hacer algo antes:</p>
    <ol className="mt-1 list-decimal space-y-0.5 pl-5">
      <li>Abre esta web en Safari y toca Compartir.</li>
      <li>Elige «Agregar a inicio».</li>
      <li>Ábrela desde el ícono nuevo y activa los avisos aquí.</li>
    </ol>
  </>
);
const IMPOSIBLE = (
  <p>Este navegador no permite avisos. Abre esta web en Chrome y actívalos desde ahí.</p>
);

export function AvisosPorCorreo({
  encendido: inicial,
  correo,
}: {
  encendido: boolean;
  correo: string | null | undefined;
}) {
  const [encendido, setEncendido] = useState(inicial);
  const [guardando, empezar] = useTransition();

  return (
    <Interruptor
      titulo="Por correo"
      detalle={
        <>
          Solo si pasan 10 minutos y no lo leíste.
          {correo && <span className="block wrap-anywhere">Llega a {correo}</span>}
        </>
      }
      encendido={encendido}
      disabled={guardando}
      alCambiar={(encender) => {
        // Se ve el cambio al instante, sin esperar a internet.
        setEncendido(encender);
        empezar(async () => {
          const { ok } = await cambiarAvisosPorCorreo(encender).catch(() => ({ ok: false }));
          if (ok) return;
          setEncendido(!encender);
          toast.error(NO_SE_PUDO);
        });
      }}
    />
  );
}
