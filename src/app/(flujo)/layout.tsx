import { Cabecera } from "@/components/cabecera";
import { SaltarAlContenido } from "@/components/saltar-al-contenido";

/** Para publicar y editar: en el celular no hay menús, solo la tarea. */
export default function DisenoFlujo({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SaltarAlContenido />
      <div className="hidden md:contents">
        <Cabecera />
      </div>
      <main
        id="contenido"
        tabIndex={-1}
        className="contenedor flex max-w-xl flex-1 flex-col outline-none md:pt-8"
      >
        {children}
      </main>
    </div>
  );
}
