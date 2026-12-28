import {
  codigoDe,
  correoNuevo,
  crearCuenta,
  cuentaDemo,
  entrarComo,
  escribirCodigo,
  expect,
  pedirCodigo,
  test,
  ultimoCorreo,
} from "./ayudas";

test("una persona nueva toca Vender, crea su cuenta y llega a Vender", async ({ page }) => {
  const correo = correoNuevo();
  await page.goto("/");
  await page.getByRole("link", { name: "Vender", exact: true }).filter({ visible: true }).click();

  await expect(page.getByRole("heading", { name: "Para vender, primero entra" })).toBeVisible();
  await pedirCodigo(page, correo);
  await escribirCodigo(page, await codigoDe(correo));

  await expect(page.getByRole("heading", { name: "Ya casi está" })).toBeVisible();
  await page.getByRole("button", { name: "Crear mi cuenta" }).click();
  await expect(page.getByText("Escribe tu nombre.")).toBeVisible();
  await expect(page.getByText("Elige tu distrito.")).toBeVisible();
  await expect(page.getByLabel("Tu nombre")).toBeFocused();

  await page.getByLabel("Tu nombre").fill("Marisol Prueba");
  await page.getByLabel("Tu distrito").selectOption({ label: "San Juan de Miraflores" });
  await page.getByRole("button", { name: "Crear mi cuenta" }).click();

  await expect(page).toHaveURL("/vender");
  await expect(page.getByText("Listo, Marisol. Ya tienes tu cuenta.")).toBeVisible();

  await expect(page.getByRole("heading", { name: "Empieza por las fotos" })).toBeVisible();

  await page.goto("/perfil");
  await expect(page.getByRole("heading", { level: 1, name: "Marisol Prueba" })).toBeVisible();
  await expect(page.getByText("San Juan de Miraflores, Lima")).toBeVisible();
  await expect(page.getByRole("heading", { name: "¿Tienes algo que ya no usas?" })).toBeVisible();
});

test("recuerda el distrito que eligió antes de tener cuenta", async ({ page }) => {
  const correo = correoNuevo();
  await page.goto("/");
  await page.getByLabel("¿En qué distrito estás?").selectOption({ label: "Barranco" });
  await page.getByRole("button", { name: "Ver", exact: true }).click();
  await expect(page.getByText("Barranco y alrededores")).toBeVisible();
  await page.goto("/entrar");
  await pedirCodigo(page, correo);
  await escribirCodigo(page, await codigoDe(correo));
  await expect(page).toHaveURL("/bienvenida");
  await expect(page.getByLabel("Tu distrito").locator("option:checked")).toHaveText("Barranco");
});

test("quien ya tiene cuenta vuelve a donde estaba", async ({ page }, info) => {
  const correo = cuentaDemo(info, "luis", "fiorella");
  await page.goto("/mensajes");
  await page.getByRole("main").getByRole("link", { name: "Entrar" }).click();
  await pedirCodigo(page, correo);
  await escribirCodigo(page, await codigoDe(correo));

  await expect(page).toHaveURL("/mensajes");
  await expect(page.getByRole("heading", { level: 1, name: "Mensajes" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "Entrar" })).toHaveCount(0);
});

test("el correo del código se entiende desde la notificación", async ({ page }) => {
  const correo = correoNuevo();
  await page.goto("/entrar");
  await pedirCodigo(page, correo);
  const { subject, html } = await ultimoCorreo(correo);
  expect(subject).toMatch(/^\d{6} es tu código para entrar/);
  expect(html).toContain(subject.slice(0, 6));
  expect(html).not.toContain("{{");
});

test("un código equivocado se explica y se puede corregir", async ({ page }) => {
  const correo = correoNuevo();
  await page.goto("/entrar");
  await pedirCodigo(page, correo);
  const codigo = await codigoDe(correo);

  await escribirCodigo(page, codigo === "111111" ? "222222" : "111111");
  await expect(page.getByText("Ese código no es correcto o ya venció.")).toBeVisible();
  await expect(page.getByLabel("Código de 6 números")).toBeFocused();
  await expect(page.getByLabel("Código de 6 números")).toHaveValue("");

  await escribirCodigo(page, codigo);
  await expect(page).toHaveURL("/bienvenida");
});

test("avisa si el correo parece mal escrito, sin obligar", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByLabel("Tu correo").fill("ana.prueba@gmial.com");
  await page.getByRole("button", { name: "Enviarme el código" }).click();
  await expect(page.getByText("¿Quisiste escribir ana.prueba@gmail.com?")).toBeVisible();

  await page.getByRole("button", { name: "Sí, corregir y enviar" }).click();
  await expect(page.getByText("Enviamos un código a ana.prueba@gmail.com")).toBeVisible();
});

test("explica un correo incompleto", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByRole("button", { name: "Enviarme el código" }).click();
  await expect(page.getByText("Escribe tu correo.")).toBeVisible();
  await page.getByLabel("Tu correo").fill("ana@");
  await page.getByRole("button", { name: "Enviarme el código" }).click();
  await expect(page.getByText("Revisa tu correo. Debe ser como nombre@gmail.com.")).toBeVisible();
  await expect(page.getByLabel("Tu correo")).toBeFocused();
});

test("si el celular recarga la página, no pierde el paso del código", async ({ page }) => {
  const correo = correoNuevo();
  await page.goto("/entrar");
  await pedirCodigo(page, correo);
  await page.reload();
  await expect(page.getByText(`Enviamos un código a ${correo}`)).toBeVisible();

  await page.getByRole("button", { name: "No es mi correo" }).click();
  await expect(page.getByLabel("Tu correo")).toHaveValue(correo);
});

test("se puede pegar el código con espacios", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const correo = correoNuevo();
  await page.goto("/entrar");
  await pedirCodigo(page, correo);
  const codigo = await codigoDe(correo);
  await page.evaluate(
    (texto) => navigator.clipboard.writeText(texto),
    `${codigo.slice(0, 3)} ${codigo.slice(3)}`,
  );
  await page.getByLabel("Código de 6 números").press("ControlOrMeta+v");
  await expect(page).toHaveURL("/bienvenida");
});

test("con Google entra sin escribir el nombre", async ({ page }, info) => {
  // Una cuenta de Google de mentira por tamaño de pantalla: las dos son nuevas.
  const persona = info.project.name === "celular" ? "Lucía Paredes" : "Marco Antonio Quiroz";
  await page.goto("/entrar?volver=/mensajes");
  await page.getByRole("button", { name: "Continuar con Google" }).click();
  await page.getByRole("link", { name: persona }).click();

  await expect(page).toHaveURL(/\/bienvenida\?volver=%2Fmensajes$/);
  await expect(page.getByLabel("Tu nombre")).toHaveValue(persona);
  await page.getByLabel("Tu distrito").selectOption({ label: "La Punta" });
  await page.getByRole("button", { name: "Crear mi cuenta" }).click();
  await expect(page).toHaveURL("/mensajes");
});

test("si cancela Google, puede seguir con su correo", async ({ page }) => {
  await page.goto("/auth/callback?error=access_denied&volver=%2Fvender");
  await expect(page).toHaveURL(/\/entrar\?error=google&volver=%2Fvender$/);
  await expect(page.getByText("No terminaste de entrar con Google.")).toBeVisible();
  await expect(page.getByLabel("Tu correo")).toBeVisible();
});

test("dentro de Facebook no ofrece Google, porque ahí no funciona", async ({ browser }, info) => {
  const contexto = await browser.newContext({
    baseURL: info.project.use.baseURL,
    userAgent:
      "Mozilla/5.0 (Linux; Android 13; SM-A145M; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/480.0;]",
  });
  const page = await contexto.newPage();
  await page.goto("/entrar");
  await expect(page.getByLabel("Tu correo")).toBeVisible();
  await expect(page.getByRole("button", { name: "Continuar con Google" })).toHaveCount(0);
  await expect(page.getByText("Abre esta página en Chrome")).toBeVisible();
  await contexto.close();
});

test("al cerrar sesión no queda nada de la cuenta en pantalla", async ({ page }) => {
  await crearCuenta(page, { nombre: "Prestó Su Celular" });
  await expect(page.getByRole("heading", { name: "Prestó Su Celular" })).toBeVisible();
  await page.getByRole("button", { name: "Cerrar sesión" }).click();

  await expect(page).toHaveURL("/");
  await expect(page.getByText("Cerraste tu sesión")).toBeVisible();
  await page.goBack();
  await expect(page.getByText("Prestó Su Celular")).toHaveCount(0);

  await page.goto("/perfil");
  await expect(page.getByRole("heading", { name: "Aquí estará tu perfil" })).toBeVisible();
  await page.goto("/perfil/editar");
  await expect(page).toHaveURL(/\/entrar\?/);
});

test("quien ya entró no vuelve a ver las pantallas de entrada", async ({ page }, info) => {
  await entrarComo(page, cuentaDemo(info, "ana", "jose"));
  await page.goto("/entrar?volver=/buscar");
  await expect(page).toHaveURL("/buscar");
  await page.goto("/bienvenida?volver=/mensajes");
  await expect(page).toHaveURL("/mensajes");
});

test("un enlace tramposo no saca a nadie de la web después de entrar", async ({ page }) => {
  await crearCuenta(page, { volver: "https://otra-web.com/robo", llegaA: "/" });
  await expect(page).toHaveURL("/");
});

test("con internet lento no se pierde lo que se escribe mientras carga", async ({ page }) => {
  const correo = correoNuevo();
  let soltar = () => {};
  const espera = new Promise<void>((listo) => (soltar = listo));
  await page.route("**/_next/static/**/*.js", async (ruta) => {
    await espera;
    await ruta.continue();
  });

  await page.goto("/entrar", { waitUntil: "commit" });
  const campo = page.getByLabel("Tu correo");
  const enviar = page.getByRole("button", { name: "Enviarme el código" });
  await campo.fill(correo);
  await expect(enviar).toBeDisabled();
  await campo.press("Enter");
  await expect(page).toHaveURL("/entrar");

  soltar();
  await expect(enviar).toBeEnabled();
  await expect(campo).toHaveValue(correo);
  await enviar.click();
  await expect(page.getByText(`Enviamos un código a ${correo}`)).toBeVisible();
});
