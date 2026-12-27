import type { Distrito } from "@/lib/datos/distritos";

const PROVINCIAS = ["Lima", "Callao"];

/** Las opciones de cualquier lista de distritos, separadas por provincia. */
export function OpcionesDistrito({ distritos }: { distritos: Distrito[] }) {
  return PROVINCIAS.map((provincia) => (
    <optgroup key={provincia} label={provincia}>
      {distritos
        .filter((distrito) => distrito.provincia === provincia)
        .map(({ id, nombre }) => (
          <option key={id} value={id}>
            {nombre}
          </option>
        ))}
    </optgroup>
  ));
}
