const test = require('node:test');
const assert = require('node:assert');
const B = require('../boleto.js');

const BANCO = '00190.50095 40144.816069 06809.350314 3 37370000000100';
const CONTA = '836200000005 667800481000 180975657313 001589636081';
const HOJE = new Date(Date.UTC(2026, 11, 23));

test('boleto bancário', () => {
  const b = B.ler(BANCO, HOJE);
  assert.equal(b.barras, '00193373700000001000500940144816060680935031');
  assert.equal(b.linha, BANCO);
  assert.equal(b.centavos, 100);
  assert.equal(b.emissor, '001 - Banco do Brasil');
});
test('conta de consumo', () => {
  const b = B.ler(CONTA, HOJE);
  assert.equal(b.barras, '83620000000667800481001809756573100158963608');
  assert.equal(b.linha.replace(/\D/g, ''), CONTA.replace(/\D/g, ''));
  assert.equal(b.centavos, 6678);
});
test('44 números do código de barras geram a mesma linha', () => {
  for (const c of [BANCO, CONTA]) {
    const b = B.ler(c, HOJE);
    assert.equal(B.ler(b.barras, HOJE).linha, b.linha);
  }
});
test('qualquer número trocado nos campos com DV é recusado', () => {
  for (const c of [BANCO, CONTA]) {
    const d = c.replace(/\D/g, '');
    for (let i = 1; i < (d.length === 47 ? 32 : 48); i++) {
      const x = d.slice(0, i) + ((Number(d[i]) + 1) % 10) + d.slice(i + 1);
      assert.throws(() => B.ler(x, HOJE), undefined, `posição ${i}`);
    }
  }
});
test('tamanho e caracteres inválidos', () => {
  assert.throws(() => B.ler('123', HOJE), /3 números/);
  assert.throws(() => B.ler('abc', HOJE), /só pode ter/);
});
test('fator de vencimento na virada de 2025', () => {
  const v = (f) => B.formatarData(B.vencimento(f, HOJE));
  assert.equal(v('9999'), '21/02/2025');
  assert.equal(v('1000'), '22/02/2025');
  assert.equal(v('0000'), 'Não informado');
});
test('formatação de valor', () => {
  assert.equal(B.formatarValor(123456789), 'R$ 1.234.567,89');
  assert.equal(B.formatarValor(5), 'R$ 0,05');
  assert.equal(B.formatarValor(null), 'Não consta no código, confira no caixa');
});
