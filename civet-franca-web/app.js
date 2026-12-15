// Formulario de turnos.
// Sin clave: abre WhatsApp con el mensaje armado.
// Con una clave gratuita de web3forms.com entre las comillas: envía la consulta por correo.
const CLAVE_WEB3FORMS = "";
const WHATSAPP = "https://wa.me/5493425669971";

const raiz = document.documentElement;
const sinMovimiento = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
const memoria = {
  leer(clave) { try { return sessionStorage.getItem(clave); } catch (e) { return null; } },
  guardar(clave, valor) { try { sessionStorage.setItem(clave, valor); } catch (e) { /* sin almacenamiento */ } },
};

/* ---------- Vista previa de un solo archivo: navegación entre páginas ---------- */
const paginas = [...document.querySelectorAll(".pagina")];
let paginaActual = null;

function mostrarDestino(hash, conScroll) {
  const id = decodeURIComponent((hash || "").replace(/^#/, ""));
  const elemento = id ? document.getElementById(id) : null;
  let pagina = elemento && (elemento.classList.contains("pagina") ? elemento : elemento.closest(".pagina"));
  if (!pagina) pagina = document.getElementById("index") || paginas[0];
  const cambia = pagina !== paginaActual;
  paginas.forEach((p) => p.classList.toggle("activa", p === pagina));
  paginaActual = pagina;

  // Marca la sección actual en el menú.
  document.querySelectorAll(".nav-ancha a, .menu nav a").forEach((enlace) => {
    if (enlace.getAttribute("href") === "#" + pagina.id) enlace.setAttribute("aria-current", "page");
    else enlace.removeAttribute("aria-current");
  });

  if (elemento && elemento !== pagina) {
    requestAnimationFrame(() => elemento.scrollIntoView({ behavior: conScroll && !cambia ? "smooth" : "auto", block: "start" }));
  } else if (cambia || conScroll) {
    window.scrollTo(0, 0);
  }
  if (cambia) prepararRevelado(pagina);
}

if (paginas.length) {
  raiz.classList.add("con-rutas");
  document.addEventListener("click", (evento) => {
    const enlace = evento.target.closest('a[href^="#"]');
    if (!enlace) return;
    const destino = enlace.getAttribute("href");
    if (destino === "#" || destino === "#contenido") return;
    evento.preventDefault();
    try { history.pushState(null, "", destino); } catch (e) { /* algunos visores no lo permiten */ }
    mostrarDestino(destino, true);
  });
  window.addEventListener("popstate", () => mostrarDestino(location.hash, false));
  window.addEventListener("hashchange", () => mostrarDestino(location.hash, false));
}

/* ---------- Menú del celular ---------- */
const menu = document.querySelector(".menu");
if (menu) {
  menu.querySelectorAll("nav a").forEach((enlace) => enlace.addEventListener("click", () => menu.removeAttribute("open")));
  document.addEventListener("click", (evento) => { if (menu.open && !menu.contains(evento.target)) menu.removeAttribute("open"); });
  document.addEventListener("keydown", (evento) => { if (evento.key === "Escape" && menu.open) { menu.removeAttribute("open"); menu.querySelector("summary").focus(); } });
}

/* ---------- Cabecera con sombra al bajar ---------- */
const cabecera = document.querySelector(".cabecera");
if (cabecera) {
  const sombra = () => cabecera.classList.toggle("con-sombra", window.scrollY > 8);
  window.addEventListener("scroll", sombra, { passive: true });
  sombra();
}

/* ---------- Títulos de portada palabra por palabra ---------- */
document.querySelectorAll(".portada h1").forEach((titulo) => {
  if (sinMovimiento || titulo.classList.contains("partido")) return;
  const texto = titulo.textContent.trim();
  titulo.setAttribute("aria-label", texto);
  titulo.innerHTML = texto.split(/\s+/).map((palabra, i) =>
    `<span class="p" aria-hidden="true"><span style="--i:${i}">${palabra}</span></span>`).join(" ");
  titulo.classList.add("partido");
});

/* ---------- Aparición al hacer scroll ---------- */
const SELECTORES_REVELAR = [
  "main h2", ".datos > *", ".necesidad", ".extras a", ".foto", ".persona", ".preguntas details",
  ".lista li", ".pasos li", ".alerta", "#turno .campo", "#turno > .grid", "#turno .boton", "dl > div", ".mapa",
].join(",");

const observador = "IntersectionObserver" in window ? new IntersectionObserver((entradas) => {
  entradas.forEach((entrada) => {
    if (!entrada.isIntersecting) return;
    const el = entrada.target;
    el.classList.add("visible");
    observador.unobserve(el);
    setTimeout(() => el.classList.remove("revelar", "visible"), 1400);
  });
}, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }) : null;

function prepararRevelado(contenedor) {
  if (!observador || sinMovimiento) return;
  const grupos = new Map();
  contenedor.querySelectorAll(SELECTORES_REVELAR).forEach((el) => {
    if (el.closest(".portada")) return;
    const caja = el.getBoundingClientRect();
    if (caja.height && caja.top < window.innerHeight * 0.92) return; // ya visible: no se oculta
    // Escalonado entre hermanos
    const padre = el.parentElement;
    const n = grupos.get(padre) || 0;
    grupos.set(padre, n + 1);
    el.style.setProperty("--retraso", Math.min(n, 6) * 0.08 + "s");
    el.classList.add("revelar");
    observador.observe(el);
  });
}

/* ---------- Formulario de turnos ---------- */
const formulario = document.getElementById("turno");
if (formulario) {
  const estado = document.getElementById("estado");
  const nombre = document.getElementById("f-nombre");
  if (CLAVE_WEB3FORMS) {
    formulario.querySelector("button span").textContent = "Enviar consulta";
  }

  const armarMensaje = () => {
    const partes = ["Hola CIVET Franca, quisiera pedir un turno."];
    formulario.querySelectorAll("[data-dato]").forEach((campo) => {
      const valor = campo.value.trim();
      if (valor) partes.push(campo.dataset.dato + ": " + valor + ".");
    });
    const detalle = document.getElementById("f-mensaje").value.trim();
    if (detalle) partes.push(detalle);
    return partes.join("\n");
  };

  nombre && nombre.addEventListener("input", () => nombre.closest(".campo").classList.remove("error"));

  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if (nombre && !nombre.value.trim()) {
      nombre.closest(".campo").classList.add("error");
      estado.textContent = "Escribí tu nombre para que la clínica sepa quién consulta.";
      nombre.focus();
      return;
    }
    const mensaje = armarMensaje();
    if (!CLAVE_WEB3FORMS) {
      const url = WHATSAPP + "?text=" + encodeURIComponent(mensaje);
      const ventana = window.open(url, "_blank", "noopener");
      if (!ventana) window.location.href = url;
      estado.textContent = "Se abrió WhatsApp con tu mensaje. Solo falta tocar Enviar.";
      return;
    }
    estado.textContent = "Enviando...";
    try {
      const respuesta = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ access_key: CLAVE_WEB3FORMS, subject: "Turno desde la web", message: mensaje }),
      });
      if (!respuesta.ok) throw new Error("envio");
      formulario.reset();
      estado.textContent = "Consulta enviada. El turno queda tomado cuando la clínica te lo confirma.";
    } catch (error) {
      estado.textContent = "No se pudo enviar. Escribinos por WhatsApp al 342 566-9971.";
    }
  });
}

/* ---------- Intro animada (solo en el inicio, una vez por visita) ---------- */
function iniciarIntro() {
  const enInicio = !paginas.length || paginaActual === document.getElementById("index");
  if (!raiz.classList.contains("con-intro") || !enInicio || sinMovimiento) {
    raiz.classList.remove("con-intro");
    return;
  }
  const trazo = (id) => document.querySelector("#" + id + " path")?.getAttribute("d") || "";
  const letras = (texto, desde) => [...texto].map((letra, i) =>
    letra === " " ? '<span class="espacio"></span>' : `<span style="--i:${desde + i}">${letra}</span>`).join("");

  const intro = document.createElement("div");
  intro.className = "intro";
  intro.setAttribute("role", "presentation");
  intro.innerHTML = `
    <div class="centro">
      <svg class="logo" viewBox="70 40 1104 1238" aria-hidden="true">
        <circle class="onda" cx="526" cy="200" r="70"/>
        <circle class="onda dos" cx="526" cy="200" r="70"/>
        <path class="trazo perro" pathLength="1" d="${trazo("perro")}"/>
        <path class="trazo gato" pathLength="1" d="${trazo("gato")}"/>
        <path class="caida" d="${trazo("gota")}"/>
      </svg>
      <div class="nombre" aria-hidden="true">${letras("CIVET Franca", 0)}</div>
      <p class="lema">Centro veterinario integral · Santa Fe</p>
      <div class="barra"><i></i></div>
    </div>
    <button type="button" class="saltar">Saltar intro</button>`;
  document.body.appendChild(intro);

  let terminado = false;
  const terminar = () => {
    if (terminado) return;
    terminado = true;
    memoria.guardar("civet-intro", "1");
    raiz.classList.remove("con-intro");
    intro.classList.add("sale");
    setTimeout(() => intro.remove(), 1100);
  };
  const reloj = setTimeout(terminar, 2850);
  intro.addEventListener("click", () => { clearTimeout(reloj); terminar(); });
  document.addEventListener("keydown", function tecla() { clearTimeout(reloj); terminar(); document.removeEventListener("keydown", tecla); });
}

/* ---------- Arranque ---------- */
if (paginas.length) mostrarDestino(location.hash, false);
else prepararRevelado(document);
iniciarIntro();
