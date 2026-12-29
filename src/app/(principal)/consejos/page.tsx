import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { CHECA_TU_IMEI } from "@/lib/celulares";
import { MARCA } from "@/lib/marca";

export const metadata: Metadata = {
  title: "Consejos de compra segura",
  description: "Qué revisar antes de pagar, dónde encontrarse y qué hacer si algo sale mal.",
};

const enlace = "font-semibold text-marca-texto underline underline-offset-4";

export default function Consejos() {
  return (
    <article className="contenedor max-w-2xl pt-6 md:pt-12">
      <h1 className="text-[2.125rem] leading-[1.08] font-extrabold md:text-5xl">
        Consejos de compra segura
      </h1>
      <p className="mt-3 text-lg">
        En {MARCA.nombre} el trato es entre ustedes dos. Esto es lo que conviene hacer siempre.
      </p>

      <Parte titulo="Antes de encontrarse">
        <Consejo titulo="Mira su perfil">
          Fíjate en sus reseñas y en si tiene el sello Verificado, que damos después de revisar su DNI.
        </Consejo>
        <Consejo titulo="Conversen por aquí">
          Si algo sale mal y reportas el chat, podemos ver qué pasó. Por otra app, no.
        </Consejo>
        <Consejo titulo="No adelantes dinero">
          Ni para «separarlo», ni para el envío. Desconfía si te apuran o si el precio es demasiado
          bueno.
        </Consejo>
      </Parte>

      <Parte titulo="Cuando se encuentren">
        <Consejo titulo="De día, en un lugar público y con gente">
          Un centro comercial es buena idea. Avísale a alguien a dónde vas, o ve con alguien.
        </Consejo>
        <Consejo titulo="Revisa el producto antes de pagar">
          Míralo por todos lados. Si se enchufa o se carga, enciéndelo y pruébalo.
        </Consejo>
        <Consejo titulo="Si es un celular, revisa su IMEI">
          Pide que marquen *#06#: el número que sale es su IMEI. Búscalo en{" "}
          <a href={CHECA_TU_IMEI} target="_blank" rel="noopener" className={enlace}>
            Checa tu IMEI
          </a>
          , de Osiptel, para saber si figura como robado o perdido.
        </Consejo>
      </Parte>

      <Parte titulo="Si vendes">
        <Consejo titulo="Entrega solo cuando el dinero ya llegó">
          Míralo en tu propia app de Yape, Plin o tu banco. Una captura se puede falsificar.
        </Consejo>
        <Consejo titulo="No des ningún código">
          Nadie necesita un código tuyo para pagarte. Nosotros tampoco te lo vamos a pedir.
        </Consejo>
        <Consejo titulo="Borra tus datos">
          Antes de entregar un celular o una computadora, cierra tus cuentas y borra todo.
        </Consejo>
      </Parte>

      <Parte titulo="Si algo sale mal">
        <Consejo titulo="Repórtalo">
          En cada publicación, perfil, reseña y chat puedes reportar. Lo revisa una persona y no le
          decimos quién avisó.
        </Consejo>
        <Consejo titulo="Bloquea a quien te moleste">
          Está en su perfil y en el chat. Ya no podrá escribirte.
        </Consejo>
        <Consejo titulo="Si te robaron o te estafaron, denúncialo">
          Llama al{" "}
          <a href="tel:1818" className={enlace}>
            1818
          </a>
          , del Ministerio del Interior. Es gratis y atiende las 24 horas.
        </Consejo>
        <Consejo titulo={`Si el problema es con ${MARCA.nombre}`}>
          Déjalo por escrito en el{" "}
          <Link href="/libro-de-reclamaciones" className={enlace}>
            Libro de Reclamaciones
          </Link>
          . No necesitas una cuenta.
        </Consejo>
      </Parte>
    </article>
  );
}

const Parte = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <section className="mt-9 border-t pt-7">
    <h2 className="text-2xl font-bold">{titulo}</h2>
    <ul className="mt-4 space-y-5">{children}</ul>
  </section>
);

const Consejo = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <li>
    <h3 className="text-lg font-bold">{titulo}</h3>
    <p className="mt-0.5">{children}</p>
  </li>
);
