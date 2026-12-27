import { BUCKET_FOTOS, MAX_FOTOS, rutasDeFoto } from "./fotos";
import { prepararFotoProducto } from "./imagen";
import { crearClienteNavegador } from "./supabase/navegador";

type Archivos = { grande: Blob; mini: Blob };

export type FotoElegida = {
  id: string;
  /** "fallo": no subió, casi siempre por falta de internet. Se puede reintentar. */
  estado: "preparando" | "subiendo" | "lista" | "fallo";
  /** Lo que sigue falta mientras se prepara. */
  nombre?: string;
  vista?: string;
  /** Solo las de este celular. Las que ya estaban publicadas no los necesitan. */
  archivos?: Archivos;
};

/** Lo que se guarda en el borrador para seguir otro día. */
export type FotoGuardada = { nombre: string; subida: boolean; archivos: Archivos };

const ESPERA_MAXIMA = 90_000;

/**
 * Las fotos de una publicación mientras se arma. Se preparan de a una, para no
 * llenar la memoria del celular, y suben solas mientras la persona escribe lo demás.
 */
export class Album {
  #carpeta: string;
  #fotos: readonly FotoElegida[];
  #oyentes = new Set<() => void>();
  #subidas = new Map<string, Promise<unknown>>();
  #turno: Promise<unknown> = Promise.resolve();

  constructor(usuarioId: string, iniciales: FotoElegida[] = []) {
    this.#carpeta = usuarioId;
    this.#fotos = iniciales;
  }

  leer = () => this.#fotos;

  suscribir = (oyente: () => void) => {
    this.#oyentes.add(oyente);
    return () => void this.#oyentes.delete(oyente);
  };

  #poner(fotos: readonly FotoElegida[]) {
    this.#fotos = fotos;
    for (const avisar of this.#oyentes) avisar();
  }

  #cambiar(id: string, datos: Partial<FotoElegida>) {
    this.#poner(this.#fotos.map((foto) => (foto.id === id ? { ...foto, ...datos } : foto)));
  }

  #sigue = (id: string) => this.#fotos.some((foto) => foto.id === id);

  /** Devuelve cuántas quedaron fuera y cuántas no se pudieron abrir. */
  async agregar(archivos: File[]) {
    const entran = archivos.slice(0, MAX_FOTOS - this.#fotos.length);
    const nuevas = entran.map((archivo) => ({ id: crypto.randomUUID(), archivo }));
    this.#poner([
      ...this.#fotos,
      ...nuevas.map(({ id }) => ({ id, estado: "preparando" as const })),
    ]);

    let ilegibles = 0;
    for (const { id, archivo } of nuevas) {
      this.#turno = this.#turno
        .then(() => this.#preparar(id, archivo))
        .catch(() => {
          ilegibles++;
          this.#poner(this.#fotos.filter((foto) => foto.id !== id));
        });
      await this.#turno;
    }
    return { sobraron: archivos.length - entran.length, ilegibles };
  }

  async #preparar(id: string, archivo: File) {
    if (!this.#sigue(id)) return;
    const { ancho, alto, ...archivos } = await prepararFotoProducto(archivo);
    if (!this.#sigue(id)) return;
    this.#incluir(id, `${crypto.randomUUID()}_${ancho}x${alto}`, archivos);
  }

  #incluir(id: string, nombre: string, archivos: Archivos) {
    this.#cambiar(id, { nombre, archivos, vista: URL.createObjectURL(archivos.mini) });
    this.#subir(id, nombre, archivos);
  }

  #subir(id: string, nombre: string, archivos: Archivos) {
    this.#cambiar(id, { estado: "subiendo" });
    const subida = subirArchivos(this.#carpeta, nombre, archivos).then(
      () => this.#cambiar(id, { estado: "lista" }),
      () => this.#cambiar(id, { estado: "fallo" }),
    );
    this.#subidas.set(id, subida);
  }

  /** Trae las del borrador. Las que no llegaron a subir lo intentan de nuevo. */
  restaurar(guardadas: FotoGuardada[]) {
    const fotos = guardadas.map(({ nombre, archivos, subida }) => ({
      id: crypto.randomUUID(),
      nombre,
      archivos,
      vista: URL.createObjectURL(archivos.mini),
      estado: subida ? ("lista" as const) : ("fallo" as const),
    }));
    this.#poner(fotos);
    this.reintentar();
  }

  paraGuardar(): FotoGuardada[] {
    return this.#fotos.flatMap(({ nombre, archivos, estado }) =>
      nombre && archivos ? [{ nombre, archivos, subida: estado === "lista" }] : [],
    );
  }

  reintentar = () => {
    for (const { id, nombre, archivos, estado } of this.#fotos) {
      if (estado === "fallo" && nombre && archivos) this.#subir(id, nombre, archivos);
    }
  };

  /** Mueve una foto a otra posición. La primera es la portada. */
  mover(id: string, posicion: number) {
    const foto = this.#fotos.find((una) => una.id === id);
    if (!foto || this.#fotos[posicion] === foto) return;
    const resto = this.#fotos.filter((una) => una !== foto);
    this.#poner([...resto.slice(0, posicion), foto, ...resto.slice(posicion)]);
  }

  quitar(id: string) {
    const foto = this.#fotos.find((una) => una.id === id);
    this.#poner(this.#fotos.filter((una) => una !== foto));
    if (!foto?.archivos) return;
    if (foto.vista) URL.revokeObjectURL(foto.vista);
    // Las que ya estaban publicadas se borran recién al guardar los cambios.
    const espera = this.#subidas.get(id) ?? Promise.resolve();
    void espera.then(() => borrarArchivos(this.#carpeta, [foto.nombre!])).catch(() => {});
  }

  /** Empezar de cero. Borra también lo que ya había subido. */
  descartar() {
    for (const { id } of this.#fotos) this.quitar(id);
  }

  /** Espera a que terminen de subir. Null si alguna no pudo. */
  async terminar(): Promise<string[] | null> {
    this.reintentar();
    await new Promise<void>((listo) => {
      const revisar = () => {
        if (this.#fotos.some(({ estado }) => estado === "preparando" || estado === "subiendo")) return;
        dejar();
        listo();
      };
      const dejar = this.suscribir(revisar);
      revisar();
    });
    if (this.#fotos.some(({ estado }) => estado === "fallo")) return null;
    return this.#fotos.map(({ nombre }) => nombre!);
  }
}

async function subirArchivos(carpeta: string, nombre: string, archivos: Archivos) {
  const bucket = crearClienteNavegador().storage.from(BUCKET_FOTOS);
  const rutas = rutasDeFoto(carpeta, nombre);
  const subida = Promise.all(
    (["mini", "grande"] as const).map(async (version) => {
      const archivo = archivos[version];
      const { error } = await bucket.upload(rutas[version], archivo, {
        contentType: archivo.type,
        cacheControl: "31536000",
      });
      // Si ya está, un intento anterior llegó aunque no nos enteramos.
      if (error && !/exists/i.test(error.message)) throw error;
    }),
  );
  const demora = new Promise((_, fallo) => {
    setTimeout(() => fallo(new Error("La foto tarda demasiado")), ESPERA_MAXIMA);
  });
  await Promise.race([subida, demora]);
}

function borrarArchivos(carpeta: string, nombres: string[]) {
  const rutas = nombres.flatMap((nombre) => Object.values(rutasDeFoto(carpeta, nombre)));
  return crearClienteNavegador().storage.from(BUCKET_FOTOS).remove(rutas);
}
