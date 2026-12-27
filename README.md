# PeruBaba

Un marketplace para vender en Lima lo que ya no usas. Está pensado para quien nunca vendió por
internet y lo hace todo desde el celular.

[Summary in English](#in-english)

[![Resultado de las pruebas en GitHub](https://github.com/XzTwin/PeruBaba/actions/workflows/revisar.yml/badge.svg)](https://github.com/XzTwin/PeruBaba/actions/workflows/revisar.yml)

![La página de inicio de PeruBaba en una computadora y, encima, una lámpara en venta a 65 soles vista en un celular](docs/capturas/portada.jpg)

**Estado: en construcción, con 3 de 5 fases listas.** Ya puedes publicar un producto, buscar, guardar
favoritos y compartir, y la ropa tiene su propia sección. Todavía no se puede chatear. Las personas y
los productos de las capturas son de ejemplo.

## Por qué existe

En Perú la gente vende sus cosas por Facebook Marketplace, que es desordenado y tiene muchas estafas,
o por Mercado Libre, que es pesado para quien solo quiere vender una lámpara o ropa usada. PeruBaba
busca ganar por dos cosas: **simplicidad y confianza**.

## Lo que ya funciona

<table>
  <tr>
    <th width="33%">Publicar en tres pasos</th>
    <th width="33%">Buscar con faltas</th>
    <th width="33%">Ver antes de escribir</th>
  </tr>
  <tr>
    <td align="center"><img src="docs/capturas/vender.png" width="240" alt="Primer paso para vender: cuatro fotos de una bicicleta, con la portada marcada, y el botón Siguiente"></td>
    <td align="center"><img src="docs/capturas/buscar.png" width="240" alt="Búsqueda de «bentilador», con falta, que encuentra un ventilador de pedestal a 85 soles"></td>
    <td align="center"><img src="docs/capturas/ficha.png" width="240" alt="Una lámpara en venta: foto grande, precio, distrito, estado y el botón Escribirle a Rosa"></td>
  </tr>
  <tr>
    <td align="center">Las fotos suben mientras escribes lo demás.</td>
    <td align="center">«bentilador» encuentra ventiladores.</td>
    <td align="center">Precio, estado, distrito y quién vende.</td>
  </tr>
  <tr>
    <th>Ropa con su portada</th>
    <th>El título ayuda</th>
    <th>Entrar sin contraseña</th>
  </tr>
  <tr>
    <td align="center"><img src="docs/capturas/ropa.png" width="240" alt="Portada de Ropa y moda: buscador, para quién es y un perchero con los tipos de prenda"></td>
    <td align="center"><img src="docs/capturas/datos.png" width="240" alt="Paso con los datos de una prenda: Niña, Casacas y abrigos y talla 8 ya están marcados"></td>
    <td align="center"><img src="docs/capturas/codigo.png" width="240" alt="Pantalla para escribir el código de seis números que llega al correo"></td>
  </tr>
  <tr>
    <td align="center">Por persona, prenda, talla, marca y estado.</td>
    <td align="center">«Casaca de niña, talla 8» marca los tres datos.</td>
    <td align="center">Llega un código al correo.</td>
  </tr>
</table>

Además:

- **Publicar toma unos 20 segundos**, y una prenda, que pide más datos, unos 23. Lo mide
  `npm run cronometro`, que imita a una persona con tres fotos, un celular lento y 4G. La meta es menos
  de 30.
- Los filtros, como la talla, el precio o el distrito, quedan en el enlace: una búsqueda se puede
  compartir.
- Quien vende puede editar, pausar, marcar como vendido o eliminar. Si deja algo a medias, el borrador lo
  espera 30 días.
- Las fotos se comprimen en el celular y pierden la ubicación antes de subir.
- Si se corta internet, la app avisa y sigue cuando vuelve.

## Lo que decidí

- **Para quién es.** Entre dos soluciones, gana la que entienda más rápido alguien que nunca vendió
  por internet y usa un Android de gama media.
- **Cuándo pedir la cuenta.** Se mira sin registrarse. La cuenta se pide al vender, escribir o guardar,
  y después vuelves a donde estabas.
- **Cómo se gana la confianza.** Quien vende algo con detalles tiene que contarlos. El DNI nunca será
  público y solo podrán reseñarse quienes cerraron una venta.
- **Qué no va en la primera versión.** Pagos, comisiones, delivery y publicidad.
- **Con qué se construye.** Next.js, TypeScript, Tailwind, shadcn/ui y Supabase.

## Cómo trabajo con Claude

Dirijo el desarrollo y uso [Claude Code](https://claude.com/claude-code) para programar. Claude escribe el
código y las pruebas. Yo defino qué se construye, reviso lo que entrega y apruebo cada fase.

1. **Primero especifico.** Antes de la primera línea de código escribí
   [qué se construye y con qué reglas](docs/encargo.md): flujos, alcance y exigencias técnicas, como Row
   Level Security en todas las tablas, validación en el servidor y contraste AA.
2. **Después reviso el plan.** Pedí ver los flujos, el esquema de la base de datos y la arquitectura antes
   de programar. Claude propuso seis cambios y los aprobé. Por ejemplo, entrar con un código en vez de una
   contraseña, o borrar la foto del DNI apenas se revise.
3. **Se construye por fases.** Cada una cierra solo si compila, sus flujos principales tienen pruebas y se
   ve bien en un celular de 375 px y en una computadora.
4. **Reviso el código.** También sus comprobaciones automáticas: análisis estático, tipos, permisos de la
   base y recorridos en el navegador. Un [pipeline en GitHub Actions](.github/workflows/revisar.yml) las
   repite con cada cambio. La siguiente fase empieza cuando apruebo la anterior.

Las [decisiones del proyecto](CLAUDE.md) quedan escritas, para que cada fase respete las anteriores.

## Tecnología

| Parte | Herramientas |
| --- | --- |
| Web | Next.js 16 (App Router), React 19 y TypeScript |
| Diseño | Tailwind CSS 4 y shadcn/ui |
| Datos y cuentas | Supabase: Postgres, autenticación y archivos |
| Validación | Zod en el celular y en el servidor, y reglas en la base |
| Pruebas | Vitest, Playwright y axe, en GitHub Actions |

Si quieres mirar el código, empieza por aquí:

- **[Permisos en la base de datos](supabase/migrations).** Cada quien cambia solo lo suyo, aunque se salte
  la web. Lo comprueban las pruebas de [perfiles](tests/base/permisos.test.ts),
  [publicaciones](tests/base/publicaciones.test.ts) y [ropa](tests/base/ropa.test.ts).
- **[Datos de cada categoría](supabase/migrations/20261227200000_ropa.sql).** La talla o la marca se
  definen en la base, así que otra categoría puede pedir los suyos sin tocar código. Una prueba compara
  400 combinaciones al azar para que la app y la base decidan lo mismo.
- **[Búsqueda](supabase/migrations/20261227180000_publicaciones.sql).** Compara cómo suenan las palabras y
  cuánto se parecen, así que perdona tildes, plurales y faltas. Vive en Postgres, sin otro servicio.
  Tiene [sus propias pruebas](tests/base/buscar.test.ts).
- **[Fotos](src/lib/album.ts).** Se preparan de a una, para no llenar la memoria del celular, y suben solas.
- **[Internet lento](src/lib/use-listo.ts).** Lo que escribes mientras la página carga no se pierde.
- **[Caídas](tests/navegador/caida.ts).** Si la base no responde, la app lo explica y no cierra tu
  sesión.
- **[Enlaces tramposos](src/lib/rutas.ts).** Después de entrar, nadie termina en otra web.
- **[Accesibilidad](tests/navegador/pantallas.spec.ts).** La herramienta axe revisa las
  pantallas en celular y computadora, y nada se corta con letra grande.

Hoy pasan 326 pruebas rápidas y 148 recorridos en el navegador.

## Pruébala en tu computadora

Necesitas Node 22.12 o más nuevo. No hace falta crear cuentas ni configurar nada.

```bash
git clone https://github.com/XzTwin/PeruBaba.git
cd PeruBaba
npm install
npm run demo
```

1. Abre <http://localhost:3000>.
2. Toca **Entrar** y escribe `rosa@demo.test`, que ya tiene perfil, o inventa un correo para empezar de
   cero.
3. El código llega al buzón de prueba: <http://127.0.0.1:54321/buzon>.
4. Toca **Vender** y publica algo. Sirve cualquier foto.

Los datos se borran al cerrar con `Ctrl + C`.

<details>
<summary>Más comandos y documentos</summary>

| Comando | Para qué |
| --- | --- |
| `npm run dev` | Abre la app con tu proyecto de Supabase ([guía](docs/guia-supabase.md)) |
| `npm run revisar` | Revisa el código y corre las pruebas rápidas |
| `npm run test:e2e` | Recorre la app en Microsoft Edge, en tamaño celular y computadora |
| `npm run imagenes` | Redibuja los íconos y la imagen que se ve en WhatsApp |
| `npm run servidor:pruebas` | Enciende la app de prueba, que necesitan los dos siguientes |
| `npm run capturas` | Vuelve a tomar las capturas de esta página |
| `npm run cronometro` | Mide cuánto toma publicar en un celular lento |

Lo que un abogado debe revisar antes de abrir está en
[docs/revision-legal.md](docs/revision-legal.md).

</details>

## Lo que sigue

1. ✅ Registro y perfiles
2. ✅ Publicar y explorar
3. ✅ Ropa y moda
4. Chat en tiempo real
5. Ventas, reseñas, reportes y administración

Antes de abrir al público falta conectarla a los servicios reales de correo y Google, probarla en
celulares de verdad y que un abogado revise los textos legales.

## In English

PeruBaba is a person-to-person marketplace for Lima, designed for people who have never sold anything
online. Phases 1 to 3 of 5 are done: passwordless sign-in, public profiles, three-step listings with
photos, typo-tolerant search, filters, favorites and a clothing section whose fields are defined in the
database, with row-level security, accessibility checks and end-to-end tests. It runs locally with
sample data and is not live yet.

I write the spec, review the plan and the code, and approve each phase before the next one starts. Claude
Code writes the code and the tests.
