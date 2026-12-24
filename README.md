# Gerador de boleto por código

Cole a linha digitável de um boleto e baixe um PDF com o código de barras, pronto para imprimir e pagar na lotérica ou no banco.

- Boletos bancários (47 números) e contas de consumo ou tributos (48 números). Também aceita os 44 números do código de barras.
- Confere os dígitos verificadores e aponta o trecho com erro.
- Mostra banco, valor e vencimento quando estão no código.
- Baixa o PDF ou envia direto pelo menu de compartilhar, onde o navegador permite.
- Funciona inteiro no navegador. O código não é enviado para nenhum servidor.

## Limites

O PDF é uma folha para pagamento, não uma cópia do boleto original: a linha digitável não traz o nome do beneficiário nem o do pagador. A ferramenta também não sabe se o boleto é verdadeiro ou se já foi pago. Confira o beneficiário antes de pagar.

Imprima em tamanho real (100%), sem ajustar à página.

## Usar no computador

Baixe os arquivos e abra o `index.html`. Não precisa instalar nada.

## Testes

```
node --test
```
