"""
Genera los diagramas de EducSex Villa Victoria en SVG:
    flujo_login.svg, flujo_consulta.svg, flujo_cuestionario.svg, flujo_chat.svg
        (simbología ISO 5807 / ANSI: terminal, proceso, decisión, datos, base de datos)
    der_supabase.svg   (coincide con supabase/schema.sql)
    wireframes.svg     (baja fidelidad de las vistas clave)

Uso:  python3 docs/diagramas/generar_diagramas.py
"""
from pathlib import Path
from xml.sax.saxutils import escape

CARPETA = Path(__file__).resolve().parent
FUENTE = "font-family='Segoe UI, Noto Sans, Arial, sans-serif'"
AZUL, VERDE, GUINDA, GRIS = "#0b7fa3", "#12925a", "#7a1f3d", "#555"


class Lienzo:
    def __init__(self, ancho, alto, titulo, subtitulo=""):
        self.ancho, self.alto = ancho, alto
        self.p = [
            f"<svg xmlns='http://www.w3.org/2000/svg' width='{ancho}' height='{alto}' viewBox='0 0 {ancho} {alto}' {FUENTE}>",
            "<defs><marker id='f' viewBox='0 0 10 10' refX='9' refY='5' markerWidth='8' markerHeight='8' orient='auto-start-reverse'>"
            "<path d='M0,0 L10,5 L0,10 z' fill='#222'/></marker></defs>",
            f"<rect width='{ancho}' height='{alto}' fill='#fff'/>",
            f"<text x='{ancho / 2}' y='34' text-anchor='middle' font-size='22' font-weight='700' fill='#111'>{escape(titulo)}</text>",
        ]
        if subtitulo:
            self.p.append(f"<text x='{ancho / 2}' y='56' text-anchor='middle' font-size='13' fill='{GRIS}'>{escape(subtitulo)}</text>")

    def add(self, s):
        self.p.append(s)

    def texto(self, x, y, contenido, tam=13, peso=400, color="#111", ancla="middle"):
        lineas = contenido.split("\n")
        y0 = y - (len(lineas) - 1) * tam * 0.6
        for i, l in enumerate(lineas):
            self.add(f"<text x='{x}' y='{y0 + i * tam * 1.2 + tam * 0.35}' text-anchor='{ancla}' font-size='{tam}' font-weight='{peso}' fill='{color}'>{escape(l)}</text>")

    # --- Símbolos ISO 5807 ---
    def terminal(self, x, y, t, w=180, h=44):
        self.add(f"<rect x='{x - w / 2}' y='{y - h / 2}' width='{w}' height='{h}' rx='{h / 2}' fill='#e3f6ec' stroke='{VERDE}' stroke-width='2'/>")
        self.texto(x, y, t, 13, 700)

    def proceso(self, x, y, t, w=200, h=50):
        self.add(f"<rect x='{x - w / 2}' y='{y - h / 2}' width='{w}' height='{h}' fill='#e6f4fa' stroke='{AZUL}' stroke-width='2'/>")
        self.texto(x, y, t, 12.5)

    def decision(self, x, y, t, w=210, h=80):
        self.add(f"<polygon points='{x},{y - h / 2} {x + w / 2},{y} {x},{y + h / 2} {x - w / 2},{y}' fill='#fff6dc' stroke='#c08a00' stroke-width='2'/>")
        self.texto(x, y, t, 12.5)

    def datos(self, x, y, t, w=200, h=50):
        d = 16
        self.add(f"<polygon points='{x - w / 2 + d},{y - h / 2} {x + w / 2},{y - h / 2} {x + w / 2 - d},{y + h / 2} {x - w / 2},{y + h / 2}' fill='#f3ecfb' stroke='#7048a8' stroke-width='2'/>")
        self.texto(x, y, t, 12.5)

    def bd(self, x, y, t, w=170, h=60):
        e = 9
        self.add(f"<path d='M{x - w / 2},{y - h / 2 + e} a{w / 2},{e} 0 0,1 {w},0 v{h - 2 * e} a{w / 2},{e} 0 0,1 {-w},0 z' fill='#fdecef' stroke='{GUINDA}' stroke-width='2'/>")
        self.add(f"<path d='M{x - w / 2},{y - h / 2 + e} a{w / 2},{e} 0 0,0 {w},0' fill='none' stroke='{GUINDA}' stroke-width='2'/>")
        self.texto(x, y + 4, t, 12)

    def linea(self, pts, etiqueta=None, pos=None, discontinua=False):
        d = " ".join(f"{a},{b}" for a, b in pts)
        extra = " stroke-dasharray='6 4'" if discontinua else ""
        self.add(f"<polyline points='{d}' fill='none' stroke='#222' stroke-width='1.7'{extra} marker-end='url(#f)'/>")
        if etiqueta:
            x, y = pos
            self.add(f"<rect x='{x - 15}' y='{y - 10}' width='30' height='18' fill='#fff'/>")
            self.texto(x, y - 1, etiqueta, 12, 700, VERDE if etiqueta == "Sí" else "#c0392b")

    def guardar(self, nombre):
        self.p.append("</svg>")
        (CARPETA / nombre).write_text("\n".join(self.p), encoding="utf-8")
        print("Generado", nombre)


# =====================================================================
# 1. Login y control de acceso por rol
# =====================================================================
def flujo_login():
    c = Lienzo(900, 1040, "Diagrama de flujo 1: Inicio de sesión y control de acceso por rol", "Proceso: login.html → Supabase Auth → perfiles.rol → panel correspondiente")
    X = 330
    c.terminal(X, 100, "Inicio")
    c.linea([(X, 122), (X, 160)])
    c.datos(X, 185, "Capturar correo\ny contraseña")
    c.linea([(X, 210), (X, 250)])
    c.decision(X, 290, "¿Formato válido?\n(correo, ≥ 8 car.)")
    c.linea([(X + 105, 290), (640, 290), (640, 185), (X + 100, 185)], "No", (560, 290))
    c.texto(700, 230, "Marcar campos\ninválidos", 11.5, 400, GRIS)
    c.linea([(X, 330), (X, 380)], "Sí", (X + 18, 352))
    c.proceso(X, 405, "Enviar a Supabase Auth\nsignInWithPassword()")
    c.bd(640, 405, "auth.users")
    c.linea([(X + 100, 405), (555, 405)], discontinua=True)
    c.linea([(X, 430), (X, 470)])
    c.decision(X, 510, "¿Credenciales\ncorrectas?")
    c.linea([(X - 105, 510), (90, 510), (90, 185), (X - 100, 185)], "No", (160, 510))
    c.texto(90, 600, "Mostrar “Correo o\ncontraseña incorrectos”", 11.5, 400, GRIS)
    c.linea([(X, 550), (X, 600)], "Sí", (X + 18, 572))
    c.proceso(X, 625, "Consultar perfil\n(tabla perfiles, RLS)")
    c.bd(640, 625, "perfiles")
    c.linea([(X + 100, 625), (555, 625)], discontinua=True)
    c.linea([(X, 650), (X, 690)])
    c.decision(X, 730, "¿rol = 'admin'?")
    c.linea([(X + 105, 730), (620, 730), (620, 820)], "Sí", (540, 730))
    c.proceso(620, 845, "Abrir Panel de\nAdministrador")
    c.linea([(X, 770), (X, 820)], "No", (X + 18, 792))
    c.proceso(X, 845, "Abrir Panel de\nUsuario")
    c.linea([(X, 870), (X, 940)])
    c.linea([(620, 870), (620, 905), (X + 10, 905), (X + 10, 940)])
    c.terminal(X, 962, "Fin")
    c.texto(450, 1015, "Seguridad: aunque se escriba la URL panel-admin.html, auth.js redirige si el rol no es admin, y las políticas RLS impiden leer o escribir datos ajenos.", 11.5, 400, GRIS)
    c.guardar("flujo_login.svg")


# =====================================================================
# 2. Consulta de información (normativa, mitos, mapa)
# =====================================================================
def flujo_consulta():
    c = Lienzo(960, 1000, "Diagrama de flujo 2: Consulta de información y geolocalización de centros", "Proceso: index.html (acceso público, sin cuenta)")
    X = 300
    c.terminal(X, 100, "Inicio")
    c.linea([(X, 122), (X, 160)])
    c.proceso(X, 185, "Cargar contenido público\n(cargarContenidoPublico)")
    c.bd(660, 185, "centros_salud · mitos\npreguntas · estadísticas")
    c.linea([(X + 100, 185), (575, 185)], discontinua=True)
    c.linea([(X, 210), (X, 250)])
    c.decision(X, 290, "¿Respondió la\nbase de datos?")
    c.linea([(X - 105, 290), (80, 290), (80, 380)], "No", (140, 290))
    c.proceso(80, 405, "Usar datos locales\n(datos.js)", 140)
    c.linea([(80, 430), (80, 470), (X - 125, 470)])
    c.linea([(X, 330), (X, 445)], "Sí", (X + 18, 352))
    c.proceso(X, 470, "Mostrar secciones: normativa,\nderechos, mitos, mapa, estadística", 250)
    c.linea([(X, 495), (X, 535)])
    c.datos(X, 560, "Elegir sección / buscar")
    c.linea([(X, 585), (X, 625)])
    c.decision(X, 665, "¿Usar mi\nubicación?")
    c.linea([(X + 105, 665), (660, 665), (660, 715)], "Sí", (520, 665))
    c.decision(660, 755, "¿Permiso de\ngeolocalización?")
    c.linea([(765, 755), (880, 755), (880, 910), (X + 60, 910), (X + 60, 887)], "No", (820, 755))
    c.linea([(660, 795), (660, 830)], "Sí", (678, 812))
    c.proceso(660, 850, "Calcular distancia (Haversine)\ny ordenar centros", 230)
    c.linea([(X, 705), (X, 835)], "No", (X + 18, 727))
    c.proceso(X, 860, "Mostrar mapa (Leaflet) y\nlista de centros")
    c.linea([(545, 850), (X + 100, 850)])
    c.linea([(X - 40, 885), (X - 40, 935)])
    c.terminal(X - 40, 957, "Fin")
    c.guardar("flujo_consulta.svg")


# =====================================================================
# 3. Cuestionario y evaluación
# =====================================================================
def flujo_cuestionario():
    c = Lienzo(920, 1120, "Diagrama de flujo 3: Cuestionario interactivo y evaluación", "Proceso: index.html#examen → guardar_evaluacion() → panel de usuario")
    X = 320
    c.terminal(X, 100, "Inicio")
    c.linea([(X, 122), (X, 160)])
    c.proceso(X, 185, "Cargar preguntas activas\n(tabla preguntas)")
    c.linea([(X, 210), (X, 250)])
    c.datos(X, 275, "Mostrar pregunta i y\nelegir opción A–D")
    c.linea([(X, 300), (X, 340)])
    c.decision(X, 380, "¿Finalizar?")
    c.linea([(X + 105, 380), (650, 380), (650, 275), (X + 100, 275)], "No", (560, 380))
    c.texto(720, 330, "Anterior / Siguiente", 11.5, 400, GRIS)
    c.linea([(X, 420), (X, 470)], "Sí", (X + 18, 442))
    c.decision(X, 510, "¿Hay preguntas\nsin contestar?")
    c.linea([(X + 105, 510), (650, 510), (650, 560)], "Sí", (560, 510))
    c.decision(650, 600, "¿Finalizar de\ntodos modos?")
    c.linea([(755, 600), (840, 600), (840, 275), (X + 100, 280)], "No", (800, 600))
    c.linea([(650, 640), (650, 680), (X + 10, 680), (X + 10, 700)], "Sí", (668, 660))
    c.linea([(X, 550), (X, 700)], "No", (X + 18, 572))
    c.proceso(X, 725, "Calcular aciertos, % y nivel\n(EducCalculos.calificar)", 230)
    c.linea([(X, 750), (X, 790)])
    c.datos(X, 815, "Mostrar resultado y\nexplicaciones de errores", 220)
    c.linea([(X, 840), (X, 880)])
    c.decision(X, 920, "¿Sesión\niniciada?")
    c.linea([(X - 105, 920), (110, 920), (110, 1030), (X - 90, 1030)], "No", (170, 920))
    c.texto(170, 975, "Invitar a\niniciar sesión", 11.5, 400, GRIS)
    c.linea([(X + 105, 920), (600, 920)], "Sí", (470, 920))
    c.proceso(700, 920, "RPC guardar_evaluacion\n(recalcula en servidor)")
    c.bd(700, 1010, "evaluaciones\nrespuestas_evaluacion")
    c.linea([(700, 945), (700, 980)], discontinua=True)
    c.linea([(600, 1010), (X + 90, 1030)])
    c.terminal(X, 1040, "Fin")
    c.guardar("flujo_cuestionario.svg")


# =====================================================================
# 4. Chat de orientación anónimo
# =====================================================================
def flujo_chat():
    c = Lienzo(1000, 900, "Diagrama de flujo 4: Chat de orientación anónimo", "Carriles: persona joven (sin cuenta) · administración (panel-admin.html)")
    c.add(f"<line x1='500' y1='75' x2='500' y2='880' stroke='#bbb' stroke-dasharray='5 5'/>")
    c.texto(250, 85, "Persona joven (anónima)", 14, 700, AZUL)
    c.texto(750, 85, "Administración / orientación", 14, 700, GUINDA)
    X, A = 250, 750
    c.terminal(X, 130, "Inicio")
    c.linea([(X, 152), (X, 190)])
    c.datos(X, 215, "Escribir categoría y\nduda (sin nombre)")
    c.linea([(X, 240), (X, 280)])
    c.decision(X, 320, "¿Duda con\n≥ 10 caracteres?")
    c.linea([(X - 105, 320), (60, 320), (60, 215), (X - 100, 215)], "No", (110, 320))
    c.linea([(X, 360), (X, 400)], "Sí", (X + 18, 382))
    c.proceso(X, 425, "RPC crear_mensaje_anonimo\n→ genera folio VV-XXXXXX", 230)
    c.bd(500, 520, "mensajes_anonimos")
    c.linea([(X + 60, 450), (X + 60, 520), (415, 520)], discontinua=True)
    c.linea([(X, 450), (X, 600)])
    c.datos(X, 625, "Mostrar y guardar folio")
    c.linea([(X, 650), (X, 690)])
    c.proceso(X, 715, "Consultar con folio\n(RPC consultar_folio)", 210)
    c.linea([(X, 740), (X, 770)])
    c.decision(X, 805, "¿Ya tiene\nrespuesta?")
    c.linea([(X - 105, 805), (60, 805), (60, 715), (X - 105, 715)], "No", (110, 805))
    c.linea([(X + 105, 805), (X + 160, 805), (X + 160, 860), (X + 70, 860)], "Sí", (X + 130, 805))
    c.terminal(X, 860, "Leer respuesta", 130, 36)
    # Carril admin
    c.terminal(A, 130, "Inicio (rol admin)", 200)
    c.linea([(A, 152), (A, 190)])
    c.proceso(A, 215, "Abrir pestaña\n“Chat anónimo”")
    c.linea([(A, 240), (A, 280)])
    c.proceso(A, 305, "Listar mensajes pendientes\n(RLS: solo admin)", 220)
    c.linea([(A, 330), (A, 400)])
    c.datos(A, 425, "Escribir respuesta")
    c.linea([(A, 450), (A, 495)])
    c.proceso(A, 520, "Guardar: estado =\n'respondido'")
    c.linea([(A - 100, 520), (585, 520)], discontinua=True)
    c.linea([(A, 545), (A, 600)])
    c.terminal(A, 622, "Fin")
    c.guardar("flujo_chat.svg")


# =====================================================================
# 5. Diagrama entidad-relación (Supabase / PostgreSQL)
# =====================================================================
TABLAS = {
    "auth.users": (40, 90, ["PK id uuid", "email text", "raw_user_meta_data jsonb"], "#eee"),
    "perfiles": (40, 270, ["PK,FK id uuid → auth.users", "nombre text", "correo text", "grupo text", "rol text (admin|usuario)", "creado_en timestamptz"], "#fdecef"),
    "evaluaciones": (420, 270, ["PK id bigint", "FK usuario_id uuid → perfiles", "correctas int", "total int", "porcentaje numeric(5,2)", "creado_en timestamptz"], "#e6f4fa"),
    "respuestas_evaluacion": (800, 270, ["PK id bigint", "FK evaluacion_id → evaluaciones", "FK pregunta_id → preguntas", "opcion_elegida smallint", "es_correcta boolean"], "#e6f4fa"),
    "preguntas": (800, 560, ["PK id bigint", "tema text", "enunciado text", "opciones jsonb [4]", "correcta smallint (0–3)", "explicacion text", "activa boolean"], "#e3f6ec"),
    "mensajes_anonimos": (40, 560, ["PK id bigint", "UQ folio text (VV-XXXXXX)", "categoria text", "mensaje text", "respuesta text", "estado text", "FK respondido_por → perfiles", "creado_en / respondido_en"], "#f3ecfb"),
    "centros_salud": (420, 560, ["PK id bigint", "UQ clave text", "tipo · categoria text", "nombre · institucion text", "clues · localidad text", "latitud · longitud numeric", "servicios · horario · telefono", "activo boolean"], "#e3f6ec"),
    "mitos": (420, 805, ["PK id bigint", "mito text", "realidad text", "fuente_nombre · fuente_url", "activo boolean"], "#e3f6ec"),
    "estadisticas_embarazo": (800, 805, ["PK id bigint", "anio int · ambito text (UQ)", "total · menores_15 · de_15_19", "porcentaje numeric(5,2)", "fuente · url text"], "#fff6dc"),
}
ANCHO_T, FILA = 300, 22


def caja_tabla(c, nombre, x, y, campos, color):
    alto = 30 + FILA * len(campos) + 8
    c.add(f"<rect x='{x}' y='{y}' width='{ANCHO_T}' height='{alto}' rx='6' fill='{color}' stroke='#333' stroke-width='1.5'/>")
    c.add(f"<rect x='{x}' y='{y}' width='{ANCHO_T}' height='30' rx='6' fill='#222'/>")
    c.texto(x + ANCHO_T / 2, y + 15, nombre, 14, 700, "#fff")
    for i, campo in enumerate(campos):
        yy = y + 30 + FILA * i + FILA / 2 + 4
        peso = 700 if campo.startswith(("PK", "FK", "UQ")) else 400
        color_t = GUINDA if campo.startswith("PK") else (AZUL if campo.startswith("FK") else "#111")
        c.texto(x + 12, yy, campo, 12, peso, color_t, "start")
    return alto


def der():
    c = Lienzo(1140, 1060, "Diagrama Entidad-Relación (DER) — Supabase / PostgreSQL", "Coincide con supabase/schema.sql · PK = llave primaria · FK = llave foránea · UQ = única · RLS activado en todas las tablas")
    altos = {n: caja_tabla(c, n, x, y, campos, col) for n, (x, y, campos, col) in TABLAS.items()}

    def rel(p1, p2, card1, card2, etiqueta, pos):
        c.add(f"<polyline points='{' '.join(f'{a},{b}' for a, b in [p1] + ([pos[2]] if len(pos) > 2 else []) + [p2])}' fill='none' stroke='#333' stroke-width='1.6'/>")
        c.texto(p1[0] + card1[1][0], p1[1] + card1[1][1], card1[0], 13, 700, GUINDA)
        c.texto(p2[0] + card2[1][0], p2[1] + card2[1][1], card2[0], 13, 700, GUINDA)
        c.texto(pos[0], pos[1], etiqueta, 11.5, 400, GRIS)

    # auth.users 1 — 1 perfiles
    rel((190, 90 + altos["auth.users"]), (190, 270), ("1", (14, 14)), ("1", (14, -10)), "crea (trigger)", (250, 230))
    # perfiles 1 — N evaluaciones
    rel((340, 330), (420, 330), ("1", (10, -10)), ("N", (-12, -10)), "realiza", (380, 350))
    # evaluaciones 1 — N respuestas
    rel((720, 330), (800, 330), ("1", (10, -10)), ("N", (-12, -10)), "contiene", (760, 350))
    # preguntas 1 — N respuestas
    rel((950, 560), (950, 270 + altos["respuestas_evaluacion"]), ("1", (14, -10)), ("N", (14, 16)), "se responde en", (1030, 520))
    # perfiles 1 — N mensajes (respondido_por, opcional)
    rel((190, 270 + altos["perfiles"]), (190, 560), ("0..1", (24, 14)), ("N", (14, -10)), "responde (admin)", (270, 520))

    c.texto(190, 860, "Tablas de catálogo (sin FK):\ncentros_salud, mitos y\nestadisticas_embarazo se leen\npúblicamente y solo admin\nlas modifica (RLS).", 12, 400, GRIS)
    c.add("<rect x='40' y='1000' width='1060' height='44' rx='6' fill='#f7f7f7' stroke='#ccc'/>")
    c.texto(570, 1022, "Funciones: es_admin() · crear_perfil_nuevo_usuario() [trigger] · proteger_rol() [trigger] · crear_mensaje_anonimo() · consultar_folio() · guardar_evaluacion() · estadisticas_publicas()", 12, 400, "#333")
    c.guardar("der_supabase.svg")


# =====================================================================
# 6. Wireframes (baja fidelidad)
# =====================================================================
def wireframes():
    c = Lienzo(1400, 1530, "Bosquejos (wireframes) de la interfaz — EducSex Villa Victoria", "Baja fidelidad · rejilla Bootstrap de 12 columnas · identidad CECyTO en encabezado y pie · versión de escritorio y móvil")
    L, R = "#888", "#ddd"

    def marco(x, y, w, h, titulo):
        c.add(f"<rect x='{x}' y='{y}' width='{w}' height='{h}' rx='8' fill='#fff' stroke='#333' stroke-width='2'/>")
        c.texto(x + w / 2, y - 14, titulo, 15, 700)
        # Barra de navegación con logo CECyTO
        c.add(f"<rect x='{x}' y='{y}' width='{w}' height='34' rx='8' fill='#222'/>")
        c.add(f"<rect x='{x + 10}' y='{y + 7}' width='58' height='20' fill='#fff'/>")
        c.texto(x + 39, y + 17, "CECyTO", 9, 700, GUINDA)
        c.texto(x + 120, y + 17, "EducSex VV", 11, 700, "#3dff9a")

    def bloque(x, y, w, h, t="", relleno=R):
        c.add(f"<rect x='{x}' y='{y}' width='{w}' height='{h}' fill='{relleno}' stroke='{L}' stroke-width='1'/>")
        if t:
            c.texto(x + w / 2, y + h / 2, t, 11, 400, "#333")

    def cruz(x, y, w, h, t):
        bloque(x, y, w, h)
        c.add(f"<line x1='{x}' y1='{y}' x2='{x + w}' y2='{y + h}' stroke='{L}'/><line x1='{x + w}' y1='{y}' x2='{x}' y2='{y + h}' stroke='{L}'/>")
        c.add(f"<rect x='{x + w / 2 - 70}' y='{y + h / 2 - 11}' width='140' height='22' fill='#fff'/>")
        c.texto(x + w / 2, y + h / 2, t, 11, 700, "#333")

    def boton(x, y, w, t, color="#3dff9a"):
        c.add(f"<rect x='{x}' y='{y}' width='{w}' height='24' rx='12' fill='{color}' stroke='#333'/>")
        c.texto(x + w / 2, y + 12, t, 10.5, 700)

    # 1. Login
    x, y = 40, 100
    marco(x, y, 420, 400, "1. Inicio de sesión (login.html)")
    bloque(x + 90, y + 60, 240, 320, "", "#f6f6f6")
    bloque(x + 130, y + 72, 70, 40, "Logo CECyTO")
    bloque(x + 220, y + 72, 70, 40, "Logo EducSex")
    bloque(x + 110, y + 125, 100, 22, "Iniciar sesión", "#cdeefa")
    bloque(x + 210, y + 125, 100, 22, "Crear cuenta")
    for i, t in enumerate(["Correo electrónico", "Contraseña  👁"]):
        bloque(x + 110, y + 170 + i * 50, 200, 28, t, "#fff")
    boton(x + 110, y + 280, 200, "Entrar")
    bloque(x + 110, y + 318, 200, 44, "Mensajes de error /\ncuentas demo")

    # 2. Inicio + normativa
    x, y = 500, 100
    marco(x, y, 420, 400, "2. Inicio y Normativa (index.html)")
    bloque(x + 20, y + 50, 230, 30, "Sello CECyTO + módulo")
    bloque(x + 20, y + 90, 230, 60, "Título de bienvenida\n+ descripción")
    boton(x + 20, y + 160, 100, "Explorar", "#22d3ff")
    boton(x + 130, y + 160, 120, "Pregunta anónima")
    bloque(x + 270, y + 50, 130, 135, "Información\ndestacada")
    bloque(x + 20, y + 205, 185, 90, "Cifras oficiales\nINEGI / COESPO")
    bloque(x + 215, y + 205, 185, 90, "Marco normativo\nNOM-047 · LGDNNA")
    bloque(x + 20, y + 305, 380, 75, "Tabla: variables socioeconómicas\ny geográficas (variable · situación · fuente)")

    # 3. Mapa
    x, y = 960, 100
    marco(x, y, 400, 400, "3. Mapa de centros de salud")
    bloque(x + 20, y + 50, 250, 26, "Buscar por nombre o localidad", "#fff")
    cruz(x + 20, y + 86, 250, 200, "Mapa Leaflet + marcadores")
    bloque(x + 280, y + 86, 100, 200, "")
    boton(x + 285, y + 94, 90, "Mi ubicación")
    for i in range(4):
        bloque(x + 285, y + 130 + i * 38, 90, 30, f"Centro {i + 1}\nx.x km")
    for i in range(3):
        bloque(x + 20 + i * 125, y + 300, 115, 80, "Tarjeta de\ncentro")

    # 4. Estadística
    x, y = 40, 560
    marco(x, y, 420, 400, "4. Estadística e impacto")
    for i in range(4):
        bloque(x + 20 + i * 97, y + 50, 88, 55, ["KPI\n% adolescente", "KPI\nnacimientos", "KPI\n+pts estado", "KPI\n< 15 años"][i])
    cruz(x + 20, y + 120, 230, 140, "Barras: % VV vs Edomex")
    cruz(x + 260, y + 120, 140, 140, "Dona: edades")
    bloque(x + 20, y + 270, 380, 50, "Tabla de cifras con fuentes")
    cruz(x + 20, y + 330, 380, 55, "Barras: aciertos por tema")

    # 5. Cuestionario
    x, y = 500, 560
    marco(x, y, 420, 400, "5. Cuestionario")
    bloque(x + 20, y + 50, 380, 26, "Aviso: sesión iniciada / inicia sesión para guardar")
    bloque(x + 20, y + 86, 380, 14, "", "#cdeefa")
    c.texto(x + 210, y + 112, "Pregunta 3 de 10 · Contestadas 2 de 10", 10.5, 400, GRIS)
    bloque(x + 20, y + 125, 380, 30, "3. ¿Pregunta…?", "#fff")
    for i, l in enumerate("ABCD"):
        bloque(x + 20, y + 165 + i * 36, 380, 28, f"○  {l}) Opción", "#fff")
    boton(x + 20, y + 320, 100, "Anterior", "#ddd")
    boton(x + 200, y + 320, 90, "Siguiente", "#22d3ff")
    boton(x + 300, y + 320, 100, "Finalizar")
    bloque(x + 20, y + 355, 380, 30, "Resultado: 8/10 · 80 % · explicaciones")

    # 6. Chat anónimo
    x, y = 960, 560
    marco(x, y, 400, 400, "6. Chat de orientación anónimo")
    bloque(x + 20, y + 50, 360, 36, "Aviso: sin nombre · recibirás un folio")
    bloque(x + 20, y + 96, 175, 26, "Categoría ▾", "#fff")
    bloque(x + 20, y + 130, 175, 90, "Tu duda…", "#fff")
    boton(x + 20, y + 230, 175, "Enviar anónimo")
    bloque(x + 20, y + 264, 175, 60, "Folio:\nVV-J4AUPN", "#e3f6ec")
    bloque(x + 205, y + 96, 175, 26, "VV-XXXXXX   [Consultar]", "#fff")
    bloque(x + 230, y + 135, 150, 50, "Tu pregunta", "#eee")
    bloque(x + 205, y + 195, 150, 70, "Respuesta del\nequipo", "#e3f6ec")

    # 7. Panel usuario
    x, y = 40, 1020
    marco(x, y, 420, 400, "7. Panel de Usuario (consulta y evaluaciones)")
    bloque(x + 20, y + 50, 250, 40, "Hola, Nombre · [USUARIO] Grupo")
    boton(x + 280, y + 58, 120, "Cuestionario")
    for i in range(4):
        bloque(x + 20 + i * 97, y + 100, 88, 50, "KPI")
    cruz(x + 20, y + 160, 230, 130, "Línea: mi avance")
    bloque(x + 260, y + 160, 140, 130, "Consulta:\nNormativa\nDerechos\nMitos · Mapa\nEstadística")
    bloque(x + 20, y + 300, 380, 85, "Historial: # · fecha · aciertos · % · nivel")

    # 8. Panel admin
    x, y = 500, 1020
    marco(x, y, 420, 400, "8. Panel de Administrador (gestión)")
    bloque(x + 20, y + 50, 380, 30, "Panel de administración · [ADMIN]")
    tabs = ["Resumen", "Chat", "Centros", "Mitos", "Preguntas", "Estad.", "Evals", "Usuarios"]
    for i, t in enumerate(tabs):
        bloque(x + 20 + i * 47.5, y + 88, 46, 22, t, "#cdeefa" if i == 2 else R)
    bloque(x + 20, y + 120, 260, 26, "Buscar…", "#fff")
    boton(x + 290, y + 121, 110, "+ Agregar")
    bloque(x + 20, y + 156, 380, 24, "Nombre | Categoría | Localidad | Visible | ✎ 🗑", "#eee")
    for i in range(6):
        bloque(x + 20, y + 180 + i * 24, 380, 24, "registro …                                   ✎ 🗑", "#fff")
    bloque(x + 20, y + 330, 380, 55, "Modal de edición (formulario\ngenérico con validación)", "#f3ecfb")

    # 9. Móvil
    x, y = 1000, 1020
    c.add(f"<rect x='{x}' y='{y}' width='210' height='400' rx='22' fill='#fff' stroke='#333' stroke-width='3'/>")
    c.texto(x + 105, y - 14, "9. Vista móvil (responsiva)", 15, 700)
    c.add(f"<rect x='{x + 8}' y='{y + 16}' width='194' height='30' fill='#222'/>")
    c.add(f"<rect x='{x + 14}' y='{y + 21}' width='46' height='20' fill='#fff'/>")
    c.texto(x + 37, y + 31, "CECyTO", 8, 700, GUINDA)
    c.texto(x + 180, y + 31, "☰", 14, 700, "#fff")
    bloque(x + 18, y + 58, 174, 60, "Título")
    boton(x + 18, y + 126, 174, "Explorar temas", "#22d3ff")
    boton(x + 18, y + 156, 174, "Pregunta anónima")
    bloque(x + 18, y + 190, 174, 70, "Información destacada")
    bloque(x + 18, y + 268, 84, 50, "Tema")
    bloque(x + 108, y + 268, 84, 50, "Tema")
    bloque(x + 18, y + 326, 174, 50, "Tarjetas apiladas\n(col-12)")
    c.add(f"<circle cx='{x + 180}' cy='{y + 372}' r='13' fill='#3dff9a' stroke='#333'/>")
    c.texto(1105, 1450, "Las columnas pasan a 1 por fila\n(Bootstrap col-12) y el menú\nse vuelve hamburguesa.", 11, 400, GRIS)

    c.texto(700, 1500, "Paleta: fondo #070B14 · azul neón #22D3FF · verde neón #3DFF9A · guinda institucional CECyTO en logotipo · tipografía Segoe UI / system-ui", 12, 400, GRIS)
    c.guardar("wireframes.svg")


if __name__ == "__main__":
    flujo_login()
    flujo_consulta()
    flujo_cuestionario()
    flujo_chat()
    der()
    wireframes()
