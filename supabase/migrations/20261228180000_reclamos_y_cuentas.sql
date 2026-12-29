-- PeruBaba · Fase E: Libro de Reclamaciones, cierre de cuentas y limpieza.

-- 1. Libro de Reclamaciones ---------------------------------------------------
-- Los campos son los de la hoja oficial (DS 011-2011-PCM y DS 006-2014-PCM). No pide cuenta ni
-- queda unido a una: si alguien la cierra, su reclamo sigue, como manda la ley.
create table public.reclamos (
  id uuid primary key,
  anio smallint not null,
  numero integer not null,
  tipo text not null,
  nombre text not null,
  documento_tipo text not null,
  documento text not null,
  correo text not null,
  telefono text,
  domicilio text,
  apoderado text,
  bien text not null,
  monto_centimos integer,
  descripcion text,
  detalle text not null,
  pedido text,
  por_carta boolean not null default false,
  creado_en timestamptz not null default now(),
  responder_hasta date not null,
  respuesta text,
  respondido_en timestamptz,
  respondido_por uuid references public.perfiles (id) on delete set null,
  copia_enviada_en timestamptz,
  respuesta_enviada_en timestamptz,

  constraint reclamos_en_orden unique (anio, numero),
  constraint reclamos_tipo_valido check (tipo in ('reclamo', 'queja')),
  constraint reclamos_nombre_valido check (char_length(nombre) between 3 and 100),
  constraint reclamos_documento_valido check (
    case documento_tipo
      when 'dni' then documento ~ '^\d{8}$'
      when 'ce' then documento ~ '^[A-Z0-9]{8,12}$'
      when 'pasaporte' then documento ~ '^[A-Z0-9]{5,15}$'
      else false
    end
  ),
  constraint reclamos_correo_valido check (
    char_length(correo) <= 254 and correo ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'
  ),
  constraint reclamos_telefono_valido check (telefono ~ '^[0-9+ ()-]{6,20}$'),
  constraint reclamos_domicilio_valido check (
    (not por_carta or domicilio is not null)
    and (domicilio is null or char_length(domicilio) between 5 and 200)
  ),
  constraint reclamos_apoderado_valido check (char_length(apoderado) between 3 and 100),
  constraint reclamos_bien_valido check (bien in ('servicio', 'producto')),
  constraint reclamos_monto_valido check (monto_centimos between 1 and 99999900),
  constraint reclamos_descripcion_valida check (char_length(descripcion) between 1 and 300),
  constraint reclamos_detalle_valido check (char_length(detalle) between 10 and 3000),
  constraint reclamos_pedido_valido check (char_length(pedido) between 1 and 1000),
  constraint reclamos_respuesta_completa check ((respuesta is null) = (respondido_en is null)),
  constraint reclamos_respuesta_valida check (char_length(respuesta) between 10 and 5000)
);

create index reclamos_por_responder_idx on public.reclamos (responder_hasta) where respuesta is null;

comment on table public.reclamos is
  'Se guardan dos años como mínimo. Solo los ven los administradores.';
comment on column public.reclamos.id is
  'Lo pone el celular: si internet se corta y lo envía de nuevo, no sale repetido.';
comment on column public.reclamos.responder_hasta is
  '15 días hábiles, sin prórroga (DS 101-2022-PCM). No descuenta los feriados: vence antes, nunca
   después.';

alter table public.reclamos enable row level security;
revoke all on public.reclamos from anon, authenticated;
grant select on public.reclamos to authenticated;
grant select, insert, update, delete on public.reclamos to service_role;

create policy "Solo los administradores ven los reclamos"
  on public.reclamos for select
  to authenticated
  using ((select public.soy_administrador()));

create function interno.sumar_dias_habiles(p_desde date, p_dias integer)
returns date
language sql
immutable
set search_path = ''
as $$
  select dia
  from (
    select p_desde + n as dia, row_number() over (order by n) as habiles
    from generate_series(1, p_dias * 2 + 7) as n
    where extract(isodow from p_desde + n) < 6
  ) habiles
  where habiles = p_dias;
$$;

-- El número es correlativo por año y sin saltos, como en el libro de papel.
create function public.presentar_reclamo(
  p_id uuid,
  p_tipo text,
  p_nombre text,
  p_documento_tipo text,
  p_documento text,
  p_correo text,
  p_detalle text,
  p_bien text default 'servicio',
  p_telefono text default null,
  p_domicilio text default null,
  p_apoderado text default null,
  p_monto_centimos integer default null,
  p_descripcion text default null,
  p_pedido text default null,
  p_por_carta boolean default false
)
returns table (anio smallint, numero integer, creado_en timestamptz, responder_hasta date)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hoy date := (now() at time zone 'America/Lima')::date;
  v_anio smallint := extract(year from v_hoy);
begin
  -- De a uno, para que dos no tomen el mismo número.
  perform pg_advisory_xact_lock(hashtext('reclamos'));

  if not exists (select from public.reclamos r where r.id = p_id) then
    if (
      select count(*) >= 5
      from public.reclamos r
      where lower(r.correo) = lower(p_correo) and r.creado_en > now() - interval '1 day'
    ) then
      raise exception 'demasiados_reclamos';
    end if;

    insert into public.reclamos (
      id, anio, numero, tipo, nombre, documento_tipo, documento, correo, telefono, domicilio,
      apoderado, bien, monto_centimos, descripcion, detalle, pedido, por_carta, responder_hasta
    )
    values (
      p_id, v_anio,
      (select coalesce(max(r.numero), 0) + 1 from public.reclamos r where r.anio = v_anio),
      p_tipo, p_nombre, p_documento_tipo, p_documento, p_correo, p_telefono, p_domicilio,
      p_apoderado, p_bien, p_monto_centimos, p_descripcion, p_detalle, p_pedido, p_por_carta,
      interno.sumar_dias_habiles(v_hoy, 15)
    );
  end if;

  return query
    select r.anio, r.numero, r.creado_en, r.responder_hasta from public.reclamos r where r.id = p_id;
end;
$$;

create function public.responder_reclamo(p_reclamo uuid, p_respuesta text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.soy_administrador() then
    raise exception 'Solo para administradores' using errcode = '42501';
  end if;
  update public.reclamos
  set respuesta = p_respuesta, respondido_en = now(), respondido_por = auth.uid()
  where id = p_reclamo and respuesta is null;
  if not found then
    raise exception 'ya_resuelto';
  end if;
end;
$$;

-- 2. Borrar la cuenta ---------------------------------------------------------
-- Se va todo lo que cuelga de la persona: perfil, publicaciones, chats, ventas, favoritos. Los
-- archivos los borra antes la app: la base no puede.
create function public.borrar_mi_cuenta()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users where id = auth.uid();
$$;

-- 3. Limpieza -----------------------------------------------------------------
-- Archivos que ya no son de nada: fotos que se subieron y nunca se publicaron, fotos de perfil
-- cambiadas, documentos ya revisados y lo que quede de una cuenta borrada. Lo que alguien está
-- escribiendo no se toca: el borrador vive 30 días en su celular.
create function public.archivos_sueltos()
returns table (almacen text, ruta text)
language sql
stable
security definer
set search_path = ''
as $$
  select o.bucket_id, o.name
  from storage.objects o
  cross join lateral (
    select
      split_part(o.name, '/', 1) as carpeta,
      -- Cada foto son dos archivos: «nombre.jpg» y «nombre-mini».
      regexp_replace(split_part(o.name, '/', 2), '(\.jpg|-mini)$', '') as archivo
  ) a
  left join public.perfiles p on p.id::text = a.carpeta
  where o.created_at < now() - interval '1 day'
    and case o.bucket_id
      when 'publicaciones' then
        p.id is null
        or (
          o.created_at < now() - interval '31 days'
          and not exists (
            select from public.publicaciones u
            where u.vendedor_id = p.id and a.archivo = any (u.fotos)
          )
        )
      when 'avatares' then p.foto_path is distinct from o.name
      when 'documentos' then not exists (
        select from public.verificaciones v where v.foto_path = o.name
      )
      else false
    end
  limit 1000;
$$;

-- Para escribirle a una persona o, sin decir a quién, a todos los administradores.
create function public.correos_para_avisar(p_persona uuid default null)
returns table (persona_id uuid, correo text, nombre text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, u.email::text, p.nombre
  from public.perfiles p
  join auth.users u on u.id = p.id
  where p.id = p_persona
    or (p_persona is null and p.id in (select a.persona_id from public.administradores a));
$$;

-- 4. Quién usa cada función ---------------------------------------------------
revoke execute on function interno.sumar_dias_habiles(date, integer) from public;

-- El Libro de Reclamaciones es para cualquiera, con cuenta o sin ella.
revoke execute on function public.presentar_reclamo(
  uuid, text, text, text, text, text, text, text, text, text, text, integer, text, text, boolean
) from public;
grant execute on function public.presentar_reclamo(
  uuid, text, text, text, text, text, text, text, text, text, text, integer, text, text, boolean
) to anon, authenticated;

revoke execute on function public.responder_reclamo(uuid, text) from public, anon;
revoke execute on function public.borrar_mi_cuenta() from public, anon;
grant execute on function public.responder_reclamo(uuid, text) to authenticated;
grant execute on function public.borrar_mi_cuenta() to authenticated;

-- Traen datos de otras personas: solo para el servidor.
revoke execute on function public.archivos_sueltos() from public, anon, authenticated;
revoke execute on function public.correos_para_avisar(uuid) from public, anon, authenticated;
grant execute on function public.archivos_sueltos() to service_role;
grant execute on function public.correos_para_avisar(uuid) to service_role;
