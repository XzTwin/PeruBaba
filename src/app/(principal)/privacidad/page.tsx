import type { Metadata } from "next";
import Link from "next/link";

import { PaginaLegal } from "@/components/pagina-legal";
import { EMPRESA } from "@/lib/legal";
import { MARCA } from "@/lib/marca";

export const metadata: Metadata = { title: "Política de privacidad" };

const DATOS = [
  {
    dato: "Tu correo",
    para: "Entrar a tu cuenta y escribirte: por los mensajes que no leíste, tu verificación o lo que decidamos sobre un reporte.",
    ve: "Solo tú y nosotros.",
  },
  {
    dato: "Tu nombre, tu distrito y tu foto",
    para: "Que se sepa con quién se trata y qué hay cerca. La foto es opcional.",
    ve: "Cualquiera.",
  },
  {
    dato: "Tus publicaciones y reseñas",
    para: "Vender, comprar y saber en quién confiar.",
    ve: "Cualquiera, también quien llega desde Google. Lo que pones en pausa, solo tú y nosotros.",
  },
  {
    dato: "Tus ventas y compras confirmadas",
    para: "Que los dos puedan dejarse una reseña.",
    ve: "Solo ustedes dos y nosotros.",
  },
  {
    dato: "Tus favoritos",
    para: "Que encuentres después lo que guardaste.",
    ve: "Solo tú y nosotros.",
  },
  {
    dato: "Tus chats",
    para: "Que se pongan de acuerdo. Un programa busca teléfonos y enlaces para avisarte de posibles estafas.",
    ve: "Quienes conversan. Nosotros no los leemos, salvo que alguien reporte el chat: ahí vemos solo una copia de los últimos mensajes.",
  },
  {
    dato: "A quién bloqueas y qué reportas",
    para: "Que no te vuelvan a escribir, y revisar lo que pasó. De cada reporte guardamos una copia de lo reportado hasta 30 días después de resolverlo.",
    ve: "Solo tú y nosotros. A la otra persona no le decimos que fuiste tú.",
  },
  {
    dato: "La dirección para avisarte en tu celular",
    para: "Que te enteres al momento cuando te escriben. Es opcional y la apagas en Perfil, Avisos.",
    ve: "Solo nosotros.",
  },
  {
    dato: "La foto de tu DNI",
    para: "Darte el sello «Verificado». Es opcional.",
    ve: "Solo quien la revisa. La borramos apenas termina. Guardamos el resultado, la fecha y una marca que no permite conocer tu número.",
  },
  {
    dato: "Lo que escribes en el Libro de Reclamaciones",
    para: "Responderte, como manda la ley. Pide tu nombre, tu documento y tu correo; el teléfono y la dirección son opcionales.",
    ve: "Solo nosotros. Te enviamos una copia por correo.",
  },
  {
    dato: "Datos técnicos: hora, dirección IP y tipo de equipo",
    para: "Detectar fallas y evitar abusos.",
    ve: "Solo nosotros.",
  },
];

export default function Privacidad() {
  return (
    <PaginaLegal
      titulo="Política de privacidad"
      esencial={[
        "En tu perfil se ven tu nombre, tu distrito y tu foto. Nunca tu correo ni tu DNI.",
        "No vendemos tus datos y no los usamos para publicidad.",
        "Puedes mirar sin crear una cuenta.",
        "Puedes pedirnos ver, corregir o borrar tus datos cuando quieras.",
      ]}
    >
      <section>
        <h2>1. Quién cuida tus datos</h2>
        <p>
          {EMPRESA.razonSocial}, con RUC {EMPRESA.ruc} y domicilio en {EMPRESA.domicilio}, es
          responsable de tus datos según la Ley 29733, Ley de Protección de Datos Personales. Para
          cualquier consulta, escribe a {EMPRESA.correo}.
        </p>
      </section>

      <section>
        <h2>2. Qué datos usamos y para qué</h2>
        <dl className="mt-4 divide-y">
          {DATOS.map(({ dato, para, ve }) => (
            <div key={dato} className="py-4 first:pt-0">
              <dt className="font-heading text-lg font-bold">{dato}</dt>
              <dd className="mt-1">{para}</dd>
              <dd className="mt-1 text-muted-foreground">
                <span className="font-semibold">Quién lo ve:</span> {ve}
              </dd>
            </div>
          ))}
        </dl>
        <p>
          El correo, el nombre y el distrito son necesarios para tener una cuenta. La foto y el DNI
          son opcionales.
        </p>
        <p>
          Si entras con Google, recibimos tu nombre y tu correo. No vemos tu contraseña ni tus
          contactos.
        </p>
      </section>

      <section>
        <h2>3. Con quién los compartimos</h2>
        <p>
          Con las empresas que hacen funcionar la app, y solo para eso: Supabase guarda la base de
          datos y las fotos en servidores de São Paulo, Brasil; Vercel muestra la web desde
          servidores en varios países; Resend envía los correos; y Google, si entras con tu cuenta de
          Google. Esto significa que tus datos salen del Perú.
        </p>
        <p>
          Si activas los avisos en tu celular, los entrega la empresa de tu navegador: Google, Apple,
          Microsoft o Mozilla. Viajan cifrados y ellas no pueden leerlos.
        </p>
        <p>
          También los entregamos cuando una autoridad lo pide con una orden válida. No los vendemos
          ni los cedemos a nadie más.
        </p>
      </section>

      <section id="cuanto-tiempo">
        <h2>4. Cuánto tiempo los guardamos</h2>
        <p>
          Mientras tengas tu cuenta. La borras tú desde{" "}
          <Link
            href="/perfil/cuenta"
            className="font-semibold text-marca-texto underline underline-offset-4"
          >
            tu perfil
          </Link>
          , y en ese momento borramos tus datos, tus fotos, tus publicaciones, tus ventas y tus chats,
          que también dejará de ver la otra persona. De las reseñas que escribiste quedan solo las
          estrellas, sin tu nombre ni lo que contaste.
        </p>
        <p>Después conservamos solo tres cosas:</p>
        <ul>
          <li>
            Lo que escribiste en el Libro de Reclamaciones, dos años como mínimo, porque la ley lo
            manda.
          </li>
          <li>La copia de un reporte, hasta 30 días después de resolverlo.</li>
          <li>
            Si suspendimos tu cuenta, la marca de tu DNI, para que nadie vuelva a verificarse con él.
          </li>
        </ul>
        <p>
          Si dejas una publicación a medias, lo que escribiste queda solo en tu celular, hasta por 30
          días. Las fotos suben mientras escribes, para que publicar sea rápido: si no llegas a
          publicar, las borramos después de un mes.
        </p>
      </section>

      <section>
        <h2>5. Cookies</h2>
        <p>
          Las usamos para dos cosas: mantener tu sesión abierta y recordar el distrito que elegiste
          para ver lo que está cerca. No usamos cookies de publicidad ni de seguimiento.
        </p>
      </section>

      <section>
        <h2>6. Tus derechos</h2>
        <p>
          Puedes pedirnos ver tus datos, corregirlos, borrarlos u oponerte a que los usemos. Escribe a{" "}
          {EMPRESA.correo} desde el correo de tu cuenta y te responderemos dentro del plazo que fija
          la ley. Tu nombre, tu distrito y tu foto los puedes cambiar tú desde tu perfil.
        </p>
        <p>
          Si no quedas conforme, puedes reclamar ante la Autoridad Nacional de Protección de Datos
          Personales, del Ministerio de Justicia y Derechos Humanos.
        </p>
      </section>

      <section>
        <h2>7. Cómo los protegemos</h2>
        <p>
          La información viaja cifrada, cada persona solo puede cambiar lo suyo y no usamos
          contraseñas que alguien pueda robarte. A tus fotos les quitamos la ubicación que guarda la
          cámara. Si ocurriera un problema de seguridad que te afecte, te avisaremos.
        </p>
      </section>

      <section>
        <h2>8. Menores de edad</h2>
        <p>
          {MARCA.nombre} es para mayores de 18 años. Si descubrimos la cuenta de un menor, la cerramos
          y borramos sus datos.
        </p>
      </section>

      <section>
        <h2>9. Cambios</h2>
        <p>Si cambiamos algo importante, te avisaremos en la app antes de que empiece a regir.</p>
      </section>
    </PaginaLegal>
  );
}
