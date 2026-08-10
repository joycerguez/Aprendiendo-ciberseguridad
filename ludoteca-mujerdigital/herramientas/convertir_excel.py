#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Ludoteca Mujer Digital - Tecnocibernéticas
Convierte las respuestas del formulario (Excel) en el archivo de datos
que lee la página web.

USO:
    python herramientas/convertir_excel.py

Lee:     datos/Ludoteca_Respuestas_actualizado.xlsx
Escribe: datos/recursos.js

REGLA FUNDAMENTAL DEL PROYECTO
------------------------------
Este script SOLO normaliza problemas técnicos: espacios dobles, espacios
sobrantes, mayúsculas inconsistentes en los campos de opción fija y enlaces
mal formados.

NUNCA reescribe, corrige ni resume lo que escribieron las participantes.
Los tres testimonios se copian literalmente, tal cual fueron enviados.
"""

import json
import re
import sys
import unicodedata
from pathlib import Path

try:
    from openpyxl import load_workbook
except ImportError:
    sys.exit("Falta openpyxl. Instálalo con:  pip install openpyxl")


RAIZ = Path(__file__).resolve().parent.parent
ENTRADA = RAIZ / "datos" / "Ludoteca_Respuestas_actualizado.xlsx"
SALIDA = RAIZ / "datos" / "recursos.js"


# ---------------------------------------------------------------------------
# 1. Utilidades de limpieza técnica
# ---------------------------------------------------------------------------

def limpiar(valor):
    """Quita espacios sobrantes y colapsa espacios dobles. No toca nada más."""
    if valor is None:
        return ""
    texto = str(valor)
    texto = texto.replace("\u00a0", " ")          # espacio duro del portapapeles
    texto = re.sub(r"[ \t]+", " ", texto)          # espacios dobles
    texto = re.sub(r"\n{3,}", "\n\n", texto)       # saltos de línea excesivos
    return texto.strip()


def sin_acentos(texto):
    """Versión sin acentos y en minúsculas, solo para buscar y comparar."""
    texto = unicodedata.normalize("NFD", texto.lower())
    return "".join(c for c in texto if unicodedata.category(c) != "Mn")


def crear_id(texto, usados):
    """Identificador estable para las anclas de URL."""
    base = sin_acentos(texto)
    base = re.sub(r"[^a-z0-9]+", "-", base).strip("-")[:60] or "recurso"
    identificador, n = base, 2
    while identificador in usados:
        identificador = f"{base}-{n}"
        n += 1
    usados.add(identificador)
    return identificador


def iniciales_de(nombre):
    partes = [p for p in nombre.split() if len(p) > 2]
    if not partes:
        return nombre[:2].upper()
    if len(partes) == 1:
        return partes[0][:2].upper()
    return (partes[0][0] + partes[1][0]).upper()


def separar_enlaces(celda):
    """
    Una participante escribió dos enlaces en la misma celda separados por ' o '.
    El primero se usa en el botón; el resto se ofrece como alternativa.
    """
    crudo = limpiar(celda)
    encontrados = re.findall(r"https?://[^\s,]+", crudo)
    if not encontrados:
        # Alguien pudo escribir el dominio sin https://
        if crudo and " " not in crudo and "." in crudo:
            encontrados = ["https://" + crudo]
    limpios = [u.rstrip(".,;)") for u in encontrados]
    return (limpios[0] if limpios else ""), limpios[1:]


def dominio_de(url):
    m = re.match(r"https?://(?:www\.)?([^/]+)", url)
    return m.group(1) if m else ""


# ---------------------------------------------------------------------------
# 2. Normalización de los campos de opción fija
# ---------------------------------------------------------------------------

# El formulario permitió texto libre en la categoría, así que hay variantes
# de lo mismo. Se unifican para que los filtros funcionen. La respuesta
# original se conserva en 'categoriaOriginal' y se muestra en la ficha
# cuando no coincide con la categoría unificada.
MAPA_CATEGORIAS = {
    "cursos gratuitos": "Cursos gratuitos",
    "canales de youtube": "Canales de YouTube",
    "canal de youtube": "Canales de YouTube",
    "apps": "Apps",
    "app": "Apps",
    "videos": "Videos",
    "video": "Videos",
    "libros": "Libros",
    "libro": "Libros",
    "idiomas": "Idiomas",
    "podcasts": "Pódcasts",
    "podcast": "Pódcasts",
    "herramientas digitales": "Herramientas digitales",
    "plantillas": "Plantillas",
    "plantilla": "Plantillas",
    "creatividad": "Creatividad",
    "plataforma ctf": "Tecnología",
    "academia/comunidad": "Tecnología",
    "tecnologia": "Tecnología",
    "cancion": "Otro",
    "pagina web": "Otro",
    "pagina de facebook": "Otro",
}

# Orden de aparición de los chips: primero lo que más hay.
ORDEN_CATEGORIAS = [
    "Cursos gratuitos", "Canales de YouTube", "Apps", "Libros", "Videos",
    "Idiomas", "Pódcasts", "Herramientas digitales", "Plantillas",
    "Tecnología", "Creatividad", "Otro",
]

ICONOS = {
    "Cursos gratuitos": "curso",
    "Canales de YouTube": "video",
    "Apps": "app",
    "Libros": "libro",
    "Videos": "video",
    "Idiomas": "idioma",
    "Pódcasts": "podcast",
    "Herramientas digitales": "herramienta",
    "Plantillas": "plantilla",
    "Tecnología": "tecnologia",
    "Creatividad": "creatividad",
    "Otro": "otro",
}

MAPA_ACCESO = {
    "si": ("gratis", "Gratis"),
    "tiene version gratuita": ("parcial", "Versión gratuita"),
    "no": ("pago", "De pago"),
}


def normalizar_categoria(valor):
    original = limpiar(valor)
    clave = sin_acentos(original)
    return MAPA_CATEGORIAS.get(clave, "Otro"), original


def normalizar_acceso(valor):
    original = limpiar(valor)
    clave = sin_acentos(original)
    for k, (id_acceso, etiqueta) in MAPA_ACCESO.items():
        if clave.startswith(k):
            return id_acceso, etiqueta, original
    return "gratis", "Gratis", original


def normalizar_idioma(valor):
    """Conserva el texto literal y le asigna un grupo para el filtro."""
    original = limpiar(valor)
    clave = sin_acentos(original)
    if clave == "espanol":
        return "es", "Español", original
    if clave == "ingles":
        return "en", "Inglés", original
    if "espanol" in clave and "ingles" in clave:
        return "otros", "Español e inglés", original
    if clave == "ambos":
        return "otros", "Español e inglés", original
    return "otros", original, original


NIVELES_CONOCIDOS = ["Básico", "Intermedio", "Avanzado",
                     "Todos los niveles", "No aplica"]


def normalizar_nivel(valor):
    original = limpiar(valor)
    clave = sin_acentos(original)
    for nivel in NIVELES_CONOCIDOS:
        if sin_acentos(nivel) == clave:
            return nivel
    return original or "No aplica"


# ---------------------------------------------------------------------------
# 3. Etiquetas de intención  ("¿Qué te gustaría fortalecer hoy?")
# ---------------------------------------------------------------------------
# Reglas deterministas y revisables. Un recurso recibe una intención si su
# categoría está en la lista, o si alguna palabra clave aparece en el texto
# que escribió la participante. No se inventa nada ni se trae nada de fuera.

INTENCIONES = {
    "aprender": {
        "etiqueta": "Aprender algo nuevo",
        "categorias": ["Cursos gratuitos", "Libros"],
        "palabras": ["diplomado", "leccion", "certificado", "curso completo",
                     "temario", "autodidacta", "estudiar", "repasar",
                     "aprender temas nuevos"],
    },
    "profesional": {
        "etiqueta": "Mejorar mis habilidades profesionales",
        "categorias": [],
        "palabras": ["empleo", "laboral", "carrera",
                     "curriculum", "entrevista", "marketing", "liderazgo",
                     "negocio", "emprend", "finanzas", "portafolio",
                     "certificacion", "puesto", "reclut",
                     "ambito profesional", "vida profesional", "profesionalmente"],
    },
    "organizarme": {
        "etiqueta": "Organizarme mejor",
        "categorias": ["Plantillas"],
        "palabras": ["organiz", "productiv", "pomodoro", "agenda",
                     "planific", "habito", "rutina", "concentr",
                     "enfoc", "prioridad", "administrar mi tiempo",
                     "gestion del tiempo", "procrastin"],
    },
    "idioma": {
        "etiqueta": "Aprender un idioma",
        "categorias": ["Idiomas"],
        "palabras": ["aprender ingles", "practicar ingles", "hablar ingles",
                     "nivel de ingles", "frances", "aleman", "japones",
                     "coreano", "gramatica", "vocabulario", "pronunciacion",
                     "conversacion", "duolingo", "bilingue"],
    },
    "bienestar": {
        "etiqueta": "Cuidar mi bienestar",
        "categorias": [],
        "palabras": ["bienestar", "salud mental", "ansiedad", "emocion",
                     "medita", "respirac", "autoestima", "calma", "estres",
                     "terapia", "psicolog", "dormir", "mindfulness",
                     "animo", "descans", "autocuidado", "sentimientos"],
    },
    "inspirarme": {
        "etiqueta": "Inspirarme",
        "categorias": ["Pódcasts", "Creatividad"],
        "palabras": ["inspir", "motiv", "reflexion", "arte",
                     "creativ", "musica", "cancion", "perspectiva",
                     "punto de vista", "conciencia"],
    },
    "digitales": {
        "etiqueta": "Mejorar mis habilidades digitales",
        "categorias": ["Herramientas digitales"],
        "palabras": ["excel", "word", "powerpoint", "office", "ofimatica",
                     "canva", "computo", "hoja de calculo", "edicion de video",
                     "diseno grafico", "herramientas digitales", "figma"],
    },
    "tecnologia": {
        "etiqueta": "Explorar tecnología",
        "categorias": ["Tecnología"],
        "palabras": ["ciberseguridad", "hacking", "ctf", "python",
                     "javascript", "programacion", "programar", "codigo",
                     "inteligencia artificial", "desarrollo web",
                     "informatica", "algoritmo", "base de datos",
                     "ciencia de datos", "data science", "redes"],
    },
}


def etiquetar_intenciones(categoria, texto):
    """
    'texto' es solo lo que escribió la participante más el nombre del recurso.
    No incluye idioma ni nivel: si los incluyera, los 22 recursos en inglés
    caerían en "Aprender un idioma" sin que nadie lo haya dicho.
    """
    etiquetas = []
    for clave, regla in INTENCIONES.items():
        if categoria in regla["categorias"]:
            etiquetas.append(clave)
        elif any(p in texto for p in regla["palabras"]):
            etiquetas.append(clave)
    return etiquetas


# ---------------------------------------------------------------------------
# 4. Proceso principal
# ---------------------------------------------------------------------------

def main():
    if not ENTRADA.exists():
        sys.exit(f"No encuentro el archivo:\n  {ENTRADA}\n"
                 "Coloca el Excel en la carpeta datos/ con ese nombre.")

    hoja = load_workbook(ENTRADA, read_only=True, data_only=True).active
    filas = list(hoja.iter_rows(values_only=True))
    encabezados = [limpiar(c) for c in filas[0]]
    col = {nombre: i for i, nombre in enumerate(encabezados)}

    def celda(fila, nombre, defecto=""):
        i = col.get(nombre)
        if i is None or i >= len(fila):
            return defecto
        return fila[i]

    recursos, ids_usados, incidencias = [], set(), []

    for numero, fila in enumerate(filas[1:], start=2):
        nombre_participante = limpiar(celda(fila, "Nombre"))
        nombre_recurso = limpiar(celda(fila, "Nombre del recurso"))
        if not nombre_participante or not nombre_recurso:
            continue  # fila vacía al final de la hoja

        categoria, categoria_original = normalizar_categoria(
            celda(fila, "Categoría del recurso"))
        acceso, acceso_etiqueta, acceso_original = normalizar_acceso(
            celda(fila, "Es gratuito"))
        idioma_grupo, idioma_etiqueta, idioma_original = normalizar_idioma(
            celda(fila, "Idioma del recurso"))
        nivel = normalizar_nivel(celda(fila, "Nivel recomendado (opcional)"))
        enlace, alternos = separar_enlaces(celda(fila, "Enlace"))

        if not enlace:
            incidencias.append(f"fila {numero}: sin enlace válido "
                               f"({nombre_recurso})")

        # Los tres testimonios se copian literalmente.
        descubrimiento = limpiar(celda(fila, "¿Cómo lo descubriste?"))
        contribucion = limpiar(celda(
            fila, "¿Cómo contribuyo a tu crecimiento personal o profesional?"))
        recomendacion = limpiar(celda(
            fila, "¿Por qué lo recomendarías a otra participante?"))

        registro = {
            "id": crear_id(nombre_recurso, ids_usados),
            "participante": nombre_participante,
            "iniciales": iniciales_de(nombre_participante),
            "categoria": categoria,
            "categoriaOriginal": categoria_original,
            "icono": ICONOS.get(categoria, "otro"),
            "recurso": nombre_recurso,
            "enlace": enlace,
            "enlacesAlternos": alternos,
            "dominio": dominio_de(enlace),
            "descubrimiento": descubrimiento,
            "contribucion": contribucion,
            "recomendacion": recomendacion,
            "acceso": acceso,
            "accesoEtiqueta": acceso_etiqueta,
            "accesoOriginal": acceso_original,
            "idioma": idioma_grupo,
            "idiomaEtiqueta": idioma_etiqueta,
            "idiomaOriginal": idioma_original,
            "nivel": nivel,
            "nota": limpiar(celda(fila, "Nota del recurso (opcional)")),
        }

        # El buscador mira todos los campos.
        registro["busqueda"] = sin_acentos(" ".join([
            nombre_recurso, categoria, categoria_original, descubrimiento,
            contribucion, recomendacion, idioma_etiqueta, nivel,
            nombre_participante, registro["dominio"],
        ]))
        # Las intenciones solo miran lo que escribió la participante.
        registro["intenciones"] = etiquetar_intenciones(
            categoria,
            sin_acentos(" ".join([nombre_recurso, categoria_original,
                                  descubrimiento, contribucion, recomendacion])))

        recursos.append(registro)

    if not recursos:
        sys.exit("El Excel no contiene registros legibles.")

    # Orden alfabético por nombre de recurso (estable y neutral).
    recursos.sort(key=lambda r: sin_acentos(r["recurso"]))

    escribir_salida(recursos)
    imprimir_resumen(recursos, incidencias)


def escribir_salida(recursos):
    """
    Se escribe un .js en vez de un .json a propósito: así la página abre
    con doble clic desde el explorador de archivos, sin necesidad de
    levantar un servidor local. En GitHub Pages funciona igual.
    """
    categorias = [c for c in ORDEN_CATEGORIAS
                  if any(r["categoria"] == c for r in recursos)]
    extras = sorted({r["categoria"] for r in recursos} - set(categorias))

    datos = {
        "recursos": recursos,
        "categorias": categorias + extras,
        "intenciones": [{"id": k, "etiqueta": v["etiqueta"]}
                        for k, v in INTENCIONES.items()],
    }

    cuerpo = json.dumps(datos, ensure_ascii=False, indent=2)
    SALIDA.write_text(
        "/* Archivo generado por herramientas/convertir_excel.py\n"
        "   No editar a mano: los cambios se pierden al volver a ejecutarlo.\n"
        "   Para actualizar la ludoteca, reemplaza el Excel en datos/ y\n"
        "   ejecuta:  python herramientas/convertir_excel.py            */\n\n"
        f"window.LUDOTECA = {cuerpo};\n",
        encoding="utf-8")


def imprimir_resumen(recursos, incidencias):
    from collections import Counter

    print(f"\n  {SALIDA.relative_to(RAIZ)} generado\n")
    print(f"  {len(recursos)} recursos")
    print(f"  {len({r['participante'] for r in recursos})} participantes")

    print("\n  Categorías")
    for cat, n in Counter(r["categoria"] for r in recursos).most_common():
        print(f"    {n:>3}  {cat}")

    print("\n  Acceso")
    for et, n in Counter(r["accesoEtiqueta"] for r in recursos).most_common():
        print(f"    {n:>3}  {et}")

    print("\n  Idioma")
    for et, n in Counter(r["idiomaEtiqueta"] for r in recursos).most_common():
        print(f"    {n:>3}  {et}")

    print("\n  Nivel")
    for et, n in Counter(r["nivel"] for r in recursos).most_common():
        print(f"    {n:>3}  {et}")

    print("\n  Intenciones")
    cuenta = Counter(i for r in recursos for i in r["intenciones"])
    for clave, regla in INTENCIONES.items():
        n = cuenta.get(clave, 0)
        aviso = "  <-- revisar: muy pocos resultados" if n < 3 else ""
        print(f"    {n:>3}  {regla['etiqueta']}{aviso}")

    sin_intencion = [r["recurso"] for r in recursos if not r["intenciones"]]
    if sin_intencion:
        print(f"\n  Sin ninguna intención ({len(sin_intencion)}):")
        for nombre in sin_intencion:
            print(f"    - {nombre}")

    if incidencias:
        print("\n  Incidencias")
        for i in incidencias:
            print(f"    - {i}")
    print()


if __name__ == "__main__":
    main()
