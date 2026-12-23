-- PeruBaba · Fase A: distritos, perfiles y fotos de perfil.
--
-- Regla de la casa: nada queda visible sin un permiso (grant) y una política (RLS)
-- escritos a mano. Lo público y lo privado viven en tablas distintas.

-- 1. Apagar los permisos automáticos ------------------------------------------
-- Supabase puede dar acceso a toda tabla nueva del esquema public. Aquí se
-- apaga: cada tabla declara sus propios permisos.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;

-- 2. Esquema interno: funciones de apoyo que la API no publica ----------------
create schema if not exists interno;

-- Código corto para enlaces públicos (/u/7f3k9m2q). Sin letras que se confunden.
create function interno.codigo_corto(largo integer default 8)
returns text
language sql
volatile
set search_path = ''
as $$
  select string_agg(
    substr('23456789abcdefghjkmnpqrstuvwxyz', 1 + floor(random() * 31)::integer, 1),
    ''
  )
  from generate_series(1, largo);
$$;

create function interno.marcar_actualizacion()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.actualizado_en := now();
  return new;
end;
$$;

revoke execute on function interno.codigo_corto(integer) from public;
revoke execute on function interno.marcar_actualizacion() from public;

-- 3. Distritos de Lima y Callao -----------------------------------------------
create table public.distritos (
  id text primary key check (id ~ '^[0-9]{6}$'),
  nombre text not null,
  provincia text not null check (provincia in ('Lima', 'Callao')),
  latitud numeric(7, 4) not null,
  longitud numeric(7, 4) not null,
  unique (provincia, nombre)
);

comment on table public.distritos is
  'Distritos donde funciona PeruBaba. El id es el ubigeo del INEI.';
comment on column public.distritos.latitud is
  'Punto de referencia del distrito, para "Cerca de ti". No es la ubicación de nadie.';

insert into public.distritos (id, nombre, provincia, latitud, longitud) values
  ('150101', 'Lima (Cercado)', 'Lima', -12.0453, -77.0308),
  ('150102', 'Ancón', 'Lima', -11.7739, -77.1764),
  ('150103', 'Ate', 'Lima', -12.0264, -76.9214),
  ('150104', 'Barranco', 'Lima', -12.1492, -77.0217),
  ('150105', 'Breña', 'Lima', -12.0589, -77.0461),
  ('150106', 'Carabayllo', 'Lima', -11.8903, -77.0269),
  ('150107', 'Chaclacayo', 'Lima', -11.9753, -76.7689),
  ('150108', 'Chorrillos', 'Lima', -12.1769, -77.0164),
  ('150109', 'Cieneguilla', 'Lima', -12.1203, -76.8142),
  ('150110', 'Comas', 'Lima', -11.9572, -77.0494),
  ('150111', 'El Agustino', 'Lima', -12.0483, -77.0006),
  ('150112', 'Independencia', 'Lima', -11.9972, -77.0547),
  ('150113', 'Jesús María', 'Lima', -12.0756, -77.0433),
  ('150114', 'La Molina', 'Lima', -12.0781, -76.9167),
  ('150115', 'La Victoria', 'Lima', -12.0650, -77.0308),
  ('150116', 'Lince', 'Lima', -12.0844, -77.0303),
  ('150117', 'Los Olivos', 'Lima', -11.9914, -77.0708),
  ('150118', 'Lurigancho-Chosica', 'Lima', -11.9358, -76.6972),
  ('150119', 'Lurín', 'Lima', -12.2747, -76.8703),
  ('150120', 'Magdalena del Mar', 'Lima', -12.0917, -77.0672),
  ('150121', 'Pueblo Libre', 'Lima', -12.0781, -77.0625),
  ('150122', 'Miraflores', 'Lima', -12.1217, -77.0292),
  ('150123', 'Pachacámac', 'Lima', -12.1872, -76.8667),
  ('150124', 'Pucusana', 'Lima', -12.4817, -76.7975),
  ('150125', 'Puente Piedra', 'Lima', -11.8667, -77.0769),
  ('150126', 'Punta Hermosa', 'Lima', -12.3336, -76.8242),
  ('150127', 'Punta Negra', 'Lima', -12.3653, -76.7956),
  ('150128', 'Rímac', 'Lima', -12.0422, -77.0269),
  ('150129', 'San Bartolo', 'Lima', -12.3892, -76.7808),
  ('150130', 'San Borja', 'Lima', -12.1072, -76.9989),
  ('150131', 'San Isidro', 'Lima', -12.0978, -77.0272),
  ('150132', 'San Juan de Lurigancho', 'Lima', -12.0297, -77.0100),
  ('150133', 'San Juan de Miraflores', 'Lima', -12.1636, -76.9636),
  ('150134', 'San Luis', 'Lima', -12.0756, -76.9936),
  ('150135', 'San Martín de Porres', 'Lima', -12.0300, -77.0575),
  ('150136', 'San Miguel', 'Lima', -12.0922, -77.0794),
  ('150137', 'Santa Anita', 'Lima', -12.0439, -76.9714),
  ('150138', 'Santa María del Mar', 'Lima', -12.4019, -76.7733),
  ('150139', 'Santa Rosa', 'Lima', -11.7872, -77.1569),
  ('150140', 'Santiago de Surco', 'Lima', -12.1450, -77.0050),
  ('150141', 'Surquillo', 'Lima', -12.1186, -77.0217),
  ('150142', 'Villa El Salvador', 'Lima', -12.2133, -76.9372),
  ('150143', 'Villa María del Triunfo', 'Lima', -12.1625, -76.9436),
  ('070101', 'Callao (Cercado)', 'Callao', -12.0631, -77.1469),
  ('070102', 'Bellavista', 'Callao', -12.0625, -77.1292),
  ('070103', 'Carmen de la Legua Reynoso', 'Callao', -12.0394, -77.0903),
  ('070104', 'La Perla', 'Callao', -12.0658, -77.1081),
  ('070105', 'La Punta', 'Callao', -12.0728, -77.1633),
  ('070106', 'Ventanilla', 'Callao', -11.8772, -77.1278),
  ('070107', 'Mi Perú', 'Callao', -11.8550, -77.1250);

-- 4. Perfil público -----------------------------------------------------------
-- Todo lo que está en esta tabla lo puede ver cualquiera. Nunca guardar aquí
-- correo, teléfono, DNI ni dirección.
create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  codigo text not null unique default interno.codigo_corto(),
  nombre text not null,
  distrito_id text not null references public.distritos (id),
  foto_path text,
  vende_desde timestamptz,
  verificado_en timestamptz,
  resenas_total integer not null default 0,
  resenas_promedio real,
  respuesta_minutos integer,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),

  -- Sin números, arrobas ni barras: evita teléfonos y enlaces dentro del nombre.
  constraint perfiles_nombre_valido check (
    char_length(nombre) between 2 and 40
    and nombre = btrim(nombre)
    and nombre !~ '[0-9@/\\<>]'
  ),
  constraint perfiles_foto_propia check (
    foto_path is null or starts_with(foto_path, id::text || '/')
  ),
  constraint perfiles_resenas_coherentes check (
    (resenas_total = 0 and resenas_promedio is null)
    or (resenas_total > 0 and resenas_promedio between 1 and 5)
  ),
  constraint perfiles_respuesta_valida check (
    respuesta_minutos is null or respuesta_minutos >= 0
  )
);

create index perfiles_distrito_idx on public.perfiles (distrito_id);

comment on table public.perfiles is
  'Perfil público. Todo lo de esta tabla es visible para cualquiera.';
comment on column public.perfiles.vende_desde is
  'Cuándo tocó "Quiero vender". Vacío si solo compra.';
comment on column public.perfiles.verificado_en is
  'Cuándo un administrador aprobó su identidad. Solo lo escribe el administrador.';
comment on column public.perfiles.respuesta_minutos is
  'Tiempo de respuesta típico. Lo calcula el sistema a partir de los chats.';

create trigger perfiles_marcar_actualizacion
  before update on public.perfiles
  for each row execute function interno.marcar_actualizacion();

-- 5. Datos privados -----------------------------------------------------------
create table public.perfiles_privados (
  id uuid primary key references public.perfiles (id) on delete cascade,
  terminos_version text not null check (char_length(terminos_version) between 1 and 40),
  terminos_aceptados_en timestamptz not null default now()
);

comment on table public.perfiles_privados is
  'Lo que solo puede ver la propia persona. Nunca unirla a respuestas públicas.';

-- 6. Permisos y políticas -----------------------------------------------------
alter table public.distritos enable row level security;
alter table public.perfiles enable row level security;
alter table public.perfiles_privados enable row level security;

revoke all on public.distritos, public.perfiles, public.perfiles_privados
  from anon, authenticated;

grant select on public.distritos to anon, authenticated;
grant select on public.perfiles to anon, authenticated;
grant select on public.perfiles_privados to authenticated;

-- La persona solo cambia estas tres columnas. El sello, las estrellas, el
-- código y las fechas no se pueden tocar desde la app.
grant update (nombre, distrito_id, foto_path) on public.perfiles to authenticated;

grant select, insert, update, delete
  on public.distritos, public.perfiles, public.perfiles_privados
  to service_role;

create policy "Cualquiera ve los distritos"
  on public.distritos for select
  to anon, authenticated
  using (true);

create policy "Cualquiera ve los perfiles"
  on public.perfiles for select
  to anon, authenticated
  using (true);

create policy "Cada quien edita solo su perfil"
  on public.perfiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "Cada quien ve solo sus datos privados"
  on public.perfiles_privados for select
  to authenticated
  using (id = (select auth.uid()));

-- 7. Acciones -----------------------------------------------------------------
-- Crear el perfil guarda también qué versión de los términos se aceptó. Va en
-- una sola función para que no quede una cosa sin la otra. Si la persona toca
-- el botón dos veces, la segunda no hace nada.
create function public.crear_mi_perfil(
  p_nombre text,
  p_distrito_id text,
  p_terminos_version text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := auth.uid();
  v_codigo text;
begin
  if v_id is null then
    raise exception 'Hay que entrar a la cuenta para crear un perfil'
      using errcode = '42501';
  end if;

  insert into public.perfiles (id, nombre, distrito_id)
  values (v_id, btrim(regexp_replace(p_nombre, '\s+', ' ', 'g')), p_distrito_id)
  on conflict (id) do nothing;

  insert into public.perfiles_privados (id, terminos_version)
  values (v_id, p_terminos_version)
  on conflict (id) do nothing;

  select codigo into v_codigo from public.perfiles where id = v_id;
  return v_codigo;
end;
$$;

-- "Quiero vender": se activa con un toque y conserva la primera fecha.
create function public.activar_ventas()
returns timestamptz
language sql
security definer
set search_path = ''
as $$
  update public.perfiles
  set vende_desde = coalesce(vende_desde, now())
  where id = auth.uid()
  returning vende_desde;
$$;

revoke execute on function public.crear_mi_perfil(text, text, text) from public, anon;
revoke execute on function public.activar_ventas() from public, anon;
grant execute on function public.crear_mi_perfil(text, text, text) to authenticated;
grant execute on function public.activar_ventas() to authenticated;

-- 8. Fotos de perfil ----------------------------------------------------------
-- El celular la envía ya recortada y liviana (320 px). El límite de 300 KB y los
-- formatos los hace cumplir Supabase, aunque alguien se salte la app.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatares', 'avatares', true, 307200, array['image/webp', 'image/jpeg'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Cada quien sube fotos solo a su carpeta"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatares'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Cada quien lista solo su carpeta de fotos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'avatares'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Cada quien borra solo sus fotos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatares'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
