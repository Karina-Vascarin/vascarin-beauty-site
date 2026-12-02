import { NextRequest, NextResponse } from 'next/server';
import { getProducts } from '@/lib/products';

function parseNumero(valor: unknown): number {
  if (typeof valor === 'number') {
    return Number.isFinite(valor) ? valor : 0;
  }
  if (valor === null || valor === undefined) return 0;

  const limpo = String(valor)
    .replace(/R\$/gi, '')
    .replace(/%/g, '')
    .replace(/\s+/g, '')
    .trim();

  if (!limpo) return 0;

  // Trata formatos "1.250,50" e "1250.50" e "1250,50"
  const normalizado =
    limpo.includes(',') && limpo.includes('.')
      ? limpo.replace(/\./g, '').replace(',', '.')
      : limpo.includes(',')
      ? limpo.replace(',', '.')
      : limpo;

  const numero = Number(normalizado);
  return Number.isFinite(numero) ? numero : 0;
}

export async function GET(request: NextRequest) {
  try {
    const rawProdutos = await getProducts();
    const lista = Array.isArray(rawProdutos) ? rawProdutos : [];

    const produtosFormatados = lista.map((item: any) => {
      const precoBase = parseNumero(
        item?.precoOriginal ??
          item?.preco_original ??
          item?.preco ??
          item?.Preco ??
          item?.Preço ??
          item?.valor ??
          0
      );

      const descontoBruto = parseNumero(
        item?.descontoPercentual ??
          item?.desconto ??
          item?.Desconto ??
          item?.porcentagemDesconto ??
          item?.['Porcentagem de Desconto'] ??
          item?.['porcentagem de desconto'] ??
          0
      );

      const temDesconto = descontoBruto > 0 && descontoBruto < 100 && precoBase > 0;
      const descontoPercentual = temDesconto ? Math.round(descontoBruto) : 0;
      const precoFinal = temDesconto
        ? Number((precoBase * (1 - descontoBruto / 100)).toFixed(2))
        : precoBase;

      return {
        ...item,
        preco: precoFinal,
        precoOriginal: precoBase,
        descontoPercentual,
        emPromocao: temDesconto,
      };
    });

    const noCache = request.nextUrl.searchParams.has('nocache');

    return NextResponse.json(produtosFormatados, {
      headers: noCache
        ? { 'Cache-Control': 'no-store, no-cache, must-revalidate' }
        : { 'Cache-Control': 's-maxage=60, stale-while-revalidate=300' },
    });
  } catch (error) {
    console.error('Erro ao carregar produtos:', error);
    return NextResponse.json(
      { error: 'Erro ao carregar produtos' },
      { status: 500 }
    );
  }
}