-- PeruBaba · Fase E: reportes y sello Verificado.

-- 1. Reportes -----------------------------------------------------------------
create table public.reportes (
  id uuid primary key default gen_random_uuid(),
  tipo text not null,
  objeto_id uuid not null,
  reportado_id uuid references public.perfiles (id) on delete set null,
  reporta_id uuid references public.perfiles (id) on delete set null,
  motivo text not null,
  detalle text,
  copia jsonb,
  creado_en timestamptz not null default now(),
  medida text,
  explicacion text,
  resuelto_en timestamptz,
  resuelto_por uuid references public.perfiles (id) on delete set null,

  constraint reportes_tipo_valido check (tipo in ('publicacion', 'persona', 'chat', 'resena')),
  constraint reportes_motivo_valido check (
    motivo in ('estafa', 'prohibido', 'falso', 'maltrato', 'suplanta', 'otro')
  ),
  constraint reportes_detalle_valido check (
    (motivo <> 'otro' or detalle is not null)
    and (detalle is null or char_length(btrim(detalle)) between 3 and 500)
  ),
  constraint reportes_medida_valida check (
    medida in ('ninguna', 'retirar', 'suspender')
    and (
      medida = 'ninguna'
      or (explicacion is not null and char_length(btrim(explicacion)) between 3 and 300)
    )
  ),
  constraint reportes_resuelto_completo check ((medida is null) = (resuelto_en is null))
);

create unique index reportes_uno_por_revisar on public.reportes (reporta_id, tipo, objeto_id)
  where resuelto_en is null;
create index reportes_por_revisar_idx on public.reportes (creado_en) where resuelto_en is null;
create index reportes_reportado_idx on public.reportes (reportado_id);

comment on column public.reportes.objeto_id is
  'La publicación, la persona, la conversación o la reseña. Puede que ya no exista.';
comment on column public.reportes.reportado_id is
  'Vacío si cerró su cuenta. El reporte sigue: quien estafa no lo borra yéndose.';
comment on column public.reportes.copia is
  'Lo que decía al reportarlo, por si después lo cambian. De un chat, solo los últimos mensajes: es
   lo único que ve un administrador. Se borra 30 días después de resolverlo.';
comment on column public.reportes.explicacion is 'Lo que lee la persona a la que se le aplicó la medida.';

alter table public.reportes enable row level security;
revoke all on public.reportes from anon, authenticated;
grant select on public.reportes to authenticated;
grant select, insert, update, delete on public.reportes to service_role;

create policy "Solo los administradores ven los reportes"
  on public.reportes for select
  to authenticated
  using ((select public.soy_administrador()));

-- Reportar dos veces lo mismo mientras nadie lo revisa no suma otro.
create function public.reportar(
  p_tipo text,
  p_objeto uuid,
  p_motivo text,
  p_detalle text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_yo uuid := auth.uid();
  v_reportado uuid;
  v_copia jsonb;
begin
  if p_tipo = 'publicacion' then
    select vendedor_id, jsonb_build_object(
      'titulo', titulo, 'descripcion', descripcion, 'detalle', detalle,
      'precio_centimos', precio_centimos, 'fotos', fotos
    )
    into v_reportado, v_copia
    from public.publicaciones
    where id = p_objeto and situacion in ('activa', 'vendida');
  elsif p_tipo = 'persona' then
    select id, '{}' into v_reportado, v_copia from public.perfiles where id = p_objeto;
  elsif p_tipo = 'resena' then
    select autor_id, jsonb_build_object('estrellas', estrellas, 'texto', texto)
    into v_reportado, v_copia
    from public.resenas
    where id = p_objeto and retirada_en is null;
  elsif p_tipo = 'chat' then
    select case when comprador_id = v_yo then vendedor_id else comprador_id end
    into v_reportado
    from public.conversaciones
    where id = p_objeto and v_yo in (comprador_id, vendedor_id);

    select jsonb_build_object('mensajes', jsonb_agg(
      jsonb_build_object('suyo', autor_id <> v_yo, 'texto', texto, 'enviado_en', enviado_en)
      order by numero
    ))
    into v_copia
    from (
      select * from public.mensajes
      where conversacion_id = p_objeto and v_reportado is not null
      order by numero desc
      limit 30
    ) ultimos;
  end if;

  if v_reportado is null or v_reportado = v_yo then
    raise exception 'no_disponible';
  end if;
  if (
    select count(*) >= 10
    from public.reportes
    where reporta_id = v_yo and creado_en > now() - interval '1 day'
  ) then
    raise exception 'demasiados_reportes';
  end if;

  insert into public.reportes (tipo, objeto_id, reportado_id, reporta_id, motivo, detalle, copia)
  select p_tipo, p_objeto, id, v_yo, p_motivo, p_detalle, v_copia || jsonb_build_object('nombre', nombre)
  from public.perfiles
  where id = v_reportado
  on conflict do nothing;
end;
$$;

-- El código del perfil donde se nota una medida: el de la persona reportada o, si era una reseña, el
-- de quien la recibió.
create function interno.perfil_afectado(p_reporte public.reportes)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select codigo from public.perfiles
  where id = case
    when p_reporte.tipo = 'resena'
      then (select sobre_id from public.resenas where id = p_reporte.objeto_id)
    else p_reporte.reportado_id
  end;
$$;

-- «retirar» quita la publicación o la reseña; «suspender», a la persona. Cierra de paso los otros
-- reportes de lo mismo o, si la suspende, todos los de esa persona. Devuelve qué perfil cambió.
create function public.resolver_reporte(
  p_reporte uuid,
  p_medida text,
  p_explicacion text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reporte public.reportes;
begin
  if not public.soy_administrador() then
    raise exception 'Solo para administradores' using errcode = '42501';
  end if;
  select * into v_reporte from public.reportes where id = p_reporte and resuelto_en is null for update;
  if not found then
    raise exception 'ya_resuelto';
  end if;

  if p_medida = 'retirar' and v_reporte.tipo = 'publicacion' then
    update public.publicaciones
    set situacion = 'retirada', motivo_retiro = p_explicacion
    where id = v_reporte.objeto_id;
  elsif p_medida = 'retirar' and v_reporte.tipo = 'resena' then
    update public.resenas set retirada_en = now() where id = v_reporte.objeto_id;
  elsif p_medida = 'suspender' and v_reporte.reportado_id is not null then
    update public.perfiles set suspendido_en = now() where id = v_reporte.reportado_id;
    update public.perfiles_privados set motivo_suspension = p_explicacion
    where id = v_reporte.reportado_id;
    update public.publicaciones set situacion = 'pausada'
    where vendedor_id = v_reporte.reportado_id and situacion = 'activa';
  elsif p_medida <> 'ninguna' then
    raise exception 'no_disponible';
  end if;

  update public.reportes
  set medida = p_medida,
      explicacion = p_explicacion,
      resuelto_en = now(),
      resuelto_por = auth.uid()
  where resuelto_en is null and (
    (tipo = v_reporte.tipo and objeto_id = v_reporte.objeto_id)
    or (p_medida = 'suspender' and reportado_id = v_reporte.reportado_id)
  );
  return interno.perfil_afectado(v_reporte);
end;
$$;

-- Para cuando alguien pide que lo revisemos y tiene razón. Lo que estaba a la venta antes de una
-- suspensión queda en pausa: su dueño decide qué vuelve.
create function public.deshacer_medida(p_reporte uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reporte public.reportes;
begin
  if not public.soy_administrador() then
    raise exception 'Solo para administradores' using errcode = '42501';
  end if;
  select * into v_reporte from public.reportes where id = p_reporte for update;

  if v_reporte.medida = 'retirar' and v_reporte.tipo = 'publicacion' then
    update public.publicaciones
    set situacion = case
          when vendida_en is not null then 'vendida'
          -- Entre tanto suspendieron a su dueño: nada suyo puede estar a la venta.
          when interno.esta_suspendido(vendedor_id) then 'pausada'
          else 'activa'
        end,
        motivo_retiro = null
    where id = v_reporte.objeto_id and situacion = 'retirada';
  elsif v_reporte.medida = 'retirar' then
    update public.resenas set retirada_en = null where id = v_reporte.objeto_id;
  elsif v_reporte.medida = 'suspender' then
    update public.perfiles set suspendido_en = null where id = v_reporte.reportado_id;
    update public.perfiles_privados set motivo_suspension = null where id = v_reporte.reportado_id;
  else
    raise exception 'no_disponible';
  end if;

  update public.reportes
  set medida = 'ninguna', explicacion = null, resuelto_en = now(), resuelto_por = auth.uid()
  where medida = v_reporte.medida and (
    (tipo = v_reporte.tipo and objeto_id = v_reporte.objeto_id)
    or (medida = 'suspender' and reportado_id = v_reporte.reportado_id)
  );
  return interno.perfil_afectado(v_reporte);
end;
$$;

-- 2. Sello Verificado ---------------------------------------------------------
create table public.verificaciones (
  id uuid primary key default gen_random_uuid(),
  persona_id uuid not null references public.perfiles (id) on delete cascade,
  foto_path text,
  situacion text not null default 'pendiente',
  motivo text,
  huella text,
  enviada_en timestamptz not null default now(),
  revisada_en timestamptz,
  revisada_por uuid references public.perfiles (id) on delete set null,

  constraint verificaciones_situacion_valida check (
    (situacion = 'pendiente' and foto_path is not null and revisada_en is null)
    or (
      -- Apenas se revisa, no queda la foto: solo el resultado, la fecha y la huella.
      foto_path is null and revisada_en is not null
      and (
        (situacion = 'aprobada' and motivo is null and huella is not null and huella ~ '^[0-9a-f]{64}$')
        or (situacion = 'rechazada' and motivo is not null and huella is null)
      )
    )
  ),
  constraint verificaciones_motivo_valido check (
    motivo in ('ilegible', 'no-es-dni', 'otro-nombre', 'vencido', 'menor', 'repetido')
  )
);

create unique index verificaciones_una_vigente on public.verificaciones (persona_id)
  where situacion in ('pendiente', 'aprobada');
create unique index verificaciones_un_dni on public.verificaciones (huella)
  where situacion = 'aprobada';
create index verificaciones_por_revisar_idx on public.verificaciones (enviada_en)
  where situacion = 'pendiente';

comment on column public.verificaciones.huella is
  'Sale del número del DNI y de una clave que solo tiene el servidor. No permite volver al número,
   pero el mismo DNI da siempre la misma: así no verifica dos cuentas.';

-- El DNI de una cuenta suspendida no vuelve a verificar otra, aunque la cierre.
create table interno.huellas_vetadas (
  huella text primary key,
  desde timestamptz not null default now()
);
alter table interno.huellas_vetadas enable row level security;
revoke all on interno.huellas_vetadas from anon, authenticated;

create function interno.vetar_huella()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into interno.huellas_vetadas (huella)
  select huella from public.verificaciones
  where persona_id = old.id and situacion = 'aprobada'
  on conflict do nothing;
  return old;
end;
$$;

create trigger perfiles_vetar_huella
  before delete on public.perfiles
  for each row when (old.suspendido_en is not null)
  execute function interno.vetar_huella();

alter table public.verificaciones enable row level security;
revoke all on public.verificaciones from anon, authenticated;
-- Sin la huella: ni un administrador la necesita.
grant select (id, persona_id, foto_path, situacion, motivo, enviada_en, revisada_en)
  on public.verificaciones to authenticated;
grant select, insert, update, delete on public.verificaciones to service_role;

create policy "Cada quien ve su verificación, y los administradores todas"
  on public.verificaciones for select
  to authenticated
  using (persona_id = (select auth.uid()) or (select public.soy_administrador()));

-- 3. La foto del DNI ----------------------------------------------------------
-- Privado: no tiene enlaces públicos. Un administrador la ve con uno que vence al minuto.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documentos', 'documentos', false, 1500000, array['image/jpeg'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Cada quien envía su documento a su carpeta"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'documentos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and interno.puedo_subir('documentos', 10)
  );

create policy "Cada quien ve su documento, y los administradores todos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'documentos'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select public.soy_administrador())
    )
  );

create policy "Cada quien borra su documento, y los administradores todos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'documentos'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select public.soy_administrador())
    )
  );

-- 4. Pedir el sello y darlo ---------------------------------------------------
create function public.pedir_verificacion(p_foto text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_yo uuid := auth.uid();
begin
  if interno.esta_suspendido(v_yo) then
    raise exception 'cuenta_suspendida';
  end if;
  if not exists (
    select from storage.objects
    where bucket_id = 'documentos' and name = p_foto and starts_with(name, v_yo::text || '/')
  ) then
    raise exception 'no_disponible';
  end if;
  if (
    select count(*) >= 5
    from public.verificaciones
    where persona_id = v_yo and enviada_en > now() - interval '30 days'
  ) then
    raise exception 'demasiadas_verificaciones';
  end if;
  insert into public.verificaciones (persona_id, foto_path) values (v_yo, p_foto);
end;
$$;

-- Se arrepintió: no queda nada. La foto la borra la app.
create function public.cancelar_verificacion()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.verificaciones where persona_id = auth.uid() and situacion = 'pendiente';
$$;

-- El sello dice que alguien comparó ese nombre con un DNI: mentiría si la persona lo cambiara
-- después, o justo mientras lo comparan.
create function interno.cuidar_nombre()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is distinct from old.id then
    return new;
  end if;
  if old.verificado_en is not null then
    raise exception 'nombre_verificado';
  end if;
  if exists (
    select from public.verificaciones where persona_id = old.id and situacion = 'pendiente'
  ) then
    raise exception 'nombre_en_revision';
  end if;
  return new;
end;
$$;

create trigger perfiles_cuidar_nombre
  before update of nombre on public.perfiles
  for each row when (new.nombre <> old.nombre)
  execute function interno.cuidar_nombre();

-- Con `p_huella` se aprueba; con `p_motivo` se rechaza. Hoy la llama un administrador desde el
-- panel. Un servicio de verificación la llamaría desde el servidor: es la única puerta al sello.
-- Devuelve qué foto hay que borrar.
create function public.resolver_verificacion(
  p_verificacion uuid,
  p_huella text default null,
  p_motivo text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_verificacion public.verificaciones;
begin
  if not public.soy_administrador() and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Solo para administradores' using errcode = '42501';
  end if;
  select * into v_verificacion
  from public.verificaciones
  where id = p_verificacion and situacion = 'pendiente'
  for update;
  if not found then
    raise exception 'ya_resuelto';
  end if;
  if exists (select from public.verificaciones where huella = p_huella and situacion = 'aprobada')
    or exists (select from interno.huellas_vetadas where huella = p_huella) then
    raise exception 'dni_repetido';
  end if;

  update public.verificaciones
  set situacion = case when p_huella is null then 'rechazada' else 'aprobada' end,
      huella = p_huella,
      motivo = p_motivo,
      foto_path = null,
      revisada_en = now(),
      revisada_por = auth.uid()
  where id = p_verificacion;
  if p_huella is not null then
    update public.perfiles set verificado_en = now() where id = v_verificacion.persona_id;
  end if;
  return v_verificacion.foto_path;
end;
$$;

-- 5. Quién usa cada función ---------------------------------------------------
revoke execute on function interno.perfil_afectado(public.reportes) from public;
revoke execute on function interno.vetar_huella() from public;
revoke execute on function interno.cuidar_nombre() from public;

revoke execute on function public.reportar(text, uuid, text, text) from public, anon;
revoke execute on function public.resolver_reporte(uuid, text, text) from public, anon;
revoke execute on function public.deshacer_medida(uuid) from public, anon;
revoke execute on function public.pedir_verificacion(text) from public, anon;
revoke execute on function public.cancelar_verificacion() from public, anon;
revoke execute on function public.resolver_verificacion(uuid, text, text) from public, anon;
grant execute on function public.reportar(text, uuid, text, text) to authenticated;
grant execute on function public.resolver_reporte(uuid, text, text) to authenticated;
grant execute on function public.deshacer_medida(uuid) to authenticated;
grant execute on function public.pedir_verificacion(text) to authenticated;
grant execute on function public.cancelar_verificacion() to authenticated;
grant execute on function public.resolver_verificacion(uuid, text, text) to authenticated, service_role;
