// Lo que se le pide a cada pantalla, se llegue a ella como se llegue.
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

import { quieta } from "./ayudas";

/** Contraste, nombres para lectores de pantalla, desborde y tamaño para el dedo. */
export async function revisarPantalla(page: Page, ruta: string) {
  await expect(page.getByLabel("Cargando")).toHaveCount(0);
  // Un aviso que se está yendo a mitad de la revisión daría un contraste falso.
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(0);
  await quieta(page);

  const { violations } = await new AxeBuilder({ page }).analyze();
  expect.soft(
    violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
    `accesibilidad en ${ruta}`,
  ).toEqual([]);

  const { sobra, chicos } = await page.evaluate(() => {
    const visibles = [...document.querySelectorAll<HTMLElement>("a, button, input, select, textarea")]
      // En una opción se toca todo su recuadro, y en una tarjeta, la tarjeta entera.
      .map((e) => {
        const cubreTodo = getComputedStyle(e, "::after").position === "absolute";
        return e.closest<HTMLElement>(cubreTodo ? "label, article" : "label") ?? e;
      })
      .map((e) => ({ e, caja: e.getBoundingClientRect(), estilo: getComputedStyle(e) }))
      .filter(({ caja, estilo }) => caja.width > 1 && caja.height > 1 && estilo.display !== "inline");
    return {
      sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      chicos: visibles
        .filter(({ caja }) => Math.min(caja.width, caja.height) < 44)
        .map(({ e, caja }) => `${e.textContent || e.ariaLabel} ${caja.width}x${caja.height}`),
    };
  });
  expect.soft(sobra, `desborde horizontal en ${ruta}`).toBeLessThanOrEqual(0);
  expect.soft(chicos, `zonas táctiles menores a 44 px en ${ruta}`).toEqual([]);

  const medida = page.viewportSize()!;
  if (medida.width >= 768) return;
  await page.setViewportSize({ width: 320, height: medida.height });
  await revisarQueEntre(page, "130%", `${ruta}, angosta y con la letra grande`);
  await page.evaluate(() => document.documentElement.style.removeProperty("font-size"));
  await page.setViewportSize(medida);
}

/** Que nada se salga por la derecha con ese tamaño de letra. */
export async function revisarQueEntre(page: Page, letra: string, pantalla: string) {
  const sobra = await page.evaluate((tamano) => {
    document.documentElement.style.fontSize = tamano;
    // El chat y los paneles se desplazan aparte: lo que se sale ahí no ensancha la página.
    const aparte = document.querySelectorAll(".overflow-y-auto, [role=dialog], [role=alertdialog]");
    const cajas = [document.documentElement, ...aparte];
    // Un precio largo se sale primero de su tarjeta, y recién después de la página.
    const precios = [...document.querySelectorAll(".etiqueta-precio")];
    const derecha = (elemento: Element) => elemento.getBoundingClientRect().right;
    return Math.max(
      ...cajas.map((caja) => caja.scrollWidth - caja.clientWidth),
      ...precios.map((precio) => Math.floor(derecha(precio) - derecha(precio.parentElement!))),
    );
  }, letra);
  expect.soft(sobra, pantalla).toBeLessThanOrEqual(0);
}
