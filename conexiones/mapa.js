
// Cargar las obras y sus conexiones
d3.json("obras.json")
    .then(datos => crearMapa(datos))
    .catch(error => {
        console.error("Error al cargar el mapa:", error);
        document.getElementById("mapa-conexiones").textContent =
            "No se ha podido cargar el mapa.";
    });

function crearMapa(datos) {

    const ancho = 1000;
    const alto = 500;

    const obras = datos.obras;
    const conexiones = datos.conexiones;

    // Crear el espacio SVG
    const svg = d3.select("#mapa-conexiones")
        .append("svg")
        .attr("viewBox", `0 0 ${ancho} ${alto}`)
        .attr("width", "100%")
        .attr("aria-label", "Mapa de conexiones entre obras");

    const grupo = svg.append("g");

    // Permitir ampliar y desplazar el mapa
    svg.call(
        d3.zoom()
            .scaleExtent([0.5, 3])
            .on("zoom", evento => {
                grupo.attr("transform", evento.transform);
            })
    );

    // Simulación de fuerzas
    const simulacion = d3.forceSimulation(obras)
        .force("enlaces",
            d3.forceLink(conexiones)
                .id(d => d.id)
                .distance(300)
        )
        .force("repulsion",
            d3.forceManyBody().strength(-600)
        )
        .force("centro",
            d3.forceCenter(ancho / 2, alto / 2)
        )
        .force("colision",
            d3.forceCollide().radius(100)
        );

    // Líneas de conexión
    const enlaces = grupo.append("g")
        .selectAll("line")
        .data(conexiones)
        .join("line")
        .attr("class", "enlace")
        .attr("stroke", "#777")
        .attr("stroke-width", 1);

    // Conceptos que relacionan las obras
    const conceptos = grupo.append("g")
        .selectAll("text")
        .data(conexiones)
        .join("text")
        .attr("class", "concepto")
        .attr("text-anchor", "middle")
        .attr("fill", "#aaaaaa")
        .attr("font-size", 13)
        .attr("tabindex", 0)
        .attr("role", "button")
        .style("cursor", "pointer")
        .text(d => d.concepto)
        .on("click", (evento, d) => mostrarConexion(d))
        .on("keydown", (evento, d) => {
            if (evento.key === "Enter" || evento.key === " ") {
                evento.preventDefault();
                mostrarConexion(d);
            }
        });

    // Crear los nodos
    const nodos = grupo.append("g")
        .selectAll("g")
        .data(obras)
        .join("g")
        .attr("class", d => `nodo ${d.estado}`)
        .attr("tabindex", 0)
        .attr("role", d => d.url ? "link" : "button")
        .style("cursor", "pointer")
        .call(
            d3.drag()
                .on("start", iniciarArrastre)
                .on("drag", arrastrar)
                .on("end", finalizarArrastre)
        )
        .on("click", (evento, d) => mostrarObra(d))
        .on("keydown", (evento, d) => {
            if (evento.key === "Enter" || evento.key === " ") {
                evento.preventDefault();
                mostrarObra(d);
            }
        });

    // Círculos
    nodos.append("circle")
        .attr("r", 6)
        .attr("stroke", "#dddddd")
        .attr("stroke-width", 1.2)
        .attr("fill", d =>
            d.estado === "publicado" ? "#dddddd" : "#111111"
        );

    // Títulos de las obras
    nodos.append("text")
        .attr("class", "titulo-obra")
        .attr("text-anchor", "middle")
        .attr("y", -22)
        .attr("fill", "#e5e5e5")
        .attr("font-family", "Georgia, serif")
        .attr("font-size", 20)
        .attr("font-style", "italic")
        .text(d => d.titulo);

    // Autor y año
    nodos.append("text")
        .attr("class", "autor-obra")
        .attr("text-anchor", "middle")
        .attr("y", 28)
        .attr("fill", "#aaaaaa")
        .attr("font-size", 12)
        .text(d => `${d.autor} · ${d.anio}`);

    // Actualizar las posiciones
    simulacion.on("tick", () => {

        enlaces
            .attr("x1", d => d.source.x)
            .attr("y1", d => d.source.y)
            .attr("x2", d => d.target.x)
            .attr("y2", d => d.target.y);

        conceptos
            .attr("x", d => (d.source.x + d.target.x) / 2)
            .attr("y", d => (d.source.y + d.target.y) / 2 - 12);

        nodos.attr("transform",
            d => `translate(${d.x}, ${d.y})`
        );
    });

    // Arrastrar los nodos
    function iniciarArrastre(evento, d) {
        if (!evento.active) {
            simulacion.alphaTarget(0.3).restart();
        }

        d.fx = d.x;
        d.fy = d.y;
    }

    function arrastrar(evento, d) {
        d.fx = evento.x;
        d.fy = evento.y;
    }

    function finalizarArrastre(evento, d) {
        if (!evento.active) {
            simulacion.alphaTarget(0);
        }

        d.fx = null;
        d.fy = null;
    }
}

// Mostrar información sobre una conexión
function mostrarConexion(conexion) {

    const detalle = d3.select("#detalle-conexion");

    detalle.property("hidden", false);
    detalle.selectAll("*").remove();

    detalle.append("h3")
        .text(conexion.concepto);

    detalle.append("p")
        .text(`${conexion.source.titulo} — ${conexion.target.titulo}`);

    detalle.append("p")
        .attr("class", "pregunta")
        .text(conexion.pregunta);
}

// Mostrar información sobre una obra
function mostrarObra(obra) {

    if (obra.url) {
        window.location.href = obra.url;
        return;
    }

    const detalle = d3.select("#detalle-conexion");

    detalle.property("hidden", false);
    detalle.selectAll("*").remove();

    detalle.append("h3")
        .text(obra.titulo);

    detalle.append("p")
        .text(`${obra.autor} · ${obra.anio}`);

    detalle.append("p")
        .text("Obra en exploración.");
}
