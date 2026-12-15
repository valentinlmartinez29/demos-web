// La página funciona sin este archivo. Acá solo van mejoras.
(function () {
  var d = document, raiz = d.documentElement;
  raiz.classList.add('js');

  // Animación de entrada: se puede saltear con un clic o una tecla, y se quita al terminar
  var intro = d.querySelector('.intro');
  if (intro) {
    if (!raiz.classList.contains('con-intro')) {
      intro.remove();
    } else {
      var quitar = function () { if (intro.parentNode) intro.remove(); };
      var saltar = function () {
        if (raiz.classList.contains('intro-salto')) return;
        raiz.classList.add('intro-salto');
        setTimeout(quitar, 650);
      };
      intro.addEventListener('click', saltar);
      d.addEventListener('keydown', saltar, { once: true });
      intro.addEventListener('animationend', function (e) {
        if (e.target === intro) quitar();
      });
      setTimeout(quitar, 4200);
    }
  }

  // Horario: marca el día de hoy y dice si está abierto, según la hora de Santa Fe
  try {
    var partes = new Intl.DateTimeFormat('en-US', {
      weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
      timeZone: 'America/Argentina/Cordoba'
    }).formatToParts(new Date());
    var v = {};
    partes.forEach(function (p) { v[p.type] = p.value; });
    var dia = v.weekday, min = (+v.hour) * 60 + (+v.minute);
    var fila = d.querySelector('.horas [data-dias~="' + dia + '"]');
    if (fila) fila.classList.add('hoy');

    var dias = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    var cierre = { Mon: 1200, Tue: 1200, Wed: 1200, Thu: 1200, Fri: 1140 };
    var abre = 450; // 7:30
    var hhmm = function (m) { return Math.floor(m / 60) + ':' + ('0' + m % 60).slice(-2); };
    var abierto = cierre[dia] && min >= abre && min < cierre[dia];
    var titulo, detalle, corto;
    if (abierto) {
      titulo = 'Abierto ahora';
      detalle = 'Hoy atendemos hasta las ' + hhmm(cierre[dia]);
      corto = 'Abierto hasta las ' + hhmm(cierre[dia]);
    } else {
      var i = dias.indexOf(dia), cuando;
      if (cierre[dia] && min < abre) cuando = 'hoy';
      else {
        var k = 1;
        while (!cierre[dias[(i + k) % 7]]) k++;
        cuando = k === 1 ? 'mañana' : 'el lunes';
      }
      titulo = 'Cerrado ahora';
      detalle = 'Abrimos ' + cuando + ' a las 7:30';
      corto = 'Cerrado · abre ' + cuando + ' 7:30';
    }
    d.querySelectorAll('[data-estado-titulo]').forEach(function (el) { el.textContent = titulo; });
    d.querySelectorAll('[data-estado-detalle]').forEach(function (el) { el.textContent = detalle; });
    d.querySelectorAll('[data-estado-corto]').forEach(function (el) {
      el.textContent = corto;
      el.classList.add(abierto ? 'abierto' : 'cerrado');
    });
    if (!abierto) d.querySelectorAll('.flot-estado').forEach(function (el) { el.classList.add('cerrado'); });
  } catch (e) {}

  // Cabecera: sombra al bajar y menú en celulares
  var cab = d.querySelector('.cab');
  var boton = d.querySelector('.menu-btn');
  var alBajar = function () { cab.classList.toggle('bajo', window.scrollY > 8); };
  window.addEventListener('scroll', alBajar, { passive: true });
  alBajar();
  var cerrarMenu = function () {
    cab.classList.remove('abierta');
    boton.setAttribute('aria-expanded', 'false');
    boton.setAttribute('aria-label', 'Abrir menú');
  };
  boton.addEventListener('click', function () {
    var abrir = !cab.classList.contains('abierta');
    cab.classList.toggle('abierta', abrir);
    boton.setAttribute('aria-expanded', String(abrir));
    boton.setAttribute('aria-label', abrir ? 'Cerrar menú' : 'Abrir menú');
  });
  d.querySelectorAll('#menu a').forEach(function (a) { a.addEventListener('click', cerrarMenu); });

  // Aparición suave de las secciones y enlace activo en el menú
  var revelar = d.querySelectorAll('[data-rev]');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('visto'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .12 });
    revelar.forEach(function (el) { io.observe(el); });

    var enlaces = d.querySelectorAll('#menu a');
    var vigia = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (!en.isIntersecting) return;
        enlaces.forEach(function (a) { a.classList.toggle('activo', a.getAttribute('href') === '#' + en.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    d.querySelectorAll('main > section').forEach(function (s) { vigia.observe(s); });
  } else {
    revelar.forEach(function (el) { el.classList.add('visto'); });
  }

  // Arma el mensaje de WhatsApp con los datos del formulario
  var form = d.getElementById('form-turno');
  if (form) {
    form.addEventListener('submit', function (ev) {
      var prof = form.querySelector('input[name=phone]:checked');
      var nombre = d.getElementById('nombre').value.trim();
      var momento = d.getElementById('momento').value;
      ev.preventDefault();
      var msj = 'Hola, ' + (nombre ? 'soy ' + nombre + '. Quisiera' : 'quisiera') + ' pedir un turno ' +
        prof.dataset.para + '.' + (momento ? ' Me queda mejor ' + momento + '.' : '');
      window.open('https://wa.me/' + prof.value + '?text=' + encodeURIComponent(msj), '_blank', 'noopener');
    });
  }

  // Cierra la lista flotante y el menú al tocar afuera o con Escape
  var flota = d.querySelector('.flota');
  d.addEventListener('click', function (e) {
    if (flota.open && !flota.contains(e.target)) flota.open = false;
    if (cab.classList.contains('abierta') && !cab.contains(e.target)) cerrarMenu();
  });
  d.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { flota.open = false; cerrarMenu(); }
  });
})();
