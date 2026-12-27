-- PeruBaba · Fase B: categorías, publicaciones, favoritos y búsqueda.

-- 1. Búsqueda que perdona errores ---------------------------------------------
create extension if not exists pg_trgm with schema extensions;

-- Escribe un texto "como suena", para que las faltas más comunes no importen:
-- "vicicleta", "cosina" y "sillon" quedan igual que "bicicleta", "cocina" y "sillón".
create function interno.clave(texto text)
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
  t := regexp_replace(t, '([a-z])\1+', '\1', 'g');    -- letras repetidas
  return btrim(t);
end;
$$;

-- Las palabras que importan de una búsqueda, en singular y sin relleno.
create function interno.palabras(texto text)
returns text[]
language sql
immutable
parallel safe
set search_path = ''
as $$
  select coalesce(array_agg(distinct
    case
      when palabra ~ '^.{2,}[^aeiou]es$' and length(palabra) >= 5 then left(palabra, -2)
      when palabra ~ '^.{3,}s$' then left(palabra, -1)
      else palabra
    end
  ), '{}')
  from unnest(string_to_array(interno.clave(coalesce(texto, '')), ' ')) as palabra
  where palabra ~ '^([a-z0-9]{2,}|[0-9])$'
    and palabra <> all (array[
      'de', 'del', 'la', 'las', 'el', 'los', 'lo', 'un', 'una', 'unos', 'unas', 'al',
      'para', 'por', 'con', 'en', 'mi', 'tu', 'su', 'ke', 'se', 'me',
      'bendo', 'kompro', 'busko', 'kiero', 'nesesito', 'barato', 'barata', 'usado', 'usada',
      'usados', 'usadas', 'segunda', 'mano', 'soles'
    ]);
$$;

-- Distancia aproximada entre dos puntos de Lima. A esta escala alcanza con tratarla
-- como un plano: el error es de metros.
create function interno.distancia_km(lat_a numeric, lon_a numeric, lat_b numeric, lon_b numeric)
returns real
language sql
immutable
parallel safe
set search_path = ''
as $$
  select (111.2 * sqrt(
    (lat_a - lat_b)::float8 ^ 2 + ((lon_a - lon_b)::float8 * 0.978) ^ 2
  ))::real;
$$;

revoke execute on function interno.clave(text) from public;
revoke execute on function interno.palabras(text) from public;
revoke execute on function interno.distancia_km(numeric, numeric, numeric, numeric) from public;

-- Este esquema no sale por la API. Estas funciones las usan la búsqueda y las
-- columnas calculadas, que corren con los permisos de quien pregunta o publica.
grant usage on schema interno to anon, authenticated;
grant execute on function interno.clave(text) to anon, authenticated;
grant execute on function interno.palabras(text) to anon, authenticated;
grant execute on function interno.distancia_km(numeric, numeric, numeric, numeric)
  to anon, authenticated;
grant execute on function interno.codigo_corto(integer) to authenticated;

-- 2. Categorías ---------------------------------------------------------------
-- Para agregar una: una fila nueva. La app dibuja el ícono, la muestra en el
-- inicio y la sugiere al publicar sin cambiar código.
create table public.categorias (
  id text primary key check (id ~ '^[a-z]+(-[a-z]+)*$'),
  nombre text not null unique,
  orden smallint not null unique,
  icono text not null check (icono ~ '^[MmLlHhVvCcSsQqTtAaZz0-9 ,.-]+$'),
  palabras text[] not null default '{}',
  palabras_decisivas text[] not null default '{}',
  clave text not null generated always as (interno.clave(nombre)) stored
);

comment on column public.categorias.id is 'Aparece en la dirección: /buscar?categoria=hogar';
comment on column public.categorias.icono is
  'Trazo SVG en un lienzo de 256 × 256. Los actuales son de phosphoricons.com, estilo regular.';
comment on column public.categorias.palabras is
  'Si la primera palabra conocida del título está aquí, se sugiere esta categoría. En singular y sin tildes.';
comment on column public.categorias.palabras_decisivas is
  'Ganan aunque no vayan primero: "Silla de bebé" es de bebés, no de muebles.';

insert into public.categorias (id, nombre, orden, icono, palabras, palabras_decisivas) values
  (
    'ropa', 'Ropa y moda', 1,
    'M247.59,61.22,195.83,33A8,8,0,0,0,192,32H160a8,8,0,0,0-8,8,24,24,0,0,1-48,0,8,8,0,0,0-8-8H64a8,8,0,0,0-3.84,1L8.41,61.22A15.76,15.76,0,0,0,1.82,82.48l19.27,36.81A16.37,16.37,0,0,0,35.67,128H56v80a16,16,0,0,0,16,16H184a16,16,0,0,0,16-16V128h20.34a16.37,16.37,0,0,0,14.58-8.71l19.27-36.81A15.76,15.76,0,0,0,247.59,61.22ZM35.67,112a.62.62,0,0,1-.41-.13L16.09,75.26,56,53.48V112ZM184,208H72V48h16.8a40,40,0,0,0,78.38,0H184Zm36.75-96.14a.55.55,0,0,1-.41.14H200V53.48l39.92,21.78Z',
    array['ropa', 'casaca', 'polo', 'pantalon', 'jean', 'vestido', 'falda', 'blusa',
    'camisa', 'chompa', 'polera', 'zapatilla', 'zapato', 'bota', 'botin', 'sandalia',
    'taco', 'cartera', 'bolso', 'mochila', 'correa', 'gorra', 'gorro', 'sombrero', 'lente',
    'reloj', 'joya', 'arete', 'collar', 'pulsera', 'abrigo', 'saco', 'terno', 'corbata',
    'short', 'bermuda', 'buzo', 'bikini', 'pijama', 'bufanda', 'guante', 'billetera',
    'leggin', 'top', 'enterizo', 'chaleco', 'parka', 'cortaviento', 'uniforme', 'disfraz'],
    '{}'
  ),
  (
    'hogar', 'Hogar y decoración', 2,
    'M247.35,148.85l-48-112A8,8,0,0,0,192,32H64a8,8,0,0,0-7.35,4.85l-48,112A8,8,0,0,0,16,160H120v48H96a8,8,0,0,0,0,16h64a8,8,0,0,0,0-16H136V160h56v32a8,8,0,0,0,16,0V160h32a8,8,0,0,0,7.35-11.15ZM28.13,144,69.28,48H186.72l41.15,96Z',
    array['lampara', 'olla', 'sarten', 'plato', 'vaso', 'taza', 'cubierto', 'vajilla',
    'licuadora', 'batidora', 'hervidor', 'tostadora', 'microonda', 'horno', 'cocina',
    'refrigeradora', 'refri', 'congeladora', 'lavadora', 'secadora', 'plancha',
    'aspiradora', 'ventilador', 'estufa', 'espejo', 'cuadro', 'florero', 'maceta',
    'planta', 'alfombra', 'cortina', 'sabana', 'edredon', 'frazada', 'almohada', 'cojin',
    'toalla', 'mantel', 'cafetera', 'freidora', 'arrocera', 'extractor', 'termo', 'adorno',
    'decoracion', 'navidad', 'foco', 'herramienta', 'taladro', 'organizador', 'escalera',
    'terma', 'balanza', 'maquina'],
    '{}'
  ),
  (
    'tecnologia', 'Tecnología', 3,
    'M176,16H80A24,24,0,0,0,56,40V216a24,24,0,0,0,24,24h96a24,24,0,0,0,24-24V40A24,24,0,0,0,176,16ZM72,64H184V192H72Zm8-32h96a8,8,0,0,1,8,8v8H72V40A8,8,0,0,1,80,32Zm96,192H80a8,8,0,0,1-8-8v-8H184v8A8,8,0,0,1,176,224Z',
    array['celular', 'telefono', 'iphone', 'samsung', 'xiaomi', 'motorola', 'huawei',
    'laptop', 'computadora', 'pc', 'monitor', 'teclado', 'mouse', 'impresora', 'tablet',
    'ipad', 'audifono', 'parlante', 'camara', 'televisor', 'tv', 'smartwatch', 'consola',
    'playstation', 'play', 'ps3', 'ps4', 'ps5', 'xbox', 'nintendo', 'mando', 'videojuego',
    'cargador', 'cable', 'router', 'usb', 'memoria', 'proyector', 'macbook', 'lenovo',
    'hp', 'asus', 'acer', 'dell', 'microfono', 'drone', 'kindle', 'airpod', 'smart'],
    '{}'
  ),
  (
    'muebles', 'Muebles', 4,
    'M216,88.8V72a40,40,0,0,0-40-40H80A40,40,0,0,0,40,72V88.8a40,40,0,0,0,0,78.4V200a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V167.2a40,40,0,0,0,0-78.4ZM80,48h96a24,24,0,0,1,24,24V88.8A40.07,40.07,0,0,0,168,128H88A40.07,40.07,0,0,0,56,88.8V72A24,24,0,0,1,80,48ZM208.39,152H208a8,8,0,0,0-8,8v40H56V160a8,8,0,0,0-8-8h-.39A24,24,0,1,1,72,128v40a8,8,0,0,0,16,0V144h80v24a8,8,0,0,0,16,0V128a24,24,0,1,1,24.39,24Z',
    array['mueble', 'sillon', 'sofa', 'mesa', 'silla', 'escritorio', 'comedor', 'cama',
    'colchon', 'velador', 'comoda', 'ropero', 'closet', 'estante', 'repisa', 'librero',
    'zapatera', 'tocador', 'banco', 'banca', 'butaca', 'puff', 'rack', 'aparador',
    'biombo', 'vitrina', 'tarima', 'perchero'],
    '{}'
  ),
  (
    'deportes', 'Deportes', 5,
    'M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm76.52,147.42H170.9l-9.26-12.76,12.63-36.78,15-4.89,26.24,20.13A87.38,87.38,0,0,1,204.52,171.42Zm-164-34.3L66.71,117l15,4.89,12.63,36.78L85.1,171.42H51.48A87.38,87.38,0,0,1,40.47,137.12Zm10-50.64,5.51,18.6L40.71,116.77A87.33,87.33,0,0,1,50.43,86.48ZM109,152,97.54,118.65,128,97.71l30.46,20.94L147,152Zm91.07-46.92,5.51-18.6a87.33,87.33,0,0,1,9.72,30.29Zm-6.2-35.38-9.51,32.08-15.07,4.89L136,83.79V68.21l29.09-20A88.58,88.58,0,0,1,193.86,69.7ZM146.07,41.87,128,54.29,109.93,41.87a88.24,88.24,0,0,1,36.14,0ZM90.91,48.21l29.09,20V83.79L86.72,106.67l-15.07-4.89L62.14,69.7A88.58,88.58,0,0,1,90.91,48.21ZM63.15,187.42H83.52l7.17,20.27A88.4,88.4,0,0,1,63.15,187.42ZM110,214.13,98.12,180.71,107.35,168h41.3l9.23,12.71-11.83,33.42a88,88,0,0,1-36.1,0Zm55.36-6.44,7.17-20.27h20.37A88.4,88.4,0,0,1,165.31,207.69Z',
    array['bicicleta', 'bici', 'pelota', 'balon', 'pesa', 'mancuerna', 'trotadora',
    'caminadora', 'eliptica', 'raqueta', 'patin', 'skate', 'scooter', 'patineta', 'tabla',
    'wetsuit', 'canillera', 'chimpun', 'colchoneta', 'carpa', 'camping', 'yoga',
    'gimnasio', 'barra', 'rodillera'],
    array['bicicleta', 'bici', 'futbol', 'voley', 'basquet', 'gym', 'surf', 'boxeo',
    'natacion', 'tenis']
  ),
  (
    'bebes', 'Bebés y niños', 6,
    'M160,32h-8a16,16,0,0,0-16,16v56H55.2A40.07,40.07,0,0,0,16,72a8,8,0,0,0,0,16,24,24,0,0,1,24,24,80.09,80.09,0,0,0,80,80h40a80,80,0,0,0,0-160Zm63.48,72H166.81l41.86-33.49A63.73,63.73,0,0,1,223.48,104ZM160,48a63.59,63.59,0,0,1,36.69,11.61L152,95.35V48Zm0,128H120a64.09,64.09,0,0,1-63.5-56h167A64.09,64.09,0,0,1,160,176Zm-56,48a16,16,0,1,1-16-16A16,16,0,0,1,104,224Zm104,0a16,16,0,1,1-16-16A16,16,0,0,1,208,224Z',
    array['coche', 'carrito', 'bloque', 'juguete', 'muneca', 'peluche', 'lego', 'rompecabeza', 'triciclo',
    'andador', 'panal', 'biberon', 'mamadera', 'moises', 'corral', 'sonajero', 'babero'],
    array['bebe', 'nino', 'nina', 'infantil', 'cuna']
  ),
  (
    'libros', 'Libros', 7,
    'M231.65,194.55,198.46,36.75a16,16,0,0,0-19-12.39L132.65,34.42a16.08,16.08,0,0,0-12.3,19l33.19,157.8A16,16,0,0,0,169.16,224a16.25,16.25,0,0,0,3.38-.36l46.81-10.06A16.09,16.09,0,0,0,231.65,194.55ZM136,50.15c0-.06,0-.09,0-.09l46.8-10,3.33,15.87L139.33,66Zm6.62,31.47,46.82-10.05,3.34,15.9L146,97.53Zm6.64,31.57,46.82-10.06,13.3,63.24-46.82,10.06ZM216,197.94l-46.8,10-3.33-15.87L212.67,182,216,197.85C216,197.91,216,197.94,216,197.94ZM104,32H56A16,16,0,0,0,40,48V208a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V48A16,16,0,0,0,104,32ZM56,48h48V64H56Zm0,32h48v96H56Zm48,128H56V192h48v16Z',
    array['libro', 'novela', 'comic', 'manga', 'enciclopedia', 'diccionario', 'cuento',
    'revista', 'biblia', 'saga', 'atlas', 'coleccion'],
    array['libro', 'cuento']
  ),
  (
    'vehiculos', 'Vehículos y accesorios', 8,
    'M240,112H211.31L168,68.69A15.86,15.86,0,0,0,156.69,64H44.28A16,16,0,0,0,31,71.12L1.34,115.56A8.07,8.07,0,0,0,0,120v48a16,16,0,0,0,16,16H33a32,32,0,0,0,62,0h66a32,32,0,0,0,62,0h17a16,16,0,0,0,16-16V128A16,16,0,0,0,240,112ZM44.28,80H156.69l32,32H23ZM64,192a16,16,0,1,1,16-16A16,16,0,0,1,64,192Zm128,0a16,16,0,1,1,16-16A16,16,0,0,1,192,192Zm48-24H223a32,32,0,0,0-62,0H95a32,32,0,0,0-62,0H16V128H240Z',
    array['carro', 'auto', 'moto', 'camioneta', 'motocicleta', 'mototaxi', 'llanta', 'aro',
    'casco', 'bateria', 'autoradio', 'repuesto', 'parabrisa', 'toyota', 'hyundai', 'kia',
    'nissan', 'suzuki', 'honda', 'yamaha', 'bajaj', 'motor'],
    '{}'
  ),
  (
    'otros', 'Otros', 9,
    'M223.68,66.15,135.68,18a15.88,15.88,0,0,0-15.36,0l-88,48.17a16,16,0,0,0-8.32,14v95.64a16,16,0,0,0,8.32,14l88,48.17a15.88,15.88,0,0,0,15.36,0l88-48.17a16,16,0,0,0,8.32-14V80.18A16,16,0,0,0,223.68,66.15ZM128,32l80.34,44-29.77,16.3-80.35-44ZM128,120,47.66,76l33.9-18.56,80.34,44ZM40,90l80,43.78v85.79L40,175.82Zm176,85.78h0l-80,43.79V133.82l32-17.51V152a8,8,0,0,0,16,0V107.55L216,90v85.77Z',
    array['guitarra', 'piano', 'violin', 'cajon', 'instrumento', 'antiguedad', 'jaula',
    'pecera', 'acuario', 'vinilo', 'entrada'],
    array['perro', 'gato', 'mascota']
  );

-- 3. Publicaciones ------------------------------------------------------------
create table public.publicaciones (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique default interno.codigo_corto(),
  vendedor_id uuid not null default auth.uid()
    references public.perfiles (id) on delete cascade,
  titulo text not null,
  descripcion text,
  precio_centimos integer not null,
  moneda text not null default 'PEN',
  categoria_id text not null references public.categorias (id),
  estado text not null,
  detalle text,
  fotos text[] not null,
  situacion text not null default 'activa',
  publicada_en timestamptz not null default now(),
  vendida_en timestamptz,
  actualizado_en timestamptz not null default now(),
  clave_titulo text not null generated always as (interno.clave(titulo)) stored,
  clave_descripcion text not null
    generated always as (interno.clave(coalesce(descripcion, ''))) stored,

  constraint publicaciones_titulo_valido check (
    char_length(titulo) between 3 and 70 and titulo = btrim(titulo)
  ),
  constraint publicaciones_descripcion_valida check (
    descripcion is null
    or (char_length(descripcion) between 1 and 1500 and descripcion = btrim(descripcion))
  ),
  -- De S/ 1 a S/ 999,999.
  constraint publicaciones_precio_valido check (precio_centimos between 100 and 99999900),
  constraint publicaciones_moneda_valida check (moneda = 'PEN'),
  constraint publicaciones_estado_valido check (
    estado in ('nuevo', 'como-nuevo', 'buen-estado', 'con-detalles')
  ),
  -- La honestidad es parte del producto: quien vende algo con detalles los cuenta.
  constraint publicaciones_detalle_contado check (
    (estado = 'con-detalles') = (detalle is not null)
    and (detalle is null or char_length(btrim(detalle)) between 5 and 300)
  ),
  -- De una a ocho. El nombre trae las medidas: <uuid>_<ancho>x<alto>.
  -- Una sola lista y sin huecos: una mal formada tumbaría las pantallas de todos.
  constraint publicaciones_fotos_validas check (
    array_ndims(fotos) = 1
    and array_position(fotos, null) is null
    and array_to_string(fotos, ' ')
      ~ '^[0-9a-f-]{36}_[0-9]{2,4}x[0-9]{2,4}( [0-9a-f-]{36}_[0-9]{2,4}x[0-9]{2,4}){0,7}$'
  ),
  constraint publicaciones_situacion_valida check (
    situacion in ('activa', 'pausada', 'vendida')
    and (situacion = 'vendida') = (vendida_en is not null)
  )
);

create index publicaciones_activas_idx on public.publicaciones (publicada_en desc)
  where situacion = 'activa';
create index publicaciones_vendedor_idx on public.publicaciones (vendedor_id, publicada_en desc);
create index publicaciones_categoria_idx on public.publicaciones (categoria_id);
-- Si internet se corta al publicar y la persona toca otra vez, no sale repetida.
create unique index publicaciones_portada_idx on public.publicaciones (vendedor_id, (fotos[1]));

comment on table public.publicaciones is
  'El distrito no está aquí: es el del perfil de quien vende.';
comment on column public.publicaciones.estado is 'Cómo está el producto. Ver situacion para lo demás.';
comment on column public.publicaciones.situacion is 'Si está a la venta, en pausa o vendida.';
comment on column public.publicaciones.fotos is
  'En orden: la primera es la portada. Los archivos están en la carpeta de quien vende, así que
   nadie puede usar como suya la foto de otra persona.';

create trigger publicaciones_marcar_actualizacion
  before update on public.publicaciones
  for each row execute function interno.marcar_actualizacion();

create function interno.fechar_venta()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.vendida_en := case when new.situacion = 'vendida' then coalesce(old.vendida_en, now()) end;
  return new;
end;
$$;

create trigger publicaciones_fechar_venta
  before update of situacion on public.publicaciones
  for each row execute function interno.fechar_venta();

-- "Quiero vender" se activa solo, al publicar por primera vez.
create function interno.activar_ventas()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.perfiles set vende_desde = now()
  where id = new.vendedor_id and vende_desde is null;
  return null;
end;
$$;

create trigger publicaciones_activar_ventas
  after insert on public.publicaciones
  for each row execute function interno.activar_ventas();

revoke execute on function interno.fechar_venta() from public;
revoke execute on function interno.activar_ventas() from public;

drop function public.activar_ventas();
comment on column public.perfiles.vende_desde is
  'Cuándo publicó por primera vez. Vacío si solo compra.';

-- 4. Favoritos ----------------------------------------------------------------
create table public.favoritos (
  usuario_id uuid not null default auth.uid()
    references public.perfiles (id) on delete cascade,
  publicacion_id uuid not null references public.publicaciones (id) on delete cascade,
  creado_en timestamptz not null default now(),
  primary key (usuario_id, publicacion_id)
);

create index favoritos_publicacion_idx on public.favoritos (publicacion_id);

comment on table public.favoritos is
  'Privado. Ni quien vende sabe quién guardó su publicación.';

-- 5. Permisos y políticas -----------------------------------------------------
alter table public.categorias enable row level security;
alter table public.publicaciones enable row level security;
alter table public.favoritos enable row level security;

revoke all on public.categorias, public.publicaciones, public.favoritos
  from anon, authenticated;

grant select on public.categorias, public.publicaciones to anon, authenticated;
grant insert (titulo, descripcion, precio_centimos, categoria_id, estado, detalle, fotos)
  on public.publicaciones to authenticated;
grant update (titulo, descripcion, precio_centimos, categoria_id, estado, detalle, fotos, situacion)
  on public.publicaciones to authenticated;
grant delete on public.publicaciones to authenticated;

grant select, delete on public.favoritos to authenticated;
grant insert (publicacion_id) on public.favoritos to authenticated;

grant select, insert, update, delete
  on public.categorias, public.publicaciones, public.favoritos
  to service_role;

create policy "Cualquiera ve las categorías"
  on public.categorias for select
  to anon, authenticated
  using (true);

create policy "Cualquiera ve lo que está en venta o se vendió"
  on public.publicaciones for select
  to anon, authenticated
  using (situacion in ('activa', 'vendida'));

create policy "Cada quien ve todas sus publicaciones"
  on public.publicaciones for select
  to authenticated
  using (vendedor_id = (select auth.uid()));

create policy "Cada quien publica a su nombre"
  on public.publicaciones for insert
  to authenticated
  with check (vendedor_id = (select auth.uid()));

create policy "Cada quien cambia solo sus publicaciones"
  on public.publicaciones for update
  to authenticated
  using (vendedor_id = (select auth.uid()))
  with check (vendedor_id = (select auth.uid()));

create policy "Cada quien elimina solo sus publicaciones"
  on public.publicaciones for delete
  to authenticated
  using (vendedor_id = (select auth.uid()));

create policy "Cada quien ve solo sus favoritos"
  on public.favoritos for select
  to authenticated
  using (usuario_id = (select auth.uid()));

create policy "Cada quien guarda sus favoritos"
  on public.favoritos for insert
  to authenticated
  with check (usuario_id = (select auth.uid()));

create policy "Cada quien quita sus favoritos"
  on public.favoritos for delete
  to authenticated
  using (usuario_id = (select auth.uid()));

-- 6. Buscar -------------------------------------------------------------------
-- Una sola función para el inicio, la búsqueda y "Cerca de ti". Corre con los
-- permisos de quien pregunta, así que nunca muestra algo que no podría ver.
--
-- Si nada tiene todas las palabras, devuelve lo que más se acerca y lo marca con
-- `parcial`, para que la pantalla lo diga.
create function public.buscar_publicaciones(
  p_texto text default '',
  p_categoria text default null,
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
      p.codigo, p.titulo, p.precio_centimos, p.estado, p.situacion, p.fotos, p.vendedor_id,
      p.publicada_en, d.id as distrito_id, d.nombre as distrito,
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
        select case
          when ' ' || p.clave_titulo like '% ' || palabra || '%' then 3.0
          when ' ' || c.clave like '% ' || palabra || '%' then 1.5
          -- En palabras cortas, una letra cambia el sentido: silla no es sillón.
          when palabra ~ '^[a-z]{5,}$'
            and extensions.word_similarity(palabra, p.clave_titulo)
              >= case when length(palabra) = 5 then 0.6 else 0.5 end then 1.2
          when ' ' || p.clave_descripcion like '% ' || palabra || '%' then 0.6
          else 0
        end as puntos
      ) s
    ) r
    where p.situacion = 'activa'
      and (p_categoria is null or p.categoria_id = p_categoria)
      and (p_estados is null or p.estado = any (p_estados))
      and (p_distrito is null or v.distrito_id = p_distrito)
      and (p_precio_min is null or p.precio_centimos >= p_precio_min)
      and (p_precio_max is null or p.precio_centimos <= p_precio_max)
      and (p_cerca_de is null or k.km <= 12)
  )
  select
    codigo, titulo, precio_centimos, estado, situacion, fotos, vendedor_id,
    distrito_id, distrito,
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
  text, text, text[], text, integer, integer, text, text, integer
) from public;
grant execute on function public.buscar_publicaciones(
  text, text, text[], text, integer, integer, text, text, integer
) to anon, authenticated;

-- 7. Fotos de los productos ---------------------------------------------------
-- El celular envía dos versiones ya comprimidas: una grande (JPEG, que también
-- sirve para la vista previa de WhatsApp) y una chica para las listas.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('publicaciones', 'publicaciones', true, 512000, array['image/webp', 'image/jpeg'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Cada quien sube fotos de productos solo a su carpeta"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'publicaciones'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Cada quien lista solo sus fotos de productos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'publicaciones'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Cada quien borra solo sus fotos de productos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'publicaciones'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
