/* ===================================================================
   estado.js — datos, filtros y búsqueda
   Todo ocurre en el navegador sobre los 66 registros ya cargados.
   =================================================================== */

window.LD = window.LD || {};

(function (LD) {
  'use strict';

  var DATOS = window.LUDOTECA || { recursos: [], categorias: [], intenciones: [] };

  LD.recursos = DATOS.recursos;
  LD.categorias = DATOS.categorias;
  LD.intenciones = DATOS.intenciones;

  /* Estado único de la interfaz. Todo lo que se ve se deriva de aquí. */
  LD.estado = {
    texto: '',
    categoria: 'todas',
    acceso: 'todos',
    idioma: 'todos',
    nivel: 'todos',
    intencion: null
  };

  /* --------------------------------------------------------------- texto */

  LD.sinAcentos = function (texto) {
    return String(texto).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  };

  /* ----------------------------------------------- opciones de los filtros
     Se construyen desde los datos: si mañana llega un registro con
     "Avanzado", el filtro aparece solo. */

  function contar(clave) {
    var mapa = {};
    LD.recursos.forEach(function (r) {
      mapa[r[clave]] = (mapa[r[clave]] || 0) + 1;
    });
    return mapa;
  }

  LD.opciones = function () {
    var accesos = {}, idiomas = {}, niveles = {};
    LD.recursos.forEach(function (r) {
      accesos[r.acceso] = r.accesoEtiqueta;
      idiomas[r.idioma] = r.idioma === 'otros' ? 'Otros idiomas' : r.idiomaEtiqueta;
      niveles[r.nivel] = r.nivel;
    });

    var ordenAcceso = ['gratis', 'parcial', 'pago'];
    var ordenIdioma = ['es', 'en', 'otros'];
    var ordenNivel = ['Básico', 'Intermedio', 'Avanzado', 'Todos los niveles', 'No aplica'];

    function lista(mapa, orden) {
      var claves = Object.keys(mapa);
      claves.sort(function (a, b) {
        var ia = orden.indexOf(a), ib = orden.indexOf(b);
        return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
      });
      return claves.map(function (c) { return { valor: c, etiqueta: mapa[c] }; });
    }

    return {
      acceso: lista(accesos, ordenAcceso),
      idioma: lista(idiomas, ordenIdioma),
      nivel: lista(niveles, ordenNivel)
    };
  };

  LD.conteoCategorias = function () { return contar('categoria'); };

  LD.conteoIntenciones = function () {
    var mapa = {};
    LD.recursos.forEach(function (r) {
      r.intenciones.forEach(function (i) { mapa[i] = (mapa[i] || 0) + 1; });
    });
    return mapa;
  };

  /* ------------------------------------------------------------ filtrado */

  LD.filtrar = function () {
    var e = LD.estado;
    var palabras = LD.sinAcentos(e.texto).split(/\s+/).filter(Boolean);

    return LD.recursos.filter(function (r) {
      if (e.categoria !== 'todas' && r.categoria !== e.categoria) return false;
      if (e.acceso !== 'todos' && r.acceso !== e.acceso) return false;
      if (e.idioma !== 'todos' && r.idioma !== e.idioma) return false;
      if (e.nivel !== 'todos' && r.nivel !== e.nivel) return false;
      if (e.intencion && r.intenciones.indexOf(e.intencion) === -1) return false;
      // todas las palabras deben aparecer en algún campo
      for (var i = 0; i < palabras.length; i++) {
        if (r.busqueda.indexOf(palabras[i]) === -1) return false;
      }
      return true;
    });
  };

  LD.filtrosActivos = function () {
    var e = LD.estado, n = 0;
    if (e.acceso !== 'todos') n++;
    if (e.idioma !== 'todos') n++;
    if (e.nivel !== 'todos') n++;
    return n;
  };

  LD.hayAlgoActivo = function () {
    var e = LD.estado;
    return e.texto !== '' || e.categoria !== 'todas' || e.intencion !== null ||
           LD.filtrosActivos() > 0;
  };

  LD.limpiar = function () {
    LD.estado = {
      texto: '', categoria: 'todas', acceso: 'todos',
      idioma: 'todos', nivel: 'todos', intencion: null
    };
  };

  /* ---------------------------------------------------------- sugerencia
     Cuando no hay resultados, se prueba qué filtro sobra: así el mensaje
     de vacío propone una salida concreta en vez de un callejón. */

  LD.sugerencia = function () {
    var original = LD.estado;
    var candidatos = [
      { clave: 'nivel', valor: 'todos', texto: 'el filtro de nivel' },
      { clave: 'idioma', valor: 'todos', texto: 'el filtro de idioma' },
      { clave: 'acceso', valor: 'todos', texto: 'el filtro de acceso' },
      { clave: 'categoria', valor: 'todas', texto: 'la categoría' },
      { clave: 'intencion', valor: null, texto: 'la intención elegida' }
    ];

    for (var i = 0; i < candidatos.length; i++) {
      var c = candidatos[i];
      if (original[c.clave] === c.valor) continue;
      var copia = Object.assign({}, original);
      copia[c.clave] = c.valor;
      LD.estado = copia;
      var n = LD.filtrar().length;
      LD.estado = original;
      if (n > 0) {
        return 'Prueba quitar ' + c.texto + ': hay ' + n +
               (n === 1 ? ' recurso' : ' recursos') + ' esperando.';
      }
    }
    if (original.texto) return 'Prueba con menos palabras en la búsqueda.';
    return 'Quita algún filtro para volver a ver la ludoteca completa.';
  };

  /* ------------------------------------------------------------- al azar */

  LD.alAzar = function (excepto) {
    var lista = LD.recursos.filter(function (r) { return r.id !== excepto; });
    return lista[Math.floor(Math.random() * lista.length)];
  };

})(window.LD);
