'use strict';
const $ = (id) => document.getElementById(id);
let atual = null;

function desenhar(digitos) {
  const { barras, total } = Boleto.itf(digitos);
  const svg = $('barras');
  svg.setAttribute('viewBox', `0 0 ${total} 51`);
  svg.replaceChildren(...barras.map(([x, w]) => {
    const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    r.setAttribute('x', x); r.setAttribute('width', w); r.setAttribute('height', 51);
    return r;
  }));
}

// Enquanto a pessoa digita, código incompleto mostra só o contador, sem erro.
function atualizar(digitando) {
  const texto = $('codigo').value.trim();
  atual = null;
  $('erro').textContent = '';
  $('aviso').textContent = '';
  const numeros = texto.replace(/\D/g, '');
  const esperado = numeros[0] === '8' ? 48 : 47;
  $('contador').textContent = numeros ? `${numeros.length} de ${esperado}` : '';
  $('vazio').hidden = false;
  $('resultado').hidden = true;
  if (!texto) return;
  try {
    atual = Boleto.ler(texto);
  } catch (e) {
    const incompleto = numeros.length < esperado && !/[^\d\s.\-]/.test(texto);
    if (!(digitando && incompleto)) $('erro').textContent = e.message;
    return;
  }
  $('rotulo').textContent = atual.tipo === 'banco' ? 'Banco emissor' : 'Tipo de conta';
  $('emissor').textContent = atual.emissor;
  $('vencimento').textContent = Boleto.formatarData(atual.vencimento);
  $('valor').textContent = Boleto.formatarValor(atual.centavos);
  $('linha').textContent = atual.linha;
  const h = new Date();
  $('vencido').hidden = !(atual.vencimento && atual.vencimento.getTime() < Date.UTC(h.getFullYear(), h.getMonth(), h.getDate()));
  desenhar(atual.barras);
  $('vazio').hidden = true;
  $('resultado').hidden = false;
}

$('codigo').addEventListener('input', () => atualizar(true));
$('codigo').addEventListener('blur', () => { if (!atual) atualizar(false); });
$('baixar').addEventListener('click', () => {
  if (!atual) return;
  // Tipo genérico de propósito: com application/pdf, alguns navegadores abrem o
  // arquivo no visualizador em vez de baixar.
  const url = URL.createObjectURL(new Blob([Boleto.pdf(atual)], { type: 'application/octet-stream' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'boleto.pdf';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
});

// Menu de compartilhar do aparelho. O botão só aparece onde dá para enviar arquivo.
const arquivo = (bytes) => new File([bytes], 'boleto.pdf', { type: 'application/pdf' });
const podeEnviar = () => {
  try { return navigator.canShare({ files: [arquivo('')] }); } catch { return false; }
};
$('enviar').hidden = !podeEnviar();
$('enviar').addEventListener('click', async () => {
  if (!atual) return;
  $('aviso').textContent = '';
  try {
    await navigator.share({ files: [arquivo(Boleto.pdf(atual))] });
  } catch (e) {
    if (e.name !== 'AbortError') $('aviso').textContent = 'Não deu para abrir o envio. Use o botão Baixar PDF.';
  }
});
atualizar(false);
