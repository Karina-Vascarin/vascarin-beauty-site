"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useCartStore } from "@/store/cart";
import ShareProductButton from "./ShareProductButton";

interface ProductShowcaseViewProps {
  productId: string;
  productName: string;
  productCategory: string;
  productDescription: string;
  priceNumber: number;
  stockNumber: number;
  images: string[];
  relatedProducts?: {
    id: string;
    nome: string;
    slug: string;
    preco: number;
    imagem: string;
    categoria: string;
  }[];
}

export default function ProductShowcaseView({
  productId,
  productName,
  productCategory,
  productDescription,
  priceNumber,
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

  const precoFormatado = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(priceNumber) || 0);

  const handleBuy = () => {
    if (isEsgotado) return;
    addItemToCart({
      id: productId,
      nome: productName,
      categoria: productCategory,
      preco: priceNumber,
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
              <span className="absolute top-4 left-4 bg-red-600 text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full">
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
            <p className="text-2xl sm:text-3xl font-black text-black">
              {precoFormatado}
            </p>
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
            {relatedProducts.map((item) => (
              <Link
                key={`${item.id}-${item.slug}`}
                href={`/produto/${encodeURIComponent(item.slug)}`}
                className="group bg-white border border-gray-100 rounded-2xl p-3 flex flex-col justify-between hover:border-black transition-all"
              >
                <div>
                  <div className="aspect-square w-full bg-gray-50 rounded-xl p-3 mb-3 flex items-center justify-center overflow-hidden">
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
                <span className="text-xs font-bold text-black mt-2 block">
                  {new Intl.NumberFormat("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                  }).format(Number(item.preco) || 0)}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}