// js/app.js
import { auth, db } from './database.js';
import { Views } from './views.js';

import { 
    renderizarMapaAdmin, brushState, viewState, updateMapVisuals, 
    layersState, updateLayerVisibility, updateDynamicNationColors, 
    globalGeoData 
} from './map.js';

import { 
    signInWithEmailAndPassword, createUserWithEmailAndPassword, 
    onAuthStateChanged, sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/10.0.0/firebase-auth.js";

import { 
    doc, getDoc, setDoc, collection, getDocs, serverTimestamp 
} from "https://www.gstatic.com/firebasejs/10.0.0/firebase-firestore.js";

const appContainer = document.getElementById('app-container');
const mainNav = document.getElementById('main-nav');

let nacoesCarregadas = [];

// VARIÁVEL DE ESTADO DE AÇÃO DO MENU LATERAL
// Define o que deve acontecer quando o utilizador clicar numa célula no mapa
let pendingMapAction = null; 

function renderView(viewName) {
    if (!Views[viewName]) return;
    appContainer.innerHTML = Views[viewName];

    const telasSemMenu = ['login', 'signup', 'forgotPassword', 'nationSelect'];
    if (telasSemMenu.includes(viewName)) {
        mainNav.classList.add('hidden');
    } else {
        mainNav.classList.remove('hidden');
    }

    setupEventListeners(viewName);

    if (viewName === 'adminPanel') {
        carregarTodasNacoes().then(() => {
            setTimeout(() => { renderizarMapaAdmin('admin-map-render'); }, 100);
        });
    }
}

window.changeView = (viewName) => renderView(viewName);

// --- CONSTRUTOR DINÂMICO DO MENU DE ADMIN ---
function construtorMenuAdmin(isAdmin) {
    const adminMenuId = 'nav-section-admin';
    const menuExistente = document.getElementById(adminMenuId);
    if (menuExistente) menuExistente.remove();

    if (isAdmin) {
        // Criação dinâmica da secção do Administrador no menu esquerdo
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

        // LIGAR OS EVENTOS DO MENU LATERAL
        
        // Ações que requerem seleção de célula no mapa
        document.getElementById('menu-fundar-estado').addEventListener('click', (e) => {
            e.preventDefault();
            renderView('adminPanel');
            brushState.mode = 'inspect';
            pendingMapAction = 'state';
            alert("MODO FUNDAÇÃO: Selecione a célula no mapa que servirá como CAPITAL do Estado.");
        });

        document.getElementById('menu-fundar-cidade').addEventListener('click', (e) => {
            e.preventDefault();
            renderView('adminPanel');
            brushState.mode = 'inspect';
            pendingMapAction = 'city';
            alert("MODO FUNDAÇÃO: Selecione a célula no mapa onde o BURGO será erguido.");
        });

        // Ações diretas (Não precisam do mapa imediatamente)
        document.getElementById('menu-criar-cultura').addEventListener('click', (e) => {
            e.preventDefault();
            renderView('adminPanel');
            document.getElementById('modal-create-culture').style.display = 'flex';
        });

        document.getElementById('menu-criar-religiao').addEventListener('click', (e) => {
            e.preventDefault();
            renderView('adminPanel');
            document.getElementById('modal-create-religion').style.display = 'flex';
        });

        document.getElementById('menu-editor-mapa').addEventListener('click', (e) => {
            e.preventDefault();
            pendingMapAction = null;
            renderView('adminPanel');
        });
    }
}

async function carregarTodasNacoes() {
    try {
        const querySnapshot = await getDocs(collection(db, "nacoes"));
        const coresObj = {};
        nacoesCarregadas = []; 

        querySnapshot.forEach((doc) => {
            const data = doc.data();
            coresObj[data.id] = data.cor;
            nacoesCarregadas.push(data);
        });

        updateDynamicNationColors(coresObj);
    } catch (error) {
        console.error("Erro ao sincronizar nações:", error);
    }
}

function atualizarPincelDeNacoes(toolOptions) {
    let optionsHtml = `
        <label style="font-size: 0.85rem;">Escolha a Nação para Expandir:</label>
        <select id="sub-tool-value" style="width: 100%; padding: 8px; margin-top: 5px; border-radius: 4px;">
            <option value="null">Nenhuma (Terra Livre)</option>
    `;

    nacoesCarregadas.forEach((nacao) => {
        optionsHtml += `<option value="${nacao.id}">${nacao.nome}</option>`;
    });

    optionsHtml += `</select>`;
    toolOptions.innerHTML = optionsHtml;

    const select = document.getElementById('sub-tool-value');
    brushState.value = select.value;
    select.addEventListener('change', (e) => brushState.value = e.target.value);
}

// NOVO: Função que constrói a vista de Seleção de Jogador a partir do Firebase
async function carregarNacoesParaSelecao() {
    const container = document.getElementById('nations-list-container');
    if (!container) return;

    try {
        const querySnapshot = await getDocs(collection(db, "nacoes"));
        
        if (querySnapshot.empty) {
            container.innerHTML = `<p style="color: var(--text-secondary);">O Arquiteto ainda não forjou nenhum Estado. Aguarde a fundação do mundo.</p>`;
            return;
        }

        let html = '';
        querySnapshot.forEach(doc => {
            const nacao = doc.data();
            html += `
                <div class="card" style="flex: 1; min-width: 250px; text-align: center; border-top: 4px solid ${nacao.cor}; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                    <h3>${nacao.forma} ${nacao.nome}</h3>
                    <p style="color: var(--text-secondary); font-size: 0.85rem;">População: ${nacao.populacao || 0} hab.</p>
                    <p style="color: var(--text-secondary); font-size: 0.85rem; margin-bottom: 15px;">Cultura: ${nacao.cultura} | Religião: ${nacao.religiao}</p>
                    <button class="btn-select-nation" data-id="${nacao.id}" style="width: 100%; background-color: ${nacao.cor}; color: #fff; border: none; padding: 10px; border-radius: 4px; cursor: pointer; font-weight: bold;">
                        Assumir Trono
                    </button>
                </div>
            `;
        });
        
        container.innerHTML = html;

        // Adiciona evento aos botões gerados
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

    } catch (error) {
        container.innerHTML = `<p style="color: red;">Erro ao carregar os arquivos imperiais: ${error.message}</p>`;
    }
}
function setupEventListeners(viewName) {
    if (viewName === 'login') {
            document.getElementById('btn-entrar')?.addEventListener('click', async () => {
                const email = document.getElementById('login-email').value;
                const pass = document.getElementById('login-password').value;
                try { await signInWithEmailAndPassword(auth, email, pass); } 
                catch (error) { alert("Falha no acesso: " + error.message); }
            });
            document.getElementById('go-to-signup')?.addEventListener('click', (e) => { e.preventDefault(); renderView('signup'); });
            document.getElementById('go-to-forgot')?.addEventListener('click', (e) => { e.preventDefault(); renderView('forgotPassword'); });
        }
    
        if (viewName === 'signup') {
            document.getElementById('btn-cadastrar')?.addEventListener('click', async () => {
                const email = document.getElementById('signup-email').value;
                const pass = document.getElementById('signup-password').value;
                const username = document.getElementById('signup-username').value;
                if (!username) return alert("Escolha um nome de guerra!");
    
                try {
                    const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
                    await setDoc(doc(db, "usuarios", userCredential.user.uid), {
                        usuario: username, data_registro: serverTimestamp(), nacao_id: null, is_admin: false
                    });
                } catch (error) { alert("Erro no alistamento: " + error.message); }
            });
            document.getElementById('go-to-login')?.addEventListener('click', (e) => { e.preventDefault(); renderView('login'); });
        }
    
        if (viewName === 'forgotPassword') {
            document.getElementById('btn-recuperar')?.addEventListener('click', async () => {
                const email = document.getElementById('forgot-email').value;
                try {
                    await sendPasswordResetEmail(auth, email);
                    alert("Instruções enviadas.");
                    renderView('login');
                } catch (error) { alert("Erro: " + error.message); }
            });
            document.getElementById('go-to-login-from-forgot')?.addEventListener('click', (e) => { e.preventDefault(); renderView('login'); });
        }
    
        // --- SELEÇÃO DE NAÇÃO ---
        if (viewName === 'nationSelect') {
            carregarNacoesParaSelecao();
        }

    if (viewName === 'adminPanel') {
        
        // Controlos Básicos do Editor de Mapa
        document.getElementById('view-mode')?.addEventListener('change', (e) => { viewState.mode = e.target.value; updateMapVisuals(); });
        document.getElementById('check-rivers')?.addEventListener('change', (e) => { layersState.rivers = e.target.checked; updateLayerVisibility(); });
        document.getElementById('check-routes')?.addEventListener('change', (e) => { layersState.routes = e.target.checked; updateLayerVisibility(); });

        const intensitySlider = document.getElementById('brush-intensity');
        const intensityVal = document.getElementById('intensity-val');
        intensitySlider?.addEventListener('input', (e) => {
            const val = parseInt(e.target.value);
            brushState.intensity = val;
            intensityVal.innerText = val;
        });

        const toolSelect = document.getElementById('tool-mode');
        const toolOptions = document.getElementById('tool-options');

        toolSelect?.addEventListener('change', async (e) => {
            brushState.mode = e.target.value;
            pendingMapAction = null; // Cancela qualquer ação pendente do menu lateral ao mudar de ferramenta
            
            if (brushState.mode === 'nation') atualizarPincelDeNacoes(toolOptions);
            else if (brushState.mode === 'biome') {
                toolOptions.innerHTML = `
                    <label style="font-size: 0.85rem;">Bioma:</label>
                    <select id="sub-tool-value" style="width: 100%; padding: 8px; margin-top: 5px;">
                        <option value="0">Marinho</option>
                        <option value="1">Deserto Quente</option>
                        <option value="4">Pradaria</option>
                        <option value="6">Floresta Decídua</option>
                        <option value="9">Taiga</option>
                        <option value="11">Geleira</option>
                    </select>
                `;
                brushState.value = "4";
                document.getElementById('sub-tool-value').addEventListener('change', (ev) => brushState.value = ev.target.value);
            }
            else toolOptions.innerHTML = `<p style="font-size: 0.85rem; color: var(--text-secondary);">Ajuste a intensidade acima para esculpir.</p>`;
        });

        // --- GESTOR DE EVENTOS: CLIQUE NO MAPA ---
        // Ouve o evento despachado pelo map.js e decide que formulário abrir
        window.addEventListener('mapCellSelected', (e) => {
            const cellId = e.detail;
            
            if (pendingMapAction === 'state') {
                document.getElementById('modal-state-cell-id').innerText = cellId;
                document.getElementById('modal-create-state').style.display = 'flex';
                pendingMapAction = null; // Consome a ação
            } 
            else if (pendingMapAction === 'city') {
                document.getElementById('modal-city-cell-id').innerText = cellId;
                document.getElementById('modal-create-city').style.display = 'flex';
                pendingMapAction = null;
            }
        });

        // Fechar todos os modais ao clicar no [X] ou fora deles
        document.querySelectorAll('.btn-close-modal').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.target.closest('.modal-overlay').style.display = 'none';
            });
        });
        
        window.addEventListener('click', (event) => { 
            if (event.target.classList.contains('modal-overlay')) {
                event.target.style.display = 'none';
            }
        });

        // --- SUBMISSÕES DE DADOS PARA O FIREBASE ---

        // 1. Estado
        document.getElementById('btn-submit-state')?.addEventListener('click', async () => {
            const nome = document.getElementById('state-name').value;
            const forma = document.getElementById('state-form').value;
            const cultura = document.getElementById('state-culture').value || 'Nativa';
            const religiao = document.getElementById('state-religion').value || 'Desconhecida';
            const cor = document.getElementById('state-color').value;
            const capitalId = document.getElementById('modal-state-cell-id').innerText;
            
            if (!nome.trim()) return alert("O decreto precisa de um nome!");

            const idNacao = nome.trim().toLowerCase().replace(/\s+/g, '_');

            try {
                await setDoc(doc(db, "nacoes", idNacao), {
                    id: idNacao, nome, forma, cultura, religiao, cor,
                    capital: capitalId, populacao: 0, criado_em: serverTimestamp()
                });

                alert(`Decreto oficializado! O ${forma} de ${nome} foi fundado.`);
                document.getElementById('modal-create-state').style.display = 'none';
                
                await carregarTodasNacoes();
                if (brushState.mode === 'nation') atualizarPincelDeNacoes(toolOptions);

            } catch (error) { alert("Erro ao gravar: " + error.message); }
        });

        // 2. Cidades, Culturas, e Religiões (Preparadas para expansão futura de Firestore)
        document.getElementById('btn-submit-city')?.addEventListener('click', () => {
            alert("A base de dados para burgos será erguida brevemente.");
            document.getElementById('modal-create-city').style.display = 'none';
        });
        document.getElementById('btn-submit-culture')?.addEventListener('click', () => {
            alert("Cultura registada.");
            document.getElementById('modal-create-culture').style.display = 'none';
        });
        document.getElementById('btn-submit-religion')?.addEventListener('click', () => {
            alert("Fé registada.");
            document.getElementById('modal-create-religion').style.display = 'none';
        });

        // --- SALVAR MUNDO ---
        document.getElementById('btn-save-world')?.addEventListener('click', async () => {
            if (!globalGeoData) return alert("O mapa ainda não foi carregado.");
            const contagemPopulacao = {};

            globalGeoData.features.forEach(cell => {
                const nacaoId = cell.properties.nation;
                const pop = cell.properties.population || 0;
                if (nacaoId && nacaoId !== 'null') {
                    if (!contagemPopulacao[nacaoId]) contagemPopulacao[nacaoId] = 0;
                    contagemPopulacao[nacaoId] += pop;
                }
            });

            try {
                for (const [id, totalPop] of Object.entries(contagemPopulacao)) {
                    await setDoc(doc(db, "nacoes", id), { populacao: Math.floor(totalPop) }, { merge: true });
                }
                alert("Mundo salvo! As populações foram atualizadas de acordo com a demografia do território.");
            } catch (error) { console.error("Erro ao salvar:", error); }
        });
    }
}

onAuthStateChanged(auth, async (user) => {
    if (user) {
        const userDocRef = doc(db, "usuarios", user.uid);
        const userDoc = await getDoc(userDocRef);

        if (userDoc.exists()) {
            const userData = userDoc.data();
            
            // Injeta o menu lateral dinamicamente consoante as permissões
            construtorMenuAdmin(userData.is_admin);

            if (userData.nacao_id) renderView('mainMap');
            else renderView('nationSelect');
        }
    } else {
        construtorMenuAdmin(false); // Limpa o menu ao sair
        renderView('login');
    }
});