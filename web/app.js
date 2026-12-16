/* Infinite Gimnasio. La página funciona sin este archivo: acá solo están
   los filtros de la grilla, el cartel de abierto y el armado del mensaje. */
(function () {
  "use strict";

  var WHATSAPP = "5493425215873";
  var DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes"];

  // Horarios en minutos desde las 0 h. Índice: 0 domingo a 6 sábado.
  var SEDES = {
    musculacion: [null, [390, 1290], [390, 1290], [390, 1290], [390, 1290], [390, 1290], [660, 900]],
    training: [null, [420, 1320], [420, 1320], [420, 1320], [420, 1320], [420, 1320], null]
  };
  var NOMBRES = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

  document.documentElement.classList.add("js");

  /* ---------- Fecha y hora de Santa Fe ---------- */
  function ahoraEnSantaFe() {
    var p = {};
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "numeric", day: "numeric",
      hour: "numeric", minute: "numeric", hourCycle: "h23"
    }).formatToParts(new Date()).forEach(function (x) { p[x.type] = +x.value; });
    var f = new Date(Date.UTC(p.year, p.month - 1, p.day));
    return { fecha: f, dia: f.getUTCDay(), minutos: p.hour * 60 + p.minute };
  }

  /* ---------- Feriados nacionales (sin los puentes, que se decretan cada año) ---------- */
  function esFeriado(f) {
    var a = f.getUTCFullYear(), clave = function (d) { return (d.getUTCMonth() + 1) + "-" + d.getUTCDate(); };
    var fijos = ["1-1", "3-24", "4-2", "5-1", "5-25", "6-20", "7-9", "12-8", "12-25"];
    // Pascua (algoritmo gregoriano)
    var c = a % 19, b = Math.floor(a / 100), d = a % 100, h = (19 * c + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
    var l = (32 + 2 * (b % 4) + 2 * Math.floor(d / 4) - h - d % 4) % 7, m = Math.floor((c + 11 * h + 22 * l) / 451);
    var pascua = Date.UTC(a, Math.floor((h + l - 7 * m + 114) / 31) - 1, (h + l - 7 * m + 114) % 31 + 1);
    [-48, -47, -2].forEach(function (n) { fijos.push(clave(new Date(pascua + n * 864e5))); });
    // Trasladables: martes y miércoles pasan al lunes anterior; jueves y viernes, al siguiente
    [[6, 17], [8, 17], [10, 12], [11, 20]].forEach(function (x) {
      var t = new Date(Date.UTC(a, x[0] - 1, x[1])), s = t.getUTCDay();
      t.setUTCDate(t.getUTCDate() + ({ 2: -1, 3: -2, 4: 4, 5: 3 }[s] || 0));
      fijos.push(clave(t));
    });
    return fijos.indexOf(clave(f)) > -1;
  }

  function hora(m) { return Math.floor(m / 60) + (m % 60 ? ":" + (m % 60 < 10 ? "0" : "") + m % 60 : ""); }

  function mostrarEstado() {
    var t = ahoraEnSantaFe(), feriado = esFeriado(t.fecha);
    document.querySelectorAll("[data-estado]").forEach(function (el) {
      var h = SEDES[el.dataset.estado], hoy = h[t.dia], texto, abierto = false;
      if (feriado) {
        texto = "Hoy es feriado, consultá el horario";
      } else if (hoy && t.minutos >= hoy[0] && t.minutos < hoy[1]) {
        abierto = true;
        texto = "Abierto ahora, hasta las " + hora(hoy[1]);
      } else if (hoy && t.minutos < hoy[0]) {
        texto = "Abre hoy a las " + hora(hoy[0]);
      } else {
        for (var i = 1; i < 8; i++) {
          var d = (t.dia + i) % 7;
          if (h[d]) { texto = "Cerrado, abre " + (i === 1 ? "mañana" : "el " + NOMBRES[d]) + " a las " + hora(h[d][0]); break; }
        }
      }
      el.textContent = texto;
      el.classList.toggle("abierto", abierto);
      el.hidden = false;
    });
    return t;
  }

  /* ---------- Grilla ---------- */
  var tabla = document.querySelector(".grilla");
  var celdas = [].slice.call(tabla.querySelectorAll("td"));
  var resumen = document.querySelector(".resumen");
  var celular = window.matchMedia("(max-width: 47.99rem)");
  var clase = "";

  function marcar(grupo, valor) {
    document.querySelectorAll('[data-filtro="' + grupo + '"]').forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.value === valor));
    });
  }

  // Deja al día el texto de arriba de la grilla y, en el celular, las filas visibles
  function refrescar() {
    var dia = tabla.dataset.dia, hay = false;
    tabla.querySelectorAll("tbody tr").forEach(function (fila) {
      var si = !clase || dia === "todos" || fila.querySelector('td[data-d="' + dia + '"]').dataset.clase === clase;
      fila.classList.toggle("fuera", !si);
      if (si) hay = true;
    });
    if (!clase) { resumen.textContent = "Tocá una clase para reservarla por WhatsApp."; return; }
    var boton = document.querySelector('[data-filtro="clase"][value="' + clase + '"]');
    resumen.textContent = (hay ? "" : "El " + DIAS[+dia] + " no hay. ") + clase + ": " + boton.dataset.cuando;
  }

  // En el celular las opciones se deslizan: trae a la vista la elegida
  function centrar(grupo) {
    var b = document.querySelector('[data-filtro="' + grupo + '"][aria-pressed="true"]');
    if (b) b.parentNode.scrollLeft = b.offsetLeft - b.parentNode.offsetLeft - (b.parentNode.clientWidth - b.offsetWidth) / 2;
  }

  function elegirDia(valor) {
    tabla.dataset.dia = valor;
    marcar("dia", valor);
    centrar("dia");
    refrescar();
  }

  function elegirClase(valor) {
    clase = valor;
    marcar("clase", valor);
    var primera = null, enElDia = false;
    celdas.forEach(function (td) {
      var si = valor && td.dataset.clase === valor;
      td.classList.toggle("si", !!si);
      td.classList.toggle("no", !!valor && !si);
      if (si) {
        if (primera === null || +td.dataset.d < +primera) primera = td.dataset.d;
        if (td.dataset.d === tabla.dataset.dia) enElDia = true;
      }
    });
    centrar("clase");
    // Si ese día no se da la clase, pasamos al primero en que sí
    if (valor && tabla.dataset.dia !== "todos" && !enElDia) elegirDia(primera);
    else refrescar();
  }

  document.querySelectorAll("[data-filtro]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (b.dataset.filtro === "dia") elegirDia(b.value);
      else elegirClase(b.value === clase ? "" : b.value);
    });
  });

  document.querySelectorAll("[data-ver]").forEach(function (a) {
    a.addEventListener("click", function () { elegirClase(a.dataset.ver); });
  });

  var t = mostrarEstado();
  setInterval(mostrarEstado, 60000);
  var hoy = t.dia >= 1 && t.dia <= 5 ? String(t.dia - 1) : "0";
  function ajustarDia() { elegirDia(celular.matches ? hoy : "todos"); }
  ajustarDia();
  if (celular.addEventListener) celular.addEventListener("change", ajustarDia);

  if (t.dia >= 1 && t.dia <= 5 && !esFeriado(t.fecha)) {
    celdas.forEach(function (td) {
      if (td.dataset.d === hoy && t.minutos >= +td.dataset.desde && t.minutos < +td.dataset.hasta) {
        td.classList.add("ahora");
        td.querySelector("span").insertAdjacentHTML("beforeend", "<small>Ahora</small>");
      }
    });
  }

  /* ---------- Formulario: arma el mensaje y abre WhatsApp ---------- */
  var form = document.querySelector(".formulario");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var nombre = form.nombre.value.trim(), que = form.que.value, momento = form.momento.value;
    var texto = "Hola Infinite" + (nombre ? ", soy " + nombre : "") + ". ";
    texto += que === "Musculación" ? "Quiero consultar por la sala de musculación."
      : "Quiero reservar mi primera clase gratis" + (que ? " de " + que : "") + ".";
    if (momento) texto += " Me queda bien " + momento + ".";
    window.open("https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(texto), "_blank", "noopener");
  });

  /* ---------- Botón fijo: se esconde si ya hay uno igual a la vista ---------- */
  var fijo = document.querySelector(".fijo");
  if ("IntersectionObserver" in window) {
    var visibles = new Set();
    var ojo = new IntersectionObserver(function (es) {
      es.forEach(function (x) { visibles[x.isIntersecting ? "add" : "delete"](x.target); });
      fijo.classList.toggle("oculto", visibles.size > 0);
    });
    document.querySelectorAll("[data-sin-fijo]").forEach(function (x) { ojo.observe(x); });
  }

  /* ---------- Menú del celular y mapa ---------- */
  var menu = document.querySelector(".menu");
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) menu.open = false; });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") menu.open = false; });

  var mapas = document.querySelectorAll('[target="mapa"]');
  mapas.forEach(function (a) {
    a.addEventListener("click", function () {
      mapas.forEach(function (o) { o.classList.toggle("boton-negro", o === a); o.classList.toggle("boton-linea", o !== a); });
    });
  });
})();
