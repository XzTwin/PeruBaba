# PeruBaba

Un marketplace para vender en Lima lo que ya no usas. Está pensado para quien nunca vendió por
internet y lo hace todo desde el celular.

[Summary in English](#in-english)

[![Resultado de las pruebas en GitHub](https://github.com/XzTwin/PeruBaba/actions/workflows/revisar.yml/badge.svg)](https://github.com/XzTwin/PeruBaba/actions/workflows/revisar.yml)

![La página de inicio de PeruBaba en una computadora y, encima, una lámpara en venta a 65 soles vista en un celular](docs/capturas/portada.jpg)

**Estado: la primera versión está completa, pero todavía no abre al público.** Ya puedes publicar, buscar,
chatear, confirmar una venta, dejar reseñas y reportar. Falta conectarla a los servicios reales y probarla
en celulares de verdad. Las personas y los productos de las capturas son de ejemplo.

## Por qué existe

En Perú la gente vende sus cosas por Facebook Marketplace, que es desordenado y tiene muchas estafas,
o por Mercado Libre, que es pesado para quien solo quiere vender una lámpara o ropa usada. PeruBaba
busca ganar por dos cosas: **simplicidad y confianza**.

## Lo que ya funciona

<table>
  <tr>
    <th width="33%">Publicar en tres pasos</th>
    <th width="33%">Buscar con faltas</th>
    <th width="33%">Preguntar con un toque</th>
  </tr>
  <tr>
    <td align="center"><img src="docs/capturas/vender.png" width="240" alt="Primer paso para vender: cuatro fotos de una bicicleta, con la portada marcada, y el botón Siguiente"></td>
    <td align="center"><img src="docs/capturas/buscar.png" width="240" alt="Búsqueda de «bentilador», con falta, que encuentra un ventilador de pedestal a 85 soles"></td>
    <td align="center"><img src="docs/capturas/chat.png" width="240" alt="Chat sobre una lámpara de 65 soles: consejo de seguridad, mensajes de las dos personas y una pregunta lista para tocar"></td>
  </tr>
  <tr>
    <td align="center">Las fotos suben mientras escribes lo demás.</td>
    <td align="center">«bentilador» encuentra ventiladores.</td>
    <td align="center">Las preguntas de siempre ya están escritas.</td>
  </tr>
  <tr>
    <th>Confirmar la venta</th>
    <th>Reseñas de verdad</th>
    <th>Sello Verificado</th>
  </tr>
  <tr>
    <td align="center"><img src="docs/capturas/venta.png" width="240" alt="Chat sobre un skate vendido: la app pregunta «¿Le compraste esto a Diego?», con los botones «Sí, lo compré» y «No fui yo»"></td>
    <td align="center"><img src="docs/capturas/perfil.png" width="240" alt="Perfil de Rosa Quispe con el sello Verificado, 4.9 estrellas de 23 reseñas y lo que contó una compradora"></td>
    <td align="center"><img src="docs/capturas/dni.png" width="240" alt="Panel de administración con un documento de prueba y la lista de lo que hay que mirar antes de dar el sello"></td>
  </tr>
  <tr>
    <td align="center">Quien vende dice a quién; quien compra lo confirma.</td>
    <td align="center">Solo opinan quienes cerraron una venta.</td>
    <td align="center">Se compara el DNI y la foto se borra.</td>
  </tr>
  <tr>
    <th>Advertir estafas</th>
    <th>Ropa con su portada</th>
    <th>El título ayuda</th>
  </tr>
  <tr>
    <td align="center"><img src="docs/capturas/alerta.png" width="240" alt="Chat donde alguien envía su teléfono y un enlace para pagar: debajo de cada mensaje hay un aviso de seguridad"></td>
    <td align="center"><img src="docs/capturas/ropa.png" width="240" alt="Portada de Ropa y moda: buscador, para quién es y un perchero con los tipos de prenda"></td>
    <td align="center"><img src="docs/capturas/datos.png" width="240" alt="Paso con los datos de una prenda: Niña, Casacas y abrigos y talla 8 ya están marcados"></td>
  </tr>
  <tr>
    <td align="center">Cuando un mensaje trae un teléfono o un enlace.</td>
    <td align="center">Por persona, prenda, talla, marca y estado.</td>
    <td align="center">«Casaca de niña, talla 8» marca los tres datos.</td>
  </tr>
</table>

Además:

- **Publicar toma menos de 30 segundos**, también una prenda, que pide más datos. Lo mide
  `npm run cronometro`, que imita a una persona con tres fotos, un celular lento y 4G.
- **Los mensajes llegan al momento**, y se ve si ya los leyeron. Quien quiera recibe un aviso en el
  celular, y un correo si pasan 10 minutos sin leer.
- **Se puede reportar y bloquear.** Lo revisa un administrador en su panel. De un chat reportado ve solo una
  copia de los últimos mensajes.
- **Tiene Libro de Reclamaciones**, como pide la ley peruana: numera cada hoja, envía la copia por correo y
  calcula hasta cuándo se puede responder.
- Se entra con un código que llega al correo. No hay contraseñas. Borrar la cuenta borra también sus fotos y
  sus chats.
- Los filtros, como la talla, el precio o el distrito, quedan en el enlace: una búsqueda se puede
  compartir.
- Quien vende puede editar, pausar, marcar como vendido o eliminar. Si deja algo a medias, el borrador lo
  espera 30 días.
- Las fotos se comprimen en el celular y pierden la ubicación antes de subir.
- Si se corta internet, la app avisa y no pierde lo que escribiste.

## Lo que decidí

- **Para quién es.** Entre dos soluciones, gana la que entienda más rápido alguien que nunca vendió
  por internet y usa un Android de gama media.
- **Cuándo pedir la cuenta.** Se mira sin registrarse. La cuenta se pide al vender, escribir o guardar,
  y después vuelves a donde estabas.
- **Cómo se gana la confianza.** Quien vende algo con detalles tiene que contarlos. Un mensaje con un
  teléfono o un enlace no se bloquea: se advierte. El DNI nunca es público, y una reseña solo nace de una
  venta que confirmaron los dos.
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
| Datos y cuentas | Supabase: Postgres, autenticación, archivos y tiempo real |
| Avisos | Web Push en el celular y Resend para el correo |
| Validación | Zod en el celular y en el servidor, y reglas en la base |
| Pruebas | Vitest, Playwright y axe, en GitHub Actions |

Si quieres mirar el código, empieza por aquí:

- **[Permisos en la base de datos](supabase/migrations).** Cada quien cambia solo lo suyo, y un chat lo leen
  solo quienes conversan, aunque alguien se salte la web. Lo comprueban las pruebas de
  [perfiles](tests/base/permisos.test.ts), [publicaciones](tests/base/publicaciones.test.ts),
  [chat](tests/base/chat.test.ts), [ventas](tests/base/ventas.test.ts) y
  [reportes](tests/base/reportes.test.ts), entre otras.
- **[Sello Verificado](src/lib/verificar.ts).** Solo hay una puerta para darlo, lista para conectar un
  servicio de verificación. Del DNI queda una marca hecha con una clave del servidor (HMAC): sirve para que
  no verifique dos cuentas, pero no permite volver al número.
- **[Chat en tiempo real](src/lib/chat/conexion.ts).** Un celular corta la conexión a cada rato. Al volver,
  la app pide a la base lo que faltó, así que ningún mensaje se pierde ni sale dos veces. En
  [sus pruebas](tests/navegador/chat.spec.ts) conversan dos personas a la vez.
- **[Avisos en el celular](src/lib/avisos/web-push.ts).** Cada aviso viaja cifrado según el estándar RFC
  8291, sin librerías. Las [pruebas](tests/unidad/avisos.test.ts) lo comparan con el ejemplo oficial.
- **[Datos de cada categoría](supabase/migrations/20261227200000_ropa.sql).** La talla o la marca se
  definen en la base, así que otra categoría puede pedir los suyos sin tocar código. Una prueba compara
  400 combinaciones al azar para que la app y la base decidan lo mismo.
- **[Búsqueda](supabase/migrations/20261227180000_publicaciones.sql).** Compara cómo suenan las palabras y
  cuánto se parecen, así que perdona tildes, plurales y faltas. Vive en Postgres, sin otro servicio.
  Tiene [sus propias pruebas](tests/base/buscar.test.ts).
- **[Fotos](src/lib/album.ts).** Se preparan de a una, para no llenar la memoria del celular, y suben solas.
- **[Internet lento](src/lib/use-listo.ts) y [caídas](tests/navegador/caida.ts).** Lo que escribes mientras
  la página carga no se pierde. Si la base no responde, la app lo explica y no cierra tu sesión.
- **[Enlaces tramposos](src/lib/rutas.ts).** Después de entrar, nadie termina en otra web.
- **[Accesibilidad](tests/navegador/pantallas.spec.ts).** La herramienta axe revisa las
  pantallas en celular y computadora, y nada se corta con letra grande.

Hoy pasan 593 pruebas rápidas y 195 recorridos en el navegador.

## Pruébala en tu computadora

Necesitas Node 22.12 o más nuevo. No hace falta crear cuentas ni configurar nada.

```bash
git clone https://github.com/XzTwin/PeruBaba.git
cd PeruBaba
npm install
npm run demo
```

1. Abre <http://localhost:3000>.
2. Toca **Entrar** y escribe `rosa@demo.test`, que ya tiene perfil y mensajes, o inventa un correo para
   empezar de cero.
3. El código llega al buzón de prueba: <http://127.0.0.1:54321/buzon>.
4. Toca **Vender** y publica algo. Sirve cualquier foto.
5. Para chatear entre dos, abre una ventana de incógnito, entra como `diego@demo.test` y escríbele a Rosa.
6. En **Perfil**, Rosa tiene una compra por confirmar y una reseña por dejar. Para ver el panel de
   administración, entra como `admin@demo.test`.

Los datos se borran al cerrar con `Ctrl + C`.

<details>
<summary>Más comandos y documentos</summary>

| Comando | Para qué |
| --- | --- |
| `npm run dev` | Abre la app con tu proyecto de Supabase ([guía](docs/guia-supabase.md)) |
| `npm run revisar` | Revisa el código y corre las pruebas rápidas |
| `npm run test:e2e` | Recorre la app en Microsoft Edge, en tamaño celular y computadora |
| `npm run imagenes` | Redibuja los íconos y la imagen que se ve en WhatsApp |
| `npm run claves` | Inventa las claves secretas que pide la app |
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
4. ✅ Chat en tiempo real
5. ✅ Ventas, reseñas, reportes y administración

Antes de abrir al público falta conectarla a los servicios reales de correo, avisos y Google, protegerla de
los robots, probarla en celulares de verdad y que un abogado revise los textos legales.

## In English

PeruBaba is a person-to-person marketplace for Lima, designed for people who have never sold anything
online. The first version is feature-complete:

- Passwordless sign-in, public profiles and account deletion.
- Three-step listings with photos, typo-tolerant search, filters, favorites, and a clothing section whose
  fields are defined in the database.
- Real-time chat with read receipts, scam warnings, push notifications and email reminders.
- Sales confirmed by both sides, reviews tied to those sales, ID verification, reporting, blocking and an
  admin panel.

It has row-level security, accessibility checks and end-to-end tests. It runs locally with sample data and is
not live yet.

I write the spec, review the plan and the code, and approve each phase before the next one starts. Claude
Code writes the code and the tests.
