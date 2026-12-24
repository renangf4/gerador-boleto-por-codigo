// Leitura da linha digitável, código de barras ITF e PDF. Sem dependências.
(function (root) {
  'use strict';

  const BANCOS = {
    '001': 'Banco do Brasil', '004': 'Banco do Nordeste', '021': 'Banestes', '033': 'Santander',
    '041': 'Banrisul', '070': 'BRB', '077': 'Banco Inter', '085': 'Ailos', '104': 'Caixa Econômica Federal',
    '136': 'Unicred', '208': 'BTG Pactual', '212': 'Banco Original', '237': 'Bradesco', '260': 'Nubank',
    '290': 'PagBank', '323': 'Mercado Pago', '336': 'C6 Bank', '341': 'Itaú', '364': 'Efí',
    '380': 'PicPay', '403': 'Cora', '422': 'Safra', '461': 'Asaas', '655': 'Votorantim',
    '707': 'Daycoval', '748': 'Sicredi', '756': 'Sicoob',
  };
  const SEGMENTOS = {
    1: 'Prefeitura', 2: 'Água e saneamento', 3: 'Energia elétrica ou gás', 4: 'Telecomunicações',
    5: 'Órgão governamental', 6: 'Carnê ou outros', 7: 'Multa de trânsito', 9: 'Uso exclusivo do banco',
  };
  const DIA = 86400000;

  function mod10(s) {
    let soma = 0, peso = 2;
    for (let i = s.length - 1; i >= 0; i--) {
      const p = Number(s[i]) * peso;
      soma += p > 9 ? p - 9 : p;
      peso = peso === 2 ? 1 : 2;
    }
    return String((10 - (soma % 10)) % 10);
  }
  function resto11(s) {
    let soma = 0, peso = 2;
    for (let i = s.length - 1; i >= 0; i--) {
      soma += Number(s[i]) * peso;
      peso = peso === 9 ? 2 : peso + 1;
    }
    return soma % 11;
  }
  function mod11Banco(s) {
    const dv = 11 - resto11(s);
    return dv > 9 ? '1' : String(dv);
  }
  function mod11Arrecadacao(s) {
    const dv = 11 - resto11(s);
    return dv > 9 ? '0' : String(dv);
  }

  // O fator de vencimento voltou a 1000 em 22/02/2025, então cada fator vale
  // para duas datas. Fica a mais próxima de hoje.
  function vencimento(fator, hoje) {
    const f = Number(fator);
    if (f === 0) return null;
    const antiga = Date.UTC(1997, 9, 7) + f * DIA;
    if (f < 1000) return new Date(antiga);
    const nova = Date.UTC(2025, 1, 22) + (f - 1000) * DIA;
    const h = hoje.getTime();
    return new Date(Math.abs(nova - h) <= Math.abs(antiga - h) ? nova : antiga);
  }

  function lerBanco(d, hoje) {
    let barras;
    if (d.length === 47) {
      [[0, 9], [10, 20], [21, 31]].forEach(([ini, dv], i) => {
        if (mod10(d.slice(ini, dv)) !== d[dv]) {
          throw new Error(`O ${i + 1}º campo não confere. Revise os números ${ini + 1} a ${dv + 1}.`);
        }
      });
      barras = d.slice(0, 4) + d.slice(32) + d.slice(4, 9) + d.slice(10, 20) + d.slice(21, 31);
    } else {
      barras = d;
    }
    if (mod11Banco(barras.slice(0, 4) + barras.slice(5)) !== barras[4]) {
      throw new Error('O dígito verificador geral não confere. Revise os números, principalmente os 15 últimos da linha digitável.');
    }
    const c1 = barras.slice(0, 4) + barras.slice(19, 24);
    const c2 = barras.slice(24, 34);
    const c3 = barras.slice(34, 44);
    const p = (s) => { const t = s + mod10(s); return t.slice(0, 5) + '.' + t.slice(5); };
    const cod = barras.slice(0, 3);
    const centavos = Number(barras.slice(9, 19));
    return {
      tipo: 'banco',
      barras,
      linha: `${p(c1)} ${p(c2)} ${p(c3)} ${barras[4]} ${barras.slice(5, 19)}`,
      emissor: BANCOS[cod] ? `${cod} - ${BANCOS[cod]}` : `Banco ${cod}`,
      centavos: centavos || null,
      vencimento: vencimento(barras.slice(5, 9), hoje),
    };
  }

  function lerArrecadacao(d) {
    const id = d[2];
    if (!'6789'.includes(id)) throw new Error('O 3º número deveria ser 6, 7, 8 ou 9. Revise o começo do código.');
    const dvDe = id === '6' || id === '7' ? mod10 : mod11Arrecadacao;
    let barras = d;
    if (d.length === 48) {
      barras = '';
      for (let i = 0; i < 4; i++) {
        const bloco = d.slice(i * 12, i * 12 + 11);
        if (dvDe(bloco) !== d[i * 12 + 11]) {
          throw new Error(`O ${i + 1}º bloco não confere. Revise os números ${i * 12 + 1} a ${i * 12 + 12}.`);
        }
        barras += bloco;
      }
    }
    if (dvDe(barras.slice(0, 3) + barras.slice(4)) !== barras[3]) {
      throw new Error('O dígito verificador geral não confere. Revise os números.');
    }
    const blocos = [0, 11, 22, 33].map((i) => barras.slice(i, i + 11));
    const centavos = id === '6' || id === '8' ? Number(barras.slice(4, 15)) : 0;
    return {
      tipo: 'arrecadacao',
      barras,
      linha: blocos.map((b) => `${b}-${dvDe(b)}`).join(' '),
      emissor: SEGMENTOS[barras[1]] || 'Conta ou tributo',
      centavos: centavos || null,
      vencimento: null,
    };
  }

  function ler(texto, hoje = new Date()) {
    if (/[^\d\s.\-]/.test(texto)) throw new Error('O código só pode ter números, pontos, traços e espaços.');
    const d = texto.replace(/\D/g, '');
    const arrecadacao = d[0] === '8';
    const linha = arrecadacao ? 48 : 47;
    if (d.length !== linha && d.length !== 44) {
      throw new Error(`Esse código tem ${d.length} números, e deveria ter ${linha} (ou 44, se for o código de barras).`);
    }
    return arrecadacao ? lerArrecadacao(d) : lerBanco(d, hoje);
  }

  // Interleaved 2 of 5, larga = 3x estreita. Devolve as barras pretas em módulos.
  const ITF = ['00110', '10001', '01001', '11000', '00101', '10100', '01100', '00011', '10010', '01010'];
  function itf(digitos) {
    const larguras = [1, 1, 1, 1];
    for (let i = 0; i < digitos.length; i += 2) {
      const a = ITF[digitos[i]], b = ITF[digitos[i + 1]];
      for (let k = 0; k < 5; k++) larguras.push(a[k] === '1' ? 3 : 1, b[k] === '1' ? 3 : 1);
    }
    larguras.push(3, 1, 1);
    const barras = [];
    let x = 0;
    larguras.forEach((w, i) => { if (i % 2 === 0) barras.push([x, w]); x += w; });
    return { barras, total: x };
  }

  const dois = (n) => String(n).padStart(2, '0');
  function formatarValor(c) {
    if (c === null) return 'Não consta no código, confira no caixa';
    const s = String(c).padStart(3, '0');
    return 'R$ ' + s.slice(0, -2).replace(/\B(?=(\d{3})+$)/g, '.') + ',' + s.slice(-2);
  }
  function formatarData(d) {
    return d ? `${dois(d.getUTCDate())}/${dois(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}` : 'Não informado';
  }

  // PDF A4 de uma página, com as barras em vetor: 103 x 13 mm, padrão FEBRABAN.
  function pdf(b) {
    const mm = 72 / 25.4;
    const n = (v) => v.toFixed(3);
    const ops = [];
    const texto = (x, y, tam, s, negrito) => ops.push(
      `BT /${negrito ? 'F2' : 'F1'} ${tam} Tf ${n(x * mm)} ${n((297 - y) * mm)} Td (${s.replace(/[\\()]/g, '\\$&')}) Tj ET`);
    const linha = (y) => ops.push(`0.5 w ${n(20 * mm)} ${n((297 - y) * mm)} m ${n(190 * mm)} ${n((297 - y) * mm)} l S`);

    texto(20, 25, 16, 'Folha para pagamento', true);
    texto(20, 31, 9, 'Gerada a partir da linha digitável. Não é o boleto original nem comprovante de pagamento.');
    linha(36);
    texto(20, 44, 9, b.tipo === 'banco' ? 'Banco emissor' : 'Tipo de conta');
    texto(20, 50, 12, b.emissor, true);
    texto(100, 44, 9, 'Vencimento');
    texto(100, 50, 12, formatarData(b.vencimento), true);
    texto(150, 44, 9, 'Valor');
    if (b.centavos === null) {
      texto(150, 50, 12, 'Não consta', true);
      texto(150, 54, 8, 'no código, confira no caixa');
    } else {
      texto(150, 50, 12, formatarValor(b.centavos), true);
    }
    linha(56);
    texto(20, 64, 9, 'Linha digitável');
    texto(20, 71, 13, b.linha, true);
    const { barras, total } = itf(b.barras);
    const mod = 103 / total;
    for (const [x, w] of barras) {
      ops.push(`${n((25 + x * mod) * mm)} ${n((297 - 93) * mm)} ${n(w * mod * mm)} ${n(13 * mm)} re f`);
    }
    linha(101);
    texto(20, 108, 9, 'Imprima em tamanho real (100%), sem ajustar à página.');
    texto(20, 113, 9, 'Antes de pagar, confira no caixa se o nome do beneficiário é o de quem você deve.');

    const conteudo = ops.join('\n');
    const fonte = (nome) => `<< /Type /Font /Subtype /Type1 /BaseFont /${nome} /Encoding /WinAnsiEncoding >>`;
    const objs = [
      '<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.276 841.89] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>',
      `<< /Length ${conteudo.length} >>\nstream\n${conteudo}\nendstream`,
      fonte('Helvetica'), fonte('Helvetica-Bold'),
    ];
    let out = '%PDF-1.4\n';
    const pos = objs.map((o, i) => { const p = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return p; });
    const xref = out.length;
    out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
    out += pos.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('');
    out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    // Todo o texto cabe em Latin-1: um caractere, um byte.
    return Uint8Array.from(out, (c) => c.charCodeAt(0));
  }

  const api = { ler, itf, pdf, vencimento, formatarValor, formatarData };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Boleto = api;
})(this);
