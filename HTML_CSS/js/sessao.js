/*
  Autor: Gabriel Lara Jurgensen
  Descricao: Exibe a identidade confirmada pelo servidor.
  Esforço: 1.5h
*/
async function mostrarSessao() {
  const nome = document.getElementById('sessao-nome');
  try {
    const resposta = await fetch('/sessao');
    if (resposta.status === 401) {
      window.location.replace('/login.html');
      return;
    }
    if (!resposta.ok) throw new Error('Falha ao consultar sessão.');
    const usuario = await resposta.json();
    nome.textContent = usuario.nome;
    document.getElementById('sessao-perfil').textContent =
      usuario.perfil === 'Lider de Projeto' ? 'Líder de Projeto' : usuario.perfil;
    document.getElementById('sessao-avatar').textContent = usuario.nome
      .trim().split(/\s+/).slice(0, 2).map(parte => parte[0]).join('').toUpperCase();
  } catch {
    nome.textContent = 'Sessão indisponível';
  }
}

void mostrarSessao();
