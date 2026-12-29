-- Personas de mentira para probar la app. NO ejecutar en la base de producción.
--
-- `npm run demo` las carga solas. Para ver un perfil con historia, entra con
-- rosa@demo.test y busca el código en el buzón de prueba.
-- El dominio .test está reservado: nunca le llega un correo a nadie.

create temporary table personas_demo as
select *
from (
  values
    ('d0000000-0000-4000-8000-000000000001'::uuid, 'rosa@demo.test',     'rosaq234', 'Rosa Quispe',      'Los Olivos',             true,  true,  12,   '2026-03-08'::date),
    ('d0000000-0000-4000-8000-000000000002'::uuid, 'luis@demo.test',     'vuhm2345', 'Luis Huamán',      'Jesús María',            true,  true,  45,   '2026-05-19'::date),
    ('d0000000-0000-4000-8000-000000000003'::uuid, 'carla@demo.test',    'car4ram5', 'Carla Ramos',      'Pueblo Libre',           true,  false, 180,  '2026-08-02'::date),
    ('d0000000-0000-4000-8000-000000000004'::uuid, 'jose@demo.test',     'jsf78rs2', 'José Flores',      'San Juan de Lurigancho', true,  false, null, '2026-12-11'::date),
    ('d0000000-0000-4000-8000-000000000005'::uuid, 'milagros@demo.test', 'mcz45sqr', 'Milagros Chávez',  'Surquillo',              false, false, null, '2026-10-27'::date),
    ('d0000000-0000-4000-8000-000000000006'::uuid, 'diego@demo.test',    'dsaz2mgd', 'Diego Salazar',    'Magdalena del Mar',      true,  true,  30,   '2026-02-14'::date),
    ('d0000000-0000-4000-8000-000000000007'::uuid, 'yesenia@demo.test',  'yes9cnd3', 'Yesenia Condori',  'Comas',                  true,  false, 1500, '2026-09-05'::date),
    ('d0000000-0000-4000-8000-000000000008'::uuid, 'renzo@demo.test',    'rnz6cas2', 'Renzo Castillo',   'Bellavista',             false, false, null, '2026-12-20'::date),
    ('d0000000-0000-4000-8000-000000000009'::uuid, 'ana@demo.test',      'anapt345', 'Ana Paula Torres', 'Santiago de Surco',      true,  false, 90,   '2026-06-30'::date),
    ('d0000000-0000-4000-8000-000000000010'::uuid, 'fiorella@demo.test', 'fvar8smg', 'Fiorella Vargas',  'San Miguel',             true,  true,  20,   '2026-04-21'::date),
    ('d0000000-0000-4000-8000-000000000011'::uuid, 'admin@demo.test',    'adm9sl2s', 'Marina Solís',     'Miraflores',             false, false, null, '2026-02-01'::date)
) as persona (id, correo, codigo, nombre, distrito, vende, verificada, respuesta_minutos, desde);

insert into auth.users (
  id, aud, role, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change, email_change_token_new,
  created_at, updated_at
)
select
  id, 'authenticated', 'authenticated', correo, desde,
  '{"provider": "email", "providers": ["email"]}', '{}',
  '', '', '', '', desde, desde
from personas_demo
on conflict (id) do nothing;

insert into public.perfiles (
  id, codigo, nombre, distrito_id, vende_desde, verificado_en, respuesta_minutos, creado_en
)
select
  p.id, p.codigo, p.nombre, d.id,
  case when p.vende then p.desde end,
  case when p.verificada then p.desde + 4 end,
  p.respuesta_minutos, p.desde
from personas_demo p
join public.distritos d on d.nombre = p.distrito
on conflict (id) do nothing;

insert into public.perfiles_privados (id, terminos_version, terminos_aceptados_en)
select id, 'demo', desde from personas_demo
on conflict (id) do nothing;

insert into public.administradores (persona_id)
select id from personas_demo where correo = 'admin@demo.test'
on conflict do nothing;

drop table personas_demo;
