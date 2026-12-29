import type { Metadata } from "next";
import Link from "next/link";

import { PaginaLegal } from "@/components/pagina-legal";
import { EMPRESA } from "@/lib/legal";
import { MARCA } from "@/lib/marca";

export const metadata: Metadata = { title: "Términos y condiciones" };

const enlace = "font-semibold text-marca-texto underline underline-offset-4";

export default function Terminos() {
  return (
    <PaginaLegal
      titulo="Términos y condiciones"
      esencial={[
        `${MARCA.nombre} junta a personas que venden y compran cosas usadas. No vendemos, no cobramos y no entregamos nada.`,
        "El trato es entre ustedes dos. Revisa bien el producto antes de pagar.",
        "Publica solo cosas tuyas, permitidas por la ley y descritas con honestidad.",
        "Si alguien incumple, podemos retirar su publicación o suspender su cuenta. Le decimos por qué.",
      ]}
    >
      <section>
        <h2>1. Quiénes somos</h2>
        <p>
          {MARCA.nombre} es un servicio de {EMPRESA.razonSocial}, con RUC {EMPRESA.ruc} y domicilio
          en {EMPRESA.domicilio}. Puedes escribirnos a {EMPRESA.correo}.
        </p>
      </section>

      <section>
        <h2>2. Qué hacemos y qué no</h2>
        <p>
          Te damos un lugar para publicar, buscar y conversar con otras personas en Lima y Callao.
          No somos parte de la compraventa: no tenemos los productos, no recibimos el dinero y no
          hacemos entregas.
        </p>
        <p>
          Usar {MARCA.nombre} es gratis. Si algún día cobramos por algo, te lo diremos antes y tú
          decides si lo usas.
        </p>
      </section>

      <section>
        <h2>3. Tu cuenta</h2>
        <ul>
          <li>Debes tener 18 años o más.</li>
          <li>Usa tu nombre y tu distrito reales. Es una cuenta por persona.</li>
          <li>
            Cuida el acceso a tu correo: quien lo tenga puede entrar a tu cuenta. Nunca te vamos a
            pedir tu código por chat, llamada ni WhatsApp.
          </li>
          <li>
            Puedes borrar tu cuenta cuando quieras, desde{" "}
            <Link href="/perfil/cuenta" className={enlace}>
              tu perfil
            </Link>
            . No tienes que explicar por qué.
          </li>
        </ul>
      </section>

      <section>
        <h2>4. Si vendes</h2>
        <ul>
          <li>Publica solo lo que es tuyo y puedes entregar.</li>
          <li>Usa fotos reales del producto y cuenta sus marcas o fallas.</li>
          <li>Pon el precio total, en soles.</li>
          <li>Cumple lo que acuerdas o avisa a tiempo.</li>
          <li>Puedes tener hasta 50 publicaciones a la vez y subir 20 al día.</li>
          <li>
            Si vendes de forma habitual, como negocio, te tocan las obligaciones de un proveedor:
            comprobantes, garantías e impuestos.
          </li>
        </ul>
      </section>

      <section>
        <h2>5. Si compras</h2>
        <ul>
          <li>Reúnanse en un lugar público y revisa el producto antes de pagar.</li>
          <li>No adelantes dinero a alguien que no conoces.</li>
          <li>Cumple lo que acuerdas o avisa a tiempo.</li>
        </ul>
      </section>

      <section>
        <h2>6. Qué no se puede publicar</h2>
        <ul>
          <li>Cosas robadas o de origen dudoso, como celulares bloqueados.</li>
          <li>Falsificaciones y copias sin autorización.</li>
          <li>Ropa y calzado usados traídos de otro país para revenderlos.</li>
          <li>Ropa interior usada.</li>
          <li>Armas, municiones y explosivos.</li>
          <li>Drogas, medicinas, alcohol, tabaco y vapeadores.</li>
          <li>Animales.</li>
          <li>Piezas arqueológicas y otros bienes del patrimonio cultural.</li>
          <li>Documentos oficiales, cuentas de otras personas y datos personales.</li>
          <li>Dinero, préstamos, rifas e inversiones.</li>
          <li>Contenido sexual, violento o que promueva el odio.</li>
          <li>Cualquier otra cosa que la ley prohíba vender.</li>
        </ul>
      </section>

      <section>
        <h2>7. Chats y reseñas</h2>
        <ul>
          <li>Trata a los demás con respeto. Nada de insultos, acoso ni publicidad.</li>
          <li>No envíes enlaces engañosos ni pidas códigos o contraseñas.</li>
          <li>
            Solo pueden dejarse reseña quien vendió y quien confirmó la compra, una vez cada quien.
            Tiene que contar lo que pasó de verdad. No se compran ni se intercambian.
          </li>
        </ul>
      </section>

      <section>
        <h2>8. Qué significa «Verificado»</h2>
        <p>
          Que una persona de nuestro equipo comparó su nombre con la foto de su DNI. No es una
          garantía sobre sus productos ni sobre cómo se va a comportar.
        </p>
      </section>

      <section>
        <h2>9. Cuando algo anda mal</h2>
        <p>
          Puedes reportar una publicación, una reseña, un chat o a una persona, y bloquear a quien
          quieras. Cada reporte lo revisa una persona. Podemos retirar publicaciones y reseñas, y
          suspender cuentas que incumplan estas reglas. Te diremos el motivo en la app y podrás pedir
          que lo revisemos, salvo que la ley no nos deje.
        </p>
      </section>

      <section>
        <h2>10. Tus fotos y textos</h2>
        <p>
          Siguen siendo tuyos. Nos das permiso para mostrarlos en {MARCA.nombre}, en la vista previa
          cuando alguien comparte el enlace y en buscadores como Google. El permiso termina cuando
          los borras.
        </p>
      </section>

      <section>
        <h2>11. Nuestra responsabilidad</h2>
        <p>
          Respondemos por el servicio que damos, según la ley. No respondemos por lo que otra persona
          haga o deje de hacer en una compraventa. Nada de lo que dice este texto te quita los
          derechos que la ley te da como consumidor.
        </p>
      </section>

      <section>
        <h2>12. Reclamos</h2>
        <p>
          Si tienes un problema con nuestro servicio, déjalo por escrito en el{" "}
          <Link href="/libro-de-reclamaciones" className={enlace}>
            Libro de Reclamaciones
          </Link>
          . No necesitas una cuenta y te respondemos en 15 días hábiles como máximo. También puedes
          escribirnos a {EMPRESA.correo}.
        </p>
      </section>

      <section>
        <h2>13. Cambios y ley que se aplica</h2>
        <p>
          Si cambiamos algo importante, te avisaremos en la app antes de que empiece a regir. Si no
          estás de acuerdo, puedes borrar tu cuenta. Se aplican las leyes del Perú.
        </p>
        <p>
          Cómo usamos tus datos está en la{" "}
          <Link href="/privacidad" className={enlace}>
            Política de privacidad
          </Link>
          .
        </p>
      </section>
    </PaginaLegal>
  );
}
