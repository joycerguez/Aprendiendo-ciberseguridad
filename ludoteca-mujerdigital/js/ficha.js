/* ===================================================================
   ficha.js — vista detallada del recurso
   Los tres testimonios se muestran completos y sin editar.
   =================================================================== */

window.LD = window.LD || {};

(function (LD) {
  'use strict';

  var fondo, caja, contenido, botonCerrar;
  var ultimoFoco = null;

  var SELECTOR_FOCO = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

  function crear(etiqueta, clase, txt) { return LD.crear(etiqueta, clase, txt); }

  function testimonio(titulo, cuerpo) {
    if (!cuerpo) return null;
    var caja = crear('section', 'testimonio');
    caja.appendChild(crear('h3', null, titulo));
    caja.appendChild(crear('p', null, cuerpo));   // textContent: sin reescribir
    return caja;
  }

  function dato(lista, etiqueta, valor) {
    lista.appendChild(crear('dt', null, etiqueta));
    lista.appendChild(crear('dd', null, valor));
  }

  LD.abrirFicha = function (r, origen) {
    ultimoFoco = origen || document.activeElement;
    contenido.textContent = '';

    var rejilla = crear('div', 'ficha__rejilla');

    /* ---- columna principal: la voz de la participante ---- */
    var principal = document.createElement('div');

    var cat = crear('p', 'ficha__categoria');
    cat.appendChild(LD.icono(r.icono));
    cat.appendChild(crear('span', null, r.categoria));
    principal.appendChild(cat);

    var h2 = crear('h2', null, r.recurso);
    h2.id = 'ficha-titulo';
    principal.appendChild(h2);

    if (r.categoriaOriginal && r.categoriaOriginal !== r.categoria) {
      principal.appendChild(crear('p', 'ficha__original',
        'Clasificado por la participante como: ' + r.categoriaOriginal));
    }

    [['¿Cómo lo descubrió?', r.descubrimiento],
     ['¿Cómo contribuyó a su crecimiento personal o profesional?', r.contribucion],
     ['¿Por qué lo recomendaría?', r.recomendacion]
    ].forEach(function (par) {
      var bloque = testimonio(par[0], par[1]);
      if (bloque) principal.appendChild(bloque);
    });

    rejilla.appendChild(principal);

    /* ---- columna lateral: metadatos y acceso ---- */
    var lateral = crear('aside', 'ficha__lateral');

    var autora = crear('div', 'ficha__autora');
    autora.appendChild(crear('span', 'inicial', r.iniciales));
    var quien = document.createElement('div');
    quien.appendChild(crear('span', null, 'Compartido por'));
    quien.appendChild(crear('strong', null, r.participante));
    autora.appendChild(quien);
    lateral.appendChild(autora);

    var datos = crear('dl', 'datos');
    dato(datos, 'Idioma', r.idiomaOriginal || r.idiomaEtiqueta);
    dato(datos, 'Nivel', r.nivel);
    dato(datos, 'Acceso', r.accesoEtiqueta);
    lateral.appendChild(datos);

    if (r.enlace) {
      var ir = document.createElement('a');
      ir.className = 'boton boton--principal ficha__ir';
      ir.href = r.enlace;
      ir.target = '_blank';
      ir.rel = 'noopener noreferrer';
      ir.appendChild(crear('span', null, 'Ir al recurso'));
      ir.appendChild(LD.icono('externo', 'boton__icono'));
      lateral.appendChild(ir);
      lateral.appendChild(crear('p', 'ficha__dominio', r.dominio));
    }

    if (r.nota) lateral.appendChild(crear('p', 'ficha__nota', r.nota));

    (r.enlacesAlternos || []).forEach(function (url, i) {
      var alt = document.createElement('a');
      alt.className = 'ficha__alterno';
      alt.href = url;
      alt.target = '_blank';
      alt.rel = 'noopener noreferrer';
      alt.textContent = 'Enlace alternativo ' + (i + 1) + ' ↗';
      lateral.appendChild(alt);
    });

    rejilla.appendChild(lateral);
    contenido.appendChild(rejilla);

    fondo.hidden = false;
    document.body.classList.add('sin-scroll');
    caja.scrollTop = 0;
    botonCerrar.focus();
  };

  LD.cerrarFicha = function () {
    if (fondo.hidden) return;
    fondo.hidden = true;
    document.body.classList.remove('sin-scroll');
    if (ultimoFoco && document.contains(ultimoFoco)) ultimoFoco.focus();
  };

  /* El foco no debe escapar del diálogo mientras está abierto. */
  function atraparFoco(ev) {
    if (fondo.hidden || ev.key !== 'Tab') return;
    var focos = Array.prototype.filter.call(
      caja.querySelectorAll(SELECTOR_FOCO),
      function (el) { return el.offsetParent !== null; });
    if (!focos.length) return;
    var primero = focos[0], ultimo = focos[focos.length - 1];
    if (ev.shiftKey && document.activeElement === primero) {
      ev.preventDefault(); ultimo.focus();
    } else if (!ev.shiftKey && document.activeElement === ultimo) {
      ev.preventDefault(); primero.focus();
    }
  }

  LD.iniciarFicha = function () {
    fondo = LD.$('#ficha-fondo');
    caja = LD.$('#ficha');
    contenido = LD.$('#ficha-contenido');
    botonCerrar = LD.$('#ficha-cerrar');

    botonCerrar.addEventListener('click', LD.cerrarFicha);
    fondo.addEventListener('mousedown', function (ev) {
      if (ev.target === fondo) LD.cerrarFicha();
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') LD.cerrarFicha();
      atraparFoco(ev);
    });
  };

})(window.LD);
