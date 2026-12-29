"use client";

import { StorefrontIcon } from "@phosphor-icons/react/dist/ssr";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";

import { Aviso } from "@/components/aviso";
import { FilaOpcion } from "@/components/fila-opcion";
import { FotoPerfil } from "@/components/foto-perfil";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { marcarVendida } from "@/lib/acciones/ventas";
import { pedirConversaciones } from "@/lib/chat/conversaciones";
import { formatearCuando } from "@/lib/formato";
import { SIN_INTERNET } from "@/lib/sin-internet";
import { pedirClienteNavegador } from "@/lib/supabase/al-usarlo";

type Interesado = {
  id: string;
  nombre: string;
  foto: string | null;
  ultimo: string;
  dijoQueNo: boolean;
};

/** Quienes le escribieron por esta publicación, desde el último mensaje. */
async function pedirInteresados(codigo: string): Promise<Interesado[]> {
  const conversaciones = await pedirConversaciones(await pedirClienteNavegador());
  return conversaciones
    .filter(
      ({ soyVendedor, producto, persona }) =>
        soyVendedor && producto?.codigo === codigo && !persona.bloqueada,
    )
    .map(({ persona: { id, nombre, foto }, ultimo, venta }) => ({
      id, nombre, foto, ultimo: ultimo.enviado, dijoQueNo: venta?.situacion === "rechazada",
    }));
}

type Props = {
  codigo: string;
  /** Con quién hablaba al abrir esto. */
  sugerida?: string;
  cerrar: () => void;
  alMarcar?: () => void;
};

/** Marca como vendida: a alguien que le escribió por aquí o por otro lado. */
export function ElegirComprador({ abierto, ...props }: Props & { abierto: boolean }) {
  return (
    <Dialog open={abierto} onOpenChange={(abre) => !abre && props.cerrar()}>
      <DialogContent>
        <DialogTitle>¿A quién se lo vendiste?</DialogTitle>
        <Formulario {...props} />
      </DialogContent>
    </Dialog>
  );
}

function Formulario({ codigo, sugerida, cerrar, alMarcar }: Props) {
  const [interesados, setInteresados] = useState<Interesado[] | null>(null);
  const [intento, setIntento] = useState(0);
  const [sinLista, setSinLista] = useState(false);
  const [error, setError] = useState<string>();
  const [ocupado, empezar] = useTransition();

  useEffect(() => {
    let sigue = true;
    pedirInteresados(codigo).then(
      (lista) => sigue && setInteresados(lista),
      () => sigue && setSinLista(true),
    );
    return () => void (sigue = false);
  }, [codigo, intento]);

  function marcar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const elegida = new FormData(evento.currentTarget).get("comprador");
    if (elegida === null) return setError("Elige una opción.");
    const persona = interesados?.find(({ id }) => id === elegida);
    setError(undefined);
    empezar(async () => {
      const resultado = await marcarVendida({ codigo, comprador: persona?.id ?? null }).catch(
        () => SIN_INTERNET,
      );
      if (!resultado.ok) return setError(resultado.mensaje);
      toast.success(
        persona
          ? `Listo. Le pedimos a ${persona.nombre.split(" ")[0]} que lo confirme.`
          : "¡Felicitaciones por tu venta!",
      );
      cerrar();
      alMarcar?.();
    });
  }

  return (
    <form onSubmit={marcar} className="flex min-h-0 flex-col">
      <p className="mt-1 text-muted-foreground">
        Le pediremos que lo confirme. Así pueden dejarse una reseña.
      </p>
      <div role="radiogroup" aria-label="¿A quién se lo vendiste?" className="-mx-1 mt-4 min-h-0 space-y-2.5 overflow-y-auto p-1">
        {sinLista ? (
          <Aviso tipo="error">
            <p>No pudimos buscar a quienes te escribieron.</p>
            <Button
              variant="link"
              size="texto"
              onClick={() => {
                setSinLista(false);
                setIntento(intento + 1);
              }}
            >
              Buscar otra vez
            </Button>
          </Aviso>
        ) : interesados === null ? (
          <div role="status" aria-label="Buscando a quienes te escribieron">
            <Skeleton className="h-16 rounded-xl" />
          </div>
        ) : (
          interesados.map(({ id, nombre, foto, ultimo, dijoQueNo }) => (
            <FilaOpcion
              key={id}
              nombre="comprador"
              valor={id}
              titulo={nombre}
              detalle={dijoQueNo ? "Dijo que no lo compró" : `Último mensaje: ${formatearCuando(ultimo)}`}
              marcada={id === sugerida}
              apagada={dijoQueNo}
              dibujo={<FotoPerfil nombre={nombre} url={foto} className="size-11 text-base" />}
            />
          ))
        )}
        <FilaOpcion
          nombre="comprador"
          valor=""
          titulo="Lo vendí por otro lado"
          detalle="A alguien que no te escribió por aquí"
          dibujo={
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary">
              <StorefrontIcon aria-hidden className="size-6" />
            </span>
          }
        />
      </div>
      {error && (
        <Aviso tipo="error" className="mt-3">
          {error}
        </Aviso>
      )}
      <Button type="submit" className="mt-4 w-full" disabled={ocupado}>
        {ocupado && <Spinner />}
        Marcar como vendida
      </Button>
    </form>
  );
}
