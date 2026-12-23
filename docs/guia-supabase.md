# Conectar Supabase, el correo y Google

Todo esto es gratis. Las contraseñas y claves secretas se pegan **solo** en las páginas que se
indican: nunca en el chat, en el código ni en git.

## 1. Crea el proyecto

1. Entra a <https://supabase.com/dashboard/new/_> y crea una cuenta si no tienes.
2. Nombre: `perubaba`. Región: **South America (São Paulo)**. No se puede cambiar después.
3. Guarda la contraseña de la base en un lugar seguro.

## 2. Conecta tu laptop

```powershell
npx supabase login
```

Se abre el navegador para que aceptes. Después pásale a Claude el código del proyecto: las 20 letras
que salen en la dirección del panel, después de `/project/`. No es secreto. Con tu OK, Claude corre:

```powershell
npx supabase link --project-ref CODIGO
```

```powershell
npx supabase db push --remote --dry-run
```

```powershell
npx supabase db push --remote
```

El segundo solo muestra lo que va a crear. El tercero lo crea. No cargues `seed.sql`: son personas de mentira.

## 3. El Gmail que envía los códigos

Sin este paso, Supabase solo envía 2 correos por hora y únicamente a tu equipo.

1. Crea un Gmail para el proyecto. No uses el tuyo personal.
2. Activa la verificación en dos pasos de esa cuenta.
3. Crea una contraseña de aplicación en <https://myaccount.google.com/apppasswords>.
4. En <https://supabase.com/dashboard/project/_/auth/smtp> activa el SMTP propio con estos datos:
   - Host `smtp.gmail.com`, puerto `465`
   - Usuario y remitente: el Gmail del proyecto. Nombre: `PeruBaba`
   - Contraseña: la de aplicación, de 16 letras

El límite sube a 30 correos por hora. Para abrir al público conviene pasar a Resend.

## 4. Envía el diseño del correo y las direcciones

Va después del paso 3: en el plan gratis, Supabase no deja cambiar el correo sin un SMTP propio.

```powershell
npx supabase config diff
```

```powershell
npx supabase config push
```

El primero compara sin cambiar nada. El segundo muestra los cambios y pregunta antes de aplicarlos.

## 5. El botón de Google

1. [Branding](https://console.cloud.google.com/auth/branding): nombre de la app y correo de contacto.
2. [Audience](https://console.cloud.google.com/auth/audience): elige **External**. Mientras diga
   «Testing», solo entran los correos que agregues ahí.
3. [Data Access](https://console.cloud.google.com/auth/scopes): agrega `openid`.
4. [Crear cliente](https://console.cloud.google.com/auth/clients/create): tipo **Web application**.
   - Authorized JavaScript origins: `http://localhost:3000`
   - Authorized redirect URIs: la «Callback URL» que muestra
     [Supabase, en Google](https://supabase.com/dashboard/project/_/auth/providers?provider=Google)
5. Pega el Client ID y el Client Secret en esa misma página de Supabase y actívalo.

## 6. Las claves de la app

```powershell
Copy-Item .env.example .env.local
```

Abre `.env.local` y pon la dirección del proyecto (`https://CODIGO.supabase.co`) y la clave
**Publishable**, que está en <https://supabase.com/dashboard/project/_/settings/api-keys/>. La clave
**Secret** no se usa. Luego corre `npm run dev`, entra con tu correo real y con Google.

## Si un día sale «No pudimos cargar esto»

El plan gratis pausa el proyecto tras una semana sin uso. Ábrelo en el panel y reactívalo.
