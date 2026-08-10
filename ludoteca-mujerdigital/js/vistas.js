/* ===================================================================
   vistas.js — construye lo que se ve en pantalla
   =================================================================== */

window.LD = window.LD || {};

(function (LD) {
  'use strict';

  var $ = function (sel) { return document.querySelector(sel); };

  LD.$ = $;

  /* Inserta texto de forma segura: nunca se interpola HTML con contenido
     escrito por las participantes. */
  function texto(etiqueta, clase, contenido) {
    var el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (contenido != null) el.textContent = contenido;
    return el;
  }
  LD.crear = texto;

  function icono(nombre, clase) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    if (clase) svg.setAttribute('class', clase);
    svg.setAttribute('aria-hidden', 'true');
    var use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', '#ic-' + nombre);
    svg.appendChild(use);
    return svg;
  }
  LD.icono = icono;

  function recortar(cadena, limite) {
    if (cadena.length <= limite) return cadena;
    var corte = cadena.slice(0, limite);
    var espacio = corte.lastIndexOf(' ');
    return corte.slice(0, espacio > 40 ? espacio : limite).trim() + '…';
  }

  /* ----------------------------------------------------------- indicadores */

  LD.pintarIndicadores = function () {
    var recursos = LD.recursos;
    var participantes = {};
    recursos.forEach(function (r) { participantes[r.participante] = 1; });

    var gratis = recursos.filter(function (r) { return r.acceso === 'gratis'; }).length;
    var parcial = recursos.filter(function (r) { return r.acceso === 'parcial'; }).length;
    var categorias = {};
    recursos.forEach(function (r) { categorias[r.categoria] = 1; });

    var datos = [
      [recursos.length, 'recursos', ''],
      [Object.keys(participantes).length, 'participantes', ''],
      [Object.keys(categorias).length, 'categorías', ''],
      [gratis, 'gratuitos', '+' + parcial + ' con versión gratuita']
    ];

    var cont = $('#indicadores');
    cont.textContent = '';
    datos.forEach(function (d) {
      var caja = document.createElement('div');
      caja.appendChild(texto('dt', null, d[0]));
      var dd = texto('dd', null, d[1]);
      if (d[2]) dd.appendChild(texto('small', null, d[2]));
      caja.appendChild(dd);
      cont.appendChild(caja);
    });
  };

  /* ---------------------------------------------------------------- chips */

  LD.pintarChips = function (alElegir) {
    var conteo = LD.conteoCategorias();
    var cont = $('#chips');
    cont.textContent = '';

    var lista = [{ valor: 'todas', etiqueta: 'Todos', icono: 'otro', n: LD.recursos.length }];
    LD.categorias.forEach(function (c) {
      var ejemplo = LD.recursos.find(function (r) { return r.categoria === c; });
      lista.push({ valor: c, etiqueta: c, icono: ejemplo ? ejemplo.icono : 'otro', n: conteo[c] || 0 });
    });

    lista.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.dataset.categoria = c.valor;
      b.setAttribute('aria-pressed', String(LD.estado.categoria === c.valor));
      if (c.valor !== 'todas') b.appendChild(icono(c.icono));
      b.appendChild(texto('span', null, c.etiqueta));
      b.appendChild(texto('span', 'chip__n', c.n));
      b.addEventListener('click', function () { alElegir(c.valor); });
      cont.appendChild(b);
    });
  };

  LD.marcarChip = function () {
    document.querySelectorAll('.chip').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.categoria === LD.estado.categoria));
    });
  };

  /* -------------------------------------------------------------- filtros */

  LD.pintarFiltros = function () {
    var ops = LD.opciones();
    [['#f-acceso', 'acceso', 'Todos'],
     ['#f-idioma', 'idioma', 'Todos'],
     ['#f-nivel', 'nivel', 'Todos']].forEach(function (par) {
      var sel = $(par[0]);
      sel.textContent = '';
      var todos = document.createElement('option');
      todos.value = 'todos';
      todos.textContent = par[2];
      sel.appendChild(todos);
      ops[par[1]].forEach(function (o) {
        var op = document.createElement('option');
        op.value = o.valor;
        op.textContent = o.etiqueta;
        sel.appendChild(op);
      });
    });
  };

  /* ---------------------------------------------------------- intenciones */

  LD.pintarIntenciones = function (alElegir) {
    var conteo = LD.conteoIntenciones();
    var cont = $('#intenciones');
    cont.textContent = '';
    LD.intenciones.forEach(function (i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'intencion';
      b.dataset.intencion = i.id;
      b.setAttribute('aria-pressed', 'false');
      b.appendChild(texto('span', null, i.etiqueta));
      b.appendChild(texto('span', 'intencion__n', conteo[i.id] || 0));
      b.addEventListener('click', function () { alElegir(i.id); });
      cont.appendChild(b);
    });
  };

  LD.marcarIntencion = function () {
    document.querySelectorAll('.intencion').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.intencion === LD.estado.intencion));
    });
  };

  /* ------------------------------------------------------------- tarjetas */

  function bloqueAutora(r) {
    // <span> y no <div>: dentro de un <button> solo cabe contenido en línea
    var caja = texto('span', 'tarjeta__autora');
    caja.appendChild(texto('span', 'inicial', r.iniciales));
    caja.appendChild(texto('span', null, r.participante));
    return caja;
  }

  function marcaAcceso(r) {
    return texto('span', 'marca-acceso marca-acceso--' + r.acceso, r.accesoEtiqueta);
  }

  LD.tarjeta = function (r, indice, alAbrir) {
    var li = document.createElement('li');
    li.className = 'tarjeta-envoltorio';
    li.style.setProperty('--i', indice);

    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'tarjeta';
    b.setAttribute('aria-label', 'Ver la ficha de ' + r.recurso +
                   ', compartido por ' + r.participante);

    b.appendChild(texto('span', 'tarjeta__nodo'));

    var cat = texto('span', 'tarjeta__categoria');
    cat.appendChild(icono(r.icono));
    cat.appendChild(texto('span', null, r.categoria));
    b.appendChild(cat);

    b.appendChild(texto('span', 'tarjeta__nombre', r.recurso));
    b.appendChild(texto('span', 'tarjeta__cita', recortar(r.recomendacion, 118)));

    var pie = texto('span', 'tarjeta__pie');
    pie.appendChild(bloqueAutora(r));

    var meta = texto('span', 'tarjeta__meta');
    meta.appendChild(texto('span', null, r.idiomaEtiqueta));
    meta.appendChild(texto('span', 'punto', '·'));
    meta.appendChild(texto('span', null, r.nivel));
    meta.appendChild(marcaAcceso(r));
    pie.appendChild(meta);

    b.appendChild(pie);
    b.addEventListener('click', function () { alAbrir(r, b); });

    li.appendChild(b);
    return li;
  };

  /* ----------------------------------------------------------- destacado */

  LD.pintarDestacado = function (r, alAbrir, alCambiar) {
    var cont = $('#destacado');
    cont.textContent = '';

    var caja = texto('article', 'destacado');
    var izq = document.createElement('div');

    var cat = texto('p', 'destacado__categoria');
    cat.appendChild(icono(r.icono));
    cat.appendChild(texto('span', null, r.categoria));
    izq.appendChild(cat);

    izq.appendChild(texto('h3', 'destacado__nombre', r.recurso));
    izq.appendChild(texto('p', 'destacado__cita', recortar(r.recomendacion, 240)));

    var autora = texto('p', 'destacado__autora');
    autora.appendChild(texto('span', 'inicial', r.iniciales));
    autora.appendChild(texto('span', null, 'Compartido por ' + r.participante));
    izq.appendChild(autora);
    caja.appendChild(izq);

    var acciones = texto('div', 'destacado__acciones');

    var ver = document.createElement('button');
    ver.type = 'button';
    ver.className = 'boton boton--principal';
    ver.textContent = 'Ver la ficha';
    ver.addEventListener('click', function () { alAbrir(r, ver); });
    acciones.appendChild(ver);

    var otro = document.createElement('button');
    otro.type = 'button';
    otro.className = 'boton boton--fantasma';
    otro.appendChild(icono('dado', 'boton__icono'));
    otro.appendChild(texto('span', null, 'Mostrar otro'));
    otro.addEventListener('click', alCambiar);
    acciones.appendChild(otro);

    caja.appendChild(acciones);
    cont.appendChild(caja);
  };

  /* -------------------------------------------------------------- equipo */

  LD.pintarEquipo = function () {
    var vistas = {}, nombres = [];
    LD.recursos.forEach(function (r) {
      if (!vistas[r.participante]) { vistas[r.participante] = 1; nombres.push(r); }
    });
    nombres.sort(function (a, b) {
      return a.participante.localeCompare(b.participante, 'es');
    });

    $('#equipo-texto').textContent =
      nombres.length + ' participantes construyeron esta ludoteca. ' +
      'Cada nombre corresponde a un recurso que alguien decidió compartir.';

    var cont = $('#equipo');
    cont.textContent = '';
    nombres.forEach(function (r) {
      var li = document.createElement('li');
      li.appendChild(texto('span', 'inicial', r.iniciales));
      li.appendChild(texto('span', null, r.participante));
      cont.appendChild(li);
    });
  };

})(window.LD);
