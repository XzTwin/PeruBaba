# Conectar Supabase, el correo, Google y los avisos

Todo es gratis, salvo el dominio propio que pide el paso 8. Las contraseñas y claves secretas se pegan **solo** en las páginas que se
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
**Publishable**, que está en <https://supabase.com/dashboard/project/_/settings/api-keys/>. Luego corre
`npm run dev` y entra con tu correo real y con Google.

Para que nadie escuche los chats desde afuera, apaga **Allow public access** en
<https://supabase.com/dashboard/project/_/realtime/settings>. La app usa solo canales privados.

## 7. Avisos en el celular

Este paso y el siguiente son opcionales. Mientras falten, la app no ofrece esos avisos.

1. Crea las dos claves con las que se firman:

   ```powershell
   npm run claves:avisos
   ```

2. Copia las dos líneas en `.env.local`. Se crean una sola vez: si cambian, cada persona tendrá que
   activar sus avisos de nuevo.
3. Copia también la clave **Secret** de
   <https://supabase.com/dashboard/project/_/settings/api-keys/> en `SUPABASE_SECRET_KEY`. Con ella se
   puede leer toda la base: va solo en `.env.local` y en Vercel.

## 8. Correos de mensajes sin leer

Va cuando la web ya esté publicada, porque Supabase tiene que poder llamarla. Resend es gratis hasta 100
correos al día, pero pide un dominio propio para escribirle a otras personas.

1. En <https://resend.com/domains> agrega tu dominio y sigue los pasos hasta que salga como verificado.
2. En <https://resend.com/api-keys> crea una clave con permiso **Sending access**.
3. Inventa una contraseña larga para `CRON_SECRET`. Sirve para que nadie más pueda pedir los envíos:

   ```powershell
   node -p "require('crypto').randomBytes(32).toString('hex')"
   ```

4. En Vercel pon `RESEND_API_KEY`, `CRON_SECRET`, `CORREO_REMITENTE` (por ejemplo
   `PeruBaba <avisos@tudominio.pe>`) y las tres claves del paso 7. Publica la web otra vez.
5. Activa **pg_cron** en <https://supabase.com/dashboard/project/_/integrations/cron/overview>, y
   **pg_net** en <https://supabase.com/dashboard/project/_/database/extensions>.
6. En <https://supabase.com/dashboard/project/_/sql/new> corre esto una sola vez, con tu `CRON_SECRET` y
   la dirección de tu web:

   ```sql
   select vault.create_secret('TU-CRON-SECRET', 'clave_avisos');

   select cron.schedule('correos-de-mensajes', '*/5 * * * *', $$
     select net.http_post(
       url := 'https://TU-WEB/api/avisos',
       headers := jsonb_build_object('Authorization', 'Bearer ' || (
         select decrypted_secret from vault.decrypted_secrets where name = 'clave_avisos'
       )),
       timeout_milliseconds := 30000
     )
   $$);
   ```

Para probarlo, escríbete desde otra cuenta y espera un cuarto de hora sin abrir el mensaje.

## Si un día sale «No pudimos cargar esto»

El plan gratis pausa el proyecto tras una semana sin uso. Ábrelo en el panel y reactívalo.
