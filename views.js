// js/views.js

export const Views = {
    login: `
        <div class="centered-view">
            <div class="brand-logo">LW</div>
            <div class="card auth-card-imposing">
                <input type="email" placeholder="E-mail" id="login-email">
                <input type="password" placeholder="Palavra-passe" id="login-password">
                <button id="btn-entrar" style="width: 100%;">Entrar no Comando</button>
                <div class="auth-links">
                    <a href="#" id="go-to-forgot">Recuperar palavra-passe</a>
                    <a href="#" id="go-to-signup">Criar nova conta</a>
                </div>
            </div>
        </div>
    `,
    
    forgotPassword: `
        <div class="centered-view">
            <div class="brand-logo">LW</div>
            <h1 class="brand-title" style="margin-bottom: 2rem;">Recuperar Acesso</h1>
            <div class="card auth-card-imposing">
                <p style="text-align: center; color: var(--text-secondary); margin-bottom: 20px; font-size: 0.9rem;">
                    Informe o seu e-mail de registo. Enviaremos as instruções.
                </p>
                <input type="email" placeholder="E-mail" id="forgot-email">
                <button id="btn-recuperar" style="width: 100%;">Enviar Instruções</button>
                <div class="auth-links" style="justify-content: center; margin-top: 20px;">
                    <a href="#" id="go-to-login-from-forgot">Retornar ao Acampamento (Login)</a>
                </div>
            </div>
        </div>
    `,

    signup: `
        <div class="centered-view">
            <div class="brand-logo">LW</div>
            <h1 class="brand-title" style="margin-bottom: 2rem;">Novo Comandante</h1>
            <div class="card auth-card-imposing">
                <input type="text" placeholder="Nome de Utilizador" id="signup-username">
                <input type="email" placeholder="E-mail" id="signup-email">
                <input type="password" placeholder="Palavra-passe" id="signup-password">
                <button id="btn-cadastrar" style="width: 100%;">Alistar-se</button>
                <div class="auth-links" style="justify-content: center; margin-top: 20px;">
                    <a href="#" id="go-to-login">Já possui uma patente? (Login)</a>
                </div>
            </div>
        </div>
    `,

    nationSelect: `
        <div class="centered-view" style="max-width: 900px; width: 100%;">
            <h1 class="brand-title" style="margin-bottom: 2rem; font-size: 2.5rem; text-align: center;">Escolha a sua Bandeira</h1>
            <div id="nations-list-container" style="display: flex; gap: 20px; flex-wrap: wrap; justify-content: center; width: 100%;">
                <p style="color: var(--text-secondary);">A consultar arquivos imperiais...</p>
            </div>
        </div>
    `,

    mainMap: `
        <div style="display: flex; height: 100%; align-items: center; justify-content: center; color: var(--text-secondary);">
            <div class="card" style="text-align: center;">
                <h2>O Mundo de Combreux</h2>
                <p>O mapa de jogo será carregado aqui brevemente.</p>
            </div>
        </div>
    `,

    adminPanel: `
        <div class="admin-view" style="display: flex; height: 100%; gap: 20px; position: relative;">
            
            <div class="map-container card" style="flex: 3; display: flex; flex-direction: column;">
                <h2 style="margin-bottom: 16px; color: var(--accent-color);">Forja do Mundo (Modo Deus)</h2>
                <div id="admin-map-render" style="flex: 1; background: #cce7ff; border-radius: 8px; border: 1px solid var(--border-color); overflow: hidden; position: relative;">
                </div>
            </div>

            <div class="admin-tools card" style="flex: 1; min-width: 320px; overflow-y: auto;">
                
                <div style="margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1px solid var(--border-color);">
                    <label style="font-weight: 600; font-size: 0.9rem; display: block; margin-bottom: 8px;">Visualização do Mapa:</label>
                    <select id="view-mode" style="width: 100%; padding: 10px; border-radius: 8px; border: 1px solid var(--border-color); background-color: var(--bg-color);">
                        <option value="political">👑 Mapa Político (Territórios)</option>
                        <option value="culture">🎭 Mapa Cultural</option> <option value="heightmap">⛰️ Heightmap (Relevo)</option>
                        <option value="biomes">🌿 Mapa de Biomas</option>
                        <option value="demographic">👥 Mapa Demográfico</option>
                    </select>
                </div>

                <div style="margin-bottom: 24px; padding: 12px; background: var(--bg-color); border-radius: 8px; border: 1px solid var(--border-color);">
                    <label style="font-weight: 600; font-size: 0.85rem; display: block; margin-bottom: 10px;">Exibir Camadas:</label>
                    <div style="display: flex; flex-direction: column; gap: 8px;">
                        <label style="font-size: 0.85rem; display: flex; align-items: center; gap: 8px; cursor: pointer;">
                            <input type="checkbox" id="check-rivers" checked> 🌊 Rios
                        </label>
                        <label style="font-size: 0.85rem; display: flex; align-items: center; gap: 8px; cursor: pointer;">
                            <input type="checkbox" id="check-routes" checked> 🛣️ Rotas/Estradas
                        </label>
                        <label style="font-size: 0.85rem; display: flex; align-items: center; gap: 8px; cursor: pointer;">
                            <input type="checkbox" id="check-burgs" checked> 🏰 Cidades (Burgos)
                        </label>
                    </div>
                </div>

                <h3>Ferramentas de Pincel</h3>
                <div style="margin-bottom: 16px;">
                    <label style="font-weight: 600; font-size: 0.9rem; display: block; margin-bottom: 8px;">Modo Ativo:</label>
                    <select id="tool-mode" style="width: 100%; padding: 10px; border-radius: 8px; border: 1px solid var(--border-color); background-color: var(--bg-color);">
                        <option value="inspect">🔍 Inspecionar (Clicar p/ Selecionar)</option>
                        <option value="elevate">⛰️ Elevar Terreno (+)</option>
                        <option value="lower">🕳️ Rebaixar Terreno (-)</option>
                        <option value="nation">🚩 Pintar Nação</option>
                        <option value="biome">🍃 Pintar Bioma</option>
                        <option value="population">👪 Editar População</option>
                    </select>
                </div>

                <div id="intensity-container" style="margin-bottom: 16px;">
                    <label style="font-weight: 500; font-size: 0.85rem; display: flex; justify-content: space-between;">
                        <span>Força da Alteração:</span>
                        <span id="intensity-val" style="color: var(--accent-color); font-weight: bold;">20</span>
                    </label>
                    <input type="range" id="brush-intensity" min="1" max="500" value="20" style="width: 100%; margin-top: 8px;">
                </div>

                <div id="tool-options" style="background: var(--bg-color); padding: 16px; border-radius: 8px; border: 1px solid var(--border-color); margin-bottom: 24px;">
                    <p style="font-size: 0.85rem; color: var(--text-secondary);">Modo Inspecionar ativo. Clique numa célula para a selecionar.</p>
                </div>

                <h3>Gestão do Servidor</h3>
                <button id="btn-save-world" style="width: 100%; margin-bottom: 24px; background-color: #10b981; color: white; border: none; font-weight: bold; padding: 12px; border-radius: 8px;">
                    💾 Guardar Mundo e Calcular Censos
                </button>

                <h3>Dados da Célula</h3>
                <div id="cell-live-info" style="font-size: 0.85rem; background: #fff; padding: 12px; border-radius: 8px; border: 1px solid var(--border-color); min-height: 80px;">
                    Passe o rato sobre o mapa.
                </div>
            </div>
        </div>
    `
};