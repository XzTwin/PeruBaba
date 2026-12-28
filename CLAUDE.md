@AGENTS.md

# PeruBaba

Marketplace peruano entre personas. Gana por **simplicidad y confianza**. Ante la duda, elige lo que
entienda más rápido alguien que nunca vendió por internet y usa un Android de gama media.
El pedido completo está en `docs/encargo.md`: léelo antes de empezar una fase.

## Cómo se trabaja

- Fases: A base, registro y perfiles, B publicar y explorar y C ropa (listas) · D chat · E ventas,
  reseñas, reportes, administrador y legal. **Se espera el OK del usuario entre una y otra.**
- Una fase cierra cuando compila, sus flujos tienen pruebas y se recorrió a 375 px y en escritorio.
  Luego: commit, resumen de lo nuevo, cómo probarlo y qué no se pudo probar.
- El README es la carta de presentación para reclutadores: al cerrar una fase, actualiza su estado, sus
  cifras y sus capturas (`npm run capturas`). Que no prometa nada que no funcione.
- El repositorio es público: nada privado en archivos ni commits. Subir solo cuando lo pida.
- Preguntar solo si cambia el producto, cuesta dinero o no se puede deshacer.
- Textos en español de Perú, tuteo, sin jerga. Los mensajes dicen qué pasó y qué hacer.
- Fuera del MVP: pagos, comisiones, delivery, app nativa, subastas y publicidad.

## Decisiones aprobadas (23 de diciembre de 2026)

- Diseño **Buganvilla**: fucsia `#c2156b` sobre blanco, Gabarito en títulos y Atkinson Hyperlegible en
  textos. El fucsia significa «aquí se toca»; el verde es solo para Verificado. El precio va en una
  etiqueta blanca recortada sobre la foto (`etiqueta-precio.tsx`), que se achica sola si no entra.
- Se entra con Google o con un código por correo. No hay contraseñas.
- Solo Lima y Callao: 50 distritos.
- Fase D: avisos en el celular y por correo cuando llega un mensaje.
- Fase E: la foto del DNI se borra al revisarla (quedan resultado, fecha y huella irreversible); el
  comprador confirma la compra antes de las reseñas; existe «Lo vendí por otro lado»; al reportar un
  chat, el administrador ve solo una copia de los últimos mensajes.

## Decisiones tomadas al construir

- El botón de Google se oculta dentro de Facebook e Instagram: Google lo bloquea ahí.
- Mensajes y Perfil invitan a entrar en vez de obligar. Salir cierra la sesión solo en ese equipo.
- Las publicaciones pueden aparecer en Google; los perfiles no.
- Para vender primero se entra, porque las fotos suben mientras se escribe. El borrador vive en el celular
  30 días. «Quiero vender» se activa solo al publicar por primera vez.
- Lo vendido se sigue viendo por su enlace y en el perfil, pero no al buscar. Lo pausado, solo su dueño.
- Una búsqueda nueva conserva solo el distrito. El distrito de quien no tiene cuenta va en una cookie y
  queda elegido al registrarse.
- El corazón de favoritos está solo dentro de la publicación, no en las tarjetas.
- `/ropa` es la portada de la ropa; las demás categorías van directo a sus resultados. La portada y los
  filtros solo ofrecen lo que tiene algo a la venta.
- Al vender ropa, el título marca solo la prenda, la talla, la marca y para quién es. El paso «Unos datos
  más» sale solo si la categoría pide datos.
- «Escribirle» ofrece preguntas listas. La cuenta se pide después de elegir y el mensaje se envía solo al
  volver. Las respuestas rápidas que ya se usaron no se repiten.
- Sin internet, el mensaje espera y sale al volver la señal. Si se cerró la página, queda guardado y no
  sale hasta tocar «Reintentar»: horas después, quizá ya no quiere decir eso.
- Un teléfono o un enlace nunca se bloquea: se advierte a los dos, y los avisos y correos no lo copian.
- Los avisos se ofrecen cuando ya hay algo que esperar: tras el primer mensaje o en su propia publicación.
  El navegador pregunta recién si toca «Sí, avísame», y «Ahora no» no se vuelve a preguntar. Se cambian en
  Perfil > Avisos, y salir de la cuenta los apaga en ese equipo.
- El correo sale tras 10 minutos sin leer, uno por hora como máximo. Si el servidor no tiene las claves, la
  app no ofrece avisos.
- Cambiar el nombre: `src/lib/marca.ts`, `supabase/templates/codigo.html`, los asuntos en
  `supabase/config.jsonc` y `npm run imagenes`.

## Convenciones

- Código, archivos y base de datos en español. Precios en céntimos; se muestran con `formatearPrecio`.
- `cacheComponents` está activo: cookies, `params` y datos sin caché van dentro de `<Suspense>`.
- Formularios: campos sin controlar (`defaultValue`, se leen al enviar) y botón apagado hasta que
  `useListo()` diga que sí. Así no se pierde lo escrito mientras carga con internet lento.
- `obtenerSesion()` lanza error si Supabase no responde. No tratar una caída como «sin cuenta».
- Todo destino `volver` pasa por `rutaInterna()`.
- La conexión en vivo se corta a cada rato: todo lo que dependa de ella reintenta solo. Sin internet,
  hasta `pedirClienteNavegador()` puede fallar.
- Validación con Zod en `validaciones.ts` y otra vez en la base. Si cambias una, cambia la otra.
- Fotos de productos: `album.ts` las prepara de a una y las sube en dos tamaños (`fotos.ts`).
- Áreas táctiles de 44 px, contraste AA, nada se corta a 320 px con letra al 130 %.

## Base de datos

- Cada tabla lleva RLS y permisos escritos a mano. Lo público y lo privado van en tablas separadas.
- Funciones de apoyo en el esquema `interno`. Las `security definer` llevan `set search_path = ''`.
- Usa `real` y no `numeric` en números que lee la app: en la demo, `numeric` llega como texto.
- Las categorías viven en la base, con su ícono y las palabras que las sugieren.
- Los datos que pide una categoría viven en `atributos` y `opciones`: para que otra pida los suyos se
  agregan filas, sin tocar código. El que se llama `tipo` dice qué es la cosa; `muestra` y `grupos`
  deciden qué tallas van con quién. Las reglas están en `revisarAtributos` y en
  `interno.revisar_atributos`: si cambias una, cambia la otra.
- Búsqueda: `buscar_publicaciones`. `interno.clave` escribe el texto como suena; si la cambias,
  `ejemplos.test.ts` comprueba que cada palabra de un título lleve a su publicación.
- Solo `interno.agregar_mensaje` inserta mensajes. Llegan en vivo con `realtime.send` al canal privado
  `persona:<id>`. `realtime.messages` es de Supabase: ahí solo se crea la política, nunca `alter table`.
- Resend descarta por 24 horas un correo con la misma clave: por eso lleva el número del primer mensaje sin
  leer (`avisar.ts`).
- `tipos.ts` se actualiza a mano con cada migración hasta enlazar el proyecto de la nube.

## Pruebas

- `tests/unidad`, `tests/base` (permisos y búsqueda) y `tests/navegador` (Edge, celular y escritorio).
- No hay Docker: `herramientas/supabase-local.mjs` imita a Supabase con una sola conexión y atiende
  los pedidos de uno en uno. Es solo para la demo y las pruebas.
- Dos pruebas no pueden usar la misma cuenta demo a la vez: un código nuevo anula el anterior.
- Compara `url.pathname`: `**/perfil` también coincide con `/entrar?volver=/perfil`.
- `caida.ts` apaga la base para todos; corre al final.
- `publicacion.spec.ts` elimina una publicación: pasa una sola vez por cada encendido del servidor.
- GitHub corre todo en cada cambio (`.github/workflows/revisar.yml`), con más tiempo de espera. Lo que
  falla se lee en la página de la corrida, sin iniciar sesión. Allá todo va más lento y en otro orden:
  para imitarlo, `CI=1`, `TZ=UTC` y solo cuatro núcleos.
- `npm run cronometro` mide la meta de 30 segundos para publicar: toma unos 20, y una prenda, 23. Con la
  laptop en batería marca unos 5 de más.
- Capturas y cronómetro van con el servidor recién encendido: las pruebas dejan productos.
- `chat.spec.ts` crea cuentas nuevas en cada prueba. `push.ts` imita los avisos del navegador.
- `publicarAlgo` necesita un título que sugiera su categoría: «Olla arrocera» sirve, «Tetera» no.
- No más de 8 navegadores a la vez: con 12 se satura el servidor y fallan pruebas sanas.
- Next.js conserva oculta la página anterior: busca dentro de `article` o con
  `filter({ visible: true })`.
- Para no compilar cada vez: `npm run servidor:pruebas` y, en otra ventana, `SERVIDOR_ENCENDIDO=1`.

## Pendiente

- Por probar: botón «Compartir», correos y avisos reales, Google real, un Android y un iPhone de verdad
  (sobre todo el teclado en el chat) y WhatsApp real.
- E: borrar cuenta, con sus fotos y sus chats para ambos; bloquear y reportar un chat; elegir a quién le
  vendió entre quienes le escribieron; borrar las fotos que se subieron y nunca se publicaron; tope de
  publicaciones y fotos por cuenta; Libro de Reclamaciones (leer antes los numerales 24.4 y 24.5 del DL
  1729); al terminar, quitar de `pagina-legal.tsx` la nota de lo que «aún no está activo».
- Antes de abrir: captcha al pedir el código, dominio propio, Resend y el reloj de los correos
  (`docs/guia-supabase.md`, pasos 6 a 8), planes de pago de Supabase y Vercel, abogado (incluidos los chats
  y la venta de ropa usada: `docs/revision-legal.md`) y búsqueda del nombre en Indecopi.
