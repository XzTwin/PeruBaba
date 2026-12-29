-- PeruBaba · Fase E: ventas entre dos personas y sus reseñas.

-- 1. Ventas -------------------------------------------------------------------
-- Quien vende dice a quién, y quien compra lo confirma. «Lo vendí por otro lado» no crea
-- ninguna: la publicación queda vendida y ya.
create table public.ventas (
  id uuid primary key default gen_random_uuid(),
  publicacion_id uuid references public.publicaciones (id) on delete set null,
  conversacion_id uuid unique references public.conversaciones (id) on delete set null,
  titulo text not null,
  precio_centimos integer not null,
  moneda text not null,
  vendedor_id uuid not null references public.perfiles (id) on delete cascade,
  comprador_id uuid not null references public.perfiles (id) on delete cascade,
  situacion text not null default 'por-confirmar',
  creada_en timestamptz not null default now(),
  respondida_en timestamptz,

  constraint ventas_dos_personas check (comprador_id <> vendedor_id),
  constraint ventas_situacion_valida check (
    situacion in ('por-confirmar', 'confirmada', 'rechazada')
    and (situacion = 'por-confirmar') = (respondida_en is null)
  )
);

create unique index ventas_una_por_publicacion on public.ventas (publicacion_id)
  where situacion <> 'rechazada';
create index ventas_vendedor_idx on public.ventas (vendedor_id, creada_en desc);
create index ventas_comprador_idx on public.ventas (comprador_id, creada_en desc);

comment on column public.ventas.titulo is
  'El que tenía la publicación, igual que el precio. Si la eliminan, la venta sigue.';

-- 2. Reseñas ------------------------------------------------------------------
create table public.resenas (
  id uuid primary key default gen_random_uuid(),
  venta_id uuid references public.ventas (id) on delete set null,
  autor_id uuid references public.perfiles (id) on delete set null,
  sobre_id uuid not null references public.perfiles (id) on delete cascade,
  autor_vendio boolean not null,
  estrellas smallint not null,
  texto text,
  creada_en timestamptz not null default now(),
  retirada_en timestamptz,

  constraint resenas_una_por_venta unique (venta_id, autor_id),
  constraint resenas_estrellas_validas check (estrellas between 1 and 5),
  -- La ve cualquiera: sin teléfonos ni enlaces.
  constraint resenas_texto_valido check (
    texto is null
    or (
      char_length(texto) between 1 and 300
      and texto = btrim(texto)
      and texto !~* '(https?://|www\.)'
      and regexp_replace(texto, '[\s.-]', '', 'g') !~ '\d{9}'
    )
  )
);

create index resenas_sobre_idx on public.resenas (sobre_id, creada_en desc);
create index resenas_autor_idx on public.resenas (autor_id);

comment on table public.resenas is
  'Pública, menos de qué venta es. Si quien la escribió cierra su cuenta, quedan las estrellas sin
   su nombre ni su texto.';
comment on column public.resenas.retirada_en is
  'La retiró un administrador: no se ve ni cuenta en el promedio.';

create function interno.olvidar_autor()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.texto := null;
  return new;
end;
$$;

create trigger resenas_olvidar_autor
  before update of autor_id on public.resenas
  for each row when (new.autor_id is null)
  execute function interno.olvidar_autor();

-- Las estrellas del perfil salen siempre de aquí.
create function interno.contar_resenas()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_persona uuid := coalesce(new.sobre_id, old.sobre_id);
begin
  update public.perfiles p
  set resenas_total = r.total, resenas_promedio = r.promedio
  from (
    select count(*)::integer as total, round(avg(estrellas), 2)::real as promedio
    from public.resenas
    where sobre_id = v_persona and retirada_en is null
  ) r
  where p.id = v_persona;
  return null;
end;
$$;

create trigger resenas_contar
  after insert or delete or update of retirada_en on public.resenas
  for each row execute function interno.contar_resenas();

-- 3. Permisos y políticas -----------------------------------------------------
alter table public.ventas enable row level security;
alter table public.resenas enable row level security;

revoke all on public.ventas, public.resenas from anon, authenticated;
grant select on public.ventas to authenticated;
grant select (id, autor_id, sobre_id, autor_vendio, estrellas, texto, creada_en)
  on public.resenas to anon, authenticated;
grant select, insert, update, delete on public.ventas, public.resenas to service_role;

create policy "Solo los dos ven su venta"
  on public.ventas for select
  to authenticated
  using ((select auth.uid()) in (vendedor_id, comprador_id));

create policy "Cualquiera ve las reseñas"
  on public.resenas for select
  to anon, authenticated
  using (retirada_en is null);

-- 4. Vender, confirmar y reseñar ----------------------------------------------
-- Algo cambió en la venta: quien tenga la conversación abierta la vuelve a pedir.
create function interno.avisar_venta(p_conversacion uuid)
returns void
language sql
set search_path = ''
as $$
  select realtime.send(
    jsonb_build_object('conversacion', c.codigo),
    'venta',
    'persona:' || persona::text,
    true
  )
  from public.conversaciones c
  cross join unnest(array[c.comprador_id, c.vendedor_id]) as persona
  where c.id = p_conversacion;
$$;

-- La publicación pasa a vendida. Sin comprador es «Lo vendí por otro lado». Con uno, le llega un
-- mensaje en su chat para que lo confirme. Mientras no lo haga, se puede elegir a otra persona.
create function public.marcar_vendida(
  p_publicacion uuid,
  p_comprador uuid default null,
  p_mensaje uuid default null,
  p_texto text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_yo uuid := auth.uid();
  v_publicacion public.publicaciones;
  v_conversacion uuid;
  v_anterior public.ventas;
begin
  if interno.esta_suspendido(v_yo) then
    raise exception 'cuenta_suspendida';
  end if;
  select * into v_publicacion
  from public.publicaciones
  where id = p_publicacion and vendedor_id = v_yo and situacion <> 'retirada'
  for update;
  if not found then
    raise exception 'no_disponible';
  end if;

  select * into v_anterior
  from public.ventas
  where publicacion_id = p_publicacion and situacion <> 'rechazada';
  if v_anterior.situacion = 'confirmada' then
    raise exception 'venta_confirmada';
  end if;
  -- Dos toques seguidos, o internet se cortó antes de avisarle al celular.
  if v_anterior.comprador_id = p_comprador then
    return;
  end if;
  -- A quien tenía algo que responder o corregir se le quita la pregunta.
  perform interno.avisar_venta(conversacion_id)
  from public.ventas
  where publicacion_id = p_publicacion;
  delete from public.ventas
  where id = v_anterior.id or (p_comprador is null and publicacion_id = p_publicacion);

  update public.publicaciones set situacion = 'vendida' where id = p_publicacion;
  if p_comprador is null then
    return;
  end if;

  select id into v_conversacion
  from public.conversaciones
  where publicacion_id = p_publicacion and comprador_id = p_comprador;
  if not found then
    raise exception 'no_disponible';
  end if;
  -- Ya dijo que no: que no le pregunten otra vez.
  if exists (select from public.ventas where conversacion_id = v_conversacion) then
    raise exception 'dijo_que_no';
  end if;

  insert into public.ventas (
    publicacion_id, conversacion_id, titulo, precio_centimos, moneda, vendedor_id, comprador_id
  )
  values (
    p_publicacion, v_conversacion, v_publicacion.titulo, v_publicacion.precio_centimos,
    v_publicacion.moneda, v_yo, p_comprador
  );
  perform interno.agregar_mensaje(v_conversacion, v_yo, p_mensaje, p_texto);
  perform interno.avisar_venta(v_conversacion);
end;
$$;

-- Si se equivocó al decir que no, todavía puede decir que sí. Al revés no: ya puede haber reseñas.
create function public.responder_venta(
  p_venta uuid,
  p_compro boolean,
  p_mensaje uuid,
  p_texto text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_yo uuid := auth.uid();
  v_venta public.ventas;
  v_nueva text := case when p_compro then 'confirmada' else 'rechazada' end;
begin
  select * into v_venta
  from public.ventas
  where id = p_venta and comprador_id = v_yo
  for update;
  if not found then
    raise exception 'no_disponible';
  end if;
  if v_venta.situacion = v_nueva then
    return;
  end if;
  if v_venta.situacion = 'confirmada' then
    raise exception 'venta_confirmada';
  end if;
  -- Mientras tanto, quien vende eligió a otra persona.
  if exists (
    select from public.ventas
    where publicacion_id = v_venta.publicacion_id and situacion <> 'rechazada' and id <> p_venta
  ) then
    raise exception 'no_disponible';
  end if;

  update public.ventas set situacion = v_nueva, respondida_en = now() where id = p_venta;
  -- La respuesta también va al chat, si todavía se pueden escribir.
  if v_venta.conversacion_id is not null
    and not interno.hay_bloqueo(v_yo, v_venta.vendedor_id)
    and not interno.esta_suspendido(v_yo) then
    perform interno.agregar_mensaje(v_venta.conversacion_id, v_yo, p_mensaje, p_texto);
  end if;
  perform interno.avisar_venta(v_venta.conversacion_id);
end;
$$;

-- Devuelve el código de la persona reseñada, para renovar su perfil.
create function public.dejar_resena(p_venta uuid, p_estrellas integer, p_texto text default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_yo uuid := auth.uid();
  v_venta public.ventas;
  v_sobre uuid;
begin
  if interno.esta_suspendido(v_yo) then
    raise exception 'cuenta_suspendida';
  end if;
  select * into v_venta
  from public.ventas
  where id = p_venta and v_yo in (vendedor_id, comprador_id) and situacion = 'confirmada';
  if not found then
    raise exception 'no_disponible';
  end if;

  v_sobre := case when v_yo = v_venta.vendedor_id then v_venta.comprador_id else v_venta.vendedor_id end;
  insert into public.resenas (venta_id, autor_id, sobre_id, autor_vendio, estrellas, texto)
  values (p_venta, v_yo, v_sobre, v_yo = v_venta.vendedor_id, p_estrellas, p_texto)
  on conflict (venta_id, autor_id) do nothing;
  perform interno.avisar_venta(v_venta.conversacion_id);
  return (select codigo from public.perfiles where id = v_sobre);
end;
$$;

-- Devolverla a la venta deshace lo que nadie confirmó. Una venta confirmada ya no se deshace.
create function interno.deshacer_venta()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_venta public.ventas;
begin
  select * into v_venta
  from public.ventas
  where publicacion_id = new.id and situacion <> 'rechazada';
  if v_venta.situacion = 'confirmada' then
    raise exception 'venta_confirmada';
  end if;
  delete from public.ventas where publicacion_id = new.id;
  perform interno.avisar_venta(v_venta.conversacion_id);
  return new;
end;
$$;

create trigger publicaciones_deshacer_venta
  before update of situacion on public.publicaciones
  for each row
  when (old.situacion = 'vendida' and new.situacion in ('activa', 'pausada'))
  execute function interno.deshacer_venta();

-- Si alguien dijo «No fui yo», solo importa mientras quien vende no haya elegido a otra persona.
create function interno.sigue_vigente(v public.ventas)
returns boolean
language sql
stable
set search_path = ''
as $$
  select v.situacion <> 'rechazada' or (
    v.publicacion_id is not null
    and not exists (
      select from public.ventas otra
      where otra.publicacion_id = v.publicacion_id and otra.situacion <> 'rechazada'
    )
  );
$$;

-- Lo que vendió y lo que compró, con lo que se dijeron. Con permisos propios: quien compró sigue
-- viendo la foto aunque retiren la publicación. Solo devuelve las de quien pregunta.
create function public.mis_ventas()
returns table (
  id uuid,
  soy_vendedor boolean,
  titulo text,
  precio_centimos integer,
  situacion text,
  creada_en timestamptz,
  conversacion text,
  persona_id uuid,
  persona_codigo text,
  persona_nombre text,
  persona_bloqueada boolean,
  vendedor_id uuid,
  publicacion_codigo text,
  portada text,
  mis_estrellas smallint,
  mi_texto text,
  la_retiraron boolean,
  su_resena uuid,
  sus_estrellas smallint,
  su_texto text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    v.id, v.vendedor_id = yo.id, v.titulo, v.precio_centimos, v.situacion, v.creada_en,
    c.codigo, o.id, o.codigo, o.nombre,
    exists (select from public.bloqueos b where b.persona_id = yo.id and b.bloqueado_id = o.id),
    v.vendedor_id, p.codigo, p.fotos[1],
    mia.estrellas, mia.texto, mia.retirada_en is not null, suya.id, suya.estrellas, suya.texto
  from (select auth.uid() as id) yo
  join public.ventas v on yo.id in (v.vendedor_id, v.comprador_id)
  join public.perfiles o
    on o.id = case when v.vendedor_id = yo.id then v.comprador_id else v.vendedor_id end
  left join public.conversaciones c on c.id = v.conversacion_id
  left join public.publicaciones p on p.id = v.publicacion_id
  left join public.resenas mia on mia.venta_id = v.id and mia.autor_id = yo.id
  left join public.resenas suya
    on suya.venta_id = v.id and suya.autor_id = o.id and suya.retirada_en is null
  -- Lo que alguien dijo que no compró no es una de sus compras.
  where interno.sigue_vigente(v) and (v.situacion <> 'rechazada' or v.vendedor_id = yo.id)
  order by v.creada_en desc, v.id
  limit 200;
$$;

-- 5. La conversación también sabe de la venta y de los bloqueos -----------------
drop function public.mis_conversaciones(text);
create function public.mis_conversaciones(p_codigo text default null)
returns table (
  id uuid,
  codigo text,
  soy_vendedor boolean,
  vendedor_id uuid,
  persona_id uuid,
  persona_codigo text,
  persona_nombre text,
  persona_foto text,
  persona_verificada boolean,
  persona_respuesta integer,
  persona_suspendida boolean,
  persona_bloqueada boolean,
  publicacion_id uuid,
  publicacion_codigo text,
  titulo text,
  precio_centimos integer,
  situacion text,
  portada text,
  venta_id uuid,
  venta_situacion text,
  venta_resenada boolean,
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
    o.id, o.codigo, o.nombre, o.foto_path, o.verificado_en is not null, o.respuesta_minutos,
    o.suspendido_en is not null,
    exists (select from public.bloqueos b where b.persona_id = yo.id and b.bloqueado_id = o.id),
    p.id, p.codigo, coalesce(p.titulo, c.titulo), p.precio_centimos, p.situacion, p.fotos[1],
    v.id, v.situacion,
    exists (select from public.resenas r where r.venta_id = v.id and r.autor_id = yo.id),
    c.mensajes, c.mensajes - interno.leidos_de(c, yo.id), interno.leidos_de(c, o.id),
    m.texto, m.autor_id = yo.id, m.enviado_en
  from (select auth.uid() as id) yo
  join public.conversaciones c on c.comprador_id = yo.id or c.vendedor_id = yo.id
  join public.perfiles o
    on o.id = case when c.comprador_id = yo.id then c.vendedor_id else c.comprador_id end
  join public.mensajes m on m.conversacion_id = c.id and m.numero = c.mensajes
  left join public.publicaciones p on p.id = c.publicacion_id
  left join public.ventas v on v.conversacion_id = c.id and interno.sigue_vigente(v)
  where p_codigo is null or c.codigo = p_codigo
  order by c.ultimo_en desc, c.id
  limit 200;
$$;

-- 6. Quién usa cada función ---------------------------------------------------
revoke execute on function interno.olvidar_autor() from public;
revoke execute on function interno.contar_resenas() from public;
revoke execute on function interno.avisar_venta(uuid) from public;
revoke execute on function interno.deshacer_venta() from public;
revoke execute on function interno.sigue_vigente(public.ventas) from public;

revoke execute on function public.marcar_vendida(uuid, uuid, uuid, text) from public, anon;
revoke execute on function public.responder_venta(uuid, boolean, uuid, text) from public, anon;
revoke execute on function public.dejar_resena(uuid, integer, text) from public, anon;
revoke execute on function public.mis_ventas() from public, anon;
revoke execute on function public.mis_conversaciones(text) from public, anon;
grant execute on function public.marcar_vendida(uuid, uuid, uuid, text) to authenticated;
grant execute on function public.responder_venta(uuid, boolean, uuid, text) to authenticated;
grant execute on function public.dejar_resena(uuid, integer, text) to authenticated;
grant execute on function public.mis_ventas() to authenticated;
grant execute on function public.mis_conversaciones(text) to authenticated;
