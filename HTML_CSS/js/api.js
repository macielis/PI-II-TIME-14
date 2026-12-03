/*
  Arquivo: api.js
  Autor: Gabriel Lara Jurgensen
  Descrição: envia formulários à API e devolve a resposta ou null se houver erro
  Esforço: 1.5h
 */

async function enviarFormulario(formulario, rota, dados) {
 // Evita outro envio enquanto o primeiro está em andamento.
 const botao=formulario.querySelector('button[type="submit"]');
 if(botao.disabled) return null;
 botao.disabled=true; formulario.setAttribute('aria-busy','true');
 try {
  // Envia o corpo em JSON e limita a espera a 15 segundos.
  const resposta=await fetch(rota,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(dados),signal:AbortSignal.timeout(15000)});
  const resultado=await resposta.json();
  // O fetch também recebe respostas HTTP de erro, como 401.
  if(!resposta.ok) throw new Error(resultado.mensagem || resultado.erro || 'Não foi possível concluir a operação.');
  return resultado;
 } catch(error) {
  const mensagem=error.name==='TimeoutError' ? 'O servidor demorou para responder. Tente novamente.' : error instanceof TypeError ? 'Não foi possível conectar ao servidor. Abra a página pelo endereço da API.' : error.message;
  // Usa mostrarMensagemFormulario de validacoes.js para exibir o erro.
  mostrarMensagemFormulario(mensagem,'erro'); return null;
 } finally {botao.disabled=false;formulario.removeAttribute('aria-busy');}
}
