import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getProducts } from "@/lib/products";
import { gerarSlugProduto } from "@/lib/product-link";
import ShareProductButton from "@/components/ShareProductButton";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug?: string; id?: string }>;
}) {
  const resolvedParams = await params;
  const rawParam = resolvedParams.slug || resolvedParams.id || "";
  const decodedSlug = decodeURIComponent(rawParam);
  const rawProducts = await getProducts();
  const products = Array.isArray(rawProducts)
    ? JSON.parse(JSON.stringify(rawProducts))
    : [];

  const foundProduct = products.find((item: any) => {
    const itemSlug = gerarSlugProduto(item);
    return itemSlug === decodedSlug || String(item?.id || "") === decodedSlug;
  });

  if (!foundProduct) {
    notFound();
  }

  const product = JSON.parse(JSON.stringify(foundProduct));

  let imageSrc = "";
  const semImagem =
    !product.imagem || String(product.imagem).includes("default-image");
  if (!semImagem) {
    let rawPath = String(product.imagem).replace(/[\r\n]+/g, "").trim();
    if (rawPath.startsWith("/produtos/")) {
      rawPath = rawPath.replace("/produtos/", "");
    } else if (rawPath.startsWith("produtos/")) {
      rawPath = rawPath.replace("produtos/", "");
    }
    const hasExtension = /\.(png|jpe?g|webp)$/i.test(rawPath);
    imageSrc = encodeURI(`/produtos/${rawPath}${hasExtension ? "" : ".png"}`);
  }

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
    <main className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-6">
        <Link
          href="/"
          className="text-xs font-bold uppercase tracking-wider text-gray-600 hover:text-black underline"
        >
          Voltar ao catálogo
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start bg-white border border-gray-200 rounded-2xl p-6">
        <div className="relative aspect-square w-full bg-gray-50 rounded-xl overflow-hidden border border-gray-100">
          {imageSrc ? (
            <Image
              src={imageSrc}
              alt={String(product.nome || "Produto")}
              fill
              unoptimized
              className="object-contain p-4"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
              Sem imagem
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4">
          {(product.categoria || product.marca) && (
            <span className="text-[11px] font-bold uppercase tracking-widest text-gray-500">
              {String(product.categoria || product.marca)}
            </span>
          )}

          <h1 className="text-xl sm:text-2xl font-black text-gray-900">
            {String(product.nome)}
          </h1>

          <p className="text-2xl font-black text-black">{precoFormatado}</p>

          {product.descricao && (
            <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">
              {String(product.descricao)}
            </p>
          )}

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <ShareProductButton product={product} />
          </div>
        </div>
      </div>
    </main>
  );
}