/** Para quien navega con teclado: evita pasar por todo el menú en cada pantalla. */
export function SaltarAlContenido() {
  return (
    <a
      href="#contenido"
      className="sr-only z-50 rounded-full bg-foreground font-bold text-background focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:px-5 focus:py-3"
    >
      Saltar al contenido
    </a>
  );
}
