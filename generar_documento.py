"""
Genera el documento de entrega (PDF) de EducSex Villa Victoria.

  1) Completa docs/equipo.json (integrantes, número de lista, grupo, enlace de GitHub).
  2) Ejecuta:  python3 docs/generar_documento.py
     Crea docs/documento.html y, si Google Chrome o Chromium están instalados,
     docs/EducSex_Villa_Victoria_Documentacion.pdf
"""
import json
import shutil
import subprocess
from html import escape
from pathlib import Path

DOCS = Path(__file__).resolve().parent
RAIZ = DOCS.parent
eq = json.loads((DOCS / "equipo.json").read_text(encoding="utf-8"))


def logo_cecyto():
    png = RAIZ / "assets/img/logo-cecyto.png"
    return "../assets/img/logo-cecyto.png" if png.exists() else "../assets/img/logo-cecyto.svg"


def fig(ruta, pie, ancho="100%"):
    return f'<figure><img src="{ruta}" style="width:{ancho}" alt="{escape(pie)}"><figcaption>{escape(pie)}</figcaption></figure>'


def paso(n, titulo, cuerpo, imagenes=()):
    imgs = "".join(fig(f"capturas/{i}.png", p, "38%" if i == "14-movil" else "100%") for i, p in imagenes)
    return f'<section class="paso"><h3>{n} {escape(titulo)}</h3>{cuerpo}{imgs}</section>'


integrantes = "".join(
    f"<tr><td>{escape(i['numero_lista'])}</td><td>{escape(i['nombre'])}</td></tr>" for i in eq["integrantes"])

ESTILO = """
@page { size: A4; margin: 18mm 16mm 18mm 16mm;
  @bottom-center { content: "EducSex Villa Victoria · CECyTO · página " counter(page); font-size: 9pt; color: #666; } }
@page :first { @bottom-center { content: none; } }
* { box-sizing: border-box; }
body { font-family: "Segoe UI", "Noto Sans", Arial, sans-serif; font-size: 10.5pt; line-height: 1.5; color: #1b1b1b; }
h1 { font-size: 20pt; color: #7a1f3d; border-bottom: 3px solid #7a1f3d; padding-bottom: 4px; break-before: page; margin-top: 0; }
h2 { font-size: 14pt; color: #0b5d78; margin-top: 18px; break-after: avoid; }
h3 { font-size: 11.5pt; color: #222; margin: 14px 0 6px; break-after: avoid; }
p, li { text-align: justify; }
figure { margin: 8px 0 14px; text-align: center; break-inside: avoid; }
figure img { border: 1px solid #ccc; border-radius: 4px; max-height: 225mm; object-fit: contain; }
figcaption { font-size: 9pt; color: #555; margin-top: 3px; font-style: italic; }
table { width: 100%; border-collapse: collapse; margin: 8px 0 12px; font-size: 9.5pt; break-inside: auto; }
th, td { border: 1px solid #bbb; padding: 4px 6px; vertical-align: top; text-align: left; }
th { background: #f0e6ea; color: #4d1327; }
tr { break-inside: avoid; }
code, pre { font-family: "Cascadia Code", Consolas, "DejaVu Sans Mono", monospace; font-size: 8.6pt; }
pre { background: #f5f7f9; border: 1px solid #dde3e8; border-left: 4px solid #0b5d78; padding: 8px 10px; white-space: pre-wrap; break-inside: avoid; }
.nota { background: #fff8e1; border-left: 4px solid #e0a800; padding: 6px 10px; margin: 8px 0; break-inside: avoid; }
.paso { break-inside: auto; }
/* Portada */
.portada { height: 255mm; display: flex; flex-direction: column; align-items: center; text-align: center; }
.portada .logos { display: flex; gap: 28px; align-items: center; justify-content: center; margin-top: 6mm; }
.portada .logos img { height: 30mm; }
.portada .inst { font-size: 13pt; font-weight: 700; margin-top: 8mm; color: #7a1f3d; }
.portada .mod { font-size: 11pt; color: #444; }
.portada .titulo { font-size: 28pt; font-weight: 800; margin-top: 14mm; color: #0b5d78; line-height: 1.15; }
.portada .sub { font-size: 12.5pt; color: #333; margin-top: 3mm; }
.portada table { width: 75%; margin: 12mm auto 0; font-size: 11pt; }
.portada .datos { margin-top: 8mm; font-size: 11pt; }
.portada .pie { margin-top: auto; font-size: 10pt; color: #555; }
.indice ol { font-size: 11pt; line-height: 1.9; }
.enlace-github { font-size: 13pt; padding: 12px; border: 2px solid #0b5d78; border-radius: 6px; text-align: center; margin: 10px 0; }
"""

SQL_EXTRACTO = """create table public.perfiles (
  id        uuid primary key references auth.users (id) on delete cascade,
  nombre    text not null,
  correo    text,
  grupo     text,
  rol       text not null default 'usuario' check (rol in ('admin', 'usuario')),
  creado_en timestamptz not null default now()
);

create table public.evaluaciones (
  id         bigint generated always as identity primary key,
  usuario_id uuid not null references public.perfiles (id) on delete cascade,
  correctas  integer not null,
  total      integer not null,
  porcentaje numeric(5, 2) not null check (porcentaje between 0 and 100),
  creado_en  timestamptz not null default now()
);"""

SQL_RLS = """-- ¿Quien hace la petición es admin?
create function public.es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfiles where id = auth.uid() and rol = 'admin');
$$;

alter table public.evaluaciones enable row level security;
create policy "evaluaciones: ver propias o admin" on public.evaluaciones
  for select to authenticated using (usuario_id = auth.uid() or public.es_admin());

create policy "mitos: lectura publica" on public.mitos
  for select to anon, authenticated using (activo or public.es_admin());
create policy "mitos: admin escribe" on public.mitos
  for all to authenticated using (public.es_admin()) with check (public.es_admin());"""

JS_CONEXION = """// js/config.js
const SUPABASE_CONFIG = {
  url: "https://TU-PROYECTO.supabase.co",
  anonKey: "TU-CLAVE-ANON"        // clave pública; la seguridad la da RLS
};

// js/db.js (fragmento)
const sb = window.supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey);
await sb.auth.signInWithPassword({ email: correo, password: clave });
const perfil = await sb.from("perfiles").select("*").eq("id", usuario.id).maybeSingle();
await sb.rpc("guardar_evaluacion", { p_respuestas: respuestas });"""

html = f"""<!DOCTYPE html>
<html lang="es-MX"><head><meta charset="UTF-8"><title>EducSex Villa Victoria — Documentación</title><style>{ESTILO}</style></head>
<body>

<div class="portada">
  <div class="logos"><img src="{logo_cecyto()}" alt="Logotipo CECyTO"><img src="../assets/img/logo-educsex.svg" alt="Logotipo EducSex"></div>
  <div class="inst">{escape(eq['plantel'])}</div>
  <div class="mod">Módulo profesional: Implementa Aplicaciones Web</div>
  <div class="titulo">EducSex<br>Villa Victoria</div>
  <div class="sub">Aplicación web integral para la orientación y prevención del embarazo adolescente<br>Proyecto PEC 2026</div>
  <table><thead><tr><th style="width:22%">N.º de lista</th><th>Nombre completo</th></tr></thead><tbody>{integrantes}</tbody></table>
  <div class="datos"><strong>Grupo:</strong> {escape(eq['grupo'])} &nbsp;·&nbsp; <strong>Docente:</strong> {escape(eq['docente'])}</div>
  <div class="pie">Villa Victoria, Estado de México · {escape(eq['fecha_entrega'])}</div>
</div>

<h1>Índice</h1>
<div class="indice"><ol>
  <li>Diagramas de flujo</li>
  <li>Diagrama entidad-relación (DER) para Supabase</li>
  <li>Bosquejos (wireframes) de la interfaz</li>
  <li>Manual de usuario</li>
  <li>Manual técnico</li>
  <li>Enlace al repositorio en GitHub</li>
</ol></div>
<h2>Propósito del proyecto</h2>
<p>EducSex Villa Victoria es un sitio web interactivo que da a adolescentes y jóvenes del municipio información confiable sobre salud sexual y reproductiva,
orientación anónima y redes de apoyo, con el fin de contribuir a la prevención del embarazo adolescente. En 2020, el 18.56 % de los nacimientos
en el municipio fueron de madres de 10 a 19 años, frente al 14.72 % del promedio estatal (COESPO, con datos del INEGI).</p>
<h2>Requerimientos cumplidos</h2>
<table>
<tr><th>Requerimiento</th><th>Dónde se cumple</th></tr>
<tr><td>Login seguro y paneles por rol</td><td>login.html, panel-admin.html, panel-usuario.html · Supabase Auth + RLS</td></tr>
<tr><td>Información oficial INEGI / Secretaría de Salud Edomex y variables de incidencia</td><td>Sección “Normativa” y tabla estadisticas_embarazo</td></tr>
<tr><td>Derechos sexuales y reproductivos e impacto del embarazo temprano (IMSS-Bienestar)</td><td>Sección “Derechos”</td></tr>
<tr><td>Mapeo de centros de atención médica para jóvenes</td><td>Sección “Mapa de centros” (Leaflet + geolocalización)</td></tr>
<tr><td>Mitos y realidades, chat de orientación anónimo</td><td>Secciones “Mitos” y “Chat anónimo”</td></tr>
<tr><td>Módulo de Estadística e Impacto con pruebas automatizadas</td><td>Sección “Estadística” · tests/pruebas.html (22 pruebas)</td></tr>
<tr><td>Cuestionarios interactivos en JavaScript</td><td>Sección “Cuestionario” e historial en el Panel de Usuario</td></tr>
<tr><td>Diseño responsivo con Bootstrap e identidad CECyTO</td><td>Bootstrap 5.3 · logotipo CECyTO en encabezado, portada del sitio, login, paneles y pie</td></tr>
<tr><td>Repositorio GitHub con código, esquema SQL y README.md</td><td>Ver sección 6</td></tr>
</table>

<h1>1. Diagramas de flujo</h1>
<p>Los diagramas usan la simbología de la norma <strong>ISO 5807 / ANSI X3.5</strong>: terminal (inicio y fin), proceso (rectángulo),
decisión (rombo), entrada/salida de datos (paralelogramo) y almacenamiento en base de datos (cilindro). Las flechas discontinuas son lecturas o escrituras en Supabase.</p>
{fig("diagramas/flujo_login.png", "Figura 1. Inicio de sesión y validación de roles", "88%")}
{fig("diagramas/flujo_consulta.png", "Figura 2. Consulta de información y geolocalización de centros de salud", "90%")}
{fig("diagramas/flujo_cuestionario.png", "Figura 3. Cuestionario interactivo y evaluación", "86%")}
{fig("diagramas/flujo_chat.png", "Figura 4. Chat de orientación anónimo (dos carriles)", "95%")}

<h1>2. Diagrama entidad-relación (DER) para Supabase</h1>
<p>El modelo está en PostgreSQL (Supabase) y coincide con <code>supabase/schema.sql</code>. Tiene 8 tablas propias más <code>auth.users</code>, que administra Supabase Auth.</p>
{fig("diagramas/der_supabase.png", "Figura 5. Diagrama entidad-relación")}
<h2>Diccionario de datos y relaciones</h2>
<table>
<tr><th>Tabla</th><th>Llave primaria</th><th>Llaves foráneas</th><th>Propósito</th></tr>
<tr><td>perfiles</td><td>id (uuid)</td><td>id → auth.users.id (1:1)</td><td>Nombre, grupo y <strong>rol</strong> (admin / usuario) de cada cuenta</td></tr>
<tr><td>evaluaciones</td><td>id</td><td>usuario_id → perfiles.id (N:1)</td><td>Cada intento de cuestionario: aciertos, total y porcentaje</td></tr>
<tr><td>respuestas_evaluacion</td><td>id</td><td>evaluacion_id → evaluaciones (N:1); pregunta_id → preguntas (N:1)</td><td>Opción elegida en cada pregunta y si fue correcta</td></tr>
<tr><td>preguntas</td><td>id</td><td>—</td><td>Banco del cuestionario: 4 opciones (jsonb), respuesta correcta y explicación</td></tr>
<tr><td>mensajes_anonimos</td><td>id · folio único</td><td>respondido_por → perfiles (N:0..1)</td><td>Chat de orientación anónimo; no guarda quién pregunta</td></tr>
<tr><td>centros_salud</td><td>id · clave única</td><td>—</td><td>Centros de atención con CLUES, localidad y coordenadas</td></tr>
<tr><td>mitos</td><td>id</td><td>—</td><td>Mitos, realidades y su fuente</td></tr>
<tr><td>estadisticas_embarazo</td><td>id · (anio, ambito) único</td><td>—</td><td>Cifras oficiales de embarazo adolescente con fuente y enlace</td></tr>
</table>
<h2>Políticas de seguridad (RLS)</h2>
<table>
<tr><th>Tabla</th><th>Público (anon)</th><th>Usuario</th><th>Admin</th></tr>
<tr><td>centros_salud, mitos, preguntas, estadísticas</td><td>Leer activos</td><td>Leer activos</td><td>Leer, crear, editar y borrar</td></tr>
<tr><td>perfiles</td><td>—</td><td>Ver y editar el propio (sin cambiar rol)</td><td>Ver todos y cambiar roles</td></tr>
<tr><td>evaluaciones y respuestas</td><td>—</td><td>Ver las propias; crear con guardar_evaluacion()</td><td>Ver y borrar todas</td></tr>
<tr><td>mensajes_anonimos</td><td>Crear y consultar por folio (funciones RPC)</td><td>Igual que el público</td><td>Leer, responder y borrar</td></tr>
</table>

<h1>3. Bosquejos (wireframes) de la interfaz</h1>
<p>Bosquejos de baja fidelidad de las vistas clave. Todas comparten la barra superior con el logotipo de CECyTO y usan la rejilla de 12 columnas
de Bootstrap: en pantallas pequeñas las columnas se apilan (col-12) y el menú se convierte en botón hamburguesa (vista 9).</p>
{fig("diagramas/wireframes.png", "Figura 6. Wireframes: login, inicio y normativa, mapa, estadística, cuestionario, chat anónimo, paneles de usuario y de administrador, y vista móvil")}

<h1>4. Manual de usuario</h1>
<p>Este manual explica, paso a paso y con capturas reales, cómo usar EducSex Villa Victoria. No necesitas instalar nada: basta un navegador
(Chrome, Edge, Firefox o Safari) en computadora o celular.</p>
<div class="nota">EducSex ofrece información educativa; <strong>no sustituye la atención médica</strong>. En una emergencia llama al <strong>911</strong>.
Para apoyo emocional, Línea de la Vida <strong>800 911 2000</strong> (24 horas).</div>

{paso("4.1", "Entrar al sitio y navegar", '''<ol>
<li>Abre la dirección del sitio publicado. Verás la pantalla de inicio con los logotipos de CECyTO y EducSex.</li>
<li>Usa el <strong>menú superior</strong> para ir a cada sección: Normativa, Derechos, Salud sexual, Mitos, Mapa de centros, Estadística, Cuestionario, Chat anónimo y Acerca. En celular, el menú se abre con el botón de tres líneas (☰).</li>
<li>El botón redondo de abajo a la derecha abre el asistente <strong>EduSex AI</strong>, que responde preguntas frecuentes.</li></ol>''', [("01-inicio", "Pantalla de inicio"), ("14-movil", "Vista en celular (390 px de ancho)")])}

{paso("4.2", "Crear una cuenta e iniciar sesión", '''<p>Solo necesitas cuenta para <strong>guardar tus resultados</strong> del cuestionario. Todo lo demás se puede consultar sin cuenta.</p>
<ol><li>Pulsa <strong>Iniciar sesión</strong>.</li>
<li>Si es tu primera vez, elige la pestaña <strong>Crear cuenta</strong>: escribe un nombre o alias, tu grupo (opcional), tu correo y una contraseña de al menos 8 caracteres con letras y números.</li>
<li>Para entrar, escribe tu correo y contraseña y pulsa <strong>Entrar</strong>. El ícono del ojo muestra u oculta la contraseña.</li>
<li>El sistema te lleva a tu panel según tu rol: <em>Panel de Usuario</em> o <em>Panel de Administrador</em>.</li>
<li>Si los datos son incorrectos, aparece un mensaje en rojo y puedes intentarlo de nuevo.</li></ol>''', [("09-login", "Pantalla de inicio de sesión"), ("09b-login-error", "Mensaje cuando la contraseña es incorrecta")])}

{paso("4.3", "Consultar la normativa y las cifras oficiales", '''<ol><li>En el menú, elige <strong>Normativa</strong>.</li>
<li>Lee las cifras oficiales del INEGI y COESPO sobre embarazo adolescente en Villa Victoria y el marco legal (Ley General de los Derechos de Niñas, Niños y Adolescentes, NOM-047, NOM-046, NOM-005 y ENAPEA).</li>
<li>La tabla de abajo muestra las variables socioeconómicas y geográficas con mayor incidencia, con su fuente. Los enlaces abren el documento oficial en otra pestaña.</li></ol>''', [("02-normativa", "Sección Normativa e información institucional")])}

{paso("4.4", "Derechos sexuales y reproductivos", '''<p>En <strong>Derechos</strong> encontrarás tus derechos en tarjetas, el impacto del embarazo temprano en tus metas personales y profesionales y en tu bienestar socioemocional, y la información de IMSS-Bienestar y sus Centros de Atención Rural al Adolescente (CARA).</p>''', [("03-derechos", "Sección Derechos e impacto")])}

{paso("4.5", "Mitos y realidades", '''<ol><li>En <strong>Mitos</strong>, lee cada tarjeta.</li><li>Pulsa <strong>Revelar explicación</strong> para ver la realidad y su fuente. Vuelve a pulsar para ocultarla.</li></ol>''', [("04-mitos", "Mitos y realidades")])}

{paso("4.6", "Encontrar un centro de salud cercano (mapa)", '''<ol><li>En <strong>Mapa de centros</strong> verás un mapa con los centros de salud del municipio. Toca un punto para ver su nombre, institución y el enlace <em>Cómo llegar</em>.</li>
<li>Pulsa <strong>Usar mi ubicación</strong> y acepta el permiso del navegador: la lista se ordena del centro más cercano al más lejano y muestra la distancia en km. Tu ubicación no se envía ni se guarda.</li>
<li>Más abajo puedes buscar por nombre o localidad y filtrar por categoría. <em>Más información</em> abre el detalle de cada lugar.</li></ol>''', [("05-mapa", "Mapa y lista de centros cercanos"), ("05b-directorio", "Directorio con filtros y tarjetas")])}

{paso("4.7", "Estadística e impacto", '''<p>La sección <strong>Estadística</strong> resume con indicadores y gráficas los datos oficiales (porcentaje de nacimientos de madres adolescentes en Villa Victoria contra el estado, y por edad) y el impacto de EducSex: cuestionarios resueltos, promedio de aciertos y aciertos por tema. Estos resultados son anónimos.</p>''', [("06-estadistica", "Módulo de Estadística e Impacto")])}

{paso("4.8", "Responder el cuestionario", '''<ol><li>Ve a <strong>Cuestionario</strong>. Si iniciaste sesión, verás el aviso de que tu resultado se guardará.</li>
<li>Elige una opción (A, B, C o D) y usa <strong>Siguiente</strong> y <strong>Anterior</strong> para moverte. La barra muestra tu avance.</li>
<li>Pulsa <strong>Finalizar examen</strong>. Si te faltan preguntas, el sistema te dice cuáles y te deja volver a ellas.</li>
<li>Verás tu calificación, el porcentaje, un mensaje de retroalimentación y la explicación de cada pregunta que fallaste.</li>
<li><strong>Volver a intentarlo</strong> inicia un intento nuevo. Tus intentos guardados aparecen en tu panel.</li></ol>''', [("07-cuestionario", "Pregunta del cuestionario"), ("07b-resultado", "Resultado guardado con retroalimentación")])}

{paso("4.9", "Hacer una pregunta anónima", '''<ol><li>En <strong>Chat anónimo</strong>, elige una categoría y escribe tu duda (mínimo 10 caracteres). <strong>No escribas tu nombre ni datos personales.</strong></li>
<li>Pulsa <strong>Enviar de forma anónima</strong>. Aparecerá un <strong>folio</strong> (por ejemplo VV-J4AUPN). Anótalo o tómale captura.</li>
<li>Más tarde, escribe tu folio en <strong>Consultar respuesta con mi folio</strong> para leer la respuesta del equipo de orientación.</li></ol>''', [("08b-folio", "Pregunta enviada y folio generado"), ("08c-consulta-folio", "Consulta de la respuesta con el folio")])}

{paso("4.10", "Panel de Usuario", '''<p>Al iniciar sesión como usuario verás tus indicadores (intentos, último resultado, mejor resultado y promedio), la gráfica de tu avance,
accesos rápidos de consulta y el historial de tus evaluaciones. El botón <strong>Responder cuestionario</strong> te lleva al examen. <strong>Salir</strong> cierra tu sesión.</p>''', [("10-panel-usuario", "Panel de Usuario")])}

{paso("4.11", "Panel de Administrador", '''<p>Solo lo ven las cuentas con rol <strong>admin</strong>. Tiene pestañas:</p>
<ul><li><strong>Resumen:</strong> usuarios, evaluaciones, promedio, preguntas sin responder y gráficas.</li>
<li><strong>Chat anónimo:</strong> lista de preguntas pendientes o respondidas. Escribe la respuesta y pulsa <em>Responder</em>.</li>
<li><strong>Centros, Mitos, Preguntas y Estadísticas:</strong> tablas con buscador. <em>Agregar</em> abre un formulario; el lápiz edita y el bote de basura elimina (pide confirmación). La casilla <em>Visible</em> oculta un registro sin borrarlo.</li>
<li><strong>Evaluaciones:</strong> todos los intentos con nombre, grupo, aciertos y nivel.</li>
<li><strong>Usuarios:</strong> cambia el rol de cada cuenta entre usuario y admin. Por seguridad, no puedes cambiar tu propio rol.</li></ul>''',
     [("11-panel-admin", "Resumen del Panel de Administrador"), ("12-admin-mensajes", "Respuesta a preguntas anónimas"), ("13-admin-centros", "Gestión de centros de salud"), ("13b-admin-editar", "Formulario de edición"), ("13c-admin-usuarios", "Asignación de roles")])}

<h1>5. Manual técnico</h1>
<h2>5.1 Arquitectura</h2>
<p>Es una aplicación web de una capa de presentación estática (HTML5, CSS3, JavaScript y Bootstrap 5) que se comunica directamente con
<strong>Supabase</strong>, una plataforma <em>backend como servicio</em> que ofrece PostgreSQL, autenticación y una API REST (PostgREST).
No hay servidor propio: la lógica sensible (calificación, chat anónimo, roles) está en <strong>funciones SQL</strong> y <strong>políticas RLS</strong> dentro de la base de datos.</p>
<table>
<tr><th>Capa</th><th>Tecnología</th><th>Responsabilidad</th></tr>
<tr><td>Presentación</td><td>HTML5 semántico, CSS3, Bootstrap 5.3.3, Font Awesome 6.5</td><td>Estructura, diseño responsivo y accesibilidad (ARIA, foco visible)</td></tr>
<tr><td>Lógica del cliente</td><td>JavaScript (ES2020) en módulos por archivo</td><td>Interacción, validación, cuestionario, mapa, gráficas</td></tr>
<tr><td>Mapa</td><td>Leaflet 1.9.4 + OpenStreetMap</td><td>Centros de salud y geolocalización</td></tr>
<tr><td>Gráficas</td><td>Chart.js 4.4</td><td>Módulo de Estadística e Impacto y paneles</td></tr>
<tr><td>Acceso a datos</td><td>supabase-js 2 (CDN)</td><td>Auth, consultas REST y llamadas RPC</td></tr>
<tr><td>Backend</td><td>Supabase: PostgreSQL 15, Auth, PostgREST</td><td>Persistencia, autenticación, RLS y funciones</td></tr>
<tr><td>Versionado y hosting</td><td>Git, GitHub y GitHub Pages</td><td>Código fuente y publicación</td></tr>
</table>

<h2>5.2 Estructura de carpetas</h2>
<pre>educsex-villa-victoria/
├── index.html · login.html · panel-usuario.html · panel-admin.html
├── css/estilos.css
├── js/  config.js · utils.js · datos.js · calculos.js · db.js · auth.js
│        app.js · mapa.js · estadistica.js · login.js · panel-usuario.js · panel-admin.js
├── assets/img/   logo-cecyto.png (oficial) · logo-cecyto.svg · logo-educsex.svg
├── supabase/     schema.sql · seed.sql
├── tests/        pruebas.html
├── herramientas/ generar-seed.html · capturar.html · medir.html
├── docs/         diagramas/ · capturas/ · generar_documento.py · equipo.json
└── README.md · .gitignore</pre>
<table>
<tr><th>Archivo</th><th>Función</th></tr>
<tr><td>js/db.js</td><td>Capa de datos única (objeto <code>EducDB</code>). Usa Supabase si <code>config.js</code> tiene credenciales; si no, un modo demostración en <code>sessionStorage</code>.</td></tr>
<tr><td>js/auth.js</td><td>Botón de sesión en el menú, <code>proteger(rol)</code> para los paneles y aviso de modo demo.</td></tr>
<tr><td>js/calculos.js</td><td>Funciones puras probadas: <code>calificar</code>, <code>nivel</code>, <code>distanciaKm</code> (Haversine), <code>ordenarPorDistancia</code>, <code>folioValido</code>, <code>resumenEvaluaciones</code>.</td></tr>
<tr><td>js/panel-admin.js</td><td>CRUD genérico declarado en <code>ESQUEMAS</code> (centros, mitos, preguntas, estadísticas), chat anónimo y roles.</td></tr>
</table>

<h2>5.3 Esquema SQL de Supabase</h2>
<p>El archivo <code>supabase/schema.sql</code> crea las tablas, funciones, disparadores y políticas. Se puede volver a ejecutar sin errores.
<code>supabase/seed.sql</code> carga los datos iniciales. Fragmento de tablas:</p>
<pre>{escape(SQL_EXTRACTO)}</pre>
<p>Funciones y disparadores:</p>
<table>
<tr><th>Objeto</th><th>Tipo</th><th>Qué hace</th></tr>
<tr><td>crear_perfil_nuevo_usuario()</td><td>Disparador en auth.users</td><td>Crea el perfil con rol <code>usuario</code> al registrarse</td></tr>
<tr><td>proteger_rol()</td><td>Disparador en perfiles</td><td>Solo admin cambia roles; nadie cambia el suyo</td></tr>
<tr><td>es_admin()</td><td>Función (security definer)</td><td>Usada por las políticas RLS</td></tr>
<tr><td>guardar_evaluacion(jsonb)</td><td>RPC (autenticado)</td><td>Califica en el servidor y guarda intento y respuestas</td></tr>
<tr><td>crear_mensaje_anonimo(), consultar_folio()</td><td>RPC (público)</td><td>Chat anónimo sin exponer otros mensajes</td></tr>
<tr><td>estadisticas_publicas()</td><td>RPC (público)</td><td>Resumen agregado y anónimo para el módulo de estadística</td></tr>
</table>
<p>Ejemplo de políticas RLS:</p>
<pre>{escape(SQL_RLS)}</pre>
<div class="nota">El esquema y las políticas se probaron en PostgreSQL 16 simulando los roles <code>anon</code> y <code>authenticated</code> de Supabase:
el público no pudo leer mensajes ni modificar mitos; un usuario no pudo ver evaluaciones ajenas ni darse el rol admin; el admin sí pudo responder, editar y asignar roles.</div>

<h2>5.4 Configuración de la conexión</h2>
<ol><li>Crear un proyecto en supabase.com.</li>
<li>SQL Editor: ejecutar <code>schema.sql</code> y después <code>seed.sql</code>.</li>
<li>Project Settings → API: copiar <em>Project URL</em> y la clave <em>anon</em> en <code>js/config.js</code>.</li>
<li>Crear una cuenta en login.html y promoverla con <code>update public.perfiles set rol = 'admin' where correo = '…';</code></li>
<li>(Opcional) Authentication → Email: desactivar <em>Confirm email</em> para pruebas en clase.</li></ol>
<pre>{escape(JS_CONEXION)}</pre>
<div class="nota">La clave <em>anon</em> es pública y puede estar en el navegador. La clave <em>service_role</em> nunca debe subirse al repositorio.</div>

<h2>5.5 Despliegue</h2>
<pre>git init
git add .
git commit -m "EducSex Villa Victoria: versión final"
git branch -M main
git remote add origin {escape(eq['repositorio'])}.git
git push -u origin main</pre>
<p>En GitHub: <em>Settings → Pages → Branch: main / (root)</em>. Luego, en Supabase <em>Authentication → URL Configuration</em>, registrar la URL publicada.
Para ver el sitio en local: extensión <em>Live Server</em> de VS Code o <code>python3 -m http.server 8000</code>.</p>

<h2>5.6 Pruebas automatizadas</h2>
<p><code>tests/pruebas.html</code> ejecuta 22 pruebas en el navegador: calificación y niveles del cuestionario, cálculos del módulo de estadística
(diferencia de 3.84 puntos con el estado, sumas por edad, resumen por tema), distancias Haversine y orden por cercanía, formato de folio,
envío y consulta del chat anónimo, y control de accesos (contraseña incorrecta, roles, registro, guardado con y sin sesión).</p>
{fig("capturas/15-pruebas.png", "Resultado: 22 de 22 pruebas aprobadas", "85%")}

<h2>5.7 Seguridad y privacidad</h2>
<ul><li>RLS activado en las 8 tablas; permisos mínimos para <code>anon</code> y <code>authenticated</code>.</li>
<li>Calificación recalculada en el servidor; roles protegidos por disparador.</li>
<li>Chat sin datos de identidad; solo se consulta un mensaje por folio.</li>
<li>Escapado de HTML en todo texto de la persona usuaria; redirección tras login limitada a páginas internas.</li>
<li>La geolocalización no sale del navegador.</li></ul>

<h2>5.8 Mantenimiento</h2>
<ul><li>Contenido (centros, mitos, preguntas, cifras): desde el Panel de Administrador, sin tocar código.</li>
<li><code>herramientas/generar-seed.html</code>: regenera <code>seed.sql</code> a partir de <code>js/datos.js</code>.</li>
<li><code>docs/diagramas/generar_diagramas.py</code>: regenera los diagramas. <code>docs/generar_documento.py</code>: regenera este PDF.</li></ul>

<h1>6. Enlace al repositorio en GitHub</h1>
<div class="enlace-github"><strong>Repositorio:</strong> {escape(eq['repositorio'])}</div>
<div class="enlace-github"><strong>Sitio publicado:</strong> {escape(eq['sitio_publicado'])}</div>
<h2>Fuentes consultadas</h2>
<ul>
<li>COESPO Estado de México. <em>Embarazo adolescente 2020</em> y <em>Embarazo adolescente 2023</em>, con datos de INEGI.</li>
<li>Gobierno de México. Informe GEPEA Estado de México, Estrategia Nacional para la Prevención del Embarazo en Adolescentes (ENAPEA).</li>
<li>INEGI. Censo de Población y Vivienda 2020. CONEVAL. Medición de la pobreza municipal 2020.</li>
<li>Secretaría de Salud. Catálogo de Clave Única de Establecimientos de Salud (CLUES).</li>
<li>OMS. Embarazo en la adolescencia. UNFPA México. CNDH / Secretaría de Salud. Cartilla de Derechos Sexuales de Adolescentes y Jóvenes.</li>
<li>Ley General de los Derechos de Niñas, Niños y Adolescentes; NOM-047-SSA2-2015; NOM-046-SSA2-2005; NOM-005-SSA2-1993.</li>
</ul>
</body></html>"""

(DOCS / "documento.html").write_text(html, encoding="utf-8")
print("Generado docs/documento.html")

chrome = shutil.which("google-chrome") or shutil.which("chromium") or shutil.which("chromium-browser")
if chrome:
    salida = DOCS / "EducSex_Villa_Victoria_Documentacion.pdf"
    subprocess.run([chrome, "--headless=new", "--disable-gpu", "--no-sandbox", "--allow-file-access-from-files",
                    "--no-pdf-header-footer", "--virtual-time-budget=8000", f"--print-to-pdf={salida}",
                    (DOCS / "documento.html").as_uri()], check=True, capture_output=True)
    print("Generado", salida.relative_to(RAIZ))
else:
    print("No se encontró Chrome: abre docs/documento.html y usa Imprimir → Guardar como PDF.")
