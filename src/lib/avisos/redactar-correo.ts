import { buscarAlerta } from "@/lib/chat/seguridad";
import { MARCA } from "@/lib/marca";
import { rutaConversacion } from "@/lib/rutas";

/** Una conversación con mensajes sin leer. */
export type SinLeer = {
  conversacion: string;
  de: string;
  titulo: string;
  /** El primero que no leyó. */
  texto: string;
  cuantos: number;
};

const escapar = (texto: string) =>
  texto.replace(/[&<>"']/g, (letra) => `&#${letra.charCodeAt(0)};`);

/**
 * Lo que dice el mensaje, salvo si trae un teléfono o un enlace: un correo con nuestro nombre
 * no puede ayudar a una estafa. Eso se ve en el chat, junto con su aviso.
 */
function resumir(texto: string) {
  if (buscarAlerta(texto)) return "Te envió un contacto o un enlace. Míralo con calma en el chat.";
  const enUnaLinea = texto.replace(/\s+/g, " ");
  return `«${enUnaLinea.length > 200 ? `${enUnaLinea.slice(0, 199).trimEnd()}…` : enUnaLinea}»`;
}

/** Los asuntos de correo no admiten saltos de línea. */
const limpiar = (texto: string) => texto.replace(/\s+/g, " ");

export function redactarCorreo(nombre: string, pendientes: SinLeer[], sitio: string) {
  const total = pendientes.reduce((suma, { cuantos }) => suma + cuantos, 0);
  const [primera] = pendientes;
  const asunto = limpiar(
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

  // Las tablas y los estilos en cada etiqueta son lo que entienden todos los correos.
  const html = `<!doctype html>
<html lang="es-PE">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light only">
    <title>${escapar(asunto)}</title>
  </head>
  <body style="margin:0;padding:0;background:#ffffff;color:#231a21;font-family:Verdana,Arial,sans-serif">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="center" style="padding:32px 20px">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:440px;text-align:left">
            <tr>
              <td style="font-size:22px;font-weight:bold;color:${MARCA.color}">${MARCA.nombre}</td>
            </tr>
            <tr>
              <td style="padding-top:28px;font-size:18px;line-height:27px">${escapar(saludo)}</td>
            </tr>
${filas
  .map(
    ({ de, titulo, resumen, mas, enlace }) => `            <tr>
              <td style="padding-top:20px">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="background:#f5eff2;border-radius:14px;padding:18px 20px;font-size:17px;line-height:25px">
                      <strong>${escapar(de)}</strong><br>
                      <span style="font-size:15px;color:#62545e">${escapar(titulo)}</span><br><br>
                      ${escapar(resumen)}<br>${mas && `<span style="font-size:15px;color:#62545e">${mas}</span><br>`}<br>
                      <a href="${enlace}" style="display:inline-block;background:${MARCA.color};color:#ffffff;font-weight:bold;text-decoration:none;border-radius:26px;padding:12px 26px">Responder</a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>`,
  )
  .join("\n")}
            <tr>
              <td style="padding-top:24px;font-size:15px;line-height:23px;color:#62545e">Nunca te vamos a pedir códigos ni claves por chat o correo. ¿No quieres estos correos? <a href="${ajustes}" style="color:#62545e">Apágalos aquí</a>.</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
`;
  return { asunto, texto, html };
}
