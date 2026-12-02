"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useCartStore } from "@/store/cart";
import ShareProductButton from "./ShareProductButton";

interface RelatedProductItem {
  id: string;
  nome: string;
  slug: string;
  preco: number;
  precoOriginal?: number;
  descontoPercentual?: number;
  imagem: string;
  categoria: string;
}

interface ProductShowcaseViewProps {
  productId: string;
  productName: string;
  productCategory: string;
  productDescription: string;
  priceNumber: number;
  originalPriceNumber?: number;
  discountPercent?: number;
  stockNumber: number;
  images: string[];
  relatedProducts?: RelatedProductItem[];
}

function formatarMoeda(valor: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(valor) || 0);
}

export default function ProductShowcaseView({
  productId,
  productName,
  productCategory,
  productDescription,
  priceNumber,
  originalPriceNumber = 0,
  discountPercent = 0,
  stockNumber,
  images,
  relatedProducts = [],
}: ProductShowcaseViewProps) {
  const addItemToCart = useCartStore((state) => state.addItem);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const validImages = useMemo(
    () => (Array.isArray(images) ? images.filter((src) => Boolean(src)) : []),
    [images]
  );

  const activeImage = validImages[selectedIndex] || validImages[0] || "";
  const isEsgotado = stockNumber <= 0;

  const precoAtualNum = Number(priceNumber) || 0;
  const precoOriginalBruto = Number(originalPriceNumber) || 0;
  const descontoBruto = Number(discountPercent) || 0;

  const temDesconto =
    descontoBruto > 0 &&
    descontoBruto < 100 &&
    (precoOriginalBruto > precoAtualNum || precoAtualNum > 0);

  const percentualExibido = Math.round(descontoBruto);

  const precoAntigoExibido =
    precoOriginalBruto > precoAtualNum
      ? precoOriginalBruto
      : temDesconto
      ? Number((precoAtualNum / (1 - descontoBruto / 100)).toFixed(2))
      : precoAtualNum;

  const precoNovoExibido =
    precoOriginalBruto > precoAtualNum
      ? precoAtualNum
      : temDesconto
      ? Number((precoAntigoExibido * (1 - descontoBruto / 100)).toFixed(2))
      : precoAtualNum;

  const precoFormatado = formatarMoeda(precoNovoExibido);
  const precoAntigoFormatado = formatarMoeda(precoAntigoExibido);

  const handleBuy = () => {
    if (isEsgotado) return;
    addItemToCart({
      id: productId,
      nome: productName,
      categoria: productCategory,
      preco: precoNovoExibido,
      precoOriginal: temDesconto ? precoAntigoExibido : precoNovoExibido,
      descontoPercentual: temDesconto ? percentualExibido : 0,
      imagem: activeImage,
      quantidade: 1,
    });
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 sm:py-10">
      {/* Breadcrumb estilo loja */}
      <nav
        aria-label="Navegação estrutural"
        className="mb-6 flex items-center gap-2 text-xs text-gray-500 overflow-x-auto whitespace-nowrap"
      >
        <Link href="/" className="hover:text-black transition-colors">
          Início
        </Link>
        <span>/</span>
        <span className="text-gray-500">{productCategory}</span>
        <span>/</span>
        <span className="text-gray-900 font-medium truncate">{productName}</span>
      </nav>

      {/* Grid principal: mídia à esquerda, informações à direita */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Coluna de imagens */}
        <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-4">
          {validImages.length > 1 && (
            <div className="flex sm:flex-col gap-2.5 overflow-x-auto sm:overflow-visible">
              {validImages.map((imgSrc, idx) => (
                <button
                  key={`${imgSrc}-${idx}`}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  aria-label={`Ver imagem ${idx + 1} de ${productName}`}
                  className={`w-16 h-16 sm:w-20 sm:h-20 rounded-xl border bg-gray-50 p-1.5 flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                    selectedIndex === idx
                      ? "border-black ring-1 ring-black"
                      : "border-gray-200 hover:border-gray-400"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imgSrc}
                    alt={`${productName} - miniatura ${idx + 1}`}
                    className="w-full h-full object-contain"
                  />
                </button>
              ))}
            </div>
          )}

          <div className="relative flex-1 aspect-square bg-gray-50 border border-gray-200 rounded-2xl flex items-center justify-center p-6 overflow-hidden">
            {temDesconto && !isEsgotado && (
              <span className="absolute top-4 left-4 z-10 bg-black text-white text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full">
                -{percentualExibido}% OFF
              </span>
            )}

            {activeImage ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={activeImage}
                alt={productName}
                className="w-full h-full object-contain"
              />
            ) : (
              <span className="text-xs font-bold uppercase tracking-widest text-gray-400">
                Sem foto
              </span>
            )}

            {isEsgotado && (
              <span className="absolute top-4 right-4 bg-red-600 text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full">
                Esgotado
              </span>
            )}
          </div>
        </div>

        {/* Coluna de informações e compra */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-bold uppercase tracking-widest text-gray-500">
              {productCategory}
            </span>
            <ShareProductButton
              productId={productId}
              productName={productName}
              productCategory={productCategory}
            />
          </div>

          <h1 className="text-xl sm:text-2xl font-black text-gray-900 leading-snug">
            {productName}
          </h1>

          <div className="border-y border-gray-100 py-4">
            {temDesconto ? (
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs sm:text-sm text-gray-400 line-through">
                    {precoAntigoFormatado}
                  </span>
                  <span className="text-[11px] font-extrabold uppercase text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                    {percentualExibido}% off
                  </span>
                </div>
                <p className="text-2xl sm:text-3xl font-black text-black">
                  {precoFormatado}
                </p>
              </div>
            ) : (
              <p className="text-2xl sm:text-3xl font-black text-black">
                {precoFormatado}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-3">
            {isEsgotado ? (
              <Link
                href="/"
                className="w-full text-center bg-zinc-800 text-white text-xs font-bold uppercase tracking-wider py-4 rounded-xl hover:bg-black transition-colors"
              >
                Ver disponibilidade no catálogo
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleBuy}
                className="w-full bg-black text-white text-xs font-bold uppercase tracking-wider py-4 rounded-xl hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                {addedFeedback ? "Adicionado à sacola" : "Comprar agora"}
              </button>
            )}
          </div>

          {productDescription && (
            <div className="pt-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-gray-900 mb-2">
                Detalhes do produto
              </h2>
              <p className="text-xs sm:text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                {productDescription}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Produtos relacionados */}
      {relatedProducts.length > 0 && (
        <section className="mt-14 pt-8 border-t border-gray-200">
          <h2 className="text-sm font-black uppercase tracking-wider text-gray-900 mb-5">
            Você também pode gostar
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {relatedProducts.map((item) => {
              const itemDesc = Number(item.descontoPercentual) || 0;
              const itemPrecoAtual = Number(item.preco) || 0;
              const itemPrecoOrig = Number(item.precoOriginal) || 0;
              const itemTemDesconto =
                itemDesc > 0 && itemDesc < 100 && itemPrecoOrig > itemPrecoAtual;

              return (
                <Link
                  key={`${item.id}-${item.slug}`}
                  href={`/produto/${encodeURIComponent(item.slug)}`}
                  className="group bg-white border border-gray-100 rounded-2xl p-3 flex flex-col justify-between hover:border-black transition-all"
                >
                  <div>
                    <div className="relative aspect-square w-full bg-gray-50 rounded-xl p-3 mb-3 flex items-center justify-center overflow-hidden">
                      {itemTemDesconto && (
                        <span className="absolute top-2 left-2 z-10 bg-black text-white text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full">
                          -{Math.round(itemDesc)}% OFF
                        </span>
                      )}
                      {item.imagem ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={item.imagem}
                          alt={item.nome}
                          className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                        />
                      ) : (
                        <span className="text-[10px] font-bold uppercase text-gray-400">
                          Sem foto
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-medium text-gray-800 line-clamp-2 mb-1">
                      {item.nome}
                    </p>
                  </div>

                  <div className="mt-2 flex flex-col">
                    {itemTemDesconto ? (
                      <>
                        <span className="text-[10px] text-gray-400 line-through">
                          {formatarMoeda(itemPrecoOrig)}
                        </span>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-black text-black">
                            {formatarMoeda(itemPrecoAtual)}
                          </span>
                          <span className="text-[9px] font-extrabold uppercase text-emerald-700 bg-emerald-50 border border-emerald-200 px-1 py-0.5 rounded">
                            {Math.round(itemDesc)}% off
                          </span>
                        </div>
                      </>
                    ) : (
                      <span className="text-xs font-bold text-black">
                        {formatarMoeda(itemPrecoAtual)}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}