"use client";

import { useRouter } from "next/navigation";
import {
  startTransition,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import { crearPerfil, editarPerfil, type ResultadoPerfil } from "@/lib/acciones/perfil";
import { avisarAlLlegar } from "@/lib/aviso-al-llegar";
import type { Distrito } from "@/lib/datos/distritos";
import { prepararFotoPerfil } from "@/lib/imagen";
import { crearClienteNavegador } from "@/lib/supabase/navegador";
import { useListo } from "@/lib/use-listo";
import { erroresPorCampo, esquemaPerfil, type ErroresPerfil } from "@/lib/validaciones";

import { Aviso } from "./aviso";
import { Campo, describir } from "./campo";
import { FotoPerfil } from "./foto-perfil";
import { OpcionesDistrito } from "./opciones-distrito";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { NativeSelect } from "./ui/native-select";
import { Spinner } from "./ui/spinner";

const SIN_CONEXION = "No pudimos guardar. Revisa tu internet y vuelve a intentar.";

/** undefined: no se tocó. null: la quitó. Con datos: eligió una nueva. */
type CambioDeFoto = undefined | null | { archivo: Blob; url: string };

/** El mismo formulario para completar el perfil la primera vez y para editarlo. */
export function FormularioPerfil({
  modo,
  usuarioId,
  distritos,
  inicial,
  nombreFijo,
  volver,
  children,
}: {
  modo: "crear" | "editar";
  usuarioId: string;
  distritos: Distrito[];
  inicial: { nombre: string; distritoId: string; fotoUrl: string | null };
  /** Por qué no puede cambiar su nombre: ya se comparó, o se está comparando, con su DNI. */
  nombreFijo?: string;
  volver: string;
  /** Texto debajo del botón. */
  children?: ReactNode;
}) {
  const router = useRouter();
  const id = useId();
  const listo = useListo();
  const formulario = useRef<HTMLFormElement>(null);
  // Solo para las iniciales que se ven en lugar de la foto.
  const [nombre, setNombre] = useState(inicial.nombre);
  const [foto, setFoto] = useState<CambioDeFoto>();
  const [errores, setErrores] = useState<ErroresPerfil>({});
  const [fallo, setFallo] = useState<string>();
  const [guardando, setGuardando] = useState(false);

  function mostrarErrores(nuevos: ErroresPerfil) {
    setErrores(nuevos);
    const primero = nuevos.nombre ? "nombre" : "distritoId";
    formulario.current?.querySelector<HTMLElement>(`[name="${primero}"]`)?.focus();
  }

  async function subirFoto() {
    if (!foto) return foto;
    const extension = foto.archivo.type === "image/webp" ? "webp" : "jpg";
    const { data, error } = await crearClienteNavegador()
      .storage.from("avatares")
      .upload(`${usuarioId}/${crypto.randomUUID()}.${extension}`, foto.archivo, {
        contentType: foto.archivo.type,
        cacheControl: "31536000",
      });
    if (error) throw error;
    return data.path;
  }

  async function guardar(datos: { nombre: string; distritoId: string }): Promise<ResultadoPerfil> {
    if (modo === "editar") return editarPerfil({ ...datos, fotoPath: await subirFoto() });

    // Una foto que no sube no debe impedir crear la cuenta.
    const fotoPath = await subirFoto().catch(() => undefined);
    const resultado = await crearPerfil({ ...datos, fotoPath: fotoPath ?? undefined });
    if (resultado.ok) {
      const saludo = `Listo, ${datos.nombre.split(" ")[0]}. Ya tienes tu cuenta.`;
      avisarAlLlegar(
        foto && !fotoPath ? `${saludo} Tu foto no subió: ponla desde tu perfil.` : saludo,
      );
    }
    return resultado;
  }

  async function alEnviar(evento: FormEvent) {
    evento.preventDefault();
    if (guardando) return;
    setFallo(undefined);

    const datos = new FormData(formulario.current!);
    const validos = esquemaPerfil.safeParse({
      nombre: datos.get("nombre"),
      distritoId: datos.get("distritoId") ?? "",
    });
    if (!validos.success) return mostrarErrores(erroresPorCampo(validos.error));

    setErrores({});
    setGuardando(true);
    try {
      const resultado = await guardar(validos.data);
      if (resultado.ok) {
        if (modo === "crear") return window.location.replace(volver);
        toast.success("Cambios guardados");
        return startTransition(() => {
          setGuardando(false);
          router.push(volver);
        });
      }
      if (resultado.errores) mostrarErrores(resultado.errores);
      setFallo(resultado.mensaje);
    } catch {
      setFallo(SIN_CONEXION);
    }
    setGuardando(false);
  }

  return (
    <form ref={formulario} onSubmit={alEnviar} noValidate className="space-y-7">
      <SelectorDeFoto
        nombre={nombre}
        url={foto === undefined ? inicial.fotoUrl : (foto?.url ?? null)}
        disabled={!listo || guardando}
        onCambio={setFoto}
      />

      <Campo
        id={`${id}-nombre`}
        etiqueta="Tu nombre"
        ayuda={nombreFijo ?? "Como quieres que te llamen. Puede ser nombre y apellido."}
        error={errores.nombre}
      >
        <Input
          id={`${id}-nombre`}
          name="nombre"
          autoComplete="name"
          autoCapitalize="words"
          maxLength={60}
          defaultValue={inicial.nombre}
          readOnly={nombreFijo !== undefined}
          className={nombreFijo && "border-transparent bg-secondary"}
          onChange={(evento) => {
            setNombre(evento.target.value);
            setErrores((previos) => ({ ...previos, nombre: undefined }));
          }}
          {...describir(`${id}-nombre`, { ayuda: true, error: errores.nombre })}
        />
      </Campo>

      <Campo
        id={`${id}-distrito`}
        etiqueta="Tu distrito"
        ayuda="Para mostrarte lo que está cerca. No pedimos tu dirección."
        error={errores.distritoId}
      >
        <NativeSelect
          id={`${id}-distrito`}
          name="distritoId"
          defaultValue={inicial.distritoId}
          onChange={() => setErrores((previos) => ({ ...previos, distritoId: undefined }))}
          {...describir(`${id}-distrito`, { ayuda: true, error: errores.distritoId })}
        >
          <option value="" disabled>
            Elige tu distrito
          </option>
          <OpcionesDistrito distritos={distritos} />
        </NativeSelect>
      </Campo>

      <div>
        {fallo && (
          <Aviso tipo="error" className="mb-5">
            {fallo}
          </Aviso>
        )}
        <Button type="submit" className="w-full" disabled={!listo || guardando}>
          {guardando && <Spinner />}
          {guardando ? "Guardando…" : modo === "crear" ? "Crear mi cuenta" : "Guardar cambios"}
        </Button>
        {children}
      </div>
    </form>
  );
}

function SelectorDeFoto({
  nombre,
  url,
  disabled,
  onCambio,
}: {
  nombre: string;
  url: string | null;
  disabled: boolean;
  onCambio: (foto: CambioDeFoto) => void;
}) {
  const id = useId();
  const entrada = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string>();
  const [leyendo, setLeyendo] = useState(false);

  // Libera la memoria de la vista previa anterior.
  useEffect(() => () => void (url?.startsWith("blob:") && URL.revokeObjectURL(url)), [url]);

  async function alElegir(archivo: File | undefined) {
    if (!archivo) return;
    setError(undefined);
    setLeyendo(true);
    try {
      const lista = await prepararFotoPerfil(archivo);
      onCambio({ archivo: lista, url: URL.createObjectURL(lista) });
    } catch {
      setError("No pudimos abrir esa foto. Prueba con otra, o con una captura de pantalla de ella.");
    }
    setLeyendo(false);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
        <FotoPerfil nombre={nombre} url={url} className="size-24 text-4xl" />
        {/* Con la letra grande y poco ancho, pasa debajo de la foto. */}
        <div className="flex flex-1 basis-40 flex-wrap items-center gap-x-5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || leyendo}
            onClick={() => entrada.current?.click()}
            {...describir(id, { error })}
          >
            {leyendo ? "Abriendo…" : url ? "Cambiar foto" : "Poner una foto"}
          </Button>
          {url ? (
            <Button
              type="button"
              variant="link"
              size="texto"
              disabled={disabled}
              onClick={() => {
                setError(undefined);
                onCambio(null);
              }}
            >
              Quitar
            </Button>
          ) : (
            <p className="mt-1.5 w-full text-sm text-muted-foreground">
              Opcional, pero da confianza.
            </p>
          )}
        </div>
      </div>
      <input
        ref={entrada}
        type="file"
        accept="image/*"
        hidden
        aria-label="Elegir foto de perfil"
        onChange={(evento) => {
          void alElegir(evento.target.files?.[0]);
          // Permite volver a elegir la misma foto.
          evento.target.value = "";
        }}
      />
      {error && (
        <Aviso tipo="error" className="mt-4">
          <p id={`${id}-error`}>{error}</p>
        </Aviso>
      )}
    </div>
  );
}
