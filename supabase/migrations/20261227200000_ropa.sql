-- PeruBaba · Fase C: cada categoría pide sus propios datos. La primera, ropa y moda.

-- 1. Qué pide cada categoría --------------------------------------------------
-- Para agregar un dato, o una opción a uno que ya existe: una fila nueva. La app lo
-- pregunta al publicar, lo ofrece en los filtros y lo encuentra al buscar sin
-- cambiar código.
create table public.atributos (
  categoria_id text not null references public.categorias (id) on delete cascade,
  id text not null check (id ~ '^[a-z]+$'),
  nombre text not null,
  pregunta text not null,
  ayuda text,
  falta text,
  varias boolean not null default false,
  libre boolean not null default false,
  en_tarjeta boolean not null default false,
  orden smallint not null,
  primary key (categoria_id, id),
  unique (categoria_id, orden),
  -- Va en la dirección y en los formularios, donde estos nombres ya están ocupados.
  constraint atributos_id_disponible check (id <> all (array[
    'q', 'categoria', 'estado', 'distrito', 'cercanos', 'min', 'max', 'orden', 'hasta',
    'filtros', 'fotos', 'titulo', 'precio', 'detalle', 'descripcion', 'atributos'
  ]))
);

comment on column public.atributos.id is
  'Aparece en la dirección: /buscar?categoria=ropa&talla=m. El que se llama "tipo" dice qué es la
   cosa: sus palabras sugieren la categoría y su nombre va en los títulos.';
comment on column public.atributos.falta is 'Qué decir si no se responde. Vacío: es opcional.';
comment on column public.atributos.varias is 'Se puede marcar más de una opción.';
comment on column public.atributos.libre is
  'Se escribe. Las opciones son sugerencias, y las únicas que salen en los filtros.';
comment on column public.atributos.en_tarjeta is 'Se ve en las listas, junto al estado.';
comment on column public.atributos.orden is
  'Una respuesta solo puede limitar las opciones de las preguntas que van después.';

create table public.opciones (
  categoria_id text not null,
  atributo_id text not null,
  id text not null check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nombre text not null,
  frase text,
  icono text check (icono ~ '^[MmLlHhVvCcSsQqTtAaZz0-9 ,.-]+$'),
  palabras text[] not null default '{}',
  busqueda text,
  grupos text[],
  muestra text[],
  orden smallint not null,
  primary key (categoria_id, atributo_id, id),
  foreign key (categoria_id, atributo_id)
    references public.atributos (categoria_id, id) on delete cascade
);

comment on column public.opciones.frase is
  'Cómo se dice dentro de una oración: "para mujer", "talla M". Vacío: igual que el nombre.';
comment on column public.opciones.palabras is
  'Si el título las trae, la opción se marca sola al publicar. Sin tildes y en singular, salvo que
   solo valga el plural: "lentes" sí, "lente" no. Puede ser una frase.';
comment on column public.opciones.busqueda is
  'Con qué se encuentra en el buscador, además del título. Solo lo que vale para todo lo que tenga
   esta opción: todo jean es un pantalón, pero no todo pantalón es un jean.';
comment on column public.opciones.grupos is
  'Solo se ofrece si lo que ya se eligió muestra alguno de estos grupos. Vacío: siempre.';
comment on column public.opciones.muestra is
  'Qué grupos se ofrecen después de elegirla, y en qué orden. Una lista sin nada: ninguno.
   Vacío: no limita.';

-- 2. Los datos de cada publicación --------------------------------------------
alter table public.publicaciones
  add column atributos jsonb not null default '{}',
  add column clave_atributos text not null default '';

comment on column public.publicaciones.atributos is
  'Lo que pide su categoría: {"genero": ["mujer"], "talla": ["m"]}. Siempre listas de textos.';
comment on column public.publicaciones.clave_atributos is
  'Lo que se encuentra en el buscador por esos datos, escrito como suena. Si cambia una opción, se
   renueva con: update publicaciones set atributos = atributos where categoria_id = ...';

-- ¿Se puede elegir esta opción junto a lo ya elegido? Una zapatilla no tiene talla M.
create function interno.va_con(p_categoria text, p_elegidos jsonb, p_grupos text[])
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_grupos is null or coalesce(bool_and(alguno), true)
  from (
    select bool_or(o.muestra && p_grupos) as alguno
    from public.opciones o
    where o.categoria_id = p_categoria
      and o.muestra is not null
      and p_elegidos -> o.atributo_id ? o.id
    group by o.atributo_id
  ) as limites;
$$;

-- Repite las reglas de src/lib/atributos.ts y guarda solo lo que la categoría pide.
create function interno.revisar_atributos()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  dato public.atributos;
  elegidas text[];
  correctas integer;
  texto text;
  vale boolean;
  limpios jsonb := '{}';
  textos text := '';
begin
  for dato in
    select * from public.atributos a where a.categoria_id = new.categoria_id order by a.orden
  loop
    select coalesce(array_agg(distinct valor), '{}') into elegidas
    from jsonb_array_elements_text(new.atributos -> dato.id) as valor;

    if elegidas = '{}' then
      vale := dato.falta is null or not (dato.libre or exists (
        select from public.opciones o
        where o.categoria_id = dato.categoria_id
          and o.atributo_id = dato.id
          and interno.va_con(dato.categoria_id, limpios, o.grupos)
      ));
    else
      select count(*), string_agg(case when o.id is null then valor else o.busqueda end, ' ')
      into correctas, texto
      from unnest(elegidas) as valor
      left join public.opciones o
        on o.categoria_id = dato.categoria_id and o.atributo_id = dato.id and o.id = valor
      where case
        when o.id is not null then interno.va_con(dato.categoria_id, limpios, o.grupos)
        else dato.libre and valor = btrim(valor) and char_length(valor) between 1 and 30
      end;
      vale := correctas = cardinality(elegidas) and (correctas = 1 or dato.varias);
      limpios := limpios || jsonb_build_object(dato.id, elegidas);
      textos := concat_ws(' ', textos, texto);
    end if;

    if not vale then
      raise exception 'El dato "%" de la categoría "%" no es válido.', dato.id, dato.categoria_id
        using errcode = 'check_violation', constraint = 'publicaciones_atributos_validos';
    end if;
  end loop;

  new.atributos := limpios;
  new.clave_atributos := interno.clave(textos);
  return new;
end;
$$;

create trigger publicaciones_revisar_atributos
  before insert or update of categoria_id, atributos on public.publicaciones
  for each row execute function interno.revisar_atributos();

-- 3. Permisos -----------------------------------------------------------------
alter table public.atributos enable row level security;
alter table public.opciones enable row level security;

revoke all on public.atributos, public.opciones from anon, authenticated;
grant select on public.atributos, public.opciones to anon, authenticated;
grant select, insert, update, delete on public.atributos, public.opciones to service_role;
grant insert (atributos), update (atributos) on public.publicaciones to authenticated;

revoke execute on function interno.va_con(text, jsonb, text[]) from public;
revoke execute on function interno.revisar_atributos() from public;
grant execute on function interno.va_con(text, jsonb, text[]) to authenticated;

create policy "Cualquiera ve los datos que pide cada categoría"
  on public.atributos for select
  to anon, authenticated
  using (true);

create policy "Cualquiera ve las opciones"
  on public.opciones for select
  to anon, authenticated
  using (true);

-- 4. Buscar -------------------------------------------------------------------
-- Igual que antes, salvo que la "x" repetida se queda: XXL no es XL.
create or replace function interno.clave(texto text)
returns text
language plpgsql
immutable
strict
parallel safe
set search_path = ''
as $$
declare
  t text := lower(translate(
    texto,
    'ÁÀÂÄÉÈÊËÍÌÎÏÓÒÔÖÚÙÛÜÑÇáàâäéèêëíìîïóòôöúùûüñç',
    'aaaaeeeeiiiioooouuuuncaaaaeeeeiiiioooouuuunc'
  ));
begin
  t := regexp_replace(t, '[^a-z0-9]+', ' ', 'g');
  t := replace(t, 'ch', 'C');                         -- la "ch" no lleva h muda
  t := replace(t, 'h', '');
  t := replace(t, 'll', 'y');
  t := translate(t, 'vz', 'bs');
  t := regexp_replace(t, 'c(?=[ei])', 's', 'g');      -- cena = sena
  t := regexp_replace(t, 'qu(?=[ei])', 'k', 'g');     -- queso = keso
  t := translate(t, 'cqC', 'kkc');                    -- y la "ch" queda como "c"
  t := regexp_replace(t, 'g(?=[ei])', 'j', 'g');      -- gente = jente
  t := regexp_replace(t, 'gu(?=[ei])', 'g', 'g');     -- guitarra = gitarra
  t := regexp_replace(t, 'n(?=[pb])', 'm', 'g');      -- lanpara = lampara
  t := regexp_replace(t, '([a-wyz])\1+', '\1', 'g');  -- letras repetidas
  return btrim(t);
end;
$$;

update public.publicaciones set titulo = titulo, descripcion = descripcion
where concat(titulo, descripcion) ilike '%xx%';

-- Igual que antes, salvo que "talla M" va junto: la M sola no dice nada.
create or replace function interno.palabras(texto text)
returns text[]
language sql
immutable
parallel safe
set search_path = ''
as $$
  select coalesce(array_agg(distinct
    case
      when palabra like '% %' then palabra
      when palabra ~ '^.{2,}[^aeiou]es$' and length(palabra) >= 5 then left(palabra, -2)
      when palabra ~ '^.{3,}s$' then left(palabra, -1)
      else palabra
    end
  ), '{}')
  from regexp_matches(
    interno.clave(coalesce(texto, '')), 'taya (?:[0-9]+|x*[sml])\M|[a-z0-9]+', 'g'
  ) as hallada
  cross join unnest(hallada) as palabra
  where palabra !~ '^[a-z]$'
    and palabra <> all (array[
      'de', 'del', 'la', 'las', 'el', 'los', 'lo', 'un', 'una', 'unos', 'unas', 'al',
      'para', 'por', 'con', 'en', 'mi', 'tu', 'su', 'ke', 'se', 'me',
      'bendo', 'kompro', 'busko', 'kiero', 'nesesito', 'barato', 'barata', 'usado', 'usada',
      'usados', 'usadas', 'segunda', 'mano', 'soles'
    ]);
$$;

-- Cambia la lista de parámetros, así que hay que crearla de nuevo.
drop function public.buscar_publicaciones(
  text, text, text[], text, integer, integer, text, text, integer
);

-- Una sola función para el inicio, la búsqueda y "Cerca de ti". Corre con los
-- permisos de quien pregunta, así que nunca muestra algo que no podría ver.
--
-- Si nada tiene todas las palabras, devuelve lo que más se acerca y lo marca con
-- `parcial`, para que la pantalla lo diga.
create function public.buscar_publicaciones(
  p_texto text default '',
  p_categoria text default null,
  p_atributos jsonb default '{}',
  p_estados text[] default null,
  p_distrito text default null,
  p_precio_min integer default null,
  p_precio_max integer default null,
  p_cerca_de text default null,
  p_orden text default 'recientes',
  p_limite integer default 24
)
returns table (
  codigo text,
  titulo text,
  precio_centimos integer,
  categoria_id text,
  atributos jsonb,
  estado text,
  situacion text,
  fotos text[],
  vendedor_id uuid,
  distrito_id text,
  distrito text,
  parcial boolean,
  total integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  with busqueda as (
    -- Un texto larguísimo solo serviría para cansar a la base.
    select interno.palabras(left(p_texto, 100)) as palabras
  ),
  candidatas as (
    select
      p.codigo, p.titulo, p.precio_centimos, p.categoria_id, p.atributos, p.estado, p.situacion,
      p.fotos, p.vendedor_id, p.publicada_en, d.id as distrito_id, d.nombre as distrito,
      cardinality(b.palabras) as pedidas,
      r.aciertos, r.puntos,
      max(r.aciertos) over () as mejor,
      -- Primero su distrito; después, por tramos de 3 km, lo más reciente.
      case when d.id = p_cerca_de then 0 else 1 + floor(k.km / 3) end as lejania
    from public.publicaciones p
    join public.perfiles v on v.id = p.vendedor_id
    join public.distritos d on d.id = v.distrito_id
    join public.categorias c on c.id = p.categoria_id
    cross join busqueda b
    left join public.distritos o on o.id = p_cerca_de
    cross join lateral (
      select interno.distancia_km(o.latitud, o.longitud, d.latitud, d.longitud) as km
    ) k
    cross join lateral (
      select
        count(*) filter (where s.puntos > 0) as aciertos,
        coalesce(sum(s.puntos), 0) as puntos
      from unnest(b.palabras) as palabra
      cross join lateral (
        -- "bici" encuentra "bicicleta", pero "talla 3" no encuentra "talla 38".
        select '% ' || palabra || case when palabra like '% %' then ' %' else '%' end as patron
      ) f
      cross join lateral (
        select case
          when ' ' || p.clave_titulo || ' ' like f.patron then 3.0
          when ' ' || p.clave_atributos || ' ' like f.patron then 2.0
          when ' ' || c.clave || ' ' like f.patron then 1.5
          -- En palabras cortas, una letra cambia el sentido: silla no es sillón.
          when palabra ~ '^[a-z]{5,}$'
            and extensions.word_similarity(palabra, p.clave_titulo)
              >= case when length(palabra) = 5 then 0.6 else 0.5 end then 1.2
          when ' ' || p.clave_descripcion || ' ' like f.patron then 0.6
          else 0
        end as puntos
      ) s
    ) r
    where p.situacion = 'activa'
      and (p_categoria is null or p.categoria_id = p_categoria)
      -- {"talla": ["s", "m"], "marca": ["nike"]}: de cada dato, cualquiera de las elegidas.
      and not exists (
        select from jsonb_each(p_atributos) as pedido
        where (
          p.atributos -> pedido.key ?| array(select jsonb_array_elements_text(pedido.value))
        ) is not true
      )
      and (p_estados is null or p.estado = any (p_estados))
      and (p_distrito is null or v.distrito_id = p_distrito)
      and (p_precio_min is null or p.precio_centimos >= p_precio_min)
      and (p_precio_max is null or p.precio_centimos <= p_precio_max)
      and (p_cerca_de is null or k.km <= 12)
  )
  select
    codigo, titulo, precio_centimos, categoria_id, atributos, estado, situacion, fotos,
    vendedor_id, distrito_id, distrito,
    aciertos < pedidas as parcial,
    count(*) over ()::integer as total
  from candidatas
  where pedidas = 0 or (aciertos > 0 and aciertos = mejor)
  order by
    case when p_orden = 'precio-menor' then precio_centimos end asc,
    case when p_orden = 'precio-mayor' then precio_centimos end desc,
    case when p_orden = 'cerca' then lejania end asc,
    case when p_orden = 'relevancia' then puntos end desc,
    publicada_en desc,
    codigo
  limit least(greatest(coalesce(p_limite, 24), 1), 240);
$$;

revoke execute on function public.buscar_publicaciones(
  text, text, jsonb, text[], text, integer, integer, text, text, integer
) from public;
grant execute on function public.buscar_publicaciones(
  text, text, jsonb, text[], text, integer, integer, text, text, integer
) to anon, authenticated;

-- Las opciones que hoy tienen algo a la venta, primero las que más tienen. Sirve para
-- no ofrecer marcas que nadie vende. Lo que la gente escribe por su cuenta no sale.
create function public.opciones_en_venta()
returns table (categoria_id text, atributo_id text, opcion_id text, total integer)
language sql
stable
security invoker
set search_path = ''
as $$
  select o.categoria_id, o.atributo_id, o.id, count(*)::integer as total
  from public.publicaciones p
  cross join lateral jsonb_each(p.atributos) as dato
  cross join lateral jsonb_array_elements_text(dato.value) as valor
  join public.opciones o
    on o.categoria_id = p.categoria_id and o.atributo_id = dato.key and o.id = valor
  where p.situacion = 'activa'
  group by o.categoria_id, o.atributo_id, o.id
  order by total desc, o.orden, o.id;
$$;

revoke execute on function public.opciones_en_venta() from public;
grant execute on function public.opciones_en_venta() to anon, authenticated;

-- 5. Ropa y moda --------------------------------------------------------------
insert into public.atributos
  (categoria_id, id, nombre, pregunta, ayuda, falta, varias, libre, en_tarjeta, orden)
values
  (
    'ropa', 'genero', 'Para quién', '¿Para quién es?', 'Puedes marcar más de una opción.',
    'Marca para quién es.', true, false, false, 1
  ),
  (
    'ropa', 'tipo', 'Prenda', '¿Qué prenda es?', null,
    'Elige qué prenda es.', false, false, false, 2
  ),
  (
    'ropa', 'talla', 'Talla', '¿Qué talla es?', null,
    'Elige la talla. Si no la ves, elige «Otra».', false, false, true, 3
  ),
  (
    'ropa', 'marca', 'Marca', '¿De qué marca es?', 'Opcional. Ponla solo si es original.',
    null, false, true, false, 4
  );

insert into public.opciones
  (categoria_id, atributo_id, id, nombre, frase, palabras, busqueda, muestra, orden)
values
  (
    'ropa', 'genero', 'mujer', 'Mujer', 'para mujer',
    array['mujer', 'dama', 'senora', 'femenino', 'femenina', 'unisex'],
    'mujer dama señora femenino', array['En letras', 'En números', 'Calzado'], 1
  ),
  (
    'ropa', 'genero', 'hombre', 'Hombre', 'para hombre',
    array['hombre', 'caballero', 'varon', 'masculino', 'masculina', 'unisex'],
    'hombre caballero varón masculino', array['En letras', 'En números', 'Calzado'], 2
  ),
  (
    'ropa', 'genero', 'nina', 'Niña', 'para niña', array['nina'],
    'niña', array['Niños, por edad', 'Calzado de niños', 'Calzado'], 3
  ),
  (
    'ropa', 'genero', 'nino', 'Niño', 'para niño', array['nino'],
    'niño', array['Niños, por edad', 'Calzado de niños', 'Calzado'], 4
  ),
  (
    'ropa', 'genero', 'bebe', 'Bebé', 'para bebé', array['bebe', 'recien nacido'],
    'bebé', array['Bebés, por meses', 'Calzado de niños'], 5
  );

insert into public.opciones
  (categoria_id, atributo_id, id, nombre, palabras, busqueda, muestra, icono, orden)
values
  (
    'ropa', 'tipo', 'casacas', 'Casacas y abrigos',
    array['casaca', 'abrigo', 'chaqueta', 'parka', 'cortaviento', 'impermeable', 'chaleco',
      'poncho', 'gabardina', 'sobretodo'],
    'casaca chaqueta', array['En letras', 'Niños, por edad', 'Bebés, por meses'],
    'M92.55,32.78A8,8,0,0,1,96,32L160,32A8,8,0,0,1,163.45,32.78L209.45,54.78A8,8,0,0,1,213.72,59.9L243.72,169.9A8,8,0,0,1,238.41,179.63L200.41,191.63A8,8,0,0,1,190.24,185.94L192,192.98L192,216A8,8,0,0,1,184,224L72,224A8,8,0,0,1,64,216L64,192.98L65.76,185.94A8,8,0,0,1,55.59,191.63L17.59,179.63A8,8,0,0,1,12.28,169.9L42.28,59.9A8,8,0,0,1,46.55,54.78ZM56.75,67.64L29.74,166.69L52.3,173.81L64.24,126.06A8,8,0,0,1,80,128L80,208L176,208L176,128A8,8,0,0,1,191.76,126.06L203.7,173.81L226.26,166.69L199.25,67.64L158.19,48L97.81,48ZM120,80A8,8,0,0,1,136,80L136,208A8,8,0,0,1,120,208ZM89.75,45A8,8,0,0,1,102.25,35L134.25,75A8,8,0,0,1,121.75,85ZM153.75,35A8,8,0,0,1,166.25,45L134.25,85A8,8,0,0,1,121.75,75Z', 1
  ),
  (
    'ropa', 'tipo', 'poleras', 'Poleras y chompas',
    array['polera', 'chompa', 'sudadera', 'cardigan', 'sueter', 'hoodie', 'cafarena'],
    'sudadera', array['En letras', 'Niños, por edad', 'Bebés, por meses'],
    'M237.31,120.53,183,39.12A16,16,0,0,0,169.73,32H86.27A16,16,0,0,0,73,39.12L18.69,120.53a16,16,0,0,0-2.13,13.09L38,212.21A16,16,0,0,0,53.43,224H80a16,16,0,0,0,16-16V192h64v16a16,16,0,0,0,16,16h26.57A16,16,0,0,0,218,212.21l21.44-78.59A16,16,0,0,0,237.31,120.53ZM80,176V69l24,14.15V136a8,8,0,0,0,16,0V92.57l3.94,2.32a8,8,0,0,0,8.12,0L136,92.57V128a8,8,0,0,0,16,0V83.14L176,69V176ZM169.73,48l2.92,4.39L128,78.71,83.35,52.39,86.27,48ZM80,208H53.43L32,129.41l32-48V176a16,16,0,0,0,16,16Zm122.57,0H176V192a16,16,0,0,0,16-16V81.41l32,48Z', 2
  ),
  (
    'ropa', 'tipo', 'polos', 'Polos y tops',
    array['polo', 'top', 'camiseta', 'bividi', 'body'],
    'camiseta', array['En letras', 'Niños, por edad', 'Bebés, por meses'],
    'M247.59,61.22,195.83,33A8,8,0,0,0,192,32H160a8,8,0,0,0-8,8,24,24,0,0,1-48,0,8,8,0,0,0-8-8H64a8,8,0,0,0-3.84,1L8.41,61.22A15.76,15.76,0,0,0,1.82,82.48l19.27,36.81A16.37,16.37,0,0,0,35.67,128H56v80a16,16,0,0,0,16,16H184a16,16,0,0,0,16-16V128h20.34a16.37,16.37,0,0,0,14.58-8.71l19.27-36.81A15.76,15.76,0,0,0,247.59,61.22ZM35.67,112a.62.62,0,0,1-.41-.13L16.09,75.26,56,53.48V112ZM184,208H72V48h16.8a40,40,0,0,0,78.38,0H184Zm36.75-96.14a.55.55,0,0,1-.41.14H200V53.48l39.92,21.78Z', 3
  ),
  (
    'ropa', 'tipo', 'camisas', 'Camisas y blusas',
    array['camisa', 'blusa', 'guayabera'],
    null, array['En letras', 'Niños, por edad', 'Bebés, por meses'],
    'M200,40H179.31L165.66,26.34h0A8,8,0,0,0,160,24H96a8,8,0,0,0-5.66,2.34h0L76.69,40H56A16,16,0,0,0,40,56V208a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V56A16,16,0,0,0,200,40ZM128,65.58,111,40h34.1Zm33.24-21L168,51.31V104L138.57,78.56ZM88,51.31l6.76-6.75,22.67,34L88,104ZM56,56H72v48a15.85,15.85,0,0,0,9.21,14.49A16.1,16.1,0,0,0,88,120a15.89,15.89,0,0,0,10.2-3.73.52.52,0,0,0,.11-.1L120,97.48V208H56ZM200,208H136V97.48l21.65,18.7a.52.52,0,0,0,.11.1A15.89,15.89,0,0,0,168,120a16.1,16.1,0,0,0,6.83-1.54A15.85,15.85,0,0,0,184,104V56h16Z', 4
  ),
  (
    'ropa', 'tipo', 'vestidos', 'Vestidos y enterizos',
    array['vestido', 'enterizo', 'enterito', 'jumper', 'overol', 'mameluco', 'traje de novia'],
    null, array['En letras', 'Niños, por edad', 'Bebés, por meses'],
    'M214.7,209.7a1.89,1.89,0,0,0-.11-.25l-45.48-96.86,20.5-32.18a1.74,1.74,0,0,0,.11-.18,16,16,0,0,0,0-16.46c-.09-.16-.2-.32-.3-.47L168,32.7V8a8,8,0,0,0-16,0V32.42L146.74,39a24,24,0,0,1-37.48,0L104,32.42V8A8,8,0,0,0,88,8V32.7L66.58,63.3c-.1.15-.21.31-.3.47a16,16,0,0,0,0,16.46,1.74,1.74,0,0,0,.11.18l20.5,32.18L41.41,209.45a1.89,1.89,0,0,0-.11.25A16,16,0,0,0,56,232H200a16,16,0,0,0,14.71-22.3ZM80,72,96.43,48.57l.33.42a40,40,0,0,0,62.48,0l.33-.42L176,72l-20.38,32H100.39ZM56,216l45.07-96h53.84L200,216Z', 5
  ),
  (
    'ropa', 'tipo', 'pantalones', 'Pantalones y jeans',
    array['pantalon', 'jean', 'jogger', 'leggin', 'legging', 'palazzo'],
    'pantalón', array['En letras', 'En números', 'Niños, por edad', 'Bebés, por meses'],
    'M223.88,214l-22-176A16,16,0,0,0,186,24H70A16,16,0,0,0,54.12,38l-22,176A16,16,0,0,0,48,232H88.69a16,16,0,0,0,15.51-12.06l23.8-92,23.79,91.94A16,16,0,0,0,167.31,232H208a16,16,0,0,0,15.88-18ZM192.9,95.2A32.13,32.13,0,0,1,169,72h21ZM186,40l2,16H68l2-16ZM66,72H87A32.13,32.13,0,0,1,63.1,95.2ZM88.69,216H48L61,111.73A48.08,48.08,0,0,0,103.32,72H120V95Zm78.6-.06L136,95V72h16.68A48.08,48.08,0,0,0,195,111.73L208,216Z', 6
  ),
  (
    'ropa', 'tipo', 'shorts', 'Shorts y faldas',
    array['short', 'falda', 'bermuda', 'minifalda', 'pollera'],
    null, array['En letras', 'En números', 'Niños, por edad', 'Bebés, por meses'],
    'M48.16,46.43A8,8,0,0,1,56,40L200,40A8,8,0,0,1,207.84,46.43L235.84,186.43A8,8,0,0,1,229.65,195.83L153.65,211.83A8,8,0,0,1,144.37,206.41L128,154.57L111.63,206.41A8,8,0,0,1,102.35,211.83L26.35,195.83A8,8,0,0,1,20.16,186.43ZM37.4,181.8L98.55,194.68L120.37,125.59A8,8,0,0,1,135.63,125.59L157.45,194.68L218.6,181.8L193.44,56L62.56,56ZM51,88A8,8,0,0,1,51,72L205,72A8,8,0,0,1,205,88Z', 7
  ),
  (
    'ropa', 'tipo', 'zapatillas', 'Zapatillas',
    array['zapatilla', 'chimpun'],
    'calzado', array['Calzado de niños', 'Calzado'],
    'M228.65,129.11l-60.73-20.24a24,24,0,0,1-14.32-13L130.39,41.6s0-.07,0-.1A16,16,0,0,0,110.25,33L34.53,60.49A16.05,16.05,0,0,0,24,75.53V192a16,16,0,0,0,16,16H240a16,16,0,0,0,16-16V167.06A40,40,0,0,0,228.65,129.11ZM115.72,48l7.11,16.63-21.56,7.85A8,8,0,0,0,104,88a7.91,7.91,0,0,0,2.73-.49l22.4-8.14,4.74,11.07-16.6,6A8,8,0,0,0,120,112a7.91,7.91,0,0,0,2.73-.49l17.6-6.4a40.24,40.24,0,0,0,7.68,10l-14.74,5.36A8,8,0,0,0,136,136a8.14,8.14,0,0,0,2.73-.48l28-10.18,56.87,18.95A24,24,0,0,1,238.93,160H40V75.53ZM40,192h0V176H240v16Z', 8
  ),
  (
    'ropa', 'tipo', 'zapatos', 'Zapatos y sandalias',
    array['zapato', 'calzado', 'sandalia', 'taco', 'mocasin', 'balerina', 'alpargata',
      'sayonara', 'pantufla'],
    'zapatos calzado', array['Calzado de niños', 'Calzado'],
    'M231,156.19,180,144.7,69.66,34.34a8,8,0,0,0-11.56.26C36.11,58.64,24,89,24,120v72a16,16,0,0,0,16,16H72a16,16,0,0,0,16-16V143.06c2.49,1.45,4.94,3,7.34,4.64a112.45,112.45,0,0,1,40.55,50.39A15.9,15.9,0,0,0,150.72,208H240a16,16,0,0,0,16-16v-4.73A31.72,31.72,0,0,0,231,156.19ZM72,192H40V128.29a110.88,110.88,0,0,1,32,7.12Zm168,0H150.68a128.36,128.36,0,0,0-46.27-57.46,126.9,126.9,0,0,0-64.12-22.26A110.67,110.67,0,0,1,64.46,51.78L170.34,157.66a8,8,0,0,0,3.9,2.14l53.24,12A15.81,15.81,0,0,1,240,187.31Z', 9
  ),
  (
    'ropa', 'tipo', 'botas', 'Botas y botines',
    array['bota', 'botin'],
    'calzado', array['Calzado de niños', 'Calzado'],
    'M192,112H160V56a16,16,0,0,0-16-16H32a8,8,0,0,0-7.47,10.86c11.06,28.84,8.76,83.71-.22,114.93A8.25,8.25,0,0,0,24,168v32a16,16,0,0,0,16,16H66.11a16,16,0,0,0,7.16-1.69L85.89,208h16.22l12.62,6.31a16,16,0,0,0,7.16,1.69h28.22a16,16,0,0,0,7.16-1.69L169.89,208h16.22l12.62,6.31a16,16,0,0,0,7.16,1.69H232a16,16,0,0,0,16-16V168A56.06,56.06,0,0,0,192,112ZM42.86,56H144V80H112a8,8,0,0,0,0,16h32v16H112a8,8,0,0,0,0,16h80a40.07,40.07,0,0,1,39.2,32H42.25C49,129.16,50.41,85.83,42.86,56ZM232,200H205.89l-12.62-6.31a16,16,0,0,0-7.16-1.69H169.89a16,16,0,0,0-7.16,1.69L150.11,200H121.89l-12.62-6.31a16,16,0,0,0-7.16-1.69H85.89a16,16,0,0,0-7.16,1.69L66.11,200H40V176H232Z', 10
  ),
  (
    'ropa', 'tipo', 'carteras', 'Carteras y mochilas',
    array['cartera', 'bolso', 'mochila', 'morral', 'canguro', 'billetera', 'monedero',
      'maletin', 'maleta'],
    null, array[]::text[],
    'M239.89,198.12l-14.26-120a16,16,0,0,0-16-14.12H176a48,48,0,0,0-96,0H46.33a16,16,0,0,0-16,14.12l-14.26,120A16,16,0,0,0,20,210.6a16.13,16.13,0,0,0,12,5.4H223.92A16.13,16.13,0,0,0,236,210.6,16,16,0,0,0,239.89,198.12ZM128,32a32,32,0,0,1,32,32H96A32,32,0,0,1,128,32ZM32,200,46.33,80H80v24a8,8,0,0,0,16,0V80h64v24a8,8,0,0,0,16,0V80h33.75l14.17,120Z', 11
  ),
  (
    'ropa', 'tipo', 'accesorios', 'Accesorios',
    array['correa', 'cinturon', 'gorra', 'gorro', 'sombrero', 'lentes', 'reloj', 'joya',
      'arete', 'collar', 'pulsera', 'anillo', 'bufanda', 'chalina', 'guante', 'corbata',
      'medias'],
    'accesorios', array[]::text[],
    'M128,24h0A104.12,104.12,0,0,0,24,128v56a24,24,0,0,0,24,24,24.11,24.11,0,0,0,14.18-4.64C74.33,194.53,95.6,184,128,184s53.67,10.52,65.81,19.35A24,24,0,0,0,232,184V128A104.12,104.12,0,0,0,128,24Zm88,104v8.87a166,166,0,0,0-40.94-18.22A167,167,0,0,0,146.19,41.9,88.14,88.14,0,0,1,216,128ZM128,44.27a152.47,152.47,0,0,1,30.4,70.46,170.85,170.85,0,0,0-60.84,0A153.31,153.31,0,0,1,128,44.27ZM109.81,41.9a167,167,0,0,0-28.87,76.76A166,166,0,0,0,40,136.88V128A88.14,88.14,0,0,1,109.81,41.9ZM211.66,191.11a8,8,0,0,1-8.44-.69C189.16,180.2,164.7,168,128,168S66.84,180.2,52.78,190.42a8,8,0,0,1-8.44.69A7.77,7.77,0,0,1,40,184V156.07a152,152,0,0,1,176,0V184A7.77,7.77,0,0,1,211.66,191.11Z', 12
  ),
  (
    'ropa', 'tipo', 'deportiva', 'Ropa deportiva',
    array['ropa deportiva', 'conjunto deportivo', 'buzo', 'licra'],
    'ropa deportiva', array['En letras', 'Niños, por edad', 'Bebés, por meses'],
    'M152,88a32,32,0,1,0-32-32A32,32,0,0,0,152,88Zm0-48a16,16,0,1,1-16,16A16,16,0,0,1,152,40Zm67.31,100.68c-.61.28-7.49,3.28-19.67,3.28-13.85,0-34.55-3.88-60.69-20a169.31,169.31,0,0,1-15.41,32.34,104.29,104.29,0,0,1,31.31,15.81C173.92,186.65,184,207.35,184,232a8,8,0,0,1-16,0c0-41.7-34.69-56.71-54.14-61.85-.55.7-1.12,1.41-1.69,2.1-19.64,23.8-44.25,36.18-71.63,36.18A92.29,92.29,0,0,1,31.2,208,8,8,0,0,1,32.8,192c25.92,2.58,48.47-7.49,67-30,12.49-15.14,21-33.61,25.25-47C86.13,92.35,61.27,111.63,61,111.84A8,8,0,1,1,51,99.36c1.5-1.2,37.22-29,89.51,6.57,45.47,30.91,71.93,20.31,72.18,20.19a8,8,0,1,1,6.63,14.56Z', 13
  ),
  (
    'ropa', 'tipo', 'ternos', 'Ternos y sacos',
    array['terno', 'saco', 'blazer', 'traje', 'smoking'],
    null, array['En letras', 'En números', 'Niños, por edad', 'Bebés, por meses'],
    'M92.28,34.1A8,8,0,0,1,100,24L156,24A8,8,0,0,1,163.72,34.1L152.24,76.2L175.81,182.26A8,8,0,0,1,173.66,189.66L133.66,229.66A8,8,0,0,1,122.34,229.66L82.34,189.66A8,8,0,0,1,80.19,182.26L103.76,76.2ZM119.72,73.9A8,8,0,0,1,119.81,77.74L96.76,181.45L128,212.69L159.24,181.45L136.19,77.74A8,8,0,0,1,136.28,73.9L145.53,40L110.47,40ZM112,84A8,8,0,0,1,112,68L144,68A8,8,0,0,1,144,84Z', 14
  ),
  (
    'ropa', 'tipo', 'bano', 'Ropa de baño',
    array['ropa de bano', 'traje de bano', 'short de bano', 'bikini'],
    'ropa de baño', array['En letras', 'Niños, por edad', 'Bebés, por meses'],
    'M176,104a32,32,0,1,0-32-32A32,32,0,0,0,176,104Zm0-48a16,16,0,1,1-16,16A16,16,0,0,1,176,56Zm46.16,129.24a8,8,0,0,1-1,11.26c-17.36,14.39-32.86,19.5-47,19.5-18.58,0-34.82-8.82-49.93-17-25.35-13.76-47.24-25.65-79.07.74a8,8,0,1,1-10.22-12.31c40.17-33.29,70.32-16.93,96.93-2.49,25.35,13.77,47.24,25.65,79.07-.74A8,8,0,0,1,222.16,185.24ZM34.89,147.42a8,8,0,1,0,10.22,12.31c31.83-26.38,53.72-14.5,79.07-.74,15.11,8.2,31.35,17,49.93,17,14.14,0,29.64-5.11,47-19.5a8,8,0,1,0-10.22-12.31,75.79,75.79,0,0,1-19.28,12.06l-53.84-53.82A103.34,103.34,0,0,0,64.24,72H40a8,8,0,0,0,0,16H64.24a87.66,87.66,0,0,1,41.88,10.56L76.49,128.17C63.82,129.35,50.07,134.84,34.89,147.42Zm91.57-33.67,46.13,46.12c-14-.43-26.88-7.39-40.77-14.93-10.75-5.84-22.09-12-34.42-15.05l22.26-22.26A87.14,87.14,0,0,1,126.46,113.75Z', 15
  ),
  (
    'ropa', 'tipo', 'dormir', 'Ropa de dormir',
    array['ropa de dormir', 'pijama', 'bata', 'camison'],
    'ropa de dormir', array['En letras', 'Niños, por edad', 'Bebés, por meses'],
    'M233.54,142.23a8,8,0,0,0-8-2,88.08,88.08,0,0,1-109.8-109.8,8,8,0,0,0-10-10,104.84,104.84,0,0,0-52.91,37A104,104,0,0,0,136,224a103.09,103.09,0,0,0,62.52-20.88,104.84,104.84,0,0,0,37-52.91A8,8,0,0,0,233.54,142.23ZM188.9,190.34A88,88,0,0,1,65.66,67.11a89,89,0,0,1,31.4-26A106,106,0,0,0,96,56,104.11,104.11,0,0,0,200,160a106,106,0,0,0,14.92-1.06A89,89,0,0,1,188.9,190.34Z', 16
  ),
  (
    'ropa', 'tipo', 'uniformes', 'Uniformes y disfraces',
    array['uniforme', 'disfraz', 'disfraces', 'traje tipico'],
    null, array['En letras', 'En números', 'Niños, por edad', 'Bebés, por meses'],
    'M217,34.8a15.94,15.94,0,0,0-14.82-1.71C188.15,38.55,159.82,47.71,128,47.71S67.84,38.55,53.79,33.09A16,16,0,0,0,32,48v55.77c0,35.84,9.65,69.65,27.18,95.18,18.16,26.46,42.6,41,68.82,41s50.66-14.57,68.82-41C214.35,173.44,224,139.63,224,103.79V48A16,16,0,0,0,217,34.8Zm-9,69c0,32.64-8.66,63.23-24.37,86.13C168.54,211.9,148.79,224,128,224s-40.54-12.1-55.63-34.08C56.66,167,48,136.43,48,103.79V48c15.11,5.87,45.58,15.71,80,15.71S192.9,53.87,208,48v55.81Zm-18,18.87A8,8,0,1,1,178,133.33c-2.68-3-8.85-5.33-14-5.33s-11.36,2.34-14,5.33A8,8,0,1,1,138,122.66c5.71-6.38,16.14-10.66,26-10.66S184.25,116.28,190,122.66ZM92,128c-5.19,0-11.36,2.34-14,5.33A8,8,0,1,1,66,122.66C71.75,116.28,82.18,112,92,112s20.25,4.28,26,10.66A8,8,0,1,1,106,133.33C103.36,130.34,97.19,128,92,128Zm76.45,45.19a52.9,52.9,0,0,1-80.9,0A8,8,0,1,1,99.72,162.8a36.89,36.89,0,0,0,56.56,0,8,8,0,0,1,12.17,10.39Z', 17
  ),
  (
    'ropa', 'tipo', 'otras', 'Conjuntos y otras prendas',
    array['ropa', 'conjunto de ropa'],
    null, array['En letras', 'En números', 'Niños, por edad', 'Bebés, por meses'],
    'M241.57,171.2,141.33,96l23.46-17.6A8,8,0,0,0,168,72a40,40,0,1,0-80,0,8,8,0,0,0,16,0,24,24,0,0,1,47.69-3.78L123.34,89.49l-.28.21L14.43,171.2A16,16,0,0,0,24,200H232a16,16,0,0,0,9.6-28.8ZM232,184H24l104-78,104,78Z', 18
  );

-- Un 38 de pantalón no es un 38 de calzado, así que cada uno es una opción distinta.
insert into public.opciones
  (categoria_id, atributo_id, id, nombre, frase, palabras, busqueda, grupos, orden)
select
  'ropa', 'talla',
  prefijo || replace(replace(lower(talla), ' a ', '-'), ' meses', ''),
  talla,
  'talla ' || talla,
  -- "XL" se entiende sola. "M", solo si dice "talla M".
  array['talla ' || lower(talla)]
    || case when talla ~ 'X' then array[lower(talla)] end
    || case when talla ~ 'meses' then array[talla, replace(talla, ' a ', ' ')] end,
  'talla ' || talla || case when grupo = 'Niños, por edad' then ' años' else '' end,
  array[grupo],
  row_number() over (order by lugar, posicion)
from (
  values
    (1, '', 'En letras', array['XS', 'S', 'M', 'L', 'XL', 'XXL']),
    (2, 'num-', 'En números', array['26', '27', '28', '29', '30', '31', '32', '33', '34', '36',
      '38', '40', '42', '44', '46', '48']),
    (3, 'calzado-', 'Calzado', array['34', '35', '36', '37', '38', '39', '40', '41', '42', '43',
      '44', '45', '46']),
    (4, 'edad-', 'Niños, por edad', array['2', '4', '6', '8', '10', '12', '14', '16']),
    (5, 'calzado-', 'Calzado de niños', array['17', '18', '19', '20', '21', '22', '23', '24',
      '25', '26', '27', '28', '29', '30', '31', '32', '33']),
    (6, 'meses-', 'Bebés, por meses', array['0 a 3 meses', '3 a 6 meses', '6 a 9 meses',
      '9 a 12 meses', '12 a 18 meses', '18 a 24 meses'])
) as grupos (lugar, prefijo, grupo, tallas)
cross join unnest(tallas) with ordinality as t (talla, posicion);

insert into public.opciones
  (categoria_id, atributo_id, id, nombre, frase, palabras, busqueda, grupos, orden)
values
  (
    'ropa', 'talla', 'unica', 'Única', 'talla única', array['talla unica', 'talla estandar'],
    'talla única', array['En letras'], 90
  ),
  (
    'ropa', 'talla', 'otra', 'Otra', 'otra talla', '{}', null,
    array['En letras', 'En números', 'Calzado', 'Niños, por edad', 'Calzado de niños',
      'Bebés, por meses'],
    91
  );

-- Marcas que se venden en Lima. Si falta una, se escribe.
insert into public.opciones
  (categoria_id, atributo_id, id, nombre, palabras, busqueda, orden)
select
  'ropa', 'marca', id, nombre, array[replace(id, '-', ' ')] || otras,
  array_to_string(nombre || otras, ' '), row_number() over (order by lower(nombre))
from (
  values
    ('Adidas', '{}'::text[]), ('Aldo', '{}'), ('Basement', '{}'), ('Bershka', '{}'),
    ('Billabong', '{}'), ('Calvin Klein', '{}'), ('Carter''s', '{}'), ('Casio', '{}'),
    ('Caterpillar', '{}'), ('Columbia', '{}'), ('Converse', '{}'), ('Crocs', '{croc}'),
    ('Dunkelvolk', '{}'), ('Fila', '{}'), ('Forever 21', '{}'), ('Gap', '{}'), ('Guess', '{}'),
    ('H&M', '{hm}'), ('Hush Puppies', '{}'), ('John Holden', '{}'), ('Kipling', '{}'),
    ('Lacoste', '{}'), ('Levi''s', '{}'), ('Mango', '{}'), ('Michael Kors', '{}'),
    ('Michelle Belau', '{}'), ('New Balance', '{}'), ('Nike', '{}'), ('Pionier', '{}'),
    ('Platanitos', '{}'), ('Puma', '{}'), ('Pull&Bear', '{pull and bear}'),
    ('Quiksilver', '{}'), ('Ray-Ban', '{rayban}'), ('Reebok', '{}'), ('Renzo Costa', '{}'),
    ('Rip Curl', '{}'), ('Roxy', '{}'), ('Scombro', '{}'), ('Shein', '{}'), ('Skechers', '{}'),
    ('Stradivarius', '{}'), ('Sybilla', '{}'), ('The North Face', '{north face}'),
    ('Timberland', '{}'), ('Tommy Hilfiger', '{tommy}'), ('Topitop', '{}'), ('Totto', '{}'),
    ('Umbro', '{}'), ('Under Armour', '{}'), ('Vans', '{}'), ('Zara', '{}')
) as marcas (nombre, otras)
cross join lateral (
  select btrim(regexp_replace(replace(lower(nombre), '''', ''), '[^a-z0-9]+', '-', 'g'), '-') as id
) as i;

-- Las palabras de cada prenda ya sugieren la categoría. Aquí quedan las que no dicen cuál es.
update public.categorias set palabras = array['prenda', 'moda'] where id = 'ropa';
update public.categorias set palabras = array_remove(palabras, 'chimpun') where id = 'deportes';

-- Estas frases empiezan como una prenda, pero son otra cosa.
update public.categorias c
set palabras_decisivas = c.palabras_decisivas || nuevas.frases
from (
  values
    ('hogar', array['reloj de pared']),
    ('tecnologia', array['reloj inteligente', 'reloj smart']),
    ('deportes', array['guante de boxeo', 'saco de boxeo', 'saco de dormir']),
    ('otros', array['collar para perro', 'correa para perro', 'ropa para perro',
      'collar para gato'])
) as nuevas (id, frases)
where c.id = nuevas.id;
