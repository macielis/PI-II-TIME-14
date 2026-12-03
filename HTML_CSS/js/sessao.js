/*
  Autor: Gabriel Lara Jurgensen
  Descricao: Exibe a identidade confirmada pelo servidor.
  Esforço: 1.5h
*/

// Mostra os elementos marcados com data-perfis="Perfil1,Perfil2" somente para esses perfis. Eles começam escondidos (atributo hidden) no HTML.
// Atribuição: Ramiro Alexander Sempertegui Rodas

function aplicarPerfil(usuario) {
  document.querySelectorAll('[data-perfis]').forEach(elemento => {
    const permitidos = elemento.dataset.perfis.split(',').map(perfil => perfil.trim());
    elemento.hidden = !permitidos.includes(usuario.perfil);
  });
}

// -----------------------------------------------------------------

async function mostrarSessao() {
  const nome = document.getElementById('sessao-nome');
  try {
    // Consulta GET /sessao, rota definida em autenticacao.ts.
    const resposta = await fetch('/sessao');
    if (resposta.status === 401) {
      window.location.replace('/login.html');
      return undefined;
    }
    if (!resposta.ok) throw new Error('Falha ao consultar sessão.');
    const usuario = await resposta.json();
    nome.textContent = usuario.nome;
    document.getElementById('sessao-perfil').textContent =
      usuario.perfil === 'Lider de Projeto' ? 'Líder de Projeto' : usuario.perfil;
    // Monta o avatar com as iniciais das duas primeiras partes do nome.
    document.getElementById('sessao-avatar').textContent = usuario.nome
      .trim().split(/\s+/).slice(0, 2).map(parte => parte[0]).join('').toUpperCase();
    aplicarPerfil(usuario);
    return usuario;
  } catch {
    nome.textContent = 'Sessão indisponível';
    return undefined;
  }
}

// Outros scripts da página aguardam o usuário com: await window.sessaoPronta
window.sessaoPronta = mostrarSessao();
