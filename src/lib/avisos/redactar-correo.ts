import { buscarAlerta } from "@/lib/chat/seguridad";
import { rutaConversacion } from "@/lib/rutas";

import { boton, enMarco, enUnaLinea, escapar, fila, recuadro, type Correo } from "./plantilla";

/** Una conversación con mensajes sin leer. */
export type SinLeer = {
  conversacion: string;
  de: string;
  titulo: string;
  /** El primero que no leyó. */
  texto: string;
  cuantos: number;
};

/**
 * Lo que dice el mensaje, salvo si trae un teléfono o un enlace: un correo con nuestro nombre
 * no puede ayudar a una estafa. Eso se ve en el chat, junto con su aviso.
 */
function resumir(texto: string) {
  if (buscarAlerta(texto)) return "Te envió un contacto o un enlace. Míralo con calma en el chat.";
  const dicho = enUnaLinea(texto);
  return `«${dicho.length > 200 ? `${dicho.slice(0, 199).trimEnd()}…` : dicho}»`;
}

export function redactarCorreo(nombre: string, pendientes: SinLeer[], sitio: string): Correo {
  const total = pendientes.reduce((suma, { cuantos }) => suma + cuantos, 0);
  const [primera] = pendientes;
  const asunto = enUnaLinea(
    pendientes.length === 1
      ? `${primera.de} te escribió por «${primera.titulo}»`
      : `Tienes ${total} mensajes sin leer`,
  );
  const saludo = `Hola, ${nombre.split(" ")[0]}. ${total === 1 ? "Tienes un mensaje" : `Tienes ${total} mensajes`} sin leer.`;
  const ajustes = `${sitio}/perfil/avisos`;
  const filas = pendientes.map(({ conversacion, de, titulo, texto, cuantos }) => ({
    de,
    titulo,
    resumen: resumir(texto),
    mas: cuantos === 2 ? "Y un mensaje más." : cuantos > 2 ? `Y ${cuantos - 1} mensajes más.` : "",
    enlace: sitio + rutaConversacion(conversacion),
  }));

  const texto = [
    saludo,
    ...filas.map(
      ({ de, titulo, resumen, mas, enlace }) =>
        [`${de}, por «${titulo}»:`, resumen, mas, `Responder: ${enlace}`].filter(Boolean).join("\n"),
    ),
    `¿No quieres estos correos? Apágalos aquí: ${ajustes}`,
  ].join("\n\n");

  const gris = (dicho: string) => `<span style="font-size:15px;color:#62545e">${dicho}</span>`;
  const html = enMarco(
    asunto,
    [
      fila(escapar(saludo), "padding-top:28px;font-size:18px;line-height:27px"),
      ...filas.map(({ de, titulo, resumen, mas, enlace }) =>
        recuadro(`<strong>${escapar(de)}</strong><br>
                      ${gris(escapar(titulo))}<br><br>
                      ${escapar(resumen)}<br>${mas && `${gris(mas)}<br>`}<br>
                      ${boton("Responder", enlace)}`),
      ),
    ],
    `Nunca te vamos a pedir códigos ni claves por chat o correo. ¿No quieres estos correos? <a href="${ajustes}" style="color:#62545e">Apágalos aquí</a>.`,
  );
  return { asunto, texto, html };
}
