const API_URL = "http://localhost:3000/carros"; 

let chart; 
let todosOsCarros = []; 

// mobile
function initMobileMenu() {
    const navToggle = document.querySelector('.nav-toggle');
    const navList = document.querySelector('.nav-list');

    if (navToggle && navList) {
        navToggle.addEventListener('click', () => {
            navList.classList.toggle('active');
        });
    }
}

// Favoritos
function getFavoritosDoUsuario() {
    if (!usuarioCorrente.id) return [];
    return JSON.parse(localStorage.getItem(`favoritos_${usuarioCorrente.id}`)) || [];
}

function isFavorito(carroId) {
    const favoritos = getFavoritosDoUsuario();
    return favoritos.includes(carroId);
}

function toggleFavorito(carroId) {
    if (!usuarioCorrente.login) {
        alert("Você precisa estar logado para marcar favoritos!");
        return false;
    }
    
    let favoritos = getFavoritosDoUsuario();
    const isFav = favoritos.includes(carroId);

    if (isFav) {
        favoritos = favoritos.filter(id => id !== carroId);
    } else {
        favoritos.push(carroId);
    }

    localStorage.setItem(`favoritos_${usuarioCorrente.id}`, JSON.stringify(favoritos));
    document.dispatchEvent(new Event('favoritoAlterado'));
    
    renderizarCards(null, new URLSearchParams(window.location.search).get('filtro'));
    
    return !isFav;
}

function renderFavoritoIcon(carroId) {
    if (!usuarioCorrente.login) return ''; 
    const isFav = isFavorito(carroId);
    const iconClass = isFav ? 'fa-solid fa-heart' : 'fa-regular fa-heart';

    return `
        <button type="button" class="btn-favorito text-danger" style="border:none; background:transparent; z-index: 10; position: relative;" 
            onclick="manipularFavorito(event, '${carroId}')">
            <i class="${iconClass} fa-lg"></i>
        </button>
    `;
}

function manipularFavorito(event, carroId) {
    event.stopPropagation(); 
    event.preventDefault();
    toggleFavorito(carroId);
}

// Home

async function carregarDadosHome() {
    initMobileMenu();
    try {
        const resp = await fetch(API_URL);
        todosOsCarros = await resp.json();

        carregarCarrossel(todosOsCarros.filter(c => c.destaque === true || c.destaque === 'true'));

        const urlParams = new URLSearchParams(window.location.search);
        const filtro = urlParams.get('filtro');
        renderizarCards(null, filtro);

        carregarGrafico(todosOsCarros);
        setupPesquisa();

    } catch (erro) {
        console.error("Erro ao carregar dados:", erro);
        const grid = document.getElementById("card-list");
        if(grid) grid.innerHTML = `<h3 class="text-white text-center">Erro ao conectar com o JSON Server. Verifique se ele está rodando (json-server --watch db.json).</h3>`;
    }
}

function carregarCarrossel(destaques) {
    const carouselInner = document.getElementById('carousel-items');
    if (!carouselInner) return;

    carouselInner.innerHTML = ''; 
    if (destaques.length === 0) {
         carouselInner.innerHTML = `<div class="p-5 text-center text-white">Nenhum destaque encontrado.</div>`;
         return;
    }

    destaques.forEach((carro, index) => {
        const activeClass = index === 0 ? 'active' : '';
        carouselInner.innerHTML += `
            <div class="carousel-item ${activeClass}">
                <a href="detalhe.html?id=${carro.id}">
                    <img src="${carro.imagem}" class="d-block w-100" style="height: 400px; object-fit: cover;" alt="${carro.titulo}">
                    <div class="carousel-caption d-none d-md-block bg-dark bg-opacity-75 rounded">
                        <h5>${carro.titulo}</h5>
                        <p>${carro.descricao}</p>
                    </div>
                </a>
            </div>`;
    });
}

function renderizarCards(termoPesquisa = null, filtro = null) {
    const cardGrid = document.getElementById("card-list");
    if (!cardGrid) return;

    let carrosFiltrados = todosOsCarros;

    if (filtro === 'favoritos' && usuarioCorrente.login) {
        const favoritosIds = getFavoritosDoUsuario();
        carrosFiltrados = carrosFiltrados.filter(carro => favoritosIds.includes(carro.id));
        const titulo = document.getElementById('titulo-catalogo');
        if(titulo) titulo.textContent = 'Meus Favoritos';
    }

    if (termoPesquisa) {
        carrosFiltrados = carrosFiltrados.filter(c => 
            c.titulo.toLowerCase().includes(termoPesquisa) || 
            c.descricao.toLowerCase().includes(termoPesquisa)
        );
    }

    cardGrid.innerHTML = ''; 
    if (carrosFiltrados.length === 0) {
        cardGrid.innerHTML = `<p class="text-white text-center w-100">Nenhum veículo encontrado.</p>`;
        return;
    }

    carrosFiltrados.forEach(carro => {
        const favIcon = renderFavoritoIcon(carro.id);
        cardGrid.innerHTML += `
            <div class="card h-100">
                <div onclick="window.location.href='detalhe.html?id=${carro.id}'" style="cursor:pointer">
                    <img src="${carro.imagem}" alt="${carro.titulo}" class="card-img">
                </div>
                <div class="card-body d-flex flex-column">
                    <div class="d-flex justify-content-between align-items-center mb-2">
                        <h3 class="h5 m-0 text-truncate" title="${carro.titulo}">${carro.titulo}</h3>
                        ${favIcon}
                    </div>
                    <p class="flex-grow-1">${carro.descricao}</p>
                    <div class="mt-3">
                        <a href="detalhe.html?id=${carro.id}" class="btn btn-sm btn-primary w-100">Ver Detalhes</a>
                    </div>
                </div>
            </div>`;
    });
}

function setupPesquisa() {
    const input = document.getElementById('input-pesquisa');
    const btnLimpar = document.getElementById('btn-limpar-pesquisa');
    
    if(input) {
        input.addEventListener('keyup', (e) => {
            renderizarCards(e.target.value.toLowerCase());
        });
        if(btnLimpar) {
            btnLimpar.addEventListener('click', () => {
                input.value = "";
                renderizarCards(null);
            });
        }
    }
}

// Grafico
 
function carregarGrafico(carros) {
    const ctx = document.getElementById('myChart');
    if(!ctx) return;

    const contagem = {};
    carros.forEach(c => { contagem[c.categoria] = (contagem[c.categoria] || 0) + 1; });

    if (chart) chart.destroy();
    chart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: Object.keys(contagem),
            datasets: [{
                label: 'Veículos por Categoria',
                data: Object.values(contagem),
                backgroundColor: '#B0B0B0',
                borderColor: 'rgba(255, 255, 255, 0.1)',
                borderWidth: 1
            }]
        },
        options: { 
            responsive: true, 
            plugins: { legend: { display: false } },
            scales: {
                y: { beginAtZero: true, ticks: { color: 'white' } },
                x: { ticks: { color: 'white' } }
            }
        }
    });
}

/* CRUD (cadastro.html) */
async function loadCrudList() {
    const tbody = document.getElementById('crud-table-body');
    if(!tbody) return;
    
    try {
        const resp = await fetch(API_URL);
        const carros = await resp.json();
        tbody.innerHTML = '';
        
        carros.forEach(carro => {
            tbody.innerHTML += `
                <tr>
                    <td>${carro.titulo}</td>
                    <td>${carro.categoria}</td>
                    <td>
                        <button class="btn btn-sm btn-primary" onclick="editItem('${carro.id}')"><i class="bi bi-pencil"></i> Editar</button>
                        <button class="btn btn-sm btn-danger" onclick="deleteCarro('${carro.id}')"><i class="bi bi-trash"></i> Excluir</button>
                    </td>
                </tr>`;
        });
    } catch (e) {
        console.error("Erro ao carregar lista CRUD", e);
    }
}

const formCarro = document.getElementById('formCarro');
if(formCarro) {
    formCarro.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const id = document.getElementById("carroId").value;
        const titulo = document.getElementById("titulo").value;
        const categoria = document.getElementById("categoria").value;
        const imagem = document.getElementById("imagem").value;
        const descricao = document.getElementById("descricao").value;
        const conteudo = document.getElementById("conteudo").value;
        
        const destaque = document.getElementById("carroDestaque").value || false;
        const favorito = document.getElementById("carroFavorito").value || false;

        const carroData = {
            titulo, categoria, imagem, descricao, conteudo, destaque, favorito
        };
        
        await saveCarro(carroData, id);
    });
}

async function saveCarro(carroData, id = "") {
    const method = id ? 'PUT' : 'POST';
    const url = id ? `${API_URL}/${id}` : API_URL;
    
    try {
        const response = await fetch(url, {
            method: method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(carroData)
        });
        
        if(response.ok) {
            alert("Salvo com sucesso!");
            resetForm();
            loadCrudList();
        } else {
            alert("Erro ao salvar.");
        }
    } catch (error) {
        console.error(error);
        alert("Erro de conexão com a API.");
    }
}

async function deleteCarro(id) {
    if(confirm("Tem certeza que deseja excluir este veículo?")) {
        try {
            await fetch(`${API_URL}/${id}`, { method: "DELETE" });
            loadCrudList();
        } catch (e) {
            alert("Erro ao excluir.");
        }
    }
}

async function editItem(id) {
    try {
        const resp = await fetch(`${API_URL}/${id}`);
        const carro = await resp.json();
        
        document.getElementById("carroId").value = carro.id;
        document.getElementById("titulo").value = carro.titulo;
        document.getElementById("categoria").value = carro.categoria;
        document.getElementById("imagem").value = carro.imagem;
        document.getElementById("descricao").value = carro.descricao;
        document.getElementById("conteudo").value = carro.conteudo;
        
        document.getElementById("carroDestaque").value = carro.destaque;
        document.getElementById("carroFavorito").value = carro.favorito;
        
        document.getElementById("btn-submit").textContent = "Atualizar Veículo";
        document.getElementById("btn-submit").classList.remove("botao-enviar");
        document.getElementById("btn-submit").classList.add("btn", "btn-warning", "w-100");
        
        const btnCancel = document.getElementById("btn-cancelar");
        if(btnCancel) btnCancel.classList.remove("d-none");
        
        document.getElementById("form-adicionar").scrollIntoView({ behavior: 'smooth' });

    } catch (e) {
        console.error("Erro ao buscar item para edição", e);
    }
}

function resetForm() {
    document.getElementById("formCarro").reset();
    document.getElementById("carroId").value = "";
    document.getElementById("btn-submit").textContent = "Salvar Veículo";
    
    const btn = document.getElementById("btn-submit");
    btn.className = "botao-enviar";
    
    const btnCancel = document.getElementById("btn-cancelar");
    if(btnCancel) btnCancel.classList.add("d-none");
}