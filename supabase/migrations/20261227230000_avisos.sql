-- PeruBaba · Fase D: avisar de un mensaje en el celular y por correo.

-- 1. Preferencias -------------------------------------------------------------
alter table public.perfiles_privados
  add column avisos_correo boolean not null default true,
  add column correo_enviado_en timestamptz;

comment on column public.perfiles_privados.avisos_correo is
  'Si quiere un correo cuando deja un mensaje sin leer.';
comment on column public.perfiles_privados.correo_enviado_en is
  'El último correo de mensajes. Va uno por hora como máximo.';

grant update (avisos_correo) on public.perfiles_privados to authenticated;

create policy "Cada quien cambia solo sus preferencias"
  on public.perfiles_privados for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- 2. Dónde avisar -------------------------------------------------------------
-- Un navegador de un equipo. La dirección y las claves las da el propio navegador, y solo
-- sirven para enviarle avisos.
create table public.dispositivos (
  endpoint text primary key,
  persona_id uuid not null references public.perfiles (id) on delete cascade,
  clave text not null,
  secreto text not null,
  guardado_en timestamptz not null default now(),

  constraint dispositivos_endpoint_valido check (
    char_length(endpoint) <= 1000 and endpoint ~ '^https?://[^/\s]+/\S+$'
  ),
  constraint dispositivos_claves_validas check (
    clave ~ '^[A-Za-z0-9_-]{87}$' and secreto ~ '^[A-Za-z0-9_-]{22}$'
  )
);

create index dispositivos_persona_idx on public.dispositivos (persona_id, guardado_en desc);

comment on table public.dispositivos is
  'Privado: solo lo lee el servidor para enviar avisos. Ni su dueño lo ve desde la app.';

alter table public.dispositivos enable row level security;
revoke all on public.dispositivos from anon, authenticated;
grant select, insert, update, delete on public.dispositivos to service_role;

-- El mismo navegador puede cambiar de cuenta: los avisos son de quien lo usa ahora.
create function public.guardar_dispositivo(p_endpoint text, p_clave text, p_secreto text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.dispositivos (endpoint, persona_id, clave, secreto)
  values (p_endpoint, auth.uid(), p_clave, p_secreto)
  on conflict (endpoint) do update
  set persona_id = excluded.persona_id,
      clave = excluded.clave,
      secreto = excluded.secreto,
      guardado_en = now();

  delete from public.dispositivos
  where persona_id = auth.uid()
    and endpoint not in (
      select d.endpoint from public.dispositivos d
      where d.persona_id = auth.uid()
      order by d.guardado_en desc
      limit 10
    );
$$;

create function public.quitar_dispositivo(p_endpoint text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.dispositivos where endpoint = p_endpoint and persona_id = auth.uid();
$$;

-- 3. Lo que usa el servidor para avisar ---------------------------------------
-- A qué equipos avisar de un mensaje, y qué decir. Nada si ya lo leyeron.
create function public.avisos_de_mensaje(p_mensaje uuid)
returns table (
  endpoint text,
  clave text,
  secreto text,
  conversacion text,
  de text,
  titulo text,
  texto text
)
language sql
stable
security definer
set search_path = ''
as $$
  select d.endpoint, d.clave, d.secreto, c.codigo, a.nombre, coalesce(p.titulo, c.titulo), m.texto
  from public.mensajes m
  join public.conversaciones c on c.id = m.conversacion_id
  join public.perfiles a on a.id = m.autor_id
  join public.dispositivos d
    on d.persona_id = case when m.autor_id = c.comprador_id then c.vendedor_id else c.comprador_id end
  left join public.publicaciones p on p.id = c.publicacion_id
  where m.id = p_mensaje and m.numero > interno.leidos_de(c, d.persona_id);
$$;

-- A quién enviarle un correo: dejó mensajes sin leer hace rato y todavía no se le avisó.
-- Una fila por conversación, con el primer mensaje que no leyó.
create function public.correos_pendientes(p_minutos integer default 10)
returns table (
  persona_id uuid,
  correo text,
  nombre text,
  conversacion_id uuid,
  conversacion text,
  de text,
  titulo text,
  primero integer,
  texto text,
  sin_leer integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    yo.id, u.email::text, yo.nombre, c.id, c.codigo, o.nombre, coalesce(p.titulo, c.titulo),
    m.numero, m.texto, c.mensajes - lado.leidos
  from public.conversaciones c
  cross join lateral (
    values
      (c.comprador_id, c.vendedor_id, c.leidos_comprador, c.avisado_comprador),
      (c.vendedor_id, c.comprador_id, c.leidos_vendedor, c.avisado_vendedor)
  ) as lado (persona_id, otra_id, leidos, avisado)
  join public.mensajes m on m.conversacion_id = c.id and m.numero = lado.leidos + 1
  join public.perfiles yo on yo.id = lado.persona_id
  join public.perfiles_privados pp on pp.id = yo.id
  join auth.users u on u.id = yo.id
  join public.perfiles o on o.id = lado.otra_id
  left join public.publicaciones p on p.id = c.publicacion_id
  -- Lo de hace días ya no es novedad.
  where c.ultimo_en > now() - interval '2 days'
    and lado.avisado <= lado.leidos
    and m.enviado_en <= now() - make_interval(mins => p_minutos)
    and pp.avisos_correo
    and (pp.correo_enviado_en is null or pp.correo_enviado_en < now() - interval '1 hour')
  order by yo.id, m.enviado_en
  limit 500;
$$;

create function public.anotar_correo(p_persona uuid, p_conversaciones uuid[])
returns void
language sql
security definer
set search_path = ''
as $$
  update public.conversaciones
  set avisado_comprador = case when comprador_id = p_persona then mensajes else avisado_comprador end,
      avisado_vendedor = case when vendedor_id = p_persona then mensajes else avisado_vendedor end
  where id = any (p_conversaciones);

  update public.perfiles_privados set correo_enviado_en = now() where id = p_persona;
$$;

revoke execute on function public.guardar_dispositivo(text, text, text) from public, anon;
revoke execute on function public.quitar_dispositivo(text) from public, anon;
grant execute on function public.guardar_dispositivo(text, text, text) to authenticated;
grant execute on function public.quitar_dispositivo(text) to authenticated;

-- Traen correos y claves de otras personas: solo para el servidor.
revoke execute on function public.avisos_de_mensaje(uuid) from public, anon, authenticated;
revoke execute on function public.correos_pendientes(integer) from public, anon, authenticated;
revoke execute on function public.anotar_correo(uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.avisos_de_mensaje(uuid) to service_role;
grant execute on function public.correos_pendientes(integer) to service_role;
grant execute on function public.anotar_correo(uuid, uuid[]) to service_role;
