# EducSex Villa Victoria

Sitio web educativo sobre salud sexual y reproductiva y prevención del embarazo adolescente en **Villa Victoria, Estado de México**.
Es un proyecto escolar de **CECyTO** para el módulo *Implementa Aplicaciones Web* (Proyecto PEC 2026).

Está hecho con **HTML5, CSS3, JavaScript y Bootstrap 5**. Se conecta a **Supabase** (PostgreSQL en la nube con autenticación) e incluye:

| Módulo | Qué hace |
|---|---|
| **Inicio de sesión** (`login.html`) | Inicio de sesión y registro con Supabase Auth. Cada cuenta tiene un rol (`admin` o `usuario`) y entra a su panel. |
| **Panel de Usuario** (`panel-usuario.html`) | Accesos de consulta, historial de evaluaciones, gráfica de avance y promedio. |
| **Panel de Administrador** (`panel-admin.html`) | Alta, edición y baja de centros de salud, mitos, preguntas y estadísticas oficiales. Respuesta al chat anónimo, consulta de evaluaciones y asignación de roles. |
| **Normativa e información institucional** | Cifras del INEGI, COESPO y GEPEA Edomex sobre embarazo adolescente en Villa Victoria, marco legal (LGDNNA, NOM-047, NOM-046, NOM-005, ENAPEA) y variables socioeconómicas y geográficas. |
| **Derechos e impacto** | Derechos sexuales y reproductivos; impacto del embarazo temprano en las metas personales y profesionales y en el bienestar socioemocional. Apartado de IMSS-Bienestar (CARA). |
| **Mitos y realidades** | Tarjetas con botón para ver la explicación y su fuente (los mitos se administran desde el panel). |
| **Mapa de centros** | Mapa Leaflet/OpenStreetMap de centros de salud. El botón *Usar mi ubicación* los ordena por distancia (fórmula de Haversine). |
| **Estadística e impacto** | Indicadores y gráficas Chart.js con datos oficiales, más resultados anónimos de los cuestionarios. |
| **Cuestionario** | 10 preguntas con progreso, aviso de preguntas pendientes, calificación, retroalimentación y explicaciones. Si hay sesión iniciada, el resultado se guarda; la calificación se **recalcula en el servidor**. |
| **Chat de orientación anónimo** | La persona envía su duda sin cuenta y recibe un folio `VV-XXXXXX`. La administración responde y la persona lee la respuesta con su folio. |
| **Asistente EduSex AI** | Asistente con respuestas preparadas (por palabras clave). |
| **Pruebas automatizadas** (`tests/pruebas.html`) | 22 pruebas de cálculo, estadística, geolocalización, chat y accesos. |

---

## Estructura de carpetas

```
educsex-villa-victoria/
├── index.html              Sitio público (todas las secciones)
├── login.html              Inicio de sesión y registro
├── panel-usuario.html      Panel de Usuario (consulta y evaluaciones)
├── panel-admin.html        Panel de Administrador (gestión)
├── css/estilos.css         Estilos propios sobre Bootstrap
├── js/
│   ├── config.js           URL y clave pública de Supabase  ← EDITAR
│   ├── utils.js            normalizar(), escaparHTML()
│   ├── datos.js            Datos base (temas, mitos, directorio, preguntas, estadísticas)
│   ├── calculos.js         Funciones puras: calificación, Haversine, folios, resúmenes
│   ├── db.js               Capa de datos: Supabase o modo demostración
│   ├── auth.js             Sesión en el menú, protección de paneles por rol
│   ├── app.js              Lógica de index.html (temas, mitos, directorio, chat, examen)
│   ├── mapa.js             Mapa Leaflet y geolocalización
│   ├── estadistica.js      Gráficas Chart.js
│   ├── login.js            Formulario de acceso y registro
│   ├── panel-usuario.js
│   └── panel-admin.js      CRUD genérico, chat anónimo, roles
├── assets/img/             logo-cecyto (.png oficial o .svg provisional), logo-educsex.svg
├── supabase/
│   ├── schema.sql          Tablas, funciones, disparadores y políticas RLS
│   └── seed.sql            Datos iniciales
├── tests/pruebas.html      Pruebas automatizadas (se abren en el navegador)
├── herramientas/           Generador de seed.sql y ayudas para capturas
└── docs/                   Diagramas (flujo, DER, wireframes), capturas y PDF
```

---

## Configuración

### 1. Crear la base de datos en Supabase

1. Crea una cuenta en <https://supabase.com> y un proyecto nuevo (región sugerida: *East US*).
2. Abre **SQL Editor → New query**, pega el contenido de [`supabase/schema.sql`](supabase/schema.sql) y pulsa **Run**.
3. En otra consulta, pega [`supabase/seed.sql`](supabase/seed.sql) y pulsa **Run**. Esto carga 16 centros, 6 mitos, 10 preguntas y 4 registros estadísticos.
4. *(Opcional, para clase)* En **Authentication → Sign In / Providers → Email**, desactiva **Confirm email** para que las cuentas nuevas entren sin confirmar el correo.

### 2. Conectar el sitio

En **Project Settings → API**, copia *Project URL* y la clave **anon / publishable**, y pégalas en [`js/config.js`](js/config.js):

```js
const SUPABASE_CONFIG = {
  url: "https://TU-PROYECTO.supabase.co",
  anonKey: "TU-CLAVE-ANON"
};
```

> La clave *anon* es pública por diseño; lo que protege los datos son las políticas RLS. **Nunca** pongas la clave `service_role` en el código.

### 3. Crear la primera cuenta de administración

1. Abre `login.html` → **Crear cuenta**.
2. En el SQL Editor de Supabase, ejecuta (con tu correo):
   ```sql
   update public.perfiles set rol = 'admin' where correo = 'tu-correo@ejemplo.com';
   ```
3. Cierra sesión y vuelve a entrar: llegarás al Panel de Administrador. Desde la pestaña **Usuarios** puedes asignar el rol `admin` a otras cuentas.

### 4. Logotipo oficial de CECyTO

Guarda el logotipo oficial como **`assets/img/logo-cecyto.png`**. Todas las páginas lo usan automáticamente. Mientras no exista ese archivo, se muestra el provisional `logo-cecyto.svg`.

---

## Uso local

Por usar módulos que leen archivos, conviene abrirlo con un servidor local:

- **VS Code:** instala la extensión *Live Server*, haz clic derecho en `index.html` → *Open with Live Server*.
- **Python:** `python3 -m http.server 8000` y abre <http://localhost:8000>.

### Modo demostración

Si `js/config.js` está vacío, el sitio funciona **sin Supabase**: aparece una franja amarilla y los datos se guardan solo en la pestaña (`sessionStorage`). Cuentas de prueba:

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@educsex.demo` | `Admin123*` |
| Usuario | `usuario@educsex.demo` | `Usuario123*` |

### Pruebas automatizadas

Abre `tests/pruebas.html` en el navegador. Deben aparecer **22 de 22 pruebas aprobadas**.

---

## Publicación (GitHub Pages)

```bash
git init
git add .
git commit -m "EducSex Villa Victoria: versión final"
git branch -M main
git remote add origin https://github.com/USUARIO/educsex-villa-victoria.git
git push -u origin main
```

En GitHub, ve a **Settings → Pages → Branch: main / root → Save**. El sitio quedará en `https://USUARIO.github.io/educsex-villa-victoria/`.
Después, en Supabase **Authentication → URL Configuration**, agrega esa dirección en *Site URL* y en *Redirect URLs*.

---

## Seguridad

- **RLS activado en todas las tablas.** El público solo lee contenido activo; cada persona ve solo sus evaluaciones; solo `admin` modifica contenido, lee el chat anónimo y cambia roles.
- **Nadie puede asignarse un rol a sí mismo:** el disparador `proteger_rol()` lo impide, aunque se intente desde la API.
- **La calificación se calcula en el servidor** (`guardar_evaluacion()`), así que no se puede falsificar desde el navegador.
- **Chat anónimo:** no guarda usuario, correo ni IP. El público solo puede crear mensajes y consultar uno por folio, mediante funciones `SECURITY DEFINER`.
- Todo texto de la persona usuaria se escapa (`escaparHTML`) antes de mostrarse.
- La geolocalización se calcula solo en el navegador; la ubicación no se envía.

## Fuentes de datos

- COESPO Estado de México, *Embarazo adolescente 2020* y *2023*, con datos de INEGI (Estadísticas de Natalidad).
- Informe GEPEA Estado de México (ENAPEA), 2019.
- INEGI, Censo de Población y Vivienda 2020; CONEVAL, Medición de la pobreza municipal 2020; CIEPS Edomex.
- Catálogo CLUES de la Secretaría de Salud (DGIS), para los centros de salud. Las coordenadas son el centro aproximado de cada localidad según OpenStreetMap.
- OMS, UNFPA, CNDH/Secretaría de Salud (Cartilla de Derechos Sexuales de Adolescentes y Jóvenes).

## Limitaciones

- Los contenidos no sustituyen la atención médica. Están pendientes de validación por personal de salud (IMSS-Bienestar Villa Victoria).
- Las direcciones, horarios y teléfonos de los centros están marcados como *pendientes de verificación*.
- En caso de emergencia: **911**. Línea de la Vida: **800 911 2000** (24 horas).
