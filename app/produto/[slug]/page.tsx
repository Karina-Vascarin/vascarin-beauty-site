import Link from "next/link";
import { getProducts } from "@/lib/products";
import { gerarSlugProduto } from "@/lib/product-link";
import ProductShowcaseView from "@/components/ProductShowcaseView";
import FloatingCart from "@/components/FloatingCart";
import FloatingActions from "@/components/FloatingActions";

export const dynamic = "force-dynamic";

function parseNumero(valorRaw: unknown): number {
  if (typeof valorRaw === "number") {
    return Number.isFinite(valorRaw) ? valorRaw : 0;
  }
  const texto = String(valorRaw ?? "")
    .replace(/R\$/gi, "")
    .replace(/%/g, "")
    .trim();
  if (!texto) return 0;

  if (texto.includes(",") && texto.includes(".")) {
    return Number(texto.replace(/\./g, "").replace(",", ".")) || 0;
  }
  if (texto.includes(",")) {
    return Number(texto.replace(",", ".")) || 0;
  }
  return Number(texto) || 0;
}

function calcularDescontoProduto(item: any) {
  const precoBase = parseNumero(
    item?.precoOriginal ??
      item?.preco_original ??
      item?.preco ??
      item?.Preco ??
      item?.Preço ??
      item?.valor ??
      0
  );

  const precoAtualRaw = parseNumero(item?.preco ?? item?.valor ?? precoBase);

  const descontoBruto = parseNumero(
    item?.descontoPercentual ??
      item?.desconto ??
      item?.Desconto ??
      item?.porcentagemDesconto ??
      item?.["Porcentagem de Desconto"] ??
      0
  );

  const temDesconto =
    descontoBruto > 0 &&
    descontoBruto < 100 &&
    (precoBase > precoAtualRaw || precoBase > 0);

  const discountPercent = temDesconto ? Math.round(descontoBruto) : 0;

  const originalPriceNumber =
    precoBase > precoAtualRaw
      ? precoBase
      : temDesconto
      ? precoBase
      : precoAtualRaw;

  const priceNumber =
    precoBase > precoAtualRaw
      ? precoAtualRaw
      : temDesconto
      ? Number((originalPriceNumber * (1 - descontoBruto / 100)).toFixed(2))
      : precoAtualRaw;

  return {
    priceNumber,
    originalPriceNumber,
    discountPercent,
  };
}

function montarCaminhoImagem(imagemRaw: unknown): string {
  if (!imagemRaw) return "";
  let rawPath = String(imagemRaw).replace(/[\r\n]+/g, "").trim();
  if (!rawPath || rawPath === ".png" || rawPath.includes("default-image")) {
    return "";
  }
  if (rawPath.startsWith("/produtos/")) {
    rawPath = rawPath.replace("/produtos/", "");
  } else if (rawPath.startsWith("produtos/")) {
    rawPath = rawPath.replace("produtos/", "");
  }
  rawPath = rawPath.trim();
  if (!rawPath || rawPath === ".png") return "";

  const hasExtension = /\.(png|jpe?g|webp)$/i.test(rawPath);
  const nomeArquivo = hasExtension ? rawPath : `${rawPath}.png`;
  if (nomeArquivo.startsWith(".")) return "";

  return encodeURI(`/produtos/${nomeArquivo}`);
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const resolvedParams = await params;
  const decodedSlug = decodeURIComponent(String(resolvedParams?.slug || ""));

  let products: any[] = [];
  try {
    const rawProducts = await getProducts();
    products = Array.isArray(rawProducts)
      ? JSON.parse(JSON.stringify(rawProducts))
      : [];
  } catch (err) {
    console.error("Erro ao buscar produtos na página do produto:", err);
    products = [];
  }

  const foundProduct = products.find((item: any) => {
    if (!item) return false;
    const itemSlug = gerarSlugProduto(item);
    return (
      itemSlug === decodedSlug ||
      String(item?.id ?? "") === decodedSlug ||
      encodeURIComponent(String(item?.id ?? "")) === decodedSlug
    );
  });

  if (!foundProduct) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-14 text-center">
        <h1 className="text-lg font-black text-gray-900 mb-2">
          Produto não encontrado
        </h1>
        <p className="text-xs text-gray-500 mb-6">
          Esse link pode ter sido atualizado ou o produto não está disponível.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center px-5 py-3 text-xs font-bold uppercase tracking-wider bg-black text-white rounded-xl"
        >
          Voltar ao catálogo
        </Link>
      </main>
    );
  }

  const productId = String(foundProduct?.id ?? "");
  const productName = String(foundProduct?.nome ?? "Produto");
  const productCategory = String(
    foundProduct?.categoria || foundProduct?.marca || "Perfumes"
  );
  const productDescription = String(foundProduct?.descricao ?? "");

  const { priceNumber, originalPriceNumber, discountPercent } =
    calcularDescontoProduto(foundProduct);

  const estoqueBruto =
    foundProduct?.estoque ??
    foundProduct?.quantidade ??
    foundProduct?.disponibilidade ??
    foundProduct?.qtd ??
    0;
  const stockNumber =
    estoqueBruto !== undefined &&
    estoqueBruto !== "" &&
    !isNaN(Number(estoqueBruto))
      ? Number(estoqueBruto)
      : 0;

  const extraImages = Array.isArray(foundProduct?.imagens)
    ? foundProduct.imagens
        .map((img: unknown) => montarCaminhoImagem(img))
        .filter(Boolean)
    : [];
  const mainImage = montarCaminhoImagem(foundProduct?.imagem);
  const images = Array.from(new Set([mainImage, ...extraImages].filter(Boolean)));

  const relatedProducts = products
    .filter((item: any) => item && String(item?.id ?? "") !== productId)
    .slice(0, 4)
    .map((item: any) => {
      const desc = calcularDescontoProduto(item);
      return {
        id: String(item?.id ?? ""),
        nome: String(item?.nome ?? "Produto"),
        slug: gerarSlugProduto(item),
        preco: desc.priceNumber,
        precoOriginal: desc.originalPriceNumber,
        descontoPercentual: desc.discountPercent,
        imagem: montarCaminhoImagem(item?.imagem),
        categoria: String(item?.categoria || item?.marca || "Perfumes"),
      };
    });

  return (
    <main className="min-h-screen bg-white pb-24">
      <ProductShowcaseView
        productId={productId}
        productName={productName}
        productCategory={productCategory}
        productDescription={productDescription}
        priceNumber={priceNumber}
        originalPriceNumber={originalPriceNumber}
        discountPercent={discountPercent}
        stockNumber={stockNumber}
        images={images}
        relatedProducts={relatedProducts}
      />

      <FloatingActions />
      <FloatingCart />
    </main>
  );
}