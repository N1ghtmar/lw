// js/map.js

export const brushState = { mode: 'inspect', value: null, intensity: 20 };
export const viewState = { mode: 'political' };
export const layersState = { rivers: true, routes: true, burgs: true };

export let selectedCellForFoundation = null;
export let globalGeoData = null;

// Fotografia do estado original do mundo para o Motor de Diferenças (Diff Engine)
export const originalCellsState = new Map();

// Dicionário dinâmico para as Culturas do Azgaar
export const cultureMap = {
    0: { nome: "Terras Selvagens", cor: "#f3f4f6" }
};

export function clearSelectedCell() {
    selectedCellForFoundation = null;
    updateMapVisuals();
}

const oceanScale = d3.scaleLinear().domain([-100, 0]).range(["#030b5d", "#06b6d4"]).clamp(true);
const landScale = d3.scaleLinear().domain([0, 300, 1200, 2500]).range(["#fde68a", "#22c55e", "#ef4444", "#ffffff"]).clamp(true);
const popScale = d3.scaleLinear().domain([0, 80000]).range(["#ffffff", "#1e3a8a"]).clamp(true);

const biomeData = {
    0:  { nome: "Marinho", cor: "#0891b2" }, 
    1:  { nome: "Deserto Quente", cor: "#fde68a" },
    2:  { nome: "Deserto Frio", cor: "#e2e8f0" }, 
    3:  { nome: "Savana", cor: "#fbbf24" },
    4:  { nome: "Pradaria", cor: "#a3e635" }, 
    5:  { nome: "Floresta Tropical Sazonal", cor: "#4d7c0f" },
    6:  { nome: "Floresta Decídua Temperada", cor: "#15803d" }, 
    7:  { nome: "Floresta Tropical Pluvial", cor: "#065f46" },
    8:  { nome: "Floresta Temperada Pluvial", cor: "#0f766e" }, 
    9:  { nome: "Taiga", cor: "#022c22" },
    10: { nome: "Tundra", cor: "#94a3b8" }, 
    11: { nome: "Geleira", cor: "#ffffff" },
    12: { nome: "Pântano", cor: "#0ea5e9" }
};

export const dynamicNationColors = { 'null': '#f3f4f6' };
export const dynamicCultureColors = { 'null': '#f3f4f6' };
export const dynamicReligionColors = { 'null': '#f3f4f6' };

export function updateDynamicNationColors(obj) { Object.assign(dynamicNationColors, obj); updateMapVisuals(); }
export function updateDynamicCultureColors(obj) { Object.assign(dynamicCultureColors, obj); updateMapVisuals(); }
export function updateDynamicReligionColors(obj) { Object.assign(dynamicReligionColors, obj); updateMapVisuals(); }

export function getCellColor(d) {
    const h = d.properties.height || 0;
    
    if (viewState.mode === 'heightmap') return h < 0 ? oceanScale(h) : landScale(h);
    if (viewState.mode === 'biomes') return h < 0 ? "#93c5fd" : (biomeData[d.properties.biome]?.cor || "#93c5fd");
    if (viewState.mode === 'demographic') return h < 0 ? "#f1f5f9" : popScale(d.properties.population || 0);
    
    // Renderiza a cor da Cultura puxada do CSV do Azgaar
    if (viewState.mode === 'culture') {
        if (h < 0) return "#93c5fd"; 
        const culturaId = d.properties.culture || 0;
        return cultureMap[culturaId]?.cor || "#f3f4f6";
    }
    
    if (viewState.mode === 'religion') return h < 0 ? "#93c5fd" : (dynamicReligionColors[d.properties.religion] || dynamicReligionColors['null']);
    
    // Padrão: Mapa Político
    return h < 0 ? "#93c5fd" : (dynamicNationColors[d.properties.nation] || dynamicNationColors['null']);
}

export function updateMapVisuals() {
    d3.selectAll(".map-cell")
        .transition().duration(300)
        .attr("fill", d => getCellColor(d))
        .attr("stroke", d => d.properties.id === selectedCellForFoundation ? "#f59e0b" : (viewState.mode === 'heightmap' ? getCellColor(d) : "#d1d5db"))
        .attr("stroke-width", d => d.properties.id === selectedCellForFoundation ? 3 : 0.5);
    
    if (selectedCellForFoundation) {
        d3.selectAll(".map-cell").filter(d => d.properties.id === selectedCellForFoundation).raise();
    }
}

export function updateLayerVisibility() {
    d3.select(".rivers-layer").style("display", layersState.rivers ? "block" : "none");
    d3.select(".routes-layer").style("display", layersState.routes ? "block" : "none");
    d3.select(".burgs-layer").style("display", layersState.burgs ? "block" : "none");
}

export async function renderizarMapaAdmin(containerId, celulasSalvas = {}) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';

    const width = container.clientWidth;
    const height = container.clientHeight || 500;
    const svg = d3.select(`#${containerId}`).append("svg").attr("width", "100%").attr("height", "100%").attr("viewBox", `0 0 ${width} ${height}`);

    try {
        const [geoData, riversData, routesData, burgsData, culturesData] = await Promise.all([
            d3.json('assets/cells.json'), 
            d3.json('assets/rivers.json'), 
            d3.json('assets/routes.json'),
            d3.csv('assets/burgs.csv'),
            d3.csv('assets/cultures.csv')
        ]);
        
        globalGeoData = geoData;
        originalCellsState.clear(); 

        // Processar o ficheiro CSV das Culturas
        if (culturesData) {
            culturesData.forEach(c => {
                cultureMap[c.Id] = { nome: c.Name, cor: c.Color };
            });
        }

        geoData.features.forEach(d => {
            if (d.properties.height === undefined) d.properties.height = d.properties.ocean ? -10 : 10;
            if (d.properties.population === undefined) d.properties.population = 0;
            if (d.properties.culture === undefined) d.properties.culture = 0;

            const cellIdStr = String(d.properties.id);
            if (celulasSalvas[cellIdStr]) {
                const saved = celulasSalvas[cellIdStr];
                if (saved.nation !== undefined) d.properties.nation = saved.nation;
                if (saved.culture !== undefined) d.properties.culture = saved.culture;
                if (saved.religion !== undefined) d.properties.religion = saved.religion;
                if (saved.height !== undefined) d.properties.height = saved.height;
                if (saved.population !== undefined) d.properties.population = saved.population;
                if (saved.biome !== undefined) d.properties.biome = saved.biome;
            }

            originalCellsState.set(d.properties.id, {
                nation: d.properties.nation || 'null',
                culture: d.properties.culture || 0,
                religion: d.properties.religion || 'null',
                height: d.properties.height,
                population: d.properties.population,
                biome: d.properties.biome || 0
            });
        });

        const projection = d3.geoIdentity().reflectY(true).fitSize([width, height], geoData);
        const path = d3.geoPath().projection(projection);

        const defs = svg.append("defs");
        const filter = defs.append("filter").attr("id", "island-border").attr("x", "-20%").attr("y", "-20%").attr("width", "140%").attr("height", "140%");
        filter.append("feMorphology").attr("in", "SourceAlpha").attr("operator", "dilate").attr("radius", "2").attr("result", "OUT");
        filter.append("feFlood").attr("flood-color", "#374151").attr("result", "COLOR");
        filter.append("feComposite").attr("in", "COLOR").attr("in2", "OUT").attr("operator", "in").attr("result", "BORDER");
        const merge = filter.append("feMerge"); merge.append("feMergeNode").attr("in", "BORDER"); merge.append("feMergeNode").attr("in", "SourceGraphic");

        const oceanGroup = svg.append("g").attr("class", "ocean-layer");
        const landGroup = svg.append("g").attr("class", "land-layer").style("filter", "url(#island-border)");
        const riversGroup = svg.append("g").attr("class", "rivers-layer");
        const routesGroup = svg.append("g").attr("class", "routes-layer");
        const burgsGroup = svg.append("g").attr("class", "burgs-layer"); 

        function applyPaint(d) {
            if (brushState.mode === 'elevate') d.properties.height += brushState.intensity;
            if (brushState.mode === 'lower') d.properties.height -= brushState.intensity;
            if (brushState.mode === 'nation') d.properties.nation = brushState.value;
            if (brushState.mode === 'culture') d.properties.culture = brushState.value;
            if (brushState.mode === 'religion') d.properties.religion = brushState.value;
            if (brushState.mode === 'biome') d.properties.biome = parseInt(brushState.value);
            if (brushState.mode === 'population') d.properties.population = Math.max(0, d.properties.population + brushState.intensity);
            
            updateMapVisuals();
        }

        const renderLayer = (group, filterFn) => {
            group.selectAll("path").data(geoData.features.filter(filterFn)).enter().append("path")
                .attr("d", path).attr("class", "map-cell")
                .attr("fill", d => getCellColor(d))
                .attr("stroke", "#d1d5db").attr("stroke-width", 0.5).attr("stroke-linejoin", "round")
                .on("mouseover", function(event, d) {
                    if (brushState.mode !== 'inspect' && event.buttons === 1) applyPaint(d);
                    
                    if (event.target.tagName !== "circle") {
                        const biomaObj = biomeData[d.properties.biome];
                        const culturaObj = cultureMap[d.properties.culture];
                        let nomeNacao = d.properties.nation !== 'null' && d.properties.nation ? d.properties.nation : 'Terra Sem Lei';
                        
                        let infoHtml = `
                            <b>ID:</b> ${d.properties.id || 'N/A'}<br>
                            <b>População:</b> ${Math.floor(d.properties.population || 0)} hab. | <b>Alt:</b> ${d.properties.height}m<br>
                            <b>Nação:</b> ${nomeNacao}<br>
                            <b>Cultura:</b> ${culturaObj ? culturaObj.nome : 'Desconhecida'}<br>
                            <b>Bioma:</b> ${biomaObj ? biomaObj.nome : 'Desconhecido'}
                        `;
                        if (selectedCellForFoundation === d.properties.id) {
                            infoHtml += `<br><b style="color: var(--accent-color);">📌 SELECIONADA: ${selectedCellForFoundation}</b>`;
                        }
                        document.getElementById('cell-live-info').innerHTML = infoHtml;
                    }
                })
                .on("mousedown", function(event, d) {
                    if (event.button !== 0) return; 
                    if (brushState.mode === 'inspect') {
                        selectedCellForFoundation = d.properties.id;
                        updateMapVisuals();
                        window.dispatchEvent(new CustomEvent('mapCellSelected', { detail: d.properties.id }));
                    } else {
                        applyPaint(d);
                    }
                });
        };

        renderLayer(oceanGroup, d => d.properties.height < 0);
        renderLayer(landGroup, d => d.properties.height >= 0);
        
        riversGroup.selectAll("path").data(riversData.features).enter().append("path").attr("d", path).attr("fill", "none").attr("stroke", "#2563eb").attr("stroke-width", 1.2).attr("stroke-linecap", "round").style("pointer-events", "none");
        routesGroup.selectAll("path").data(routesData.features).enter().append("path").attr("d", path).attr("fill", "none").attr("stroke", "#78350f").attr("stroke-width", 0.8).attr("stroke-dasharray", "3,2").style("pointer-events", "none");

        // Renderizar Cidades (Burgos)
        if (burgsData) {
            burgsGroup.selectAll("circle")
                .data(burgsData)
                .enter()
                .append("circle")
                .attr("cx", d => {
                    let coords = projection([+d.Longitude, +d.Latitude]);
                    if (!coords || isNaN(coords[0])) coords = projection([+d.X, +d.Y]); 
                    return coords ? coords[0] : 0;
                })
                .attr("cy", d => {
                    let coords = projection([+d.Longitude, +d.Latitude]);
                    if (!coords || isNaN(coords[1])) coords = projection([+d.X, +d.Y]); 
                    return coords ? coords[1] : 0;
                })
                .attr("r", d => d.Capital === 'capital' ? 3.5 : 1.5)
                .attr("fill", d => d.Capital === 'capital' ? "#ef4444" : "#10b981")
                .attr("stroke", "#111827")
                .attr("stroke-width", 0.5)
                .style("cursor", "pointer")
                .on("mouseover", function(event, d) {
                    d3.select(this).attr("r", d.Capital === 'capital' ? 6 : 4).attr("stroke", "#f59e0b").attr("stroke-width", 1.5);
                    document.getElementById('cell-live-info').innerHTML = `
                        <div style="margin-bottom: 8px; padding-bottom: 4px; border-bottom: 1px solid var(--border-color);">
                            <b style="color: var(--accent-color); font-size: 1.2em;">${d.Burg}</b> 
                            ${d.Capital === 'capital' ? '👑 (Capital)' : '🏘️ (Cidade)'}
                            ${d.Port === 'port' ? '⚓ (Porto)' : ''}
                        </div>
                        <b>População:</b> ${parseInt(d.Population).toLocaleString('pt-PT')} hab.<br>
                        <b>Estado:</b> ${d.State || 'Independente'}<br>
                        <b>Cultura:</b> ${d.Culture}<br>
                        <b>Religião:</b> ${d.Religion}<br>
                    `;
                })
                .on("mouseout", function(event, d) {
                    d3.select(this).attr("r", d.Capital === 'capital' ? 3.5 : 1.5).attr("stroke", "#111827").attr("stroke-width", 0.5);
                });
        }

        const zoom = d3.zoom().scaleExtent([1, 12])
            .filter(event => {
                if (event.type === 'wheel') return true;
                if (brushState.mode !== 'inspect' && event.button === 0) return false;
                return !event.ctrlKey && !event.button;
            })
            .on("zoom", event => {
                oceanGroup.attr("transform", event.transform); 
                landGroup.attr("transform", event.transform);
                riversGroup.attr("transform", event.transform); 
                routesGroup.attr("transform", event.transform);
                burgsGroup.attr("transform", event.transform);
            });

        svg.call(zoom);
        updateLayerVisibility();

    } catch (error) { 
        console.error("Erro na cartografia. Faltam ficheiros CSV?", error); 
    }
}