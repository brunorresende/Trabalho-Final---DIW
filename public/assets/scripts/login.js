const USER_API_URL = "http://localhost:3000/usuarios"; 
const LOGIN_URL = "login.html";

var usuarioCorrente = {};

function initLoginApp() {
    usuarioCorrente = JSON.parse(sessionStorage.getItem('usuarioCorrente')) || {};
}

initLoginApp();

function generateUUID() { 
    var d = new Date().getTime();
    var d2 = (performance && performance.now && (performance.now() * 1000)) || 0;
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        var r = Math.random() * 16;
        if (d > 0) {
            r = (d + r) % 16 | 0;
            d = Math.floor(d / 16);
        } else {
            r = (d2 + r) % 16 | 0;
            d2 = Math.floor(d2 / 16);
        }
        return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
}


/**
 * Tenta fazer login com o usuário e senha fornecidos.
 * @param {string} login
 * @param {string} senha
 * @returns {Promise<boolean>}
 */
async function loginUser(login, senha) {
    try {
        const response = await fetch(USER_API_URL);
        const db_usuarios = await response.json();

        for (let usuario of db_usuarios) {
            if (usuario.login === login && usuario.senha === senha) {

                usuarioCorrente = { 
                    id: usuario.id, 
                    login: usuario.login, 
                    nome: usuario.nome, 
                    admin: usuario.admin || false 
                };
                
                sessionStorage.setItem('usuarioCorrente', JSON.stringify(usuarioCorrente));
                return true;
            }
        }
        return false;
    } catch (error) {
        console.error('Erro ao conectar com o JSON Server para login:', error);
        alert('Erro de conexão ao tentar fazer login. Verifique o JSON Server.');
        return false;
    }
}


function logoutUser() {
    usuarioCorrente = {};
    sessionStorage.setItem('usuarioCorrente', JSON.stringify(usuarioCorrente));
    window.location = LOGIN_URL;
}


async function addUser(nome, login, senha, email) {
    
    const currentUsersResponse = await fetch(USER_API_URL);
    const currentUsers = await currentUsersResponse.json();
    if (currentUsers.some(u => u.login === login)) {
        alert("Erro: O login de usuário informado já existe.");
        return false;
    }

    let newId = generateUUID();
    let usuario = { 
        "id": newId, 
        "login": login, 
        "senha": senha, 
        "nome": nome, 
        "email": email,
        "admin": false
    };

    try {
        const response = await fetch(USER_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(usuario),
        });

        if (!response.ok) throw new Error("Falha ao adicionar usuário");

        console.log("Usuário inserido com sucesso:", usuario.login);
        return true;

    } catch (error) {
        console.error('Erro ao inserir usuário via API JSONServer:', error);
        alert('Erro ao cadastrar novo usuário.');
        return false;
    }
}