// js/app.js
import { auth, db } from './database.js';
import { Views } from './views.js';

// IMPORTAÇÕES ALINHADAS CORRETAMENTE COM O NOVO MAP.JS
import { 
    renderizarMapaAdmin, brushState, viewState, updateMapVisuals, 
    layersState, updateLayerVisibility, 
    updateDynamicNationColors, updateDynamicCultureColors, updateDynamicReligionColors,
    globalGeoData, selectedCellForFoundation, clearSelectedCell, originalCellsState
} from './map.js';

import { 
    signInWithEmailAndPassword, createUserWithEmailAndPassword, 
    onAuthStateChanged, sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/10.0.0/firebase-auth.js";

import { doc, getDoc, setDoc, collection, getDocs, serverTimestamp, writeBatch } from "https://www.gstatic.com/firebasejs/10.0.0/firebase-firestore.js";

const appContainer = document.getElementById('app-container');
const mainNav = document.getElementById('main-nav');

let nacoesCarregadas = [];
let culturasCarregadas = [];
let religioesCarregadas = [];

async function iniciarMotorDoMapa() {
    try {
        await Promise.all([
            carregarTodasNacoes(),
            carregarTodasCulturas(),
            carregarTodasReligioes()
        ]);

        const celulasModificadasNoBanco = {};
        const querySnapshot = await getDocs(collection(db, "celulas"));
        querySnapshot.forEach(doc => {
            celulasModificadasNoBanco[doc.id] = doc.data();
        });

        setTimeout(() => { 
            renderizarMapaAdmin('admin-map-render', celulasModificadasNoBanco); 
        }, 100);

    } catch (error) {
        console.error("Erro fatal ao iniciar motor do mapa:", error);
    }
}

function renderView(viewName) {
    if (!Views[viewName]) return;
    appContainer.innerHTML = Views[viewName];

    const telasSemMenu = ['login', 'signup', 'forgotPassword', 'nationSelect'];
    if (telasSemMenu.includes(viewName)) mainNav.classList.add('hidden');
    else mainNav.classList.remove('hidden');

    setupEventListeners(viewName);

    if (viewName === 'adminPanel') {
        iniciarMotorDoMapa(); 
    }
}

window.changeView = (viewName) => renderView(viewName);

function construtorMenuAdmin(isAdmin) {
    const adminMenuId = 'nav-section-admin';
    document.getElementById(adminMenuId)?.remove();

    if (isAdmin) {
        const adminHtml = `
            <div id="${adminMenuId}" style="margin-top: 30px; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 15px;">
                <p style="font-size: 0.75rem; color: #9ca3af; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 10px; padding-left: 15px;">Forja do Mundo</p>
                <ul style="list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 5px;">
                    <li><a href="#" id="menu-fundar-estado" style="display: block; padding: 10px 15px; color: #d1d5db; text-decoration: none; border-radius: 6px;">👑 Fundar Estado</a></li>
                    <li><a href="#" id="menu-fundar-cidade" style="display: block; padding: 10px 15px; color: #d1d5db; text-decoration: none; border-radius: 6px;">🏛️ Fundar Cidade</a></li>
                    <li><a href="#" id="menu-criar-cultura" style="display: block; padding: 10px 15px; color: #d1d5db; text-decoration: none; border-radius: 6px;">🎭 Nova Cultura</a></li>
                    <li><a href="#" id="menu-criar-religiao" style="display: block; padding: 10px 15px; color: #d1d5db; text-decoration: none; border-radius: 6px;">📿 Nova Religião</a></li>
                    <li><a href="#" id="menu-editor-mapa" style="display: block; padding: 10px 15px; color: #d1d5db; text-decoration: none; border-radius: 6px;">🗺️ Editor Geral</a></li>
                </ul>
            </div>
        `;
        mainNav.insertAdjacentHTML('beforeend', adminHtml);

        document.getElementById('menu-fundar-estado').addEventListener('click', (e) => {
            e.preventDefault();
            if (!document.getElementById('admin-map-render')) renderView('adminPanel');
            if (!selectedCellForFoundation) return alert("👑 ERRO: Selecione primeiro uma célula (origem).");
            document.getElementById('modal-state-cell-id').innerText = selectedCellForFoundation;
            document.getElementById('modal-create-state').style.display = 'flex';
        });

        document.getElementById('menu-fundar-cidade').addEventListener('click', (e) => {
            e.preventDefault();
            if (!document.getElementById('admin-map-render')) renderView('adminPanel');
            if (!selectedCellForFoundation) return alert("🏛️ ERRO: Selecione primeiro uma célula no mapa.");
            document.getElementById('modal-city-cell-id').innerText = selectedCellForFoundation;
            document.getElementById('modal-create-city').style.display = 'flex';
        });

        document.getElementById('menu-criar-cultura').addEventListener('click', (e) => {
            e.preventDefault();
            if (!document.getElementById('admin-map-render')) renderView('adminPanel');
            if (!selectedCellForFoundation) return alert("🎭 ERRO: Selecione primeiro a célula berço desta cultura.");
            document.getElementById('modal-culture-cell-id').innerText = selectedCellForFoundation;
            document.getElementById('modal-create-culture').style.display = 'flex';
        });

        document.getElementById('menu-criar-religiao').addEventListener('click', (e) => {
            e.preventDefault();
            if (!document.getElementById('admin-map-render')) renderView('adminPanel');
            if (!selectedCellForFoundation) return alert("📿 ERRO: Selecione primeiro a cidade sagrada (célula).");
            document.getElementById('modal-religion-cell-id').innerText = selectedCellForFoundation;
            document.getElementById('modal-create-religion').style.display = 'flex';
        });

        document.getElementById('menu-editor-mapa').addEventListener('click', (e) => {
            e.preventDefault();
            if (!document.getElementById('admin-map-render')) renderView('adminPanel');
            if (typeof clearSelectedCell === 'function') clearSelectedCell();
        });
    }
}

// --- CARREGAMENTO DE DADOS ---
async function carregarTodasNacoes() {
    try {
        const qs = await getDocs(collection(db, "nacoes"));
        const coresObj = {}; nacoesCarregadas = []; 
        qs.forEach(doc => { const d = doc.data(); coresObj[d.id] = d.cor; nacoesCarregadas.push(d); });
        updateDynamicNationColors(coresObj);
    } catch (e) { console.error("Erro nações:", e); }
}

async function carregarTodasCulturas() {
    try {
        const qs = await getDocs(collection(db, "culturas"));
        const coresObj = {}; culturasCarregadas = []; 
        qs.forEach(doc => { const d = doc.data(); coresObj[d.id] = d.cor; culturasCarregadas.push(d); });
        updateDynamicCultureColors(coresObj);
    } catch (e) { console.error("Erro culturas:", e); }
}

async function carregarTodasReligioes() {
    try {
        const qs = await getDocs(collection(db, "religioes"));
        const coresObj = {}; religioesCarregadas = []; 
        qs.forEach(doc => { const d = doc.data(); coresObj[d.id] = d.cor; religioesCarregadas.push(d); });
        updateDynamicReligionColors(coresObj);
    } catch (e) { console.error("Erro religiões:", e); }
}

// --- ATUALIZAÇÃO DOS PINCÉIS ---
function atualizarPincelGenerico(toolOptions, lista, label, defaultOp) {
    let optionsHtml = `
        <label style="font-size: 0.85rem;">${label}:</label>
        <select id="sub-tool-value" style="width: 100%; padding: 8px; margin-top: 5px; border-radius: 4px; background: var(--bg-color); border: 1px solid var(--border-color);">
            <option value="null">${defaultOp}</option>
    `;
    lista.forEach((item) => { optionsHtml += `<option value="${item.id}">${item.nome}</option>`; });
    optionsHtml += `</select>`;
    
    toolOptions.innerHTML = optionsHtml;
    const select = document.getElementById('sub-tool-value');
    brushState.value = select.value;
    select.addEventListener('change', (e) => brushState.value = e.target.value);
}

async function carregarNacoesParaSelecao() {
    const container = document.getElementById('nations-list-container');
    if (!container) return;

    try {
        const querySnapshot = await getDocs(collection(db, "nacoes"));
        if (querySnapshot.empty) {
            container.innerHTML = `<p style="color: var(--text-secondary);">O Arquiteto ainda não forjou nenhum Estado.</p>`;
            return;
        }

        let html = '';
        querySnapshot.forEach(doc => {
            const n = doc.data();
            html += `
                <div class="card" style="flex: 1; min-width: 250px; text-align: center; border-top: 4px solid ${n.cor};">
                    <h3>${n.forma} ${n.nome}</h3>
                    <p style="color: var(--text-secondary); font-size: 0.85rem;">População: ${n.populacao || 0} hab.</p>
                    <button class="btn-select-nation" data-id="${n.id}" style="width: 100%; background-color: ${n.cor}; color: #fff; border: none; padding: 10px; margin-top: 15px; border-radius: 4px; cursor: pointer; font-weight: bold;">
                        Assumir Trono
                    </button>
                </div>
            `;
        });
        container.innerHTML = html;

        document.querySelectorAll('.btn-select-nation').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const nacaoId = e.target.getAttribute('data-id');
                const user = auth.currentUser;
                if (user) {
                    await setDoc(doc(db, "usuarios", user.uid), { nacao_id: nacaoId }, { merge: true });
                    renderView('mainMap'); 
                }
            });
        });
    } catch (error) { container.innerHTML = `<p style="color: red;">Erro ao carregar: ${error.message}</p>`; }
}

function setupEventListeners(viewName) {
    
    if (viewName === 'login') {
        document.getElementById('btn-entrar')?.addEventListener('click', async () => {
            const email = document.getElementById('login-email').value;
            const pass = document.getElementById('login-password').value;
            try { await signInWithEmailAndPassword(auth, email, pass); } catch (error) { alert("Falha: " + error.message); }
        });
        document.getElementById('go-to-signup')?.addEventListener('click', (e) => { e.preventDefault(); renderView('signup'); });
        document.getElementById('go-to-forgot')?.addEventListener('click', (e) => { e.preventDefault(); renderView('forgotPassword'); });
    }

    if (viewName === 'signup') {
        document.getElementById('btn-cadastrar')?.addEventListener('click', async () => {
            const email = document.getElementById('signup-email').value;
            const pass = document.getElementById('signup-password').value;
            const username = document.getElementById('signup-username').value;
            if (!username) return alert("Escolha um nome!");

            try {
                const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
                await setDoc(doc(db, "usuarios", userCredential.user.uid), {
                    usuario: username, data_registro: serverTimestamp(), nacao_id: null, is_admin: false
                });
            } catch (error) { alert("Erro: " + error.message); }
        });
        document.getElementById('go-to-login')?.addEventListener('click', (e) => { e.preventDefault(); renderView('login'); });
    }

    if (viewName === 'nationSelect') {
        carregarNacoesParaSelecao();
    }

    if (viewName === 'adminPanel') {
        
        document.getElementById('view-mode')?.addEventListener('change', (e) => { viewState.mode = e.target.value; updateMapVisuals(); });
        document.getElementById('check-rivers')?.addEventListener('change', (e) => { layersState.rivers = e.target.checked; updateLayerVisibility(); });
        document.getElementById('check-routes')?.addEventListener('change', (e) => { layersState.routes = e.target.checked; updateLayerVisibility(); });
        document.getElementById('check-burgs')?.addEventListener('change', (e) => { layersState.burgs = e.target.checked; updateLayerVisibility(); });

        const intensitySlider = document.getElementById('brush-intensity');
        const intensityVal = document.getElementById('intensity-val');
        intensitySlider?.addEventListener('input', (e) => {
            const val = parseInt(e.target.value);
            brushState.intensity = val;
            intensityVal.innerText = val;
        });

        const toolSelect = document.getElementById('tool-mode');
        const toolOptions = document.getElementById('tool-options');

        toolSelect?.addEventListener('change', (e) => {
            brushState.mode = e.target.value;
            
            if (brushState.mode === 'nation') {
                atualizarPincelGenerico(toolOptions, nacoesCarregadas, "Escolher Nação", "Nenhuma (Terra Sem Lei)");
            } else if (brushState.mode === 'culture') {
                atualizarPincelGenerico(toolOptions, culturasCarregadas, "Espalhar Cultura", "Nenhuma");
            } else if (brushState.mode === 'religion') {
                atualizarPincelGenerico(toolOptions, religioesCarregadas, "Expandir Fé", "Nenhuma");
            } else if (brushState.mode === 'biome') {
                toolOptions.innerHTML = `
                    <label style="font-size: 0.85rem;">Bioma:</label>
                    <select id="sub-tool-value" style="width: 100%; padding: 8px; margin-top: 5px; border-radius: 4px; background: var(--bg-color); border: 1px solid var(--border-color);">
                        <option value="0">Marinho</option><option value="1">Deserto Quente</option>
                        <option value="2">Deserto Frio</option><option value="3">Savana</option>
                        <option value="4">Pradaria</option><option value="5">Floresta Sazonal</option>
                        <option value="6">Floresta Decídua</option><option value="7">Floresta Pluvial</option>
                        <option value="8">Floresta Temperada</option><option value="9">Taiga</option>
                        <option value="10">Tundra</option><option value="11">Geleira</option>
                        <option value="12">Pântano</option>
                    </select>
                `;
                brushState.value = "4";
                document.getElementById('sub-tool-value').addEventListener('change', (ev) => brushState.value = ev.target.value);
            }
            else toolOptions.innerHTML = `<p style="font-size: 0.85rem; color: var(--text-secondary);">Ajuste a intensidade acima para esculpir ou clique no mapa para inspecionar.</p>`;
        });

        // Fechar Modais
        document.querySelectorAll('.btn-close-modal').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.target.closest('.modal-overlay').style.display = 'none';
                if (typeof clearSelectedCell === 'function') clearSelectedCell();
            });
        });

        // --- SUBMISSÃO: ESTADO ---
        document.getElementById('btn-submit-state')?.addEventListener('click', async (e) => {
            const btn = e.target;
            const originalText = btn.innerText;

            const nome = document.getElementById('state-name').value;
            const forma = document.getElementById('state-form').value;
            const cor = document.getElementById('state-color').value;
            const capitalId = document.getElementById('modal-state-cell-id').innerText;
            
            if (!nome.trim()) return alert("O decreto precisa de um nome!");

            const idNacao = nome.trim().toLowerCase().replace(/\s+/g, '_');

            try {
                btn.innerText = "A forjar o Estado...";
                btn.disabled = true;

                await setDoc(doc(db, "nacoes", idNacao), {
                    id: idNacao, nome, forma, cor, capital: parseInt(capitalId), populacao: 0, criado_em: serverTimestamp()
                });

                if (globalGeoData) {
                    const cell = globalGeoData.features.find(f => String(f.properties.id) === String(capitalId));
                    if (cell) {
                        cell.properties.nation = idNacao;
                        const orig = originalCellsState.get(cell.properties.id) || {};
                        originalCellsState.set(cell.properties.id, { ...orig, nation: idNacao });
                    }
                }

                alert(`Decreto oficializado!`);
                document.getElementById('modal-create-state').style.display = 'none';
                
                await carregarTodasNacoes();
                document.getElementById('state-name').value = "";
                
                if (typeof clearSelectedCell === 'function') clearSelectedCell();
                if (brushState.mode === 'nation') atualizarPincelGenerico(toolOptions, nacoesCarregadas, "Escolher Nação", "Nenhuma");

            } catch (error) { alert("Erro ao gravar: " + error.message); } finally { btn.innerText = originalText; btn.disabled = false; }
        });

        // --- SUBMISSÃO: CULTURA ---
        document.getElementById('btn-submit-culture')?.addEventListener('click', async (e) => {
            const btn = e.target;
            const originalText = btn.innerText;

            const nome = document.getElementById('culture-name').value;
            const cor = document.getElementById('culture-color').value;
            const originId = document.getElementById('modal-culture-cell-id').innerText;
            
            if (!nome.trim()) return alert("A cultura precisa de um nome!");

            const idCult = nome.trim().toLowerCase().replace(/\s+/g, '_');

            try {
                btn.innerText = "A registar...";
                btn.disabled = true;

                await setDoc(doc(db, "culturas", idCult), {
                    id: idCult, nome, cor, origem: parseInt(originId), criado_em: serverTimestamp()
                });

                if (globalGeoData) {
                    const cell = globalGeoData.features.find(f => String(f.properties.id) === String(originId));
                    if (cell) {
                        cell.properties.culture = idCult;
                        const orig = originalCellsState.get(cell.properties.id) || {};
                        originalCellsState.set(cell.properties.id, { ...orig, culture: idCult });
                    }
                }

                alert(`Cultura Registada!`);
                document.getElementById('modal-create-culture').style.display = 'none';
                
                await carregarTodasCulturas();
                document.getElementById('culture-name').value = "";
                
                if (typeof clearSelectedCell === 'function') clearSelectedCell();
                if (brushState.mode === 'culture') atualizarPincelGenerico(toolOptions, culturasCarregadas, "Espalhar Cultura", "Nenhuma");

            } catch (error) { alert("Erro ao gravar: " + error.message); } finally { btn.innerText = originalText; btn.disabled = false; }
        });

        // --- SUBMISSÃO: RELIGIÃO ---
        document.getElementById('btn-submit-religion')?.addEventListener('click', async (e) => {
            const btn = e.target;
            const originalText = btn.innerText;

            const nome = document.getElementById('religion-name').value;
            const tipo = document.getElementById('religion-type').value;
            const cor = document.getElementById('religion-color').value;
            const originId = document.getElementById('modal-religion-cell-id').innerText;
            
            if (!nome.trim()) return alert("A religião precisa de um nome!");

            const idRelig = nome.trim().toLowerCase().replace(/\s+/g, '_');

            try {
                btn.innerText = "A registar...";
                btn.disabled = true;

                await setDoc(doc(db, "religioes", idRelig), {
                    id: idRelig, nome, tipo, cor, origem: parseInt(originId), criado_em: serverTimestamp()
                });

                if (globalGeoData) {
                    const cell = globalGeoData.features.find(f => String(f.properties.id) === String(originId));
                    if (cell) {
                        cell.properties.religion = idRelig;
                        const orig = originalCellsState.get(cell.properties.id) || {};
                        originalCellsState.set(cell.properties.id, { ...orig, religion: idRelig });
                    }
                }

                alert(`Religião Registada!`);
                document.getElementById('modal-create-religion').style.display = 'none';
                
                await carregarTodasReligioes();
                document.getElementById('religion-name').value = "";
                
                if (typeof clearSelectedCell === 'function') clearSelectedCell();
                if (brushState.mode === 'religion') atualizarPincelGenerico(toolOptions, religioesCarregadas, "Expandir Fé", "Nenhuma");

            } catch (error) { alert("Erro ao gravar: " + error.message); } finally { btn.innerText = originalText; btn.disabled = false; }
        });


        // --- DIFF ENGINE (SALVAR MUNDO) ---
        document.getElementById('btn-save-world')?.addEventListener('click', async (e) => {
            if (!globalGeoData) return alert("O mapa ainda não foi carregado.");

            const btn = e.target;
            const originalText = btn.innerText;
            btn.innerText = "A analisar fronteiras e crenças...";
            btn.disabled = true;

            try {
                const contagemPopulacao = {};
                const celulasParaAtualizar = []; 

                globalGeoData.features.forEach(cell => {
                    const props = cell.properties;
                    const nacaoId = props.nation;
                    const pop = props.population || 0;
                    
                    if (nacaoId && nacaoId !== 'null') {
                        contagemPopulacao[nacaoId] = (contagemPopulacao[nacaoId] || 0) + pop;
                    }

                    const original = originalCellsState.get(props.id);
                    let hasChanged = false;

                    if (!original) {
                        hasChanged = true; 
                    } else if (
                        original.nation !== (props.nation || 'null') ||
                        original.culture !== (props.culture || 0) ||
                        original.religion !== (props.religion || 'null') ||
                        original.height !== props.height ||
                        original.population !== props.population ||
                        original.biome !== (props.biome || 0)
                    ) {
                        hasChanged = true;
                    }

                    if (hasChanged) {
                        celulasParaAtualizar.push(props);
                    }
                });

                if (celulasParaAtualizar.length === 0) {
                    alert("Os batedores não reportaram nenhuma mudança no território.");
                    btn.innerText = originalText;
                    btn.disabled = false;
                    return;
                }

                btn.innerText = `A enviar ${celulasParaAtualizar.length} células...`;

                for (const [id, totalPop] of Object.entries(contagemPopulacao)) {
                    await setDoc(doc(db, "nacoes", id), { populacao: Math.floor(totalPop) }, { merge: true });
                }

                const chunkSize = 450;
                for (let i = 0; i < celulasParaAtualizar.length; i += chunkSize) {
                    const batch = writeBatch(db);
                    const chunk = celulasParaAtualizar.slice(i, i + chunkSize);
                    
                    for (const props of chunk) {
                        batch.set(doc(db, "celulas", String(props.id)), {
                            nation: props.nation || 'null',
                            culture: props.culture || 0,
                            religion: props.religion || 'null',
                            height: props.height,
                            population: props.population,
                            biome: props.biome || 0
                        }, { merge: true });

                        originalCellsState.set(props.id, {
                            nation: props.nation || 'null',
                            culture: props.culture || 0,
                            religion: props.religion || 'null',
                            height: props.height,
                            population: props.population,
                            biome: props.biome || 0
                        });
                    }
                    await batch.commit(); 
                }

                alert(`Sincronização Perfeita! ${celulasParaAtualizar.length} células modificadas.`);

            } catch (error) { 
                console.error("Erro ao sincronizar mapa:", error);
                alert("Falha de comunicação: " + error.message); 
            } finally {
                btn.innerText = originalText;
                btn.disabled = false;
            }
        });
    }
}

onAuthStateChanged(auth, async (user) => {
    if (user) {
        const userDocRef = doc(db, "usuarios", user.uid);
        const userDoc = await getDoc(userDocRef);

        if (userDoc.exists()) {
            const userData = userDoc.data();
            construtorMenuAdmin(userData.is_admin);

            if (userData.nacao_id) renderView('mainMap');
            else renderView('nationSelect');
        }
    } else {
        construtorMenuAdmin(false); 
        renderView('login');
    }
});