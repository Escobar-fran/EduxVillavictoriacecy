-- =====================================================================
--  EducSex Villa Victoria — Esquema de base de datos para Supabase
--  (PostgreSQL 15 + Supabase Auth)
--
--  Cómo usarlo: Supabase > SQL Editor > New query > pega este archivo > Run.
--  Después ejecuta supabase/seed.sql para cargar los datos iniciales.
--  El script se puede volver a ejecutar: borra y recrea los objetos propios.
-- =====================================================================

-- ---------- Limpieza (permite re-ejecutar el script) ----------
drop trigger if exists al_crear_usuario on auth.users;
drop function if exists public.crear_perfil_nuevo_usuario() cascade;
drop function if exists public.es_admin() cascade;
drop function if exists public.crear_mensaje_anonimo(text, text) cascade;
drop function if exists public.consultar_folio(text) cascade;
drop function if exists public.guardar_evaluacion(jsonb) cascade;
drop function if exists public.estadisticas_publicas() cascade;
drop function if exists public.proteger_rol() cascade;
drop table if exists public.respuestas_evaluacion cascade;
drop table if exists public.evaluaciones cascade;
drop table if exists public.mensajes_anonimos cascade;
drop table if exists public.preguntas cascade;
drop table if exists public.mitos cascade;
drop table if exists public.centros_salud cascade;
drop table if exists public.estadisticas_embarazo cascade;
drop table if exists public.perfiles cascade;

-- =====================================================================
-- 1. TABLAS
-- =====================================================================

-- Perfil de cada cuenta (1 a 1 con auth.users). Aquí vive el ROL.
create table public.perfiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  nombre     text not null default 'Sin nombre' check (char_length(nombre) between 1 and 60),
  correo     text,
  grupo      text check (grupo is null or char_length(grupo) <= 20),
  rol        text not null default 'usuario' check (rol in ('admin', 'usuario')),
  creado_en  timestamptz not null default now()
);
comment on table public.perfiles is 'Datos públicos de cada cuenta y su rol (admin o usuario).';

-- Centros de atención médica y servicios de apoyo para jóvenes (directorio + mapa).
create table public.centros_salud (
  id            bigint generated always as identity primary key,
  clave         text unique,                       -- identificador corto (ej. cs-palizada)
  tipo          text not null default 'lugar' check (tipo in ('lugar', 'telefono')),
  categoria     text not null check (categoria in ('centros', 'hospitales', 'adolescentes', 'psicologico', 'violencia', 'juvenil')),
  nombre        text not null,
  institucion   text,
  clues         text,                              -- clave del Catálogo CLUES (Secretaría de Salud)
  localidad     text not null,
  direccion     text,
  latitud       numeric(9, 6) check (latitud between -90 and 90),
  longitud      numeric(9, 6) check (longitud between -180 and 180),
  servicios     text,
  horario       text,
  telefono      text,
  fuente        text,
  nota          text,
  activo        boolean not null default true,
  actualizado_en timestamptz not null default now()
);

-- Módulo de mitos y realidades.
create table public.mitos (
  id            bigint generated always as identity primary key,
  mito          text not null,
  realidad      text not null,
  fuente_nombre text,
  fuente_url    text,
  activo        boolean not null default true,
  creado_en     timestamptz not null default now()
);

-- Banco de preguntas del cuestionario.
create table public.preguntas (
  id          bigint generated always as identity primary key,
  tema        text not null,
  enunciado   text not null,
  opciones    jsonb not null check (jsonb_typeof(opciones) = 'array' and jsonb_array_length(opciones) = 4),
  correcta    smallint not null check (correcta between 0 and 3),
  explicacion text not null,
  activa      boolean not null default true
);

-- Un intento de cuestionario de una persona.
create table public.evaluaciones (
  id          bigint generated always as identity primary key,
  usuario_id  uuid not null references public.perfiles (id) on delete cascade,
  correctas   integer not null check (correctas >= 0),
  total       integer not null check (total > 0),
  porcentaje  numeric(5, 2) not null check (porcentaje between 0 and 100),
  creado_en   timestamptz not null default now(),
  check (correctas <= total)
);
create index evaluaciones_usuario_idx on public.evaluaciones (usuario_id, creado_en desc);

-- Detalle: qué contestó en cada pregunta.
create table public.respuestas_evaluacion (
  id             bigint generated always as identity primary key,
  evaluacion_id  bigint not null references public.evaluaciones (id) on delete cascade,
  pregunta_id    bigint not null references public.preguntas (id) on delete cascade,
  opcion_elegida smallint check (opcion_elegida between 0 and 3),   -- null = sin contestar
  es_correcta    boolean not null
);
create index respuestas_eval_idx on public.respuestas_evaluacion (evaluacion_id);

-- Chat de orientación anónimo: NO guarda usuario, IP ni correo. Solo un folio.
create table public.mensajes_anonimos (
  id             bigint generated always as identity primary key,
  folio          text not null unique default ('VV-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6))),
  categoria      text not null,
  mensaje        text not null check (char_length(mensaje) between 10 and 500),
  respuesta      text check (respuesta is null or char_length(respuesta) <= 1500),
  estado         text not null default 'pendiente' check (estado in ('pendiente', 'respondido')),
  respondido_por uuid references public.perfiles (id) on delete set null,
  creado_en      timestamptz not null default now(),
  respondido_en  timestamptz
);

-- Cifras oficiales de embarazo adolescente (INEGI / COESPO / GEPEA).
create table public.estadisticas_embarazo (
  id          bigint generated always as identity primary key,
  anio        integer not null check (anio between 1990 and 2100),
  ambito      text not null,
  total       integer,
  menores_15  integer,
  de_15_19    integer,
  porcentaje  numeric(5, 2) not null,
  fuente      text not null,
  url         text,
  unique (anio, ambito)
);

-- =====================================================================
-- 2. FUNCIONES Y DISPARADORES
-- =====================================================================

-- ¿La persona que hace la petición es administradora?
-- SECURITY DEFINER evita la recursión de RLS al consultar perfiles.
create function public.es_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfiles where id = auth.uid() and rol = 'admin');
$$;

-- Al registrarse en Supabase Auth se crea su perfil con rol 'usuario'.
create function public.crear_perfil_nuevo_usuario()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfiles (id, nombre, correo, grupo, rol)
  values (
    new.id,
    coalesce(nullif(left(new.raw_user_meta_data ->> 'nombre', 60), ''), split_part(new.email, '@', 1)),
    new.email,
    nullif(left(new.raw_user_meta_data ->> 'grupo', 20), ''),
    'usuario'
  );
  return new;
end;
$$;
create trigger al_crear_usuario after insert on auth.users
  for each row execute function public.crear_perfil_nuevo_usuario();

-- Solo una persona admin puede cambiar roles (nadie puede auto-ascenderse).
-- auth.uid() es null cuando el cambio se hace desde el SQL Editor (superusuario):
-- así se puede crear la primera cuenta admin.
create function public.proteger_rol()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.rol is distinct from old.rol and auth.uid() is not null and not public.es_admin() then
    raise exception 'Solo la administración puede cambiar roles';
  end if;
  if new.rol is distinct from old.rol and new.id = auth.uid() then
    raise exception 'No puedes cambiar tu propio rol';
  end if;
  return new;
end;
$$;
create trigger perfiles_proteger_rol before update on public.perfiles
  for each row execute function public.proteger_rol();

-- Chat anónimo: cualquiera (incluso sin sesión) crea un mensaje y recibe su folio.
create function public.crear_mensaje_anonimo(p_categoria text, p_mensaje text)
returns text language plpgsql security definer set search_path = public as $$
declare v_folio text;
begin
  if char_length(trim(p_mensaje)) < 10 then
    raise exception 'El mensaje debe tener al menos 10 caracteres';
  end if;
  insert into public.mensajes_anonimos (categoria, mensaje)
  values (left(trim(p_categoria), 40), left(trim(p_mensaje), 500))
  returning folio into v_folio;
  return v_folio;
end;
$$;

-- Consulta de un solo mensaje por su folio (sin exponer los demás).
create function public.consultar_folio(p_folio text)
returns table (categoria text, mensaje text, respuesta text, estado text, creado_en timestamptz, respondido_en timestamptz)
language sql stable security definer set search_path = public as $$
  select m.categoria, m.mensaje, m.respuesta, m.estado, m.creado_en, m.respondido_en
  from public.mensajes_anonimos m
  where m.folio = upper(trim(p_folio));
$$;

-- Guarda un intento. La calificación se calcula AQUÍ (servidor), no en el navegador.
-- p_respuestas: [{"pregunta_id": 1, "opcion": 2}, ...]
create function public.guardar_evaluacion(p_respuestas jsonb)
returns public.evaluaciones language plpgsql security definer set search_path = public as $$
declare
  v_eval public.evaluaciones;
  v_total integer;
  v_correctas integer;
begin
  if auth.uid() is null then
    raise exception 'Inicia sesión para guardar tu resultado';
  end if;

  create temporary table tmp_resp on commit drop as
    select (r ->> 'pregunta_id')::bigint as pregunta_id,
           nullif(r ->> 'opcion', '')::smallint as opcion,
           ((r ->> 'opcion')::smallint = p.correcta) as es_correcta
    from jsonb_array_elements(p_respuestas) r
    join public.preguntas p on p.id = (r ->> 'pregunta_id')::bigint;

  select count(*), count(*) filter (where coalesce(es_correcta, false)) into v_total, v_correctas from tmp_resp;
  if v_total = 0 then
    raise exception 'No se recibieron respuestas válidas';
  end if;

  insert into public.evaluaciones (usuario_id, correctas, total, porcentaje)
  values (auth.uid(), v_correctas, v_total, round(v_correctas * 100.0 / v_total, 2))
  returning * into v_eval;

  insert into public.respuestas_evaluacion (evaluacion_id, pregunta_id, opcion_elegida, es_correcta)
  select v_eval.id, pregunta_id, opcion, coalesce(es_correcta, false) from tmp_resp;

  return v_eval;
end;
$$;

-- Resumen anónimo y agregado para el Módulo de Estadística e Impacto.
create function public.estadisticas_publicas()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'evaluaciones', (select count(*) from public.evaluaciones),
    'promedio',     (select coalesce(round(avg(porcentaje), 2), 0) from public.evaluaciones),
    'usuarios',     (select count(*) from public.perfiles),
    'mensajes',     (select count(*) from public.mensajes_anonimos),
    'respondidos',  (select count(*) from public.mensajes_anonimos where estado = 'respondido'),
    'por_tema', coalesce((
      select json_agg(t order by t.porcentaje)
      from (
        select p.tema, round(avg(case when r.es_correcta then 100.0 else 0 end), 2) as porcentaje
        from public.respuestas_evaluacion r join public.preguntas p on p.id = r.pregunta_id
        group by p.tema
      ) t), '[]'::json)
  );
$$;

-- Permisos de ejecución de las funciones RPC.
revoke all on function public.crear_mensaje_anonimo(text, text) from public;
revoke all on function public.consultar_folio(text) from public;
revoke all on function public.guardar_evaluacion(jsonb) from public;
revoke all on function public.estadisticas_publicas() from public;
grant execute on function public.crear_mensaje_anonimo(text, text) to anon, authenticated;
grant execute on function public.consultar_folio(text) to anon, authenticated;
grant execute on function public.guardar_evaluacion(jsonb) to authenticated;
grant execute on function public.estadisticas_publicas() to anon, authenticated;
grant execute on function public.es_admin() to anon, authenticated;

-- =====================================================================
-- 3. SEGURIDAD A NIVEL DE FILA (RLS)
-- =====================================================================
alter table public.perfiles              enable row level security;
alter table public.centros_salud         enable row level security;
alter table public.mitos                 enable row level security;
alter table public.preguntas             enable row level security;
alter table public.evaluaciones          enable row level security;
alter table public.respuestas_evaluacion enable row level security;
alter table public.mensajes_anonimos     enable row level security;
alter table public.estadisticas_embarazo enable row level security;

-- perfiles: cada quien ve y edita el suyo; admin ve y edita todos.
create policy "perfiles: ver el propio o admin" on public.perfiles
  for select to authenticated using (id = auth.uid() or public.es_admin());
create policy "perfiles: editar el propio o admin" on public.perfiles
  for update to authenticated using (id = auth.uid() or public.es_admin()) with check (id = auth.uid() or public.es_admin());

-- Contenido público (centros, mitos, preguntas, estadísticas): lectura para todos, escritura solo admin.
create policy "centros: lectura publica" on public.centros_salud for select to anon, authenticated using (activo or public.es_admin());
create policy "centros: admin escribe"   on public.centros_salud for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy "mitos: lectura publica" on public.mitos for select to anon, authenticated using (activo or public.es_admin());
create policy "mitos: admin escribe"   on public.mitos for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy "preguntas: lectura publica" on public.preguntas for select to anon, authenticated using (activa or public.es_admin());
create policy "preguntas: admin escribe"   on public.preguntas for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy "estadisticas: lectura publica" on public.estadisticas_embarazo for select to anon, authenticated using (true);
create policy "estadisticas: admin escribe"   on public.estadisticas_embarazo for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- evaluaciones: cada persona ve las suyas; admin ve todas. Se insertan solo con guardar_evaluacion().
create policy "evaluaciones: ver propias o admin" on public.evaluaciones
  for select to authenticated using (usuario_id = auth.uid() or public.es_admin());
create policy "evaluaciones: admin borra" on public.evaluaciones
  for delete to authenticated using (public.es_admin());

create policy "respuestas: ver propias o admin" on public.respuestas_evaluacion
  for select to authenticated using (
    public.es_admin() or exists (select 1 from public.evaluaciones e where e.id = evaluacion_id and e.usuario_id = auth.uid()));

-- mensajes anónimos: SOLO admin lee, responde o borra. El público usa las funciones RPC.
create policy "mensajes: admin lee"      on public.mensajes_anonimos for select to authenticated using (public.es_admin());
create policy "mensajes: admin responde" on public.mensajes_anonimos for update to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "mensajes: admin borra"    on public.mensajes_anonimos for delete to authenticated using (public.es_admin());

-- Permisos base de tablas para los roles de la API (RLS decide fila por fila).
grant usage on schema public to anon, authenticated;
grant select on public.centros_salud, public.mitos, public.preguntas, public.estadisticas_embarazo to anon, authenticated;
grant insert, update, delete on public.centros_salud, public.mitos, public.preguntas, public.estadisticas_embarazo to authenticated;
grant select, update on public.perfiles to authenticated;
grant select, delete on public.evaluaciones to authenticated;
grant select on public.respuestas_evaluacion to authenticated;
grant select, update, delete on public.mensajes_anonimos to authenticated;

-- =====================================================================
-- 4. PRIMERA CUENTA DE ADMINISTRACIÓN
-- =====================================================================
-- 1) Crea la cuenta desde login.html ("Crear cuenta") o en Authentication > Users.
-- 2) Ejecuta (cambiando el correo):
--    update public.perfiles set rol = 'admin' where correo = 'tu-correo@ejemplo.com';
--    (El editor SQL de Supabase corre como superusuario, por eso sí puede cambiar el rol.)
