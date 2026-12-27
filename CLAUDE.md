@AGENTS.md

# PeruBaba

Marketplace peruano entre personas. Gana por **simplicidad y confianza**. Ante la duda, elige lo que
entienda más rápido alguien que nunca vendió por internet y usa un Android de gama media.
El pedido completo está en `docs/encargo.md`: léelo antes de empezar una fase.

## Cómo se trabaja

- Fases: A base, registro y perfiles (lista) · B publicar y explorar · C ropa · D chat · E ventas,
  reseñas, reportes, administrador y legal. **Se espera el OK del usuario entre una y otra.**
- Una fase cierra cuando compila, sus flujos tienen pruebas y se recorrió a 375 px y en escritorio.
  Luego: commit, resumen de lo nuevo, cómo probarlo y qué no se pudo probar.
- El README es la carta de presentación para reclutadores: al cerrar una fase, actualiza su estado, sus
  cifras y sus capturas (`npm run capturas`). Que no prometa nada que no funcione.
- El repositorio va a ser público: nada privado en archivos ni commits. Subir solo cuando lo pida.
- Preguntar solo si cambia el producto, cuesta dinero o no se puede deshacer.
- Textos en español de Perú, tuteo, sin jerga. Los mensajes dicen qué pasó y qué hacer.
- Fuera del MVP: pagos, comisiones, delivery, app nativa, subastas y publicidad.

## Decisiones aprobadas (23 de diciembre de 2026)

- Diseño **Buganvilla**: fucsia `#c2156b` sobre blanco, Gabarito en títulos y Atkinson Hyperlegible en
  textos. El fucsia significa «aquí se toca»; el verde es solo para Verificado. El precio va en una
  etiqueta blanca recortada sobre la foto (`etiqueta-precio.tsx`).
- Se entra con Google o con un código por correo. No hay contraseñas.
- Solo Lima y Callao: 50 distritos.
- Fase D: avisos en el celular y por correo cuando llega un mensaje.
- Fase E: la foto del DNI se borra al revisarla (quedan resultado, fecha y huella irreversible); el
  comprador confirma la compra antes de las reseñas; existe «Lo vendí por otro lado»; al reportar un
  chat, el administrador ve solo una copia de los últimos mensajes.

## Decisiones tomadas al construir

- El botón de Google se oculta dentro de Facebook e Instagram: Google lo bloquea ahí.
- Mensajes y Perfil invitan a entrar en vez de obligar. Salir cierra la sesión solo en ese equipo.
- Los perfiles no aparecen en Google.
- Cambiar el nombre: `src/lib/marca.ts`, `supabase/templates/codigo.html`, los asuntos en
  `supabase/config.jsonc` y `npm run imagenes`.

## Convenciones

- Código, archivos y base de datos en español. Precios en céntimos; se muestran con `formatearPrecio`.
- `cacheComponents` está activo: cookies, `params` y datos sin caché van dentro de `<Suspense>`.
- Formularios: campos sin controlar (`defaultValue`, se leen al enviar) y botón apagado hasta que
  `useListo()` diga que sí. Así no se pierde lo escrito mientras carga con internet lento.
- `obtenerSesion()` lanza error si Supabase no responde. No tratar una caída como «sin cuenta».
- Todo destino `volver` pasa por `rutaInterna()`.
- Validación con Zod en `validaciones.ts` y otra vez en la base. Si cambias una, cambia la otra.
- Áreas táctiles de 44 px, contraste AA, nada se corta a 320 px ni con letra al 130 %.

## Base de datos

- Cada tabla lleva RLS y permisos escritos a mano. Lo público y lo privado van en tablas separadas.
- Funciones de apoyo en el esquema `interno`. Las `security definer` llevan `set search_path = ''`.
- Usa `real` y no `numeric` en números que lee la app: en la demo, `numeric` llega como texto.
- `tipos.ts` se actualiza a mano con cada migración hasta enlazar el proyecto de la nube.

## Pruebas

- `tests/unidad`, `tests/base` (permisos) y `tests/navegador` (Edge, celular y escritorio).
- No hay Docker: `herramientas/supabase-local.mjs` imita a Supabase con una sola conexión y atiende
  los pedidos de uno en uno. Es solo para la demo y las pruebas.
- Dos pruebas no pueden usar la misma cuenta demo a la vez: un código nuevo anula el anterior.
- Compara `url.pathname`: `**/perfil` también coincide con `/entrar?volver=/perfil`.
- `caida.ts` apaga la base para todos; corre al final.
- Para no compilar cada vez: `npm run servidor:pruebas` y, en otra ventana, `SERVIDOR_ENCENDIDO=1`.

## Pendiente

- Por probar: botón «Compartir», correos reales, Google real, un Android de verdad y WhatsApp real.
- B: «Quiero vender» se activa solo al publicar por primera vez. Cronometrar la meta de 30 segundos.
- E: borrar cuenta y sus fotos, Libro de Reclamaciones (leer antes los numerales 24.4 y 24.5 del DL 1729).
- Antes de abrir: captcha al pedir el código, Resend, planes de pago de Supabase y Vercel, abogado y
  búsqueda del nombre en Indecopi.
