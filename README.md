# PeruBaba

Un marketplace para vender en Lima lo que ya no usas. Está pensado para quien nunca vendió por
internet y lo hace todo desde el celular.

[Summary in English](#in-english)

![La página de inicio de PeruBaba en una computadora y, encima, el perfil de una vendedora verificada en un celular](docs/capturas/portada.jpg)

**Estado: en construcción, con 1 de 5 fases lista.** Ya puedes entrar, crear tu perfil y ver el de
otras personas. Todavía no se puede publicar ni chatear. Las personas y los productos de las capturas
son de ejemplo.

## Por qué existe

En Perú la gente vende sus cosas por Facebook Marketplace, que es desordenado y tiene muchas estafas,
o por Mercado Libre, que es pesado para quien solo quiere vender una lámpara o ropa usada. PeruBaba
busca ganar por dos cosas: **simplicidad y confianza**.

## Lo que ya funciona

<table>
  <tr>
    <th width="33%">Entrar sin contraseña</th>
    <th width="33%">Perfil en un paso</th>
    <th width="33%">Mirar sin cuenta</th>
  </tr>
  <tr>
    <td align="center"><img src="docs/capturas/codigo.png" width="240" alt="Pantalla para escribir el código de seis números que llega al correo"></td>
    <td align="center"><img src="docs/capturas/bienvenida.png" width="240" alt="Formulario con foto opcional, nombre y distrito"></td>
    <td align="center"><img src="docs/capturas/inicio.png" width="240" alt="Inicio en el celular, con productos de ejemplo y el botón Vender al centro de la barra"></td>
  </tr>
  <tr>
    <td align="center">Llega un código al correo.</td>
    <td align="center">Solo nombre y distrito.</td>
    <td align="center">La cuenta se pide cuando hace falta.</td>
  </tr>
</table>

Además, la foto de perfil se comprime en el celular antes de subir y, si se corta internet, la app
avisa y sigue cuando vuelve.

## Lo que decidí

- **Para quién es.** Entre dos soluciones, gana la que entienda más rápido alguien que nunca vendió
  por internet y usa un Android de gama media.
- **Cuándo pedir la cuenta.** Se mira sin registrarse. La cuenta se pide al vender, escribir o guardar,
  y después vuelves a donde estabas.
- **Cómo se gana la confianza.** El DNI nunca será público, solo podrán reseñarse quienes cerraron una
  venta, y quien venda algo con detalles tendrá que contarlos.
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
   base y recorridos en el navegador. La siguiente fase empieza cuando apruebo la anterior.

Las [decisiones del proyecto](CLAUDE.md) quedan escritas, para que cada fase respete las anteriores.

## Tecnología

| Parte | Herramientas |
| --- | --- |
| Web | Next.js 16 (App Router), React 19 y TypeScript |
| Diseño | Tailwind CSS 4 y shadcn/ui |
| Datos y cuentas | Supabase: Postgres, autenticación y archivos |
| Validación | Zod en el celular y en el servidor, y reglas en la base |
| Pruebas | Vitest, Playwright y axe |

Si quieres mirar el código, empieza por aquí:

- **[Permisos en la base de datos](supabase/migrations/20261223180000_base_y_perfiles.sql).** Cada quien
  cambia solo lo suyo, aunque se salte la web. Lo comprueban [28 pruebas](tests/base/permisos.test.ts).
- **[Internet lento](src/lib/use-listo.ts).** Lo que escribes mientras la página carga no se pierde.
- **[Caídas](tests/navegador/caida.ts).** Si la base no responde, la app lo explica y no cierra tu
  sesión.
- **[Enlaces tramposos](src/lib/rutas.ts).** Después de entrar, nadie termina en otra web.
- **[Accesibilidad](tests/navegador/pantallas.spec.ts).** La herramienta axe revisa las
  pantallas en celular y computadora, y nada se corta con letra grande.

Hoy pasan 105 pruebas rápidas y 68 recorridos en el navegador.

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

Los datos se borran al cerrar con `Ctrl + C`.

<details>
<summary>Más comandos y documentos</summary>

| Comando | Para qué |
| --- | --- |
| `npm run dev` | Abre la app con tu proyecto de Supabase ([guía](docs/guia-supabase.md)) |
| `npm run revisar` | Revisa el código y corre las pruebas rápidas |
| `npm run test:e2e` | Recorre la app en Microsoft Edge, en tamaño celular y computadora |
| `npm run imagenes` | Redibuja los íconos y la imagen que se ve en WhatsApp |
| `npm run capturas` | Vuelve a tomar las capturas de esta página |

Lo que un abogado debe revisar antes de abrir está en
[docs/revision-legal.md](docs/revision-legal.md).

</details>

## Lo que sigue

1. ✅ Registro y perfiles
2. Publicar y explorar
3. Ropa y moda
4. Chat en tiempo real
5. Ventas, reseñas, reportes y administración

Antes de abrir al público falta conectarla a los servicios reales de correo y Google, probarla en
celulares de verdad y que un abogado revise los textos legales.

## In English

PeruBaba is a person-to-person marketplace for Lima, designed for people who have never sold anything
online. Phase 1 of 5 is done: passwordless sign-in and public profiles, with row-level security,
accessibility checks and end-to-end tests. It runs locally with sample data and is not live yet.

I write the spec, review the plan and the code, and approve each phase before the next one starts. Claude
Code writes the code and the tests.
