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

function atualizar() {
  const texto = $('codigo').value.trim();
  atual = null;
  $('erro').textContent = '';
  $('resultado').hidden = true;
  if (!texto) return;
  try {
    atual = Boleto.ler(texto);
  } catch (e) {
    $('erro').textContent = e.message;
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
  $('resultado').hidden = false;
}

$('codigo').addEventListener('input', atualizar);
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
atualizar();
