# Ludoteca Mujer Digital

Biblioteca digital colectiva del equipo **Tecnocibernéticas**
Programa Mujer Digital · Junior Achievement México · 2026

66 recursos recomendados por 66 participantes, con sus testimonios completos.

---

## Abrir el proyecto

No hace falta instalar nada. **Doble clic en `index.html`** y la página funciona.

Los datos se cargan desde `datos/recursos.js`, que es un archivo JavaScript y no
un JSON precisamente para que la página abra sin servidor local. En VS Code
también puedes usar la extensión *Live Server* si prefieres recarga automática.

---

## Estructura

```
ludoteca/
├── index.html                  la página completa
├── css/
│   └── estilos.css             todos los estilos
├── js/
│   ├── estado.js               datos, buscador y filtros
│   ├── vistas.js               tarjetas, chips, indicadores, equipo
│   ├── ficha.js                vista detallada (modal)
│   └── app.js                  arranque y eventos
├── datos/
│   ├── Ludoteca_Respuestas_actualizado.xlsx    respuestas del formulario
│   └── recursos.js                             generado, no editar a mano
├── herramientas/
│   └── convertir_excel.py      convierte el Excel en recursos.js
└── LEEME.md
```

---

## Actualizar los datos

Cuando lleguen respuestas nuevas o haya que corregir algo:

1. Reemplaza `datos/Ludoteca_Respuestas_actualizado.xlsx` por la versión nueva
   (mismo nombre y mismas columnas).
2. Ejecuta desde la carpeta del proyecto:

   ```bash
   pip install openpyxl        # solo la primera vez
   python herramientas/convertir_excel.py
   ```

3. Recarga la página. Los indicadores, los chips y los filtros se recalculan solos.

El script imprime un resumen con los conteos por categoría, idioma, nivel e
intención, y avisa si alguna fila quedó sin enlace válido. Conviene leerlo.

**Nada de la página está escrito a mano.** Los cuatro indicadores, las
categorías, las opciones de los filtros y la lista de participantes salen
siempre del Excel.

---

## Regla que no se rompe

El script solo arregla problemas técnicos: espacios dobles, espacios sobrantes,
mayúsculas inconsistentes en los campos de opción fija y enlaces sin `https://`.

**Los testimonios se copian literalmente.** No se corrigen, no se resumen y no se
reescriben. Ese es el punto de la ludoteca: son las palabras de cada participante.

---

## Publicar en GitHub Pages

1. Crea un repositorio nuevo en GitHub (público).
2. Sube el contenido de esta carpeta. Desde VS Code:
   - Abre la carpeta `ludoteca`.
   - Panel *Source Control* → *Initialize Repository* → *Commit* → *Publish Branch*.
   - O por terminal:
     ```bash
     git init
     git add .
     git commit -m "Ludoteca Mujer Digital"
     git branch -M main
     git remote add origin https://github.com/USUARIA/REPOSITORIO.git
     git push -u origin main
     ```
3. En GitHub: **Settings → Pages**.
4. En *Source* elige **Deploy from a branch**, rama `main`, carpeta `/ (root)`.
5. Guarda. En un par de minutos la página estará en:
   `https://USUARIA.github.io/REPOSITORIO/`

Importante: `index.html` debe quedar en la raíz del repositorio, no dentro de una
subcarpeta.

---

## Decisiones técnicas que conviene poder explicar

**Categorías.** El formulario permitió texto libre, así que llegaron 17 variantes
para lo mismo ("Videos" y "Video", "Canal de YouTube" y "Canales de YouTube").
Se unifican en 12 dentro de `MAPA_CATEGORIAS`. La respuesta original se conserva
en cada registro y aparece en la ficha cuando no coincide con la unificada.

**Niveles.** Los filtros se construyen desde los datos, así que solo aparecen los
niveles que alguien usó. Hoy no hay ningún recurso marcado como "Avanzado" y por
eso esa opción no se muestra; en cuanto llegue uno, aparecerá sola.

**Idiomas.** Cuatro participantes escribieron algo distinto de Español o Inglés
("Ambos", "Sin idioma", "Diversos idiomas"). El filtro las agrupa en
"Otros idiomas", pero la ficha muestra siempre lo que escribieron.

**Sección "¿No sabes qué elegir?"** Cada recurso recibe etiquetas de intención en
`herramientas/convertir_excel.py`, con reglas de palabras clave que se pueden
leer y modificar. Solo se miran el nombre del recurso y lo que escribió la
participante: si se mirara el campo de idioma, los 22 recursos en inglés caerían
en "Aprender un idioma" sin que nadie lo hubiera dicho. Ninguna recomendación
viene de fuera del Excel.

**Un enlace doble.** Una participante escribió dos enlaces en la misma celda.
El botón principal usa el primero y el segundo aparece como enlace alternativo
en la ficha.

---

## Accesibilidad

- HTML semántico y un solo `<h1>`.
- Navegable por completo con teclado, con foco visible.
- El modal atrapa el foco, cierra con `Esc` y devuelve el foco a la tarjeta.
- El contador de resultados es una región `aria-live`: los lectores de pantalla
  anuncian el cambio al aplicar un filtro.
- Contrastes por encima de AA (texto principal 16.8:1 sobre el fondo).
- `prefers-reduced-motion` desactiva todas las transiciones.
- Enlace "Saltar al catálogo" al inicio.
