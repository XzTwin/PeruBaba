// Muestra los avisos de mensajes nuevos aunque la app esté cerrada. No guarda páginas ni
// datos: es lo único que hace.

self.addEventListener("push", (evento) => {
  const { titulo, cuerpo, ruta, etiqueta } = evento.data.json();
  evento.waitUntil(
    self.registration.showNotification(titulo, {
      body: cuerpo,
      // Uno por conversación: el nuevo reemplaza al anterior.
      tag: etiqueta,
      renotify: true,
      icon: "/icono-192.png",
      badge: "/insignia.png",
      lang: "es-PE",
      data: { ruta },
    }),
  );
});

self.addEventListener("notificationclick", (evento) => {
  evento.notification.close();
  evento.waitUntil(abrir(new URL(evento.notification.data.ruta, self.location.origin).href));
});

async function abrir(direccion) {
  const ventanas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const abierta = ventanas.find((ventana) => ventana.url === direccion);
  return abierta ? abierta.focus() : self.clients.openWindow(direccion);
}
