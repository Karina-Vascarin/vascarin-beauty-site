import Link from "next/link";
import { getProducts } from "@/lib/products";
import { gerarSlugProduto } from "@/lib/product-link";
import ShareProductButton from "@/components/ShareProductButton";

export const dynamic = "force-dynamic";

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

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug?: string; id?: string }>;
}) {
  const resolvedParams = await params;
  const rawParam = resolvedParams?.slug || resolvedParams?.id || "";
  const decodedSlug = decodeURIComponent(String(rawParam));

  let products: any[] = [];
  try {
    const rawProducts = await getProducts();
    products = Array.isArray(rawProducts)
      ? JSON.parse(JSON.stringify(rawProducts))
      : [];
  } catch (err) {
    console.error("Erro ao carregar produtos:", err);
    products = [];
  }

  const foundProduct = products.find((item: any) => {
    if (!item) return false;
    try {
      const itemSlug = gerarSlugProduto(item);
      return (
        itemSlug === decodedSlug ||
        String(item?.id ?? "") === decodedSlug ||
        encodeURIComponent(String(item?.id ?? "")) === decodedSlug
      );
    } catch {
      return String(item?.id ?? "") === decodedSlug;
    }
  });

  if (!foundProduct) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-12 text-center">
        <h1 className="text-lg font-black text-gray-900 mb-2">
          Produto não encontrado
        </h1>
        <p className="text-xs text-gray-500 mb-6">
          Esse link pode ter sido alterado ou o produto não está mais disponível.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center px-4 py-2 text-xs font-bold uppercase tracking-wider bg-black text-white rounded-xl"
        >
          Voltar ao catálogo
        </Link>
      </main>
    );
  }

  const product = JSON.parse(JSON.stringify(foundProduct));
  const imageSrc = montarCaminhoImagem(product.imagem);
  const nomeProduto = String(product.nome || "Produto");
  const categoriaProduto = String(product.categoria || product.marca || "Perfumes");

  const precoNum =
    Number(
      String(product.preco ?? product.valor ?? 0)
        .replace("R$", "")
        .replace(/\./g, "")
        .replace(",", ".")
        .trim()
    ) || 0;

  const precoFormatado = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(precoNum);

  return (
    <main className="max-w-5xl mx-auto px-4 py-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-gray-500">
        <Link href="/" className="hover:text-black underline">
          Início
        </Link>
        <span>/</span>
        <span className="text-gray-900 font-medium truncate">{nomeProduto}</span>
      </nav>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start bg-white border border-gray-200 rounded-2xl p-5 sm:p-8">
        <div className="aspect-square w-full bg-gray-50 rounded-xl border border-gray-100 flex items-center justify-center p-4 overflow-hidden">
          {imageSrc ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={imageSrc}
              alt={nomeProduto}
              className="w-full h-full object-contain"
            />
          ) : (
            <span className="text-xs font-bold uppercase tracking-widest text-gray-400">
              Sem foto
            </span>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-bold uppercase tracking-widest text-gray-500">
              {categoriaProduto}
            </span>
            <ShareProductButton
              productId={String(product.id ?? "")}
              productName={nomeProduto}
              productCategory={categoriaProduto}
            />
          </div>

          <h1 className="text-xl sm:text-2xl font-black text-gray-900 leading-snug">
            {nomeProduto}
          </h1>

          <p className="text-2xl font-black text-black">{precoFormatado}</p>

          {product.descricao && (
            <p className="text-xs sm:text-sm text-gray-700 leading-relaxed whitespace-pre-line">
              {String(product.descricao)}
            </p>
          )}
        </div>
      </section>
    </main>
  );
}