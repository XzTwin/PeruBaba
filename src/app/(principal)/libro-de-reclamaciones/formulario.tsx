"use client";

import Link from "next/link";
import { useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";

import { Aviso } from "@/components/aviso";
import { Campo, describir, ErrorDeCampo } from "@/components/campo";
import { Casilla } from "@/components/casilla";
import { FilaOpcion } from "@/components/fila-opcion";
import { SugerirCorreo } from "@/components/sugerir-correo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { presentarReclamo, type Presentada } from "@/lib/acciones/reclamos";
import { sugerirCorreo } from "@/lib/correo";
import { MARCA } from "@/lib/marca";
import { DOCUMENTOS, NOTA_DE_INDECOPI, NOTA_DE_PLAZO, TIPOS_DE_RECLAMO } from "@/lib/reclamos";
import { SIN_INTERNET } from "@/lib/sin-internet";
import { useListo } from "@/lib/use-listo";
import {
  erroresPorCampo,
  esquemaReclamo,
  LARGO_PEDIDO,
  LARGO_RECLAMO,
  type DatosReclamo,
} from "@/lib/validaciones";

/** Los campos llevan el nombre que tienen en la base. */
function leer(formulario: HTMLFormElement): DatosReclamo {
  const datos = new FormData(formulario);
  const texto = (campo: string) => String(datos.get(campo) ?? "");
  return {
    nombre: texto("nombre"),
    documento_tipo: texto("documento_tipo") as DatosReclamo["documento_tipo"],
    documento: texto("documento"),
    correo: texto("correo"),
    telefono: texto("telefono"),
    domicilio: texto("domicilio"),
    por_carta: datos.has("por_carta"),
    apoderado: datos.has("menor") ? texto("apoderado") : null,
    bien: texto("bien") as DatosReclamo["bien"],
    descripcion: texto("descripcion"),
    monto_centimos: texto("monto_centimos"),
    tipo: texto("tipo") as DatosReclamo["tipo"],
    detalle: texto("detalle"),
    pedido: texto("pedido"),
  };
}

export function Formulario({ alPresentar }: { alPresentar: (presentada: Presentada) => void }) {
  const listo = useListo();
  const correo = useRef<HTMLInputElement>(null);
  const intento = useRef({ id: "", contenido: "" });
  const [sugerencia, setSugerencia] = useState<string | null>(null);
  const [esMenor, setEsMenor] = useState(false);
  const [esProducto, setEsProducto] = useState(false);
  const [errores, setErrores] = useState<Record<string, string | undefined>>({});
  const [fallo, setFallo] = useState<string>();
  const [ocupado, empezar] = useTransition();

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const datos = leer(formulario);
    const { data, error } = esquemaReclamo.safeParse(datos);
    setFallo(undefined);
    if (!data) {
      const nuevos = erroresPorCampo(error);
      setErrores(nuevos);
      // El primero que falta, en el orden en que se ven.
      const campos = Array.from(formulario.elements) as HTMLInputElement[];
      return campos.find(({ name }) => nuevos[name])?.focus();
    }
    setErrores({});

    // Si internet se corta, volver a tocar «Enviar» no presenta dos veces lo mismo.
    const contenido = JSON.stringify(data);
    if (intento.current.contenido !== contenido) {
      intento.current = { id: crypto.randomUUID(), contenido };
    }
    const { id } = intento.current;
    empezar(async () => {
      const resultado = await presentarReclamo(id, datos).catch(() => SIN_INTERNET);
      if (resultado.ok) alPresentar(resultado);
      else setFallo(resultado.mensaje);
    });
  }

  /** Lo que lleva cada campo de texto. */
  const de = (campo: string, ayuda = false) => ({
    id: campo,
    name: campo,
    ...describir(campo, { ayuda, error: errores[campo] }),
  });

  return (
    <form
      noValidate
      onSubmit={enviar}
      onChange={({ target }) => {
        const { name } = target as unknown as HTMLInputElement;
        if (errores[name]) setErrores((previos) => ({ ...previos, [name]: undefined }));
      }}
      className="mt-8 space-y-9"
    >
      <Parte titulo="1. Tus datos">
        <Campo id="nombre" etiqueta="Nombre y apellidos" error={errores.nombre}>
          <Input {...de("nombre")} autoComplete="name" autoCapitalize="words" maxLength={100} />
        </Campo>
        <div className="grid gap-6 sm:grid-cols-2 sm:gap-4">
          <Campo id="documento_tipo" etiqueta="Tu documento">
            <NativeSelect
              {...de("documento_tipo")}
              defaultValue="dni"
              onChange={() => setErrores((previos) => ({ ...previos, documento: undefined }))}
            >
              {Object.entries(DOCUMENTOS).map(([tipo, nombre]) => (
                <option key={tipo} value={tipo}>
                  {nombre}
                </option>
              ))}
            </NativeSelect>
          </Campo>
          <Campo id="documento" etiqueta="Número" error={errores.documento}>
            <Input
              {...de("documento")}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={20}
            />
          </Campo>
        </div>
        <div>
          <Campo
            id="correo"
            etiqueta="Tu correo"
            ayuda="Ahí te llegan la copia y la respuesta."
            error={errores.correo}
          >
            <Input
              {...de("correo", true)}
              ref={correo}
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="nombre@gmail.com"
              maxLength={254}
              onBlur={({ target }) => setSugerencia(sugerirCorreo(target.value))}
            />
          </Campo>
          <SugerirCorreo
            correo={sugerencia}
            alAceptar={(corregido) => {
              correo.current!.value = corregido;
              setSugerencia(null);
            }}
          >
            Sí, corregir
          </SugerirCorreo>
        </div>
        <Campo id="telefono" etiqueta="Teléfono (opcional)" error={errores.telefono}>
          <Input {...de("telefono")} type="tel" autoComplete="tel" maxLength={20} />
        </Campo>
        <div>
          <Campo
            id="domicilio"
            etiqueta="Dirección (opcional)"
            ayuda="Solo hace falta si quieres la respuesta por carta."
            error={errores.domicilio}
          >
            <Input {...de("domicilio", true)} autoComplete="street-address" maxLength={200} />
          </Campo>
          <div className="mt-2">
            <Casilla
              name="por_carta"
              onChange={() => setErrores((previos) => ({ ...previos, domicilio: undefined }))}
            >
              Quiero la respuesta también por carta
            </Casilla>
            <Casilla name="menor" onChange={({ target }) => setEsMenor(target.checked)}>
              Tengo menos de 18 años
            </Casilla>
          </div>
        </div>
        {esMenor && (
          <Campo
            id="apoderado"
            etiqueta="Nombre de tu padre, madre o apoderado"
            error={errores.apoderado}
          >
            <Input {...de("apoderado")} autoComplete="off" autoCapitalize="words" maxLength={100} />
          </Campo>
        )}
      </Parte>

      <Parte titulo="2. Sobre qué es">
        <Opciones
          campo="bien"
          etiqueta="Sobre qué es"
          error={errores.bien}
          alElegir={(valor) => setEsProducto(valor === "producto")}
        >
          <FilaOpcion
            nombre="bien"
            valor="servicio"
            titulo={`La app ${MARCA.nombre}`}
            detalle="Una falla, tu cuenta o algo que decidimos."
          />
          <FilaOpcion nombre="bien" valor="producto" titulo="Algo que compré o vendí aquí" />
        </Opciones>
        {esProducto && (
          <Campo
            id="descripcion"
            etiqueta="¿Qué producto es? (opcional)"
            ayuda="Su nombre, o el enlace de la publicación."
            error={errores.descripcion}
          >
            <Input {...de("descripcion", true)} autoComplete="off" maxLength={300} />
          </Campo>
        )}
        <Campo
          id="monto_centimos"
          etiqueta="Monto que reclamas, en soles (opcional)"
          error={errores.monto_centimos}
        >
          <div className="relative w-44">
            <span
              aria-hidden
              className="absolute top-1/2 left-4 -translate-y-1/2 text-muted-foreground"
            >
              S/
            </span>
            <Input
              {...de("monto_centimos")}
              inputMode="decimal"
              autoComplete="off"
              maxLength={14}
              className="pl-11"
            />
          </div>
        </Campo>
      </Parte>

      <Parte titulo="3. Qué pasó">
        <Opciones campo="tipo" etiqueta="Reclamo o queja" error={errores.tipo}>
          {Object.entries(TIPOS_DE_RECLAMO).map(([tipo, { nombre, enSimple }]) => (
            <FilaOpcion key={tipo} nombre="tipo" valor={tipo} titulo={nombre} detalle={enSimple} />
          ))}
        </Opciones>
        <Campo id="detalle" etiqueta="Cuéntanos qué pasó" error={errores.detalle}>
          <Textarea {...de("detalle")} rows={5} maxLength={LARGO_RECLAMO} className="min-h-36" />
        </Campo>
        <Campo id="pedido" etiqueta="¿Qué pides? (opcional)" error={errores.pedido}>
          <Textarea {...de("pedido")} rows={2} maxLength={LARGO_PEDIDO} className="min-h-20" />
        </Campo>
      </Parte>

      <div>
        {fallo && (
          <Aviso tipo="error" className="mb-5">
            {fallo}
          </Aviso>
        )}
        <Button type="submit" className="w-full" disabled={!listo || ocupado}>
          {ocupado && <Spinner />}
          {ocupado ? "Enviando…" : "Enviar"}
        </Button>
        <div className="mt-6 space-y-3 text-sm text-muted-foreground">
          <p>{NOTA_DE_PLAZO}</p>
          <p>{NOTA_DE_INDECOPI}</p>
          {Object.values(TIPOS_DE_RECLAMO).map(({ nombre, significa }) => (
            <p key={nombre}>
              <strong>{nombre}:</strong> {significa}
            </p>
          ))}
          <p>
            Usamos estos datos solo para atenderte, y los guardamos dos años como mínimo porque así lo
            manda la ley. Más en la{" "}
            <Link href="/privacidad" className="font-semibold underline underline-offset-4">
              Política de privacidad
            </Link>
            .
          </p>
        </div>
      </div>
    </form>
  );
}

const Parte = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <section className="border-t pt-7">
    <h2 className="text-2xl font-bold">{titulo}</h2>
    <div className="mt-5 space-y-6">{children}</div>
  </section>
);

const Opciones = ({
  campo,
  etiqueta,
  error,
  alElegir,
  children,
}: {
  campo: string;
  etiqueta: string;
  error?: string;
  alElegir?: (valor: string) => void;
  children: ReactNode;
}) => (
  <div>
    <div
      role="radiogroup"
      aria-label={etiqueta}
      className="space-y-2.5"
      onChange={({ target }) => alElegir?.((target as unknown as HTMLInputElement).value)}
      {...describir(campo, { error })}
    >
      {children}
    </div>
    <ErrorDeCampo id={campo} mensaje={error} />
  </div>
);
