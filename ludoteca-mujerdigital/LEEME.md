# Ludoteca Mujer Digital

Este proyecto fue realizado por el equipo **Tecnocibernéticas** como parte de **Mujer Digital · Junior Achievement México · 2026**.

La idea de la ludoteca es reunir en un mismo lugar los recursos que compartimos entre las participantes. Son libros, cursos, aplicaciones, videos, páginas y herramientas que alguna de nosotras ha utilizado y quiso recomendar a las demás.

Actualmente reúne **68 recursos de 68 participantes**.

## Ver la página

Puedes visitar la ludoteca aquí:

https://splendorous-cuchufli-2522d3.netlify.app/

También se puede abrir directamente desde los archivos del proyecto haciendo doble clic en `index.html`.

Si estás trabajando en Visual Studio Code, abre la carpeta completa del proyecto para que se carguen correctamente los estilos, scripts y datos.

## ¿Qué puedes hacer en la ludoteca?

Puedes buscar recursos por nombre, explorar las diferentes categorías y utilizar los filtros de acceso, idioma y nivel.

Cada recurso tiene su propia ficha con la información y el comentario de la participante que lo recomendó.

También hay opciones para descubrir recursos según lo que quieras aprender o simplemente elegir uno al azar.

## Archivos

```text
ludoteca-mujerdigital/
├── index.html
├── css/
│   └── estilos.css
├── js/
│   ├── estado.js
│   ├── vistas.js
│   ├── ficha.js
│   └── app.js
├── datos/
│   ├── recursos.js
│   └── archivo.xlsx
└── herramientas/
    └── convertir_excel.py
```

* `index.html` contiene la estructura de la página.
* `css/` contiene los estilos.
* `js/` contiene las funciones de la ludoteca.
* `datos/` contiene la información de los recursos.
* `convertir_excel.py` sirve para actualizar `recursos.js` cuando cambia el Excel.

## Actualizar los recursos

Esta parte solo es necesaria si se agregan respuestas nuevas o se hace algún cambio en el Excel.

La primera vez hay que instalar `openpyxl`:

```bash
python -m pip install openpyxl
```

Después coloca el Excel actualizado dentro de la carpeta `datos/` y ejecuta:

```bash
python herramientas/convertir_excel.py
```

Esto actualiza `recursos.js` con la información del Excel.

Después recarga la página. Si los cambios no aparecen, prueba con **Ctrl + F5**.

### Importante

La información se modifica desde el Excel.

No conviene editar `recursos.js` directamente porque se vuelve a generar cada vez que se ejecuta el convertidor.

Los comentarios de las participantes se mantienen tal como fueron escritos.

## Subir la página a GitHub Pages

1. Sube el proyecto a un repositorio de GitHub.
2. Revisa que `index.html` esté directamente en la raíz del repositorio.
3. En GitHub entra a **Settings → Pages**.
4. En **Source** selecciona **Deploy from a branch**.
5. Selecciona `main` y `/ (root)`.
6. Guarda.

Después GitHub mostrará la dirección de la página publicada.

## Si algo no funciona

Si hiciste cambios y no aparecen, recarga con **Ctrl + F5**.

Si la página abre pero no aparecen los estilos o los recursos, revisa que las carpetas `css`, `js` y `datos` estén completas.

Python solo se utiliza para actualizar la información del Excel. **No es necesario para abrir la página.**

---

**Tecnocibernéticas**
Mujer Digital · Junior Achievement México · 2026
