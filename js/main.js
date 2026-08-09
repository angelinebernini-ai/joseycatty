/* ============================================================
   José & Katty — 24 de octubre de 2026
   ============================================================ */

(function () {
    "use strict";


    /* --------------------------------------------------------
       SOBRE + MÚSICA

       Abrir el sobre es la primera interacción del invitado, así
       que es también el momento en que el navegador permite
       arrancar el audio. Los dos van juntos.
       -------------------------------------------------------- */

    const hero          = document.getElementById("hero");
    const sobre         = document.getElementById("sobre");
    const heroContenido = document.getElementById("heroContenido");

    const cancion      = document.getElementById("cancion");
    const btnMusica    = document.getElementById("btnMusica");
    const barraMusica  = document.getElementById("barraMusica");
    const tiempoActual = document.getElementById("tiempoActual");

    const CLAVE_MUSICA = "jk-musica-silenciada";

    // El estado del botón lo dictan los eventos del propio <audio>, no
    // la promesa de play(): esa puede tardar en resolverse y dejaría el
    // botón mostrando "reproducir" mientras la canción ya suena.
    function marcarBoton() {
        if (!btnMusica || !cancion) return;
        const sonando = !cancion.paused;
        btnMusica.setAttribute("aria-pressed", sonando ? "true" : "false");
        btnMusica.setAttribute(
            "aria-label",
            sonando ? "Pausar la música" : "Reproducir la música"
        );
    }

    function reloj(segundos) {
        if (!isFinite(segundos) || segundos < 0) segundos = 0;
        const m = Math.floor(segundos / 60);
        const s = Math.floor(segundos % 60);
        return m + ":" + String(s).padStart(2, "0");
    }

    // arrastrando la barra no se pisa el avance automático
    let arrastrando = false;

    function pintarAvance() {
        if (!cancion) return;
        if (tiempoActual) tiempoActual.textContent = reloj(cancion.currentTime);
        if (barraMusica && !arrastrando && cancion.duration) {
            barraMusica.value = (cancion.currentTime / cancion.duration) * 100;
        }
    }

    if (cancion) {
        cancion.addEventListener("play", marcarBoton);
        cancion.addEventListener("playing", marcarBoton);
        cancion.addEventListener("pause", marcarBoton);
        cancion.addEventListener("timeupdate", pintarAvance);
        cancion.addEventListener("loadedmetadata", pintarAvance);
    }

    if (barraMusica && cancion) {
        barraMusica.addEventListener("pointerdown", function () { arrastrando = true; });
        barraMusica.addEventListener("input", function () {
            if (tiempoActual && cancion.duration) {
                tiempoActual.textContent = reloj(cancion.duration * (barraMusica.value / 100));
            }
        });
        barraMusica.addEventListener("change", function () {
            arrastrando = false;
            if (cancion.duration) {
                cancion.currentTime = cancion.duration * (barraMusica.value / 100);
            }
        });
    }

    function reproducir() {
        if (!cancion) return Promise.resolve(false);

        // play() devuelve una promesa que se rechaza si el navegador
        // se niega, o si el archivo de audio no se puede cargar.
        const intento = cancion.play();
        if (!intento || typeof intento.then !== "function") {
            return Promise.resolve(true);
        }
        return intento.then(function () {
            return true;
        }).catch(function () {
            return false;
        });
    }

    if (sobre && hero) {
        sobre.addEventListener("click", function () {

            hero.classList.add("abierto");
            sobre.classList.add("abierto");

            // el sobre sale del flujo recién terminada su transición
            window.setTimeout(function () {
                sobre.hidden = true;
                if (heroContenido) heroContenido.focus();
            }, 800);

            marcarBoton();

            if (window.localStorage.getItem(CLAVE_MUSICA) !== "1") {
                reproducir();
            }
        });
    }

    if (btnMusica && cancion) {
        btnMusica.addEventListener("click", function () {
            if (cancion.paused) {
                window.localStorage.removeItem(CLAVE_MUSICA);
                reproducir();
            } else {
                cancion.pause();
                window.localStorage.setItem(CLAVE_MUSICA, "1");
            }
        });
    }


    /* --------------------------------------------------------
       CUENTA REGRESIVA

       La fecha lleva el desfase de Chile (UTC−3 en octubre, ya en
       horario de verano) para que un invitado en otro huso vea el
       mismo número que uno en Santiago.
       -------------------------------------------------------- */

    const FECHA = new Date("2026-10-24T17:30:00-03:00").getTime();

    const contenedorCuenta = document.getElementById("countdown");

    if (contenedorCuenta) {

        const unidades = [
            { clave: "dias",     etiqueta: "días" },
            { clave: "horas",    etiqueta: "horas" },
            { clave: "minutos",  etiqueta: "minutos" },
            { clave: "segundos", etiqueta: "segundos" }
        ];

        // el DOM se construye una sola vez; cada tick sólo cambia texto
        const celdas = {};

        contenedorCuenta.textContent = "";

        unidades.forEach(function (unidad) {
            const celda = document.createElement("div");
            celda.className = "cuenta__celda";

            const num = document.createElement("span");
            num.className = "cuenta__num";
            num.textContent = "00";

            const lab = document.createElement("span");
            lab.className = "cuenta__lab";
            lab.textContent = unidad.etiqueta;

            celda.appendChild(num);
            celda.appendChild(lab);
            contenedorCuenta.appendChild(celda);

            celdas[unidad.clave] = num;
        });

        const dosDigitos = function (n) {
            return String(n).padStart(2, "0");
        };

        let intervalo = null;

        function pintar() {

            const restante = FECHA - Date.now();

            if (restante <= 0) {
                // sin esto el contador seguiría corriendo hacia
                // números negativos para siempre
                if (intervalo !== null) window.clearInterval(intervalo);
                contenedorCuenta.innerHTML = "";
                const final = document.createElement("p");
                final.className = "cuenta__final";
                final.textContent = "¡Llegó el gran día!";
                contenedorCuenta.appendChild(final);
                return;
            }

            const seg = Math.floor(restante / 1000);

            celdas.dias.textContent     = dosDigitos(Math.floor(seg / 86400));
            celdas.horas.textContent    = dosDigitos(Math.floor(seg / 3600) % 24);
            celdas.minutos.textContent  = dosDigitos(Math.floor(seg / 60) % 60);
            celdas.segundos.textContent = dosDigitos(seg % 60);
        }

        pintar();
        intervalo = window.setInterval(pintar, 1000);
    }


    /* --------------------------------------------------------
       RSVP — campos condicionales

       El grupo "acompañante" se localiza por id. Antes se buscaba
       con .radio-group:nth-of-type(2), que se rompe en silencio en
       cuanto se reordena el marcado.
       -------------------------------------------------------- */

    const formulario = document.getElementById("rsvpForm");

    if (formulario) {

        const grupoAcompanante  = document.getElementById("grupoAcompanante");
        const campoAcompanante  = document.getElementById("campoAcompanante");
        const campoRestriccion  = document.getElementById("campoRestriccion");
        const nombreAcompanante = document.getElementById("nombreAcompanante");
        const restriccion       = document.getElementById("restriccion");
        const mensaje           = document.getElementById("mensaje");
        const btnEnviar         = document.getElementById("btnEnviar");

        const radiosAsiste      = formulario.querySelectorAll('input[name="asiste"]');
        const radiosAcompanante = formulario.querySelectorAll('input[name="acompanante"]');

        function valorDe(nombre) {
            const marcado = formulario.querySelector('input[name="' + nombre + '"]:checked');
            return marcado ? marcado.value : "";
        }

        // Mostrar y ocultar de verdad: un campo oculto que conserva
        // required bloquea el envío con un error que el invitado no
        // puede ver ni corregir.
        function alternar(contenedor, visible, control) {
            if (!contenedor) return;
            contenedor.hidden = !visible;
            if (control && !visible) control.value = "";
        }

        function refrescar() {

            const asiste = valorDe("asiste");
            const viene  = asiste === "Sí";

            alternar(grupoAcompanante, viene);
            alternar(campoRestriccion, viene, restriccion);

            if (!viene) {
                radiosAcompanante.forEach(function (r) { r.checked = false; });
            }

            const conAcompanante = viene && valorDe("acompanante") === "Sí";
            alternar(campoAcompanante, conAcompanante, nombreAcompanante);
        }

        radiosAsiste.forEach(function (r) {
            r.addEventListener("change", refrescar);
        });

        radiosAcompanante.forEach(function (r) {
            r.addEventListener("change", refrescar);
        });

        refrescar();


        /* --------------------------------------------------------
           RSVP — envío

           El endpoint y los nombres de los campos del payload deben
           quedar exactamente igual: la hoja de cálculo mapea sus
           columnas por esas claves.
           -------------------------------------------------------- */

        const ENDPOINT = "https://script.google.com/macros/s/AKfycbykiBeKThzOkhnqy67oaZb08UeOsUFY87yKyPbmZZTX8fhA_uI3yzzf_hjejFvKtE3RWQ/exec";

        function avisar(texto, esError) {
            if (!mensaje) return;
            mensaje.textContent = texto;
            mensaje.classList.toggle("mensaje--error", Boolean(esError));
        }

        function validar() {

            formulario.querySelectorAll(".campo--error, .opciones--error")
                .forEach(function (el) {
                    el.classList.remove("campo--error", "opciones--error");
                });

            const nombre = document.getElementById("nombre");

            if (!nombre.value.trim()) {
                nombre.closest(".campo").classList.add("campo--error");
                return "Por favor escribe tu nombre y apellido.";
            }

            if (!valorDe("asiste")) {
                radiosAsiste[0].closest(".opciones").classList.add("opciones--error");
                return "Cuéntanos si nos acompañarás.";
            }

            if (valorDe("asiste") === "Sí" && !valorDe("acompanante")) {
                grupoAcompanante.classList.add("opciones--error");
                return "Cuéntanos si asistirás con acompañante.";
            }

            if (valorDe("acompanante") === "Sí" && !nombreAcompanante.value.trim()) {
                campoAcompanante.classList.add("campo--error");
                return "Falta el nombre de tu acompañante.";
            }

            return null;
        }

        formulario.addEventListener("submit", function (e) {
            e.preventDefault();

            const error = validar();
            if (error) {
                avisar(error, true);
                return;
            }

            const datos = {
                nombre:            document.getElementById("nombre").value.trim(),
                asiste:            valorDe("asiste"),
                acompanante:       valorDe("acompanante"),
                nombreAcompanante: nombreAcompanante.value.trim(),
                restriccion:       restriccion.value.trim()
            };

            btnEnviar.disabled = true;
            avisar("Enviando…", false);

            // sin cabecera Content-Type a propósito: evita el preflight
            // CORS que Apps Script no responde
            fetch(ENDPOINT, {
                method: "POST",
                body: JSON.stringify(datos)
            })
                .then(function (respuesta) {
                    if (!respuesta.ok) throw new Error("HTTP " + respuesta.status);
                    avisar("¡Muchas gracias! Tu respuesta fue registrada.", false);
                    formulario.reset();
                    refrescar();
                })
                .catch(function () {
                    avisar("Ocurrió un error. Inténtalo nuevamente.", true);
                })
                .then(function () {
                    btnEnviar.disabled = false;
                });
        });
    }

}());
