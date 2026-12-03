/*
  Arquivo: login.js
  Autor: Gabriel Lara Jurgensen
  Descrição: validações da tela de login (campos obrigatórios,
  formato de e-mail e tamanho da senha).
  Esforço: 1h
 */

const formLogin = document.getElementById('form-login');
const campoEmail = document.getElementById('campo-email');
const campoSenha = document.getElementById('campo-senha');

// Exige uma senha preenchida com até 72 bytes, o limite do bcrypt.
function validarSenhaLogin(valor) {
  if (!valor) return 'Informe sua senha.';
  if (new TextEncoder().encode(valor).length > 72) return 'Senha longa demais.';
  return '';
}

// Valida ao sair do campo e limpa o erro ao digitar.
campoEmail.addEventListener('blur', () => validarCampo(campoEmail, validarEmail));
campoSenha.addEventListener('blur', () => validarCampo(campoSenha, validarSenhaLogin));
campoEmail.addEventListener('input', () => limparErro(campoEmail));
campoSenha.addEventListener('input', () => limparErro(campoSenha));

// Impede o envio enquanto houver dados inválidos
formLogin.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  limparMensagemFormulario();

  const usuarioOk = validarCampo(campoEmail, validarEmail);
  const senhaOk = validarCampo(campoSenha, validarSenhaLogin);

  if (!usuarioOk || !senhaOk) {
    // Volta ao primeiro campo com erro
    (usuarioOk ? campoSenha : campoEmail).focus();
    return;
  }

  // api.js envia as credenciais ao POST /login de autenticacao.ts.
  const usuario = await enviarFormulario(formLogin, '/login', {
    email: campoEmail.value.trim(), senha: campoSenha.value
  });
  if (!usuario) return;
  campoSenha.value = '';
  window.location.assign('/dashboard.html');
});
