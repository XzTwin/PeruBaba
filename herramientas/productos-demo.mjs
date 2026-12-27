// Publicaciones de mentira para la demo y las pruebas. Las personas que venden
// están en supabase/seed.sql; los productos los dibuja dibujos.mjs.

import sharp from "sharp";

import { dibujar } from "./dibujos.mjs";

const VENDEDORES = {
  rosa: "d0000000-0000-4000-8000-000000000001",
  luis: "d0000000-0000-4000-8000-000000000002",
  carla: "d0000000-0000-4000-8000-000000000003",
  jose: "d0000000-0000-4000-8000-000000000004",
  diego: "d0000000-0000-4000-8000-000000000006",
  yesenia: "d0000000-0000-4000-8000-000000000007",
  ana: "d0000000-0000-4000-8000-000000000009",
  fiorella: "d0000000-0000-4000-8000-000000000010",
};

const ARENA = ["#e7ddd0", "#cbb9a2"];
const CELESTE = ["#dfe7e8", "#b7c7ca"];
const ROSADO = ["#f0dfda", "#d8bcb3"];
const LILA = ["#e5e1ec", "#c4bdd4"];
const CREMA = ["#efe9d6", "#d3c8a6"];

const PARADA = [960, 1280];
const ECHADA = [1280, 960];

// horas: hace cuánto se publicó. tomas: qué fotos tiene (ver dibujar).
const PRODUCTOS = [
  {
    de: "yesenia", titulo: "Juego de ollas, 2 piezas", soles: 75, categoria: "hogar", estado: "buen-estado", horas: 1,
    descripcion: "Una grande de 6 litros y una chica. No se pega la comida.",
    dibujo: "ollas", colores: ["#b9443c", "#c9ccd1"], fondo: "mesa", pared: CREMA,
  },
  {
    de: "carla", titulo: "Zapatillas de lona azules, talla 39", soles: 65, categoria: "ropa", estado: "como-nuevo", horas: 2,
    atributos: { genero: ["mujer"], tipo: ["zapatillas"], talla: ["calzado-39"], marca: ["converse"] },
    descripcion: "Las usé tres veces. Me quedan chicas.",
    dibujo: "zapatillas", colores: ["#35608a"], pared: ROSADO, tomas: [0, 2, 1],
  },
  {
    de: "rosa", titulo: "Lámpara de mesa azul", soles: 65, categoria: "hogar", estado: "como-nuevo", horas: 3,
    descripcion: "Da una luz cálida, buena para leer de noche. Va con su foco LED.\n\nMide 45 cm de alto.",
    dibujo: "lampara", tomas: [0, 1, 2],
  },
  {
    de: "luis", titulo: "Laptop de 14 pulgadas, 8 GB de RAM", soles: 850, categoria: "tecnologia", estado: "buen-estado", horas: 4,
    descripcion: "Sirve para trabajar y estudiar. Disco sólido de 256 GB. La batería dura unas 4 horas.\n\nVa con cargador. La puedes probar antes de pagar.",
    dibujo: "laptop", colores: ["#4c6f9c"], fondo: "mesa", pared: CELESTE, medida: ECHADA, tomas: [0, 2],
  },
  {
    de: "diego", titulo: "Bicicleta montañera aro 26", soles: 420, categoria: "deportes", estado: "buen-estado", horas: 5,
    descripcion: "21 velocidades. Le cambié los frenos en octubre y está recién engrasada.\n\nPuedes dar una vuelta antes de decidir.",
    dibujo: "bicicleta", tomas: [0, 2, 1],
  },
  {
    de: "ana", titulo: "Silla de oficina con ruedas", soles: 180, categoria: "muebles", estado: "como-nuevo", horas: 6,
    descripcion: "Se regula la altura. La usé tres meses, cuando trabajaba en casa.",
    dibujo: "sillaOficina", colores: ["#3d4654"], pared: LILA,
  },
  {
    de: "jose", titulo: "Ventilador de pedestal, 3 velocidades", soles: 85, categoria: "hogar", estado: "buen-estado", horas: 7,
    descripcion: "Listo para el verano. Gira y casi no hace ruido.",
    dibujo: "ventilador", colores: ["#6fa3b8"], pared: CREMA,
  },
  {
    de: "carla", titulo: "Casaca de jean, talla M", soles: 70, categoria: "ropa", estado: "buen-estado", horas: 8,
    atributos: { genero: ["mujer"], tipo: ["casacas"], talla: ["m"] },
    descripcion: "Corte recto. Le queda bien a una M o a una L. Sin manchas.",
    dibujo: "casaca",
  },
  {
    de: "rosa", titulo: "Coche de bebé plegable", soles: 220, categoria: "bebes", estado: "buen-estado", horas: 9,
    descripcion: "Se pliega con una mano y entra en la maletera. Las telas se sacan y se lavan.",
    dibujo: "coche", colores: ["#4a5f7a"], pared: ROSADO,
  },
  {
    de: "diego", titulo: "Escritorio de melamina con dos cajones", soles: 230, categoria: "muebles", estado: "buen-estado", horas: 10,
    descripcion: "Mide 120 x 60 cm. Te lo entrego desarmado, con todos sus tornillos. No incluye lo que está encima.",
    dibujo: "escritorio", colores: ["#cfa474"], pared: CELESTE, medida: ECHADA,
  },
  {
    de: "carla", titulo: "Cinco novelas por el precio de dos", soles: 45, categoria: "libros", estado: "buen-estado", horas: 11,
    descripcion: "De misterio y romance. Completas y sin subrayar.",
    dibujo: "libros", colores: ["#8d3230", "#35608a"], fondo: "mesa", pared: ARENA,
  },
  {
    de: "fiorella", titulo: "Licuadora con vaso de vidrio", soles: 90, categoria: "hogar", estado: "como-nuevo", horas: 12,
    descripcion: "La compré en mayo y casi no la uso. Va en su caja.",
    dibujo: "licuadora", colores: ["#b3261e"], fondo: "mesa", pared: CREMA,
  },
  {
    de: "diego", titulo: "Guitarra acústica con funda", soles: 260, categoria: "otros", estado: "como-nuevo", horas: 14,
    descripcion: "Suena muy bien. Le puse cuerdas nuevas. Buena para empezar.",
    dibujo: "guitarra", colores: ["#c98a45", "#8a5422"], pared: ARENA,
  },
  {
    de: "yesenia", titulo: "Pelota de fútbol número 5", soles: 35, categoria: "deportes", estado: "como-nuevo", horas: 15,
    dibujo: "pelota", colores: ["#26282c"], fondo: "parque", tomas: [0],
  },
  {
    de: "fiorella", titulo: "Vestido con lunares, talla S", soles: 45, categoria: "ropa", estado: "como-nuevo", horas: 16,
    atributos: { genero: ["mujer"], tipo: ["vestidos"], talla: ["s"] },
    descripcion: "Fresco y con vuelo. Lo usé en un cumpleaños.",
    dibujo: "vestido", colores: ["#b8405e"], fondo: "tela", pared: LILA,
  },
  {
    de: "jose", titulo: "Casco integral rojo, talla L", soles: 130, categoria: "vehiculos", estado: "como-nuevo", horas: 18,
    descripcion: "Nunca se cayó. La mica está limpia.",
    dibujo: "casco", colores: ["#b3261e"], fondo: "mesa", pared: CELESTE,
  },
  {
    de: "ana", titulo: "iPhone 11 de 64 GB", soles: 780, categoria: "tecnologia", estado: "con-detalles", horas: 20,
    detalle: "La batería está al 79 % y hay una raya fina en la pantalla.",
    descripcion: "Libre para cualquier operador. Va con cargador y funda.",
    dibujo: "celular", colores: ["#5a4b8a"], fondo: "tela", pared: CREMA, tomas: [0, 1, 3],
  },
  {
    de: "fiorella", titulo: "Estante de madera de 4 niveles", soles: 160, categoria: "muebles", estado: "buen-estado", horas: 22,
    descripcion: "Mide 1.80 m de alto. Es firme. No incluye los libros ni los adornos.",
    dibujo: "estante", colores: ["#a9743f"], pared: CELESTE,
  },
  {
    de: "ana", titulo: "Sillón de un cuerpo", soles: 280, categoria: "muebles", estado: "con-detalles", horas: 26,
    detalle: "El tapiz está roto en un brazo. Se ve en la foto.",
    descripcion: "Cómodo y firme. Mide 85 cm de ancho. Entra en una camioneta.",
    dibujo: "sillon", tomas: [0, 2],
  },
  {
    de: "jose", titulo: "Moto de 150 cc con papeles al día", soles: 4200, categoria: "vehiculos", estado: "buen-estado", horas: 27,
    descripcion: "Año 2021, 18 mil kilómetros. SOAT y revisión técnica vigentes.\n\nSe revisa con tu mecánico, sin apuro.",
    dibujo: "moto", colores: ["#b3261e"], fondo: "vereda", pared: ARENA, medida: ECHADA, tomas: [0, 2, 1],
  },
  {
    de: "luis", titulo: "Televisor de 43 pulgadas", soles: 620, categoria: "tecnologia", estado: "buen-estado", horas: 28,
    descripcion: "Con control remoto y base. No incluye el mueble. Se prueba antes de pagar.",
    dibujo: "televisor", colores: ["#35608a"], pared: LILA, medida: ECHADA, tomas: [0, 2],
  },
  {
    de: "ana", titulo: "Espejo redondo con marco de madera", soles: 110, categoria: "hogar", estado: "nuevo", horas: 30,
    descripcion: "60 cm de diámetro. Lo compré y no entró en la pared.",
    dibujo: "espejo", colores: ["#b98552"], pared: ROSADO,
  },
  {
    de: "yesenia", titulo: "Mancuernas de 5 kg, el par", soles: 90, categoria: "deportes", estado: "buen-estado", horas: 32,
    dibujo: "mancuernas", colores: ["#8f0d4c"], pared: CELESTE, medida: ECHADA, tomas: [0],
  },
  {
    de: "carla", titulo: "Mochila verde para laptop", soles: 55, categoria: "ropa", estado: "buen-estado", horas: 34,
    atributos: { genero: ["mujer", "hombre"], tipo: ["carteras"], marca: ["totto"] },
    descripcion: "Entra una laptop de 15 pulgadas. Los cierres corren bien.",
    dibujo: "mochila", colores: ["#3f6f5f", "#26463c"], pared: ARENA,
  },
  {
    de: "diego", titulo: "Tabla de surf de 6 pies", soles: 690, categoria: "deportes", estado: "con-detalles", horas: 40,
    detalle: "Tiene dos reparaciones chicas en la punta. No le entra agua.",
    descripcion: "Buena para quien ya se para solo. Va con quillas.",
    dibujo: "surf", colores: ["#2f8fa3", "#f0b45c"], fondo: "vereda", pared: CELESTE, tomas: [0, 1],
  },
  {
    de: "luis", titulo: "Audífonos inalámbricos con estuche", soles: 120, categoria: "tecnologia", estado: "como-nuevo", horas: 44,
    descripcion: "Me regalaron otros. La carga dura todo el día.",
    dibujo: "audifonos", colores: ["#3f6f8f"], fondo: "mesa", pared: CREMA, tomas: [0, 2],
  },
  {
    de: "fiorella", titulo: "Vestido de fiesta azul, talla M", soles: 120, categoria: "ropa", estado: "nuevo", horas: 48,
    atributos: { genero: ["mujer"], tipo: ["vestidos"], talla: ["m"], marca: ["mango"] },
    descripcion: "Todavía tiene la etiqueta. Al final no hubo fiesta.",
    dibujo: "vestido", colores: ["#2f4a78"], fondo: "tela", pared: ARENA,
  },
  {
    de: "yesenia", titulo: "Planta grande en maceta de barro", soles: 40, categoria: "hogar", estado: "buen-estado", horas: 50,
    descripcion: "Mide casi un metro. Se riega una vez por semana y no necesita sol directo.",
    dibujo: "planta", colores: ["#c96f4a"], pared: CREMA, tomas: [0],
  },
  {
    de: "rosa", titulo: "Cuna de madera blanca", soles: 320, categoria: "bebes", estado: "buen-estado", horas: 55,
    descripcion: "Mide 120 x 60 cm. Va con colchón y móvil. Mi hija ya duerme en cama.",
    dibujo: "cuna", colores: ["#f3ede4"], pared: LILA, medida: ECHADA,
  },
  {
    de: "jose", titulo: "Dos llantas aro 15 con sus aros", soles: 450, categoria: "vehiculos", estado: "buen-estado", horas: 60,
    descripcion: "Les queda más de la mitad de la cocada.",
    dibujo: "llantas", fondo: "vereda", pared: ARENA, tomas: [0],
  },
  {
    de: "luis", titulo: "Celular de 128 GB en su caja", soles: 550, categoria: "tecnologia", estado: "como-nuevo", horas: 65,
    descripcion: "Libre. Siempre tuvo mica y funda. Con boleta de compra.",
    dibujo: "celular", colores: ["#2c6e7a"], fondo: "tela", pared: ROSADO,
  },
  {
    de: "luis", titulo: "Mando azul para PS4", soles: 110, categoria: "tecnologia", estado: "con-detalles", horas: 70,
    detalle: "La palanca izquierda se mueve sola de vez en cuando.",
    dibujo: "mando", colores: ["#2f4f86"], fondo: "tela", pared: CELESTE, medida: ECHADA, tomas: [0, 1],
  },
  {
    de: "jose", titulo: "Ropero de dos puertas", soles: 340, categoria: "muebles", estado: "buen-estado", horas: 72,
    descripcion: "Con un cajón grande abajo. Se desarma para llevarlo. Mide 1.90 m de alto.",
    dibujo: "ropero", colores: ["#a87a4d"], pared: CREMA,
  },
  {
    de: "ana", titulo: "Auto sedán 2012, único dueño", soles: 19500, categoria: "vehiculos", estado: "buen-estado", horas: 75,
    descripcion: "Mecánico, 96 mil kilómetros. Mantenimientos con factura. Papeles en regla y sin papeletas.",
    dibujo: "carro", colores: ["#7f97a8"], fondo: "vereda", pared: CREMA, medida: ECHADA, tomas: [0, 2, 1],
  },
  {
    de: "luis", titulo: "Libros para el examen de admisión", soles: 60, categoria: "libros", estado: "buen-estado", horas: 80,
    descripcion: "Cinco libros de letras y números. Algunas hojas tienen apuntes a lápiz.",
    dibujo: "libros", colores: ["#2f6f73", "#a3552f"], fondo: "mesa", pared: LILA,
  },
  {
    de: "yesenia", titulo: "Mochila escolar morada", soles: 35, categoria: "ropa", estado: "buen-estado", horas: 90,
    atributos: { genero: ["nina"], tipo: ["carteras"] },
    dibujo: "mochila", colores: ["#6b4a86", "#46305c"], pared: ROSADO, tomas: [0],
  },
  {
    de: "carla", titulo: "Comedor de madera para dos", soles: 480, categoria: "muebles", estado: "buen-estado", horas: 96,
    descripcion: "Mesa y dos sillas. Bueno para un departamento chico.",
    dibujo: "comedor", colores: ["#5f7d6a"], pared: ARENA, medida: ECHADA,
  },
  {
    de: "rosa", titulo: "Máquina de coser antigua", soles: 380, categoria: "hogar", estado: "con-detalles", horas: 100,
    detalle: "La faja está gastada y hay que cambiarla.",
    descripcion: "Era de mi mamá. Cose bien telas gruesas.",
    dibujo: "costura", colores: ["#2b2d31"], fondo: "mesa", pared: ROSADO, medida: ECHADA, tomas: [0, 1],
  },
  {
    de: "ana", titulo: "Cuentos para niños, 5 libros", soles: 25, categoria: "libros", estado: "buen-estado", horas: 110,
    dibujo: "libros", colores: ["#c2553f", "#d9a441"], fondo: "mesa", pared: CELESTE, tomas: [0],
  },
  {
    de: "fiorella", titulo: "Skate completo para empezar", soles: 95, categoria: "deportes", estado: "buen-estado", horas: 120,
    descripcion: "Rueda bien. La lija está casi entera.",
    dibujo: "skate", colores: ["#d2693c"], fondo: "vereda", pared: ROSADO, medida: ECHADA, tomas: [0, 2],
  },
  {
    de: "rosa", titulo: "Carrito y bloques de madera", soles: 30, categoria: "bebes", estado: "buen-estado", horas: 130,
    descripcion: "Para niños de 2 años a más. Sin piezas chicas.",
    dibujo: "juguetes", pared: CREMA, medida: ECHADA, tomas: [0],
  },
  {
    de: "rosa", titulo: "Ventilador de mesa blanco", soles: 50, categoria: "hogar", estado: "buen-estado", horas: 300,
    dibujo: "ventilador", colores: ["#d9cfc0"], pared: LILA, tomas: [0], vendidaHace: 200,
  },
  {
    de: "diego", titulo: "Skate negro con ruedas nuevas", soles: 140, categoria: "deportes", estado: "como-nuevo", horas: 400,
    dibujo: "skate", colores: ["#33363d"], fondo: "vereda", pared: CREMA, medida: ECHADA, tomas: [0], vendidaHace: 90,
  },
  {
    de: "luis", titulo: "Laptop antigua para repuestos", soles: 150, categoria: "tecnologia", estado: "con-detalles", horas: 500,
    detalle: "No enciende. La pantalla y el teclado están bien.",
    dibujo: "laptop", colores: ["#6b6f76"], fondo: "mesa", pared: ARENA, medida: ECHADA, tomas: [0], pausada: true,
  },
  {
    de: "carla", titulo: "Polo básico blanco, talla M", soles: 25, categoria: "ropa", estado: "nuevo", horas: 13,
    atributos: { genero: ["mujer", "hombre"], tipo: ["polos"], talla: ["m"], marca: ["topitop"] },
    descripcion: "De algodón. Tengo tres iguales, el precio es por uno.",
    dibujo: "polo", colores: ["#f7f4ef"], fondo: "tela", pared: CELESTE,
  },
  {
    de: "diego", titulo: "Jean Levi's azul, talla 32", soles: 110, categoria: "ropa", estado: "buen-estado", horas: 17,
    atributos: { genero: ["hombre"], tipo: ["pantalones"], talla: ["num-32"], marca: ["levis"] },
    descripcion: "Corte recto. Subí de talla y ya no me cierra.",
    dibujo: "jean", colores: ["#3f628c"], fondo: "tela", pared: ARENA,
  },
  {
    de: "ana", titulo: "Botines de cuero marrones, talla 37", soles: 95, categoria: "ropa", estado: "buen-estado", horas: 19,
    atributos: { genero: ["mujer"], tipo: ["botas"], talla: ["calzado-37"], marca: ["platanitos"] },
    descripcion: "Taco bajo, cómodos para caminar. Les cambié la suela en agosto.",
    dibujo: "botin", colores: ["#8a5233"], pared: CREMA,
  },
  {
    de: "yesenia", titulo: "Vestido de niña con flores, talla 6", soles: 30, categoria: "ropa", estado: "como-nuevo", horas: 21,
    atributos: { genero: ["nina"], tipo: ["vestidos"], talla: ["edad-6"] },
    descripcion: "Mi hija creció y solo se lo puso dos veces.",
    dibujo: "vestido", colores: ["#d98aa0"], fondo: "tela", pared: CREMA,
  },
  {
    de: "diego", titulo: "Polera gris con capucha, talla L", soles: 60, categoria: "ropa", estado: "buen-estado", horas: 23,
    atributos: { genero: ["hombre"], tipo: ["poleras"], talla: ["l"], marca: ["adidas"] },
    descripcion: "Abriga bien. Sin bolitas ni manchas.",
    dibujo: "polera", colores: ["#8b9097"], fondo: "tela", pared: LILA,
  },
  {
    de: "rosa", titulo: "Cartera de cuero marrón", soles: 120, categoria: "ropa", estado: "como-nuevo", horas: 25,
    atributos: { genero: ["mujer"], tipo: ["carteras"], marca: ["renzo-costa"] },
    descripcion: "Cuero de verdad. Tiene tres divisiones y un bolsillo con cierre.",
    dibujo: "cartera", colores: ["#9a5d34", "#6f3f20"], fondo: "mesa", pared: CELESTE,
  },
  {
    de: "rosa", titulo: "Enterizo de bebé con osito, 3 a 6 meses", soles: 18, categoria: "ropa", estado: "como-nuevo", horas: 29,
    atributos: { genero: ["bebe"], tipo: ["vestidos"], talla: ["meses-3-6"], marca: ["carters"] },
    descripcion: "De algodón, con broches. Lavado y listo para usar.",
    dibujo: "enterizo", colores: ["#f3ead9", "#c98a5e"], fondo: "tela", pared: CELESTE,
  },
  {
    de: "luis", titulo: "Cortaviento rojo con negro, talla XL", soles: 130, categoria: "ropa", estado: "como-nuevo", horas: 31,
    atributos: { genero: ["hombre"], tipo: ["casacas"], talla: ["xl"], marca: ["columbia"] },
    descripcion: "No pasa el agua. Lo compré para un viaje a Huaraz.",
    dibujo: "cortaviento", colores: ["#b3261e", "#2b2d31"], pared: CREMA,
  },
  {
    de: "fiorella", titulo: "Tacos negros, talla 36", soles: 45, categoria: "ropa", estado: "como-nuevo", horas: 36,
    atributos: { genero: ["mujer"], tipo: ["zapatos"], talla: ["calzado-36"] },
    descripcion: "Los usé una noche. El taco mide 7 cm.",
    dibujo: "taco", colores: ["#26242a"], pared: ROSADO,
  },
  {
    de: "yesenia", titulo: "Zapatillas rojas de niño, talla 28", soles: 35, categoria: "ropa", estado: "buen-estado", horas: 38,
    atributos: { genero: ["nino"], tipo: ["zapatillas"], talla: ["calzado-28"], marca: ["puma"] },
    descripcion: "Les queda bastante uso. Los pasadores son nuevos.",
    dibujo: "zapatillas", colores: ["#b3261e"], pared: CELESTE,
  },
  {
    de: "rosa", titulo: "Chompa de alpaca, talla M", soles: 85, categoria: "ropa", estado: "buen-estado", horas: 42,
    atributos: { genero: ["mujer"], tipo: ["poleras"], talla: ["m"] },
    descripcion: "Tejida a mano en Puno. Abriga mucho y no pica.",
    dibujo: "chompa", colores: ["#a8483c", "#e8c583"], fondo: "tela", pared: CREMA,
  },
  {
    de: "jose", titulo: "Camisa celeste de vestir, talla L", soles: 40, categoria: "ropa", estado: "buen-estado", horas: 46,
    atributos: { genero: ["hombre"], tipo: ["camisas"], talla: ["l"], marca: ["john-holden"] },
    descripcion: "La usaba para la oficina. Va planchada.",
    dibujo: "camisa", colores: ["#9fc0dc"], pared: LILA,
  },
  {
    de: "carla", titulo: "Falda verde con pliegues, talla S", soles: 35, categoria: "ropa", estado: "con-detalles", horas: 52,
    atributos: { genero: ["mujer"], tipo: ["shorts"], talla: ["s"], marca: ["zara"] },
    detalle: "Le falta el broche de la cintura. El cierre funciona bien.",
    dibujo: "falda", colores: ["#3f6f5f"], fondo: "tela", pared: ROSADO, tomas: [0],
  },
  {
    de: "diego", titulo: "Gorra negra ajustable", soles: 20, categoria: "ropa", estado: "como-nuevo", horas: 58,
    atributos: { genero: ["mujer", "hombre"], tipo: ["accesorios"], marca: ["dunkelvolk"] },
    dibujo: "gorra", colores: ["#2f3238"], fondo: "mesa", pared: ARENA, medida: ECHADA, tomas: [0],
  },
];

const sinFondo = { colores: [], fondo: "madera", pared: ARENA };

/**
 * Guarda las publicaciones en la base y devuelve cómo dibujar cada foto. Se
 * dibujan recién cuando alguien las mira, para que la demo encienda rápido.
 */
export async function sembrarProductos(sql) {
  const fotos = new Map();
  const filas = PRODUCTOS.map((producto, i) => {
    const vendedor = VENDEDORES[producto.de];
    const [ancho, alto] = producto.medida ?? PARADA;
    const numero = String(i + 1).padStart(3, "0");
    const nombres = (producto.tomas ?? [0, 1]).map((toma) => {
      const nombre = `d1000000-0000-4000-9000-00000000${numero}${toma}_${ancho}x${alto}`;
      const dibujo = { ...sinFondo, ...producto };
      fotos.set(`${vendedor}/${nombre}.jpg`, () => fotografiar(dibujo, toma, ancho, alto));
      fotos.set(`${vendedor}/${nombre}-mini`, () => fotografiar(dibujo, toma, ancho / 2, alto / 2));
      return nombre;
    });
    const situacion = producto.vendidaHace ? "vendida" : producto.pausada ? "pausada" : "activa";
    return { ...producto, numero, vendedor, nombres, situacion };
  });

  for (const fila of filas) {
    await sql(
      `insert into public.publicaciones (
         codigo, vendedor_id, titulo, descripcion, precio_centimos, categoria_id, atributos, estado,
         detalle, fotos, situacion, publicada_en, vendida_en
       ) values (
         $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11,
         now() - make_interval(hours => $12), now() - make_interval(hours => $13)
       )`,
      [
        `dem2${fila.numero.replace(/0/g, "a").replace(/1/g, "b")}x`,
        fila.vendedor, fila.titulo, fila.descripcion ?? null, fila.soles * 100, fila.categoria,
        fila.atributos ?? {}, fila.estado, fila.detalle ?? null, fila.nombres, fila.situacion,
        fila.horas, fila.vendidaHace ?? null,
      ],
    );
  }
  await sql(
    `insert into storage.objects (bucket_id, name, owner, owner_id)
     select 'publicaciones', ruta, split_part(ruta, '/', 1)::uuid, split_part(ruta, '/', 1)
     from unnest($1::text[]) as ruta`,
    [[...fotos.keys()]],
  );
  return fotos;
}

async function fotografiar(producto, toma, ancho, alto) {
  const datos = await sharp(Buffer.from(dibujar(producto, toma, ancho, alto)))
    .jpeg({ quality: 80, mozjpeg: true })
    .toBuffer();
  return { datos: new Uint8Array(datos), tipo: "image/jpeg" };
}
