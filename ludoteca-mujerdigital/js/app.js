/* ===================================================================
   app.js — arranque, eventos y sincronización con la URL
   =================================================================== */

(function (LD) {
  'use strict';

  var $ = LD.$;
  var grid, vacio, vacioPista, conteo, filtroActivo, limpiar, panel, abrirFiltros;
  var destacadoActual = null;
  var primeraCarga = true;
  var observador = null;

  /* ------------------------------------------------------------- pintado */

  function pintarGrid() {
    var lista = LD.filtrar();

    grid.textContent = '';
    var fragmento = document.createDocumentFragment();
    lista.forEach(function (r, i) {
      fragmento.appendChild(LD.tarjeta(r, Math.min(i, 12), LD.abrirFicha));
    });
    grid.appendChild(fragmento);

    // Aparición progresiva solo en la primera carga; después, inmediata.
    var envoltorios = grid.querySelectorAll('.tarjeta-envoltorio');
    if (primeraCarga && observador) {
      envoltorios.forEach(function (el) { observador.observe(el); });
    } else {
      envoltorios.forEach(function (el) { el.classList.add('visible'); });
    }

    conteo.textContent = '';
    var n = document.createElement('b');
    n.textContent = lista.length;
    conteo.appendChild(n);
    conteo.appendChild(document.createTextNode(
      lista.length === 1 ? ' recurso' : ' recursos'));

    filtroActivo.textContent = descripcionFiltros();

    vacio.hidden = lista.length > 0;
    grid.hidden = lista.length === 0;
    if (!lista.length) vacioPista.textContent = LD.sugerencia();

    limpiar.hidden = !LD.hayAlgoActivo();

    var activos = LD.filtrosActivos();
    var marca = $('#contador-filtros');
    marca.hidden = activos === 0;
    marca.textContent = activos;

    LD.marcarChip();
    LD.marcarIntencion();
  }

  function descripcionFiltros() {
    var e = LD.estado, partes = [];
    if (e.intencion) {
      var i = LD.intenciones.find(function (x) { return x.id === e.intencion; });
      if (i) partes.push('para ' + i.etiqueta.toLowerCase());
    }
    if (e.categoria !== 'todas') partes.push('en ' + e.categoria.toLowerCase());
    if (e.texto) partes.push('que mencionan «' + e.texto + '»');
    return partes.join(' · ');
  }

  /* ----------------------------------------------------------- URL (hash) */

  function guardarEnURL() {
    var e = LD.estado, p = [];
    if (e.categoria !== 'todas') p.push('cat=' + encodeURIComponent(e.categoria));
    if (e.acceso !== 'todos') p.push('acceso=' + e.acceso);
    if (e.idioma !== 'todos') p.push('idioma=' + e.idioma);
    if (e.nivel !== 'todos') p.push('nivel=' + encodeURIComponent(e.nivel));
    if (e.intencion) p.push('para=' + e.intencion);
    if (e.texto) p.push('q=' + encodeURIComponent(e.texto));
    var nuevo = p.length ? '#explorar?' + p.join('&') : '';
    if (nuevo !== location.hash) {
      history.replaceState(null, '', nuevo || location.pathname);
    }
  }

  function leerDeURL() {
    var h = location.hash;
    var corte = h.indexOf('?');
    if (corte === -1) return;
    h.slice(corte + 1).split('&').forEach(function (par) {
      var kv = par.split('=');
      var v = decodeURIComponent(kv[1] || '');
      switch (kv[0]) {
        case 'cat': LD.estado.categoria = v; break;
        case 'acceso': LD.estado.acceso = v; break;
        case 'idioma': LD.estado.idioma = v; break;
        case 'nivel': LD.estado.nivel = v; break;
        case 'para': LD.estado.intencion = v; break;
        case 'q': LD.estado.texto = v; break;
      }
    });
    $('#busqueda').value = LD.estado.texto;
    $('#f-acceso').value = LD.estado.acceso;
    $('#f-idioma').value = LD.estado.idioma;
    $('#f-nivel').value = LD.estado.nivel;
  }

  function actualizar() { pintarGrid(); guardarEnURL(); }

  /* -------------------------------------------------------------- eventos */

  function irAlCatalogo() {
    var destino = document.getElementById('explorar');
    if (destino && destino.scrollIntoView) {
      destino.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function conectarEventos() {
    // buscador con pequeño retraso para no repintar en cada tecla
    var temporizador;
    $('#busqueda').addEventListener('input', function (ev) {
      clearTimeout(temporizador);
      var valor = ev.target.value;
      temporizador = setTimeout(function () {
        LD.estado.texto = valor.trim();
        actualizar();
      }, 150);
    });

    document.querySelectorAll('[data-filtro]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        LD.estado[sel.dataset.filtro] = sel.value;
        actualizar();
      });
    });

    limpiar.addEventListener('click', reiniciar);
    document.querySelectorAll('[data-limpiar]').forEach(function (b) {
      b.addEventListener('click', reiniciar);
    });

    // panel de filtros en móvil
    abrirFiltros.addEventListener('click', function () {
      var abierto = panel.classList.toggle('abierto');
      abrirFiltros.setAttribute('aria-expanded', String(abierto));
      if (abierto) panel.querySelector('select').focus();
    });
    $('#cerrar-filtros').addEventListener('click', cerrarPanel);
    $('#ver-resultados').addEventListener('click', cerrarPanel);
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && panel.classList.contains('abierto')) cerrarPanel();
    });

    // recurso al azar desde el hero
    document.querySelectorAll('[data-azar]').forEach(function (b) {
      b.addEventListener('click', function () {
        LD.abrirFicha(LD.alAzar(), b);
      });
    });
  }

  function cerrarPanel() {
    panel.classList.remove('abierto');
    abrirFiltros.setAttribute('aria-expanded', 'false');
    abrirFiltros.focus();
  }

  function reiniciar() {
    LD.limpiar();
    $('#busqueda').value = '';
    $('#f-acceso').value = 'todos';
    $('#f-idioma').value = 'todos';
    $('#f-nivel').value = 'todos';
    actualizar();
  }

  /* ---------------------------------------------------- recurso del día
     Cambia al recargar la página y con el botón "Mostrar otro".
     Nunca repite el que ya está en pantalla. */

  function nuevoDestacado() {
    destacadoActual = LD.alAzar(destacadoActual ? destacadoActual.id : null);
    LD.pintarDestacado(destacadoActual, LD.abrirFicha, nuevoDestacado);
  }

  /* --------------------------------------------------------------- inicio */

  function iniciar() {
    grid = $('#grid');
    vacio = $('#vacio');
    vacioPista = $('#vacio-pista');
    conteo = $('#conteo');
    filtroActivo = $('#filtro-activo');
    limpiar = $('#limpiar');
    panel = $('#panel-filtros');
    abrirFiltros = $('#abrir-filtros');

    if (!LD.recursos.length) {
      conteo.textContent = 'No se pudo cargar datos/recursos.js. ' +
        'Ejecuta: python herramientas/convertir_excel.py';
      return;
    }

    var sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if ('IntersectionObserver' in window && !sinMovimiento) {
      observador = new IntersectionObserver(function (entradas) {
        entradas.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add('visible');
            observador.unobserve(e.target);
          }
        });
      }, { rootMargin: '0px 0px -40px 0px' });
    }

    LD.pintarIndicadores();
    LD.pintarFiltros();
    LD.pintarChips(function (valor) {
      LD.estado.categoria = valor;
      actualizar();
      irAlCatalogo();
    });
    LD.pintarIntenciones(function (id) {
      LD.estado.intencion = LD.estado.intencion === id ? null : id;
      actualizar();
      irAlCatalogo();
    });
    LD.pintarEquipo();
    LD.iniciarFicha();

    nuevoDestacado();

    leerDeURL();
    conectarEventos();
    pintarGrid();
    setTimeout(function () { primeraCarga = false; }, 1200);

    var cabecera = document.querySelector('.cabecera');
    window.addEventListener('scroll', function () {
      cabecera.classList.toggle('cabecera--desplazada', window.scrollY > 12);
    }, { passive: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }

})(window.LD);
