"use client";

import { useState } from "react";

import type { ResenaPublica } from "@/lib/datos/ventas";

import { Estrellas } from "./estrellas";
import { Button } from "./ui/button";

const A_LA_VISTA = 3;

/** Las últimas en un perfil. Las primeras tres se ven; el resto, con un toque. */
export function Resenas({ lista, total }: { lista: ResenaPublica[]; total: number }) {
  const [todas, setTodas] = useState(false);
  const quedan = lista.length > A_LA_VISTA && !todas;

  return (
    <>
      <ul className="divide-y">
        {(todas ? lista : lista.slice(0, A_LA_VISTA)).map((resena) => (
          <li key={resena.id} className="py-4 first:pt-0">
            <Resena {...resena} />
          </li>
        ))}
      </ul>
      {quedan && (
        <Button variant="link" size="texto" onClick={() => setTodas(true)}>
          {lista.length < total ? `Ver las últimas ${lista.length} reseñas` : `Ver las ${total} reseñas`}
        </Button>
      )}
    </>
  );
}

/** De quien la escribió se dice lo justo: su nombre y la inicial del apellido. */
function nombreCorto(nombre: string) {
  const palabras = nombre.trim().split(/\s+/);
  const inicial = palabras.length > 1 ? ` ${[...palabras.at(-1)!][0].toLocaleUpperCase("es")}.` : "";
  return palabras[0] + inicial;
}

function Resena({ estrellas, texto, autor, autorVendio, hace }: ResenaPublica) {
  return (
    <>
      <p className="flex flex-wrap items-center gap-x-2.5">
        <Estrellas cuantas={estrellas} />
        <span className="font-semibold">{autor ? nombreCorto(autor) : "Cerró su cuenta"}</span>
        <span className="text-sm text-muted-foreground">
          {autorVendio ? "Le vendió" : "Le compró"} {hace}
        </span>
      </p>
      {texto && <p className="mt-1 wrap-anywhere">{texto}</p>}
    </>
  );
}
