-- PeruBaba · Fase D: conversaciones, mensajes y avisos.

-- 1. Conversaciones -----------------------------------------------------------
-- Una por comprador y publicación. Todo pasa por las funciones de la sección 4: nadie
-- escribe aquí directo, ni quienes conversan.
create table public.conversaciones (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique default interno.codigo_corto(),
  publicacion_id uuid references public.publicaciones (id) on delete set null,
  titulo text not null,
  comprador_id uuid not null references public.perfiles (id) on delete cascade,
  vendedor_id uuid not null references public.perfiles (id) on delete cascade,
  mensajes integer not null default 0,
  leidos_comprador integer not null default 0,
  leidos_vendedor integer not null default 0,
  avisado_comprador integer not null default 0,
  avisado_vendedor integer not null default 0,
  creada_en timestamptz not null default now(),
  ultimo_en timestamptz not null default now(),

  constraint conversaciones_una_por_comprador unique (publicacion_id, comprador_id),
  constraint conversaciones_dos_personas check (comprador_id <> vendedor_id),
  constraint conversaciones_leidos_validos check (
    leidos_comprador between 0 and mensajes and leidos_vendedor between 0 and mensajes
  )
);

create index conversaciones_comprador_idx on public.conversaciones (comprador_id, ultimo_en desc);
create index conversaciones_vendedor_idx on public.conversaciones (vendedor_id, ultimo_en desc);
create index conversaciones_recientes_idx on public.conversaciones (ultimo_en);

comment on column public.conversaciones.codigo is 'Aparece en la dirección: /mensajes/7f3k9m2q';
comment on column public.conversaciones.titulo is
  'El que tenía la publicación. Si la eliminan, la conversación sigue y dice de qué era.';
comment on column public.conversaciones.mensajes is
  'Cuántos hay, que es también el número del último.';
comment on column public.conversaciones.leidos_comprador is
  'Hasta qué número leyó. Con eso salen los no leídos de una persona y el «Visto» de la otra.';
comment on column public.conversaciones.avisado_comprador is
  'Hasta qué número se le avisó por correo. No hay otro correo hasta que lea.';

-- 2. Mensajes -----------------------------------------------------------------
create table public.mensajes (
  id uuid primary key,
  conversacion_id uuid not null references public.conversaciones (id) on delete cascade,
  numero integer not null,
  autor_id uuid not null references public.perfiles (id) on delete cascade,
  texto text not null,
  enviado_en timestamptz not null default now(),

  constraint mensajes_en_orden unique (conversacion_id, numero),
  constraint mensajes_texto_valido check (char_length(texto) between 1 and 1000 and texto ~ '\S')
);

create index mensajes_autor_idx on public.mensajes (autor_id, enviado_en desc);

comment on column public.mensajes.id is
  'Lo pone el celular. Si internet se corta y lo envía de nuevo, no sale repetido.';
comment on column public.mensajes.numero is 'Del 1 en adelante, sin saltos, dentro de su conversación.';

-- 3. Permisos y políticas -----------------------------------------------------
alter table public.conversaciones enable row level security;
alter table public.mensajes enable row level security;

revoke all on public.conversaciones, public.mensajes from anon, authenticated;

-- Sin las columnas «avisado»: a nadie le toca saber si a la otra persona le llegó un correo.
grant select (
  id, codigo, publicacion_id, titulo, comprador_id, vendedor_id, mensajes,
  leidos_comprador, leidos_vendedor, creada_en, ultimo_en
) on public.conversaciones to authenticated;
grant select on public.mensajes to authenticated;
grant select, insert, update, delete on public.conversaciones, public.mensajes to service_role;

create policy "Solo quienes conversan ven la conversación"
  on public.conversaciones for select
  to authenticated
  using (comprador_id = (select auth.uid()) or vendedor_id = (select auth.uid()));

create policy "Solo quienes conversan leen los mensajes"
  on public.mensajes for select
  to authenticated
  using (
    exists (
      select from public.conversaciones c
      where c.id = conversacion_id
        and (c.comprador_id = (select auth.uid()) or c.vendedor_id = (select auth.uid()))
    )
  );

-- Tiempo real: cada persona escucha solo su propio canal, y nadie puede enviar por él.
-- Lo que llega ahí lo escribe la base, en la sección 4.
create policy "Cada quien escucha solo sus mensajes"
  on realtime.messages for select
  to authenticated
  using (
    extension = 'broadcast'
    and (select realtime.topic()) = 'persona:' || (select auth.uid())::text
  );

-- 4. Conversar ----------------------------------------------------------------
create function interno.leidos_de(c public.conversaciones, p_persona uuid)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case when c.comprador_id = p_persona then c.leidos_comprador else c.leidos_vendedor end;
$$;

-- Cuántos mensajes le faltan leer a una persona, en todas sus conversaciones.
create function interno.sin_leer(p_persona uuid)
returns integer
language sql
stable
set search_path = ''
as $$
  select coalesce(sum(c.mensajes - interno.leidos_de(c, p_persona)), 0)::integer
  from public.conversaciones c
  where c.comprador_id = p_persona or c.vendedor_id = p_persona;
$$;

-- Cuánto suele tardar en contestar la primera vez: la mitad de las veces, menos que esto.
-- Una pregunta de hace más de un día que sigue sin respuesta también cuenta.
create function interno.medir_respuesta(p_vendedor uuid)
returns void
language sql
set search_path = ''
as $$
  with esperas as (
    select extract(epoch from coalesce(r.enviado_en, now()) - c.creada_en) / 60 as minutos
    from public.conversaciones c
    left join lateral (
      select m.enviado_en
      from public.mensajes m
      where m.conversacion_id = c.id and m.autor_id = p_vendedor
      order by m.numero
      limit 1
    ) r on true
    where c.vendedor_id = p_vendedor
      and c.creada_en > now() - interval '90 days'
      and (r.enviado_en is not null or c.creada_en < now() - interval '1 day')
    order by c.creada_en desc
    limit 20
  ),
  medida as (
    select round(percentile_cont(0.5) within group (order by minutos))::integer as minutos
    from esperas
    having count(*) >= 3
  )
  update public.perfiles p
  set respuesta_minutos = medida.minutos
  from medida
  where p.id = p_vendedor and p.respuesta_minutos is distinct from medida.minutos;
$$;

-- El único lugar por donde entra un mensaje. Quien la llama ya comprobó que la persona
-- participa en la conversación.
create function interno.agregar_mensaje(
  p_conversacion uuid,
  p_autor uuid,
  p_id uuid,
  p_texto text
)
returns public.mensajes
language plpgsql
set search_path = ''
as $$
declare
  v_conversacion public.conversaciones;
  v_mensaje public.mensajes;
begin
  -- De a uno por conversación, para que los números salgan en orden.
  perform from public.conversaciones where id = p_conversacion for update;

  -- Ya había llegado, pero internet se cortó antes de avisarle al celular.
  select * into v_mensaje
  from public.mensajes
  where id = p_id and conversacion_id = p_conversacion and autor_id = p_autor;
  if found then
    return v_mensaje;
  end if;

  if (
    select count(*) >= 30
    from public.mensajes
    where autor_id = p_autor and enviado_en > now() - interval '1 minute'
  ) then
    raise exception 'demasiados_mensajes';
  end if;

  -- Quien escribe ya leyó lo anterior.
  update public.conversaciones
  set mensajes = mensajes + 1,
      ultimo_en = now(),
      leidos_comprador = case when comprador_id = p_autor then mensajes + 1 else leidos_comprador end,
      leidos_vendedor = case when vendedor_id = p_autor then mensajes + 1 else leidos_vendedor end
  where id = p_conversacion
  returning * into v_conversacion;

  insert into public.mensajes (id, conversacion_id, numero, autor_id, texto)
  values (p_id, p_conversacion, v_conversacion.mensajes, p_autor, p_texto)
  returning * into v_mensaje;

  -- A las dos: quien escribe puede tener la app abierta también en su laptop.
  perform realtime.send(
    jsonb_build_object(
      'conversacion', v_conversacion.codigo,
      'id', v_mensaje.id,
      'numero', v_mensaje.numero,
      'mio', persona = p_autor,
      'texto', v_mensaje.texto,
      'enviado_en', v_mensaje.enviado_en,
      'sin_leer', interno.sin_leer(persona)
    ),
    'mensaje',
    'persona:' || persona::text,
    true
  )
  from unnest(array[v_conversacion.comprador_id, v_conversacion.vendedor_id]) as persona;

  if p_autor = v_conversacion.vendedor_id and not exists (
    select from public.mensajes
    where conversacion_id = p_conversacion and autor_id = p_autor and id <> p_id
  ) then
    perform interno.medir_respuesta(p_autor);
  end if;

  return v_mensaje;
end;
$$;

-- El primer mensaje abre la conversación: así no quedan conversaciones vacías. Si ya
-- existía, el mensaje va ahí.
create function public.escribir_a_vendedor(p_publicacion uuid, p_id uuid, p_texto text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_yo uuid := auth.uid();
  v_publicacion public.publicaciones;
  v_conversacion public.conversaciones;
begin
  if v_yo is null then
    raise exception 'Hay que entrar a la cuenta para escribir' using errcode = '42501';
  end if;

  select * into v_conversacion
  from public.conversaciones
  where publicacion_id = p_publicacion and comprador_id = v_yo;

  if not found then
    select * into v_publicacion
    from public.publicaciones
    where id = p_publicacion and situacion = 'activa' and vendedor_id <> v_yo;
    if not found then
      raise exception 'no_disponible';
    end if;

    if (
      select count(*) >= 20
      from public.conversaciones
      where comprador_id = v_yo and creada_en > now() - interval '1 day'
    ) then
      raise exception 'demasiadas_conversaciones';
    end if;

    -- Dos toques seguidos llegan juntos: el segundo encuentra la que abrió el primero.
    insert into public.conversaciones (publicacion_id, titulo, comprador_id, vendedor_id)
    values (v_publicacion.id, v_publicacion.titulo, v_yo, v_publicacion.vendedor_id)
    on conflict (publicacion_id, comprador_id) do nothing;

    select * into strict v_conversacion
    from public.conversaciones
    where publicacion_id = p_publicacion and comprador_id = v_yo;
  end if;

  perform interno.agregar_mensaje(v_conversacion.id, v_yo, p_id, p_texto);
  return v_conversacion.codigo;
end;
$$;

-- En una conversación que ya existe se puede seguir hablando aunque la publicación esté en
-- pausa, vendida o eliminada: todavía tienen que ponerse de acuerdo para la entrega.
create function public.enviar_mensaje(p_conversacion uuid, p_id uuid, p_texto text)
returns table (numero integer, enviado_en timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_yo uuid := auth.uid();
  v_mensaje public.mensajes;
begin
  if not exists (
    select from public.conversaciones c
    where c.id = p_conversacion and v_yo in (c.comprador_id, c.vendedor_id)
  ) then
    raise exception 'no_disponible';
  end if;

  v_mensaje := interno.agregar_mensaje(p_conversacion, v_yo, p_id, p_texto);
  return query select v_mensaje.numero, v_mensaje.enviado_en;
end;
$$;

create function public.marcar_leidos(p_conversacion uuid, p_hasta integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_yo uuid := auth.uid();
  v_conversacion public.conversaciones;
begin
  update public.conversaciones c
  set leidos_comprador =
        case when c.comprador_id = v_yo then least(p_hasta, c.mensajes) else c.leidos_comprador end,
      leidos_vendedor =
        case when c.vendedor_id = v_yo then least(p_hasta, c.mensajes) else c.leidos_vendedor end
  where c.id = p_conversacion
    and v_yo in (c.comprador_id, c.vendedor_id)
    and interno.leidos_de(c, v_yo) < least(p_hasta, c.mensajes)
  returning * into v_conversacion;
  if not found then
    return;
  end if;

  perform realtime.send(
    jsonb_build_object(
      'conversacion', v_conversacion.codigo,
      'mio', persona = v_yo,
      'hasta', interno.leidos_de(v_conversacion, v_yo),
      'sin_leer', interno.sin_leer(persona)
    ),
    'visto',
    'persona:' || persona::text,
    true
  )
  from unnest(array[v_conversacion.comprador_id, v_conversacion.vendedor_id]) as persona;
end;
$$;

create function public.mis_mensajes_sin_leer()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select interno.sin_leer(auth.uid());
$$;

-- Lo que muestran la lista y la parte de arriba de una conversación. Corre con permisos
-- propios porque quien compra tiene que seguir viendo de qué era la conversación aunque la
-- publicación esté en pausa. Solo devuelve las conversaciones de quien pregunta.
create function public.mis_conversaciones(p_codigo text default null)
returns table (
  id uuid,
  codigo text,
  soy_vendedor boolean,
  vendedor_id uuid,
  persona_codigo text,
  persona_nombre text,
  persona_foto text,
  persona_verificada boolean,
  persona_respuesta integer,
  publicacion_id uuid,
  publicacion_codigo text,
  titulo text,
  precio_centimos integer,
  situacion text,
  portada text,
  mensajes integer,
  sin_leer integer,
  leidos_por_la_otra integer,
  ultimo_texto text,
  ultimo_mio boolean,
  ultimo_en timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    c.id, c.codigo, c.vendedor_id = yo.id, c.vendedor_id,
    o.codigo, o.nombre, o.foto_path, o.verificado_en is not null, o.respuesta_minutos,
    p.id, p.codigo, coalesce(p.titulo, c.titulo), p.precio_centimos, p.situacion, p.fotos[1],
    c.mensajes, c.mensajes - interno.leidos_de(c, yo.id), interno.leidos_de(c, o.id),
    m.texto, m.autor_id = yo.id, m.enviado_en
  from (select auth.uid() as id) yo
  join public.conversaciones c on c.comprador_id = yo.id or c.vendedor_id = yo.id
  join public.perfiles o
    on o.id = case when c.comprador_id = yo.id then c.vendedor_id else c.comprador_id end
  join public.mensajes m on m.conversacion_id = c.id and m.numero = c.mensajes
  left join public.publicaciones p on p.id = c.publicacion_id
  where p_codigo is null or c.codigo = p_codigo
  order by c.ultimo_en desc, c.id
  limit 200;
$$;

revoke execute on function interno.leidos_de(public.conversaciones, uuid) from public;
revoke execute on function interno.sin_leer(uuid) from public;
revoke execute on function interno.medir_respuesta(uuid) from public;
revoke execute on function interno.agregar_mensaje(uuid, uuid, uuid, text) from public;

revoke execute on function public.escribir_a_vendedor(uuid, uuid, text) from public, anon;
revoke execute on function public.enviar_mensaje(uuid, uuid, text) from public, anon;
revoke execute on function public.marcar_leidos(uuid, integer) from public, anon;
revoke execute on function public.mis_mensajes_sin_leer() from public, anon;
revoke execute on function public.mis_conversaciones(text) from public, anon;
grant execute on function public.escribir_a_vendedor(uuid, uuid, text) to authenticated;
grant execute on function public.enviar_mensaje(uuid, uuid, text) to authenticated;
grant execute on function public.marcar_leidos(uuid, integer) to authenticated;
grant execute on function public.mis_mensajes_sin_leer() to authenticated;
grant execute on function public.mis_conversaciones(text) to authenticated;
