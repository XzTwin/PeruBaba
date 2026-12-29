# Conectar Supabase, el correo, Google y los avisos

Todo es gratis, salvo el dominio propio que pide el paso 9. Las contraseñas y claves secretas se pegan
**solo** en las páginas que se indican: nunca en el chat, en el código ni en git.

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

## 7. El sello Verificado y los avisos en el celular

Mientras falten estas claves, la app no los ofrece.

1. Crea las cuatro claves que inventa la app:

   ```powershell
   npm run claves
   ```

2. Copia las cuatro líneas en `.env.local`. Se crean una sola vez: si cambian las de los avisos, cada
   persona tendrá que activarlos de nuevo; si cambia `DNI_SECRETO`, un DNI podría verificar dos cuentas.
3. Copia también la clave **Secret** de
   <https://supabase.com/dashboard/project/_/settings/api-keys/> en `SUPABASE_SECRET_KEY`. Con ella se
   puede leer toda la base: va solo en `.env.local` y en Vercel.

## 8. Tu cuenta de administrador

Quien administra revisa los DNI, los reportes y los reclamos. Se nombra a mano, para que nadie pueda
hacerlo desde la app.

1. Entra a la app con tu correo y crea tu perfil.
2. En <https://supabase.com/dashboard/project/_/sql/new> corre esto, con tu correo:

   ```sql
   insert into public.administradores (persona_id)
   select id from auth.users where email = 'TU-CORREO';
   ```

3. Vuelve a tu perfil: ahora dice **Administrar**.

Activa la verificación en dos pasos de ese correo: quien pueda abrirlo, puede entrar a la app y ver los
DNI que estén por revisar. Para quitar a alguien, corre
`delete from public.administradores where persona_id = (select id from auth.users where email = 'SU-CORREO');`

## 9. Los correos y la limpieza diaria

Va cuando la web ya esté publicada, porque Supabase tiene que poder llamarla. Hazlo antes de abrir al
público: sin este paso, quien presenta un reclamo no recibe su copia. Resend es gratis hasta 100 correos
al día, pero pide un dominio propio para escribirle a otras personas.

1. En <https://resend.com/domains> agrega tu dominio y sigue los pasos hasta que salga como verificado.
2. En <https://resend.com/api-keys> crea una clave con permiso **Sending access**.
3. En Vercel pon `RESEND_API_KEY`, `CORREO_REMITENTE` (por ejemplo `PeruBaba <avisos@tudominio.pe>`) y
   las cinco claves del paso 7. Publica la web otra vez.
4. Activa **pg_cron** en <https://supabase.com/dashboard/project/_/integrations/cron/overview>, y
   **pg_net** en <https://supabase.com/dashboard/project/_/database/extensions>.
5. En <https://supabase.com/dashboard/project/_/sql/new> corre esto una sola vez, con tu `CRON_SECRET` y,
   en los dos sitios, la dirección de tu web:

   ```sql
   select vault.create_secret('TU-CRON-SECRET', 'clave_del_reloj');

   -- Cada 5 minutos: mensajes sin leer y copias de los reclamos.
   select cron.schedule('correos', '*/5 * * * *', $$
     select net.http_post(
       url := 'https://TU-WEB/api/avisos',
       headers := jsonb_build_object('Authorization', 'Bearer ' || (
         select decrypted_secret from vault.decrypted_secrets where name = 'clave_del_reloj'
       )),
       timeout_milliseconds := 30000
     )
   $$);

   -- Cada día a las 8 de la mañana de Lima: borra las fotos que nadie usa y te recuerda lo pendiente.
   select cron.schedule('limpieza', '0 13 * * *', $$
     select net.http_post(
       url := 'https://TU-WEB/api/limpieza',
       headers := jsonb_build_object('Authorization', 'Bearer ' || (
         select decrypted_secret from vault.decrypted_secrets where name = 'clave_del_reloj'
       )),
       timeout_milliseconds := 60000
     )
   $$);
   ```

Para probarlo, presenta un reclamo con tu correo: la copia llega al momento. Luego escríbete desde otra
cuenta y espera un cuarto de hora sin abrir el mensaje.

## Si un día sale «No pudimos cargar esto»

El plan gratis pausa el proyecto tras una semana sin uso. Ábrelo en el panel y reactívalo.
