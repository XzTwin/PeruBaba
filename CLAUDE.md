@AGENTS.md

# PeruBaba

Marketplace peruano entre personas. Gana por **simplicidad y confianza**. Ante la duda, elige lo que
entienda más rápido alguien que nunca vendió por internet y usa un Android de gama media.
El pedido completo está en `docs/encargo.md`: léelo antes de empezar una fase.

## Cómo se trabaja

- Las cinco fases del encargo están listas: A base, registro y perfiles · B publicar y explorar · C ropa ·
  D chat · E ventas, reseñas, reportes, administrador y legal. Lo que falta está en «Pendiente». **Antes de
  empezar algo nuevo se espera el OK del usuario.**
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
- Hay avisos en el celular y por correo cuando llega un mensaje.
- La foto del DNI se borra al revisarla: quedan resultado, fecha y huella irreversible.
- El comprador confirma la compra antes de las reseñas. Existe «Lo vendí por otro lado».
- Al reportar un chat, el administrador ve solo una copia de los últimos mensajes.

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
- Un «No fui yo» se puede corregir; una compra confirmada ya no se deshace. Si quien vende no elige a nadie,
  no hay reseña: para una estafa está reportar.
- Quien está suspendido lee por qué en su perfil, y `/vender` lo lleva ahí. Los demás ven solo que lo está.
  Pedir que lo revisemos lleva al Libro de Reclamaciones. Nunca se dice quién reportó.
- Quien ya se verificó no puede cambiar su nombre: el sello dice que se comparó con su DNI.
- Bloquear corta los mensajes para los dos, pero no esconde publicaciones. No se le avisa a nadie.
- No hay página de ajustes. «Borrar mi cuenta» está al pie del Perfil y «Personas bloqueadas» sale solo si hay
  alguna. Borrar pide una confirmación; los demás ven «Cerró su cuenta» y quedan solo las estrellas.
- El Libro de Reclamaciones no pide cuenta. El plazo se cuenta sin descontar feriados: vence antes, nunca
  después.
- Topes para frenar programas: 50 publicaciones a la vez y 20 por día, 10 reportes por día, 5 intentos de
  verificarse por mes y 5 reclamos por correo al día.
- Cambiar el nombre: `src/lib/marca.ts`, `supabase/templates/codigo.html`, los asuntos en
  `supabase/config.jsonc` y `npm run imagenes`.

## Convenciones

- Código, archivos y base de datos en español. Precios en céntimos; se muestran con `formatearPrecio`.
- `cacheComponents` está activo: cookies, `params` y datos sin caché van dentro de `<Suspense>`.
- Formularios: campos sin controlar (`defaultValue`, se leen al enviar) y botón apagado hasta que
  `useListo()` diga que sí. Así no se pierde lo escrito mientras carga con internet lento.
- `obtenerSesion()` lanza error si Supabase no responde. No tratar una caída como «sin cuenta».
- Todo destino `volver` pasa por `rutaInterna()`.
- `updateTag` en una acción vuelve a dibujar la pantalla. Si esa pantalla ya no tiene sentido, como al borrar
  la cuenta, va dentro de `after()`.
- `crearClienteDeServicio()` se salta los permisos: solo para lo que el servidor hace por su cuenta (correos,
  avisos y limpieza), nunca para responder a lo que alguien pide.
- La conexión en vivo se corta a cada rato: todo lo que dependa de ella reintenta solo. Sin internet,
  hasta `pedirClienteNavegador()` puede fallar.
- Validación con Zod en `validaciones.ts` y otra vez en la base. Si cambias una, cambia la otra. Una regla
  entre dos campos lleva `when: () => true`: si no, calla mientras haya otro error.
- El validador pesa 34 KB: no se importa en la publicación, los perfiles ni el chat. Las ventanas que casi
  nadie abre, como reportar o dejar una reseña, van con `alAbrir()` y se descargan al abrirlas.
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
- Lo que solo puede un administrador lo decide la base: `soy_administrador()` va dentro de cada función. Se
  nombran por SQL (`docs/guia-supabase.md`, paso 8).
- `resolverVerificacion` (`verificar.ts`) es la única puerta al sello: ahí se conecta un servicio de verdad.
- Al borrar una cuenta van primero los archivos y después `borrar_mi_cuenta`: la base no puede borrarlos.
- En la nube, las políticas de `storage.objects` se pueden crear, cambiar y quitar, pero no renombrar.
- `tipos.ts` se actualiza a mano con cada migración hasta enlazar el proyecto de la nube.

## Pruebas

- `tests/unidad`, `tests/base` (permisos y búsqueda) y `tests/navegador` (Edge, celular y escritorio).
- No hay Docker: `herramientas/supabase-local.mjs` imita a Supabase con una sola conexión y atiende
  los pedidos de uno en uno. Es solo para la demo y las pruebas.
- Toda pantalla o panel nuevo pasa por `revisarPantalla` (`revisar.ts`): contraste, nombres, 44 px y, en el
  celular, 320 px con la letra al 130 %.
- Si el botón de un panel se llama igual que el que lo abre, búscalo dentro de `getByRole("dialog")`.
- El Supabase local tiene puertas para probar: `/buzon`, `/cortar` y `/devolver`, `/nombrar-administrador` y
  `/limpiar`, que corre la limpieza diaria.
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
- No más de 8 navegadores a la vez: con 12 se satura el servidor y fallan pruebas sanas. En esta laptop, en
  los núcleos rápidos: `(Get-Process -Id $PID).ProcessorAffinity = [IntPtr]0xFFF` antes de correrlas.
- Next.js conserva oculta la página anterior: busca dentro de `article` o con
  `filter({ visible: true })`.
- Para no compilar cada vez: `npm run servidor:pruebas` y, en otra ventana, `SERVIDOR_ENCENDIDO=1`.

## Pendiente

- Por probar: botón «Compartir», correos y avisos reales, Google real, borrar una cuenta en el Supabase de la
  nube, un Android y un iPhone de verdad (sobre todo el teclado en el chat) y WhatsApp real.
- Antes de abrir: captcha al pedir el código y en el Libro de Reclamaciones, que envía una copia al correo que
  le escriban; los datos de la empresa en `legal.ts`; dominio propio, Resend y los relojes
  (`docs/guia-supabase.md`, pasos 6 a 9); planes de pago de Supabase y Vercel; abogado
  (`docs/revision-legal.md`) y búsqueda del nombre en Indecopi.
- Los textos legales prometen avisar en la app antes de un cambio importante: ese aviso falta construirlo.
- Límites conocidos: una foto del DNI no prueba quién la envía, y dos cuentas de una misma persona podrían
  reseñarse entre ellas. Lo segundo se corrige al reportarlo.
