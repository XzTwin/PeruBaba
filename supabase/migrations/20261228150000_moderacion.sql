-- PeruBaba · Fase E: administradores, cuentas suspendidas, bloqueos y topes.

-- 1. Administradores ----------------------------------------------------------
create table public.administradores (
  persona_id uuid primary key references public.perfiles (id) on delete cascade,
  desde timestamptz not null default now()
);

comment on table public.administradores is
  'Se nombran a mano en la base: docs/guia-supabase.md. Desde la app nadie puede nombrarse ni ver
   quiénes son.';

alter table public.administradores enable row level security;
revoke all on public.administradores from anon, authenticated;
grant select, insert, update, delete on public.administradores to service_role;

create function public.soy_administrador()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select from public.administradores where persona_id = (select auth.uid()));
$$;

-- 2. Cuentas suspendidas ------------------------------------------------------
-- Que está suspendida lo ve cualquiera: protege a quien iba a tratar con ella. El motivo, solo
-- la propia persona.
alter table public.perfiles add column suspendido_en timestamptz;
alter table public.perfiles_privados add column motivo_suspension text;

comment on column public.perfiles.suspendido_en is
  'Desde entonces no puede publicar, escribir ni reseñar. Solo lo cambia un administrador.';

create function interno.esta_suspendido(p_persona uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select from public.perfiles where id = p_persona and suspendido_en is not null
  );
$$;

alter policy "Cada quien edita solo su perfil" on public.perfiles
  using (id = (select auth.uid()) and suspendido_en is null)
  with check (id = (select auth.uid()));

-- 3. Publicaciones retiradas --------------------------------------------------
-- La retira un administrador. Deja de verse y de encontrarse como una en pausa, pero su dueño no
-- puede devolverla a la venta: solo leer el motivo o eliminarla.
alter table public.publicaciones
  add column motivo_retiro text,
  drop constraint publicaciones_situacion_valida,
  add constraint publicaciones_situacion_valida check (
    situacion in ('activa', 'pausada', 'vendida', 'retirada')
    and (situacion = 'retirada') = (motivo_retiro is not null)
    and (situacion = 'retirada' or (situacion = 'vendida') = (vendida_en is not null))
  );

-- Una retirada conserva la fecha en que se vendió, por si hay que devolverla a como estaba.
create or replace function interno.fechar_venta()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.vendida_en := case new.situacion
    when 'vendida' then coalesce(old.vendida_en, now())
    when 'retirada' then old.vendida_en
  end;
  return new;
end;
$$;

alter policy "Cada quien publica a su nombre" on public.publicaciones
  with check (vendedor_id = (select auth.uid()) and not (select interno.esta_suspendido()));

alter policy "Cada quien cambia solo sus publicaciones" on public.publicaciones
  using (
    vendedor_id = (select auth.uid())
    and situacion <> 'retirada'
    and not (select interno.esta_suspendido())
  )
  with check (vendedor_id = (select auth.uid()) and situacion <> 'retirada');

-- 4. Bloqueos -----------------------------------------------------------------
create table public.bloqueos (
  persona_id uuid not null default auth.uid()
    references public.perfiles (id) on delete cascade,
  bloqueado_id uuid not null references public.perfiles (id) on delete cascade,
  creado_en timestamptz not null default now(),
  primary key (persona_id, bloqueado_id),
  constraint bloqueos_a_otra_persona check (persona_id <> bloqueado_id)
);

create index bloqueos_bloqueado_idx on public.bloqueos (bloqueado_id);

comment on table public.bloqueos is
  'Ninguna de las dos le puede escribir a la otra. Solo lo ve quien bloqueó.';

alter table public.bloqueos enable row level security;
revoke all on public.bloqueos from anon, authenticated;
grant select, delete on public.bloqueos to authenticated;
grant insert (bloqueado_id) on public.bloqueos to authenticated;
grant select, insert, update, delete on public.bloqueos to service_role;

create policy "Cada quien ve solo a quienes bloqueó"
  on public.bloqueos for select
  to authenticated
  using (persona_id = (select auth.uid()));

create policy "Cada quien bloquea a quien quiera"
  on public.bloqueos for insert
  to authenticated
  with check (persona_id = (select auth.uid()));

create policy "Cada quien desbloquea"
  on public.bloqueos for delete
  to authenticated
  using (persona_id = (select auth.uid()));

create function interno.hay_bloqueo(p_una uuid, p_otra uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select from public.bloqueos
    where (persona_id = p_una and bloqueado_id = p_otra)
       or (persona_id = p_otra and bloqueado_id = p_una)
  );
$$;

-- Lo que ya se habían escrito y nadie leyó: que no llegue un correo por eso.
create function interno.callar_correos()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.conversaciones
  set avisado_comprador = mensajes, avisado_vendedor = mensajes
  where (comprador_id = new.persona_id and vendedor_id = new.bloqueado_id)
     or (comprador_id = new.bloqueado_id and vendedor_id = new.persona_id);
  return null;
end;
$$;

create trigger bloqueos_callar_correos
  after insert on public.bloqueos
  for each row execute function interno.callar_correos();

-- Todo mensaje pasa por aquí, venga de donde venga.
create function interno.revisar_mensaje()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_otra uuid;
begin
  if interno.esta_suspendido(new.autor_id) then
    raise exception 'cuenta_suspendida';
  end if;
  select case when comprador_id = new.autor_id then vendedor_id else comprador_id end
  into v_otra
  from public.conversaciones
  where id = new.conversacion_id;
  if interno.hay_bloqueo(new.autor_id, v_otra) then
    raise exception 'bloqueado';
  end if;
  return new;
end;
$$;

create trigger mensajes_revisar
  before insert on public.mensajes
  for each row execute function interno.revisar_mensaje();

-- 5. Topes --------------------------------------------------------------------
-- Están lejos de lo que usa una persona: son para frenar a un programa que publica solo.
create function interno.cuidar_topes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_en_venta integer;
  v_hoy integer;
begin
  select
    count(*) filter (where situacion in ('activa', 'pausada')),
    count(*) filter (where publicada_en > now() - interval '1 day')
  into v_en_venta, v_hoy
  from public.publicaciones
  where vendedor_id = new.vendedor_id;
  if v_en_venta >= 50 then
    raise exception 'tope_en_venta';
  end if;
  if v_hoy >= 20 then
    raise exception 'tope_por_dia';
  end if;
  return new;
end;
$$;

create trigger publicaciones_cuidar_topes
  before insert on public.publicaciones
  for each row execute function interno.cuidar_topes();

-- Cuántos archivos puede subir hoy a su carpeta de un almacén.
create function interno.puedo_subir(p_almacen text, p_por_dia integer)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_carpeta text := auth.uid()::text || '/%';
begin
  return not interno.esta_suspendido() and (
    select count(*) < p_por_dia
    from storage.objects
    where bucket_id = p_almacen
      and name like v_carpeta
      and created_at > now() - interval '1 day'
  );
end;
$$;

alter policy "Cada quien sube fotos solo a su carpeta" on storage.objects
  with check (
    bucket_id = 'avatares'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and interno.puedo_subir('avatares', 20)
  );

-- Cada foto son dos archivos: 20 publicaciones de 8 fotos, y lo que cambie al editar.
alter policy "Cada quien sube fotos de productos solo a su carpeta" on storage.objects
  with check (
    bucket_id = 'publicaciones'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and interno.puedo_subir('publicaciones', 500)
  );

-- 6. Quién usa cada función ---------------------------------------------------
revoke execute on function public.soy_administrador() from public, anon;
grant execute on function public.soy_administrador() to authenticated;

revoke execute on function interno.esta_suspendido(uuid) from public;
revoke execute on function interno.hay_bloqueo(uuid, uuid) from public;
revoke execute on function interno.callar_correos() from public;
revoke execute on function interno.revisar_mensaje() from public;
revoke execute on function interno.cuidar_topes() from public;
revoke execute on function interno.puedo_subir(text, integer) from public;
-- Las usan las políticas, que corren con los permisos de quien pide.
grant execute on function interno.esta_suspendido(uuid) to authenticated;
grant execute on function interno.puedo_subir(text, integer) to authenticated;
