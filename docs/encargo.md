# El encargo original

Tal como se pidió el 23 de diciembre de 2026. Lo que cambió después está en `CLAUDE.md`.

---

Vas a construir PeruBaba (nombre provisional), un marketplace peruano de compra-venta entre personas.

POR QUÉ EXISTE
En Perú la gente vende sus cosas por Facebook Marketplace, que es desordenado y tiene muchas estafas, o por Mercado Libre, que es pesado para quien solo quiere vender una lámpara o ropa usada. PeruBaba gana por dos cosas: simplicidad y confianza. Cuando dudes entre dos soluciones, elige la que entienda más rápido alguien que nunca ha vendido por internet y usa un celular Android de gama media.

La prioridad absoluta es la experiencia de usuario. Prefiero menos funciones muy bien resueltas que muchas a medias.

STACK
Next.js (App Router), TypeScript, Tailwind, shadcn/ui y Supabase (auth, Postgres, storage, realtime). Versiones estables actuales. Mobile-first y también cuidado en escritorio. Español de Perú, tuteo, precios en soles (S/). Trabajo en Windows con VS Code.

USUARIOS
- Una sola cuenta para comprar y vender. Registro con email o Google.
- Se puede explorar sin cuenta. Se pide registro solo al escribir a un vendedor, guardar un favorito o publicar, y luego se vuelve a lo que la persona estaba haciendo.
- "Quiero vender" se activa desde el perfil o la primera vez que toca "Vender", sin trámites extra.
- Perfil público: foto, nombre, distrito, estrellas, reseñas, tiempo de respuesta y sello "Verificado".
- Verificación: la persona envía su DNI y un administrador lo aprueba a mano. El DNI es un dato privado: nunca aparece en el perfil ni en respuestas públicas de la API. Deja el punto de integración listo para un servicio de verificación real.

PUBLICAR
Meta: publicar en menos de 30 segundos desde el celular, con las fotos ya tomadas.
- Primero las fotos (hasta 8, con vista previa, reordenar y compresión antes de subir). Después título, precio, categoría y estado. El distrito viene del perfil y la descripción es opcional.
- Pocos pasos, barra de progreso y borrador guardado si la persona sale.
- Estados: Nuevo, Como nuevo, Buen estado, Con detalles. Cada uno con una frase que explique qué significa. "Con detalles" pide describir el detalle y sugiere una foto de él, porque la honestidad sobre el estado es parte del producto.
- El vendedor puede editar, pausar, eliminar y marcar como vendido.

CATEGORÍAS
- Ropa y moda es una sección aparte, con portada y navegación propias: género, tipo de prenda, talla, marca y estado. Al publicar ropa se piden esos datos.
- Las demás: Hogar y decoración, Tecnología, Muebles, Deportes, Bebés y niños, Libros, Vehículos y accesorios, Otros.
- Las categorías y sus atributos viven en la base de datos, para agregar nuevas sin tocar código.

EXPLORAR
- Inicio con buscador protagonista, categorías con íconos, "Cerca de ti" según distrito y publicaciones recientes.
- Tarjetas con foto grande, precio destacado, título, distrito y estado.
- Búsqueda que tolere tildes y errores simples. Filtros por precio, estado y distrito, más orden. Los filtros quedan en la URL para poder compartirla.
- Detalle con galería, vendedor, consejos de seguridad y botón de chat siempre visible en móvil. Vista previa correcta al compartir por WhatsApp.
- Favoritos.

CHAT
- En tiempo real, una conversación por comprador y publicación, con la foto y el precio del producto arriba.
- Respuestas rápidas para el comprador: "¿Sigue disponible?", "¿Cuál es el precio final?", "¿Dónde hacemos la entrega?". Y para el vendedor: "Sí, sigue disponible", "Ya se vendió".
- Indicador de visto y contador de no leídos.
- Si un mensaje incluye un teléfono o un link externo, muestra un aviso de seguridad sin bloquear el mensaje.

CONFIANZA Y LEGAL
- Al marcar como vendido, el vendedor elige al comprador entre sus chats. Solo ellos dos pueden dejarse reseña, una por venta.
- Reportar publicaciones y usuarios, y bloquear usuarios.
- Panel de administrador sencillo para revisar verificaciones, reportes y reclamos.
- Consejos de compra segura donde sirven (detalle y chat): lugares públicos, revisar antes de pagar, no adelantar dinero a desconocidos.
- Términos y condiciones, Política de privacidad (Ley 29733) y Libro de Reclamaciones virtual con formulario funcional. Marca los textos legales como "BORRADOR: requiere revisión legal".

DISEÑO
- Limpio, cálido y con personalidad propia. No debe parecer una plantilla genérica de shadcn ni una copia de Mercado Libre. Evita degradados morados, tarjetas dentro de tarjetas y clichés turísticos del Perú.
- Un color de marca fuerte usado con intención, tipografía muy legible y bastante aire. Las fotos de los productos son las protagonistas.
- Barra inferior en móvil: Inicio, Buscar, Vender (+), Mensajes, Perfil.
- Cada pantalla tiene resueltos sus estados de carga, vacío, error y éxito. Los mensajes dicen qué pasó y qué hacer.
- Microanimaciones breves que respeten "reducir movimiento". Contraste AA y áreas táctiles de al menos 44 px.

SEGURIDAD
- Row Level Security en todas las tablas y en storage: cada quien edita solo lo suyo y solo los participantes leen un chat.
- Validación también en el servidor. Las claves van en .env.local, nunca en el código ni en git.

FUERA DEL MVP
Pagos dentro de la app, comisiones, delivery, app nativa, subastas y publicidad. No los construyas. Si una decisión de hoy los complicaría mañana, avísame.

CÓMO TRABAJAR
1. Antes de programar, preséntame en lenguaje simple: sitemap, flujos de comprar y vender, esquema de base de datos y arquitectura. Incluye dos direcciones visuales distintas (color, tipografía y estilo) y recomienda una. Dime también qué cambiarías de este plan. Espera mi OK.
2. Después construye por fases:
   a. Base visual, registro y perfiles
   b. Publicar y explorar
   c. Sección de ropa
   d. Chat
   e. Ventas, reseñas, reportes, administrador y páginas legales
3. Dentro de cada fase avanza sin preguntarme detalles menores: decide tú y cuéntamelo al final. Pregúntame solo si cambia el producto, cuesta dinero o no se puede deshacer.
4. Una fase está terminada cuando compila sin errores, los flujos principales tienen pruebas y la recorriste en el navegador a 375 px y en escritorio, corrigiendo lo que se vea mal. Si algo no pudiste probar, dímelo.
5. Al cerrar cada fase haz un commit, resume qué hay de nuevo y cómo probarlo, y espera mi OK para seguir.
6. Cuando necesites algo mío, como crear el proyecto de Supabase o activar Google, guíame paso a paso.

Incluye datos de prueba realistas de Lima (distritos, precios y productos creíbles), un README para correrlo localmente y un CLAUDE.md con las decisiones y convenciones del proyecto.

Empieza por el paso 1.
