import { MARCA } from "@/lib/marca";

/** Lo que recibe el servicio de correo. */
export type Correo = { asunto: string; texto: string; html: string };

export const escapar = (texto: string) =>
  texto.replace(/[&<>"']/g, (letra) => `&#${letra.charCodeAt(0)};`);

/** Los asuntos de correo no admiten saltos de línea. */
export const enUnaLinea = (texto: string) => texto.replace(/\s+/g, " ").trim();

export const boton = (texto: string, enlace: string) =>
  `<a href="${enlace}" style="display:inline-block;background:${MARCA.color};color:#ffffff;font-weight:bold;text-decoration:none;border-radius:26px;padding:12px 26px">${escapar(texto)}</a>`;

export const fila = (html: string, estilo = "padding-top:20px;font-size:17px;line-height:26px") =>
  `            <tr>
              <td style="${estilo}">${html}</td>
            </tr>`;

export const recuadro = (html: string) =>
  fila(
    `
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="background:#f5eff2;border-radius:14px;padding:18px 20px;font-size:17px;line-height:25px">
                      ${html}
                    </td>
                  </tr>
                </table>
              `,
    "padding-top:20px",
  );

/** El marco de todos los correos. Tablas y estilos en cada etiqueta: es lo que entienden todos. */
export const enMarco = (asunto: string, filas: string[], pie: string) => `<!doctype html>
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
${fila(MARCA.nombre, `font-size:22px;font-weight:bold;color:${MARCA.color}`)}
${filas.join("\n")}
${fila(pie, "padding-top:24px;font-size:15px;line-height:23px;color:#62545e")}
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
`;

/** Un correo corto de la app: unos párrafos y, a veces, recuadros con datos y un botón. */
export type Nota = {
  asunto: string;
  parrafos: string[];
  recuadros?: { titulo: string; datos: [nombre: string, valor: string][] }[];
  boton?: { texto: string; ruta: string };
  pie?: string;
};

export function redactarNota(
  { asunto, parrafos, recuadros = [], boton: accion, pie }: Nota,
  sitio: string,
): Correo {
  const limpio = enUnaLinea(asunto);
  const alPie = pie ?? "Nunca te vamos a pedir códigos ni claves por chat o correo.";
  const conSaltos = (texto: string) => escapar(texto).replace(/\n/g, "<br>");
  return {
    asunto: limpio,
    texto: [
      ...parrafos,
      ...recuadros.map(({ titulo, datos }) =>
        [titulo, ...datos.map(([nombre, valor]) => `${nombre}: ${valor}`)].join("\n"),
      ),
      ...(accion ? [`${accion.texto}: ${sitio}${accion.ruta}`] : []),
      alPie,
    ].join("\n\n"),
    html: enMarco(
      limpio,
      [
        ...parrafos.map((parrafo) => fila(conSaltos(parrafo))),
        ...recuadros.map(({ titulo, datos }) =>
          recuadro(
            [
              `<strong>${escapar(titulo)}</strong>`,
              ...datos.map(
                ([nombre, valor]) =>
                  `<span style="font-size:15px;color:#62545e">${escapar(nombre)}</span><br>${conSaltos(valor)}`,
              ),
            ].join("<br><br>"),
          ),
        ),
        ...(accion ? [fila(boton(accion.texto, sitio + accion.ruta), "padding-top:28px")] : []),
      ],
      conSaltos(alPie),
    ),
  };
}
