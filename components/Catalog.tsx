"use client";

import { useState, useMemo, Suspense } from "react";
import ProductCard from "./ProductCard";
import { useSearchParams, useRouter } from "next/navigation";

interface CatalogProps {
  initialProducts: any[];
}

function CatalogContent({ initialProducts }: CatalogProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryParam = searchParams.get("q") || "";

  const [selectedCategory, setSelectedCategory] = useState<string>("TODOS");
  const [sortBy, setSortBy] = useState<string>("default");
  const [filterOpen, setFilterOpen] = useState<boolean>(false);

  // LIMPEZA ABSOLUTA DE CATEGORIA
  const getCategoriaPadronizada = (p: any) => {
    const raw = String(p.categoria || p.marca || "DIVERSOS");
    return raw.trim().toUpperCase();
  };

  const categories = useMemo(() => {
    const cats = initialProducts.map(getCategoriaPadronizada);
    return Array.from(new Set(cats))
      .filter((c) => c !== "")
      .sort();
  }, [initialProducts]);

  const filteredProducts = useMemo(() => {
    let result = initialProducts.filter((product) => {
      if (!product || !product.nome) return false;

      const catProduto = getCategoriaPadronizada(product);
      const matchesCategory =
        selectedCategory === "TODOS" || catProduto === selectedCategory;
      const matchesSearch =
        !queryParam ||
        String(product.nome).toLowerCase().includes(queryParam.toLowerCase());

      return matchesCategory && matchesSearch;
    });

    // CONVERSOR INTELIGENTE DE PREÇOS (Lê vírgulas sem travar o site)
    const parsePreco = (val: any) => {
      if (!val) return 0;
      return (
        Number(
          String(val)
            .replace("R$", "")
            .replace(/\./g, "")
            .replace(",", ".")
            .trim()
        ) || 0
      );
    };

    result.sort((a, b) => {
      const estoqueA = Number(a.estoque ?? a.quantidade ?? 0);
      const estoqueB = Number(b.estoque ?? b.quantidade ?? 0);

      const isEsgotadoA = estoqueA <= 0;
      const isEsgotadoB = estoqueB <= 0;

      if (isEsgotadoA !== isEsgotadoB) {
        return isEsgotadoA ? 1 : -1;
      }

      if (sortBy === "price-asc") return parsePreco(a.preco) - parsePreco(b.preco);
      if (sortBy === "price-desc") return parsePreco(b.preco) - parsePreco(a.preco);
      if (sortBy === "name-asc")
        return String(a.nome || "").localeCompare(String(b.nome || ""));

      return 0; // Padrão
    });

    return result;
  }, [initialProducts, selectedCategory, queryParam, sortBy]);

  const handleSelectCategory = (cat: string) => {
    setSelectedCategory(cat);
    setFilterOpen(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 flex flex-col gap-6">
      {/* BARRA DE FILTRO (SOMENTE CATEGORIAS) E ORDENAÇÃO */}
      <div className="flex flex-col gap-3 border-b border-gray-100 pb-3">
        <div className="flex justify-between items-center gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setFilterOpen((prev) => !prev)}
              aria-haspopup="dialog"
              aria-expanded={filterOpen}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "7px 14px",
                backgroundColor: "#ffffff",
                color: "#111827",
                border: "1px solid #d1d5db",
                borderRadius: "9999px",
                fontSize: "11px",
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                cursor: "pointer",
              }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-white text-gray-900 border border-gray-300 rounded-full text-[11px] font-bold uppercase tracking-wider hover:border-black transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center justify-center shrink-0">
                <svg
                  aria-hidden="true"
                  width="21"
                  height="20"
                  viewBox="0 0 21 20"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  style={{ width: "18px", height: "18px", display: "block" }}
                >
                  <path
                    d="M16.823 6h-12m10 4h-8m2 4h4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  ></path>
                </svg>
              </span>
              <span>Filtrar</span>
              {selectedCategory !== "TODOS" && (
                <span className="text-[10px] font-semibold text-gray-600">
                  ({selectedCategory})
                </span>
              )}
            </button>

            {selectedCategory !== "TODOS" && (
              <button
                type="button"
                onClick={() => setSelectedCategory("TODOS")}
                className="text-[11px] font-semibold text-gray-500 hover:text-black underline cursor-pointer"
              >
                Limpar
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] text-gray-400 uppercase font-bold hidden sm:inline">
              Ordenar:
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-transparent text-xs font-bold text-black focus:outline-none cursor-pointer"
            >
              <option value="default">Padrão</option>
              <option value="price-asc">Menor Preço</option>
              <option value="price-desc">Maior Preço</option>
              <option value="name-asc">A-Z</option>
            </select>
          </div>
        </div>

        {/* PAINEL DO FILTRO — SOMENTE CATEGORIAS (MOBILE E PC) */}
        {filterOpen && (
          <div
            role="dialog"
            aria-label="Filtrar por categoria"
            style={{
              backgroundColor: "#ffffff",
              border: "1px solid #e5e7eb",
              borderRadius: "12px",
              padding: "14px",
            }}
            className="p-4 bg-white border border-gray-200 rounded-xl shadow-sm"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
                Categorias
              </span>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                className="text-[11px] font-bold text-gray-500 hover:text-black uppercase cursor-pointer"
              >
                Fechar
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleSelectCategory("TODOS")}
                className={`whitespace-nowrap px-4 py-2 text-[11px] font-bold uppercase rounded-full transition-all cursor-pointer ${
                  selectedCategory === "TODOS"
                    ? "bg-black text-white shadow-sm"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                Todos ({initialProducts.length})
              </button>

              {categories.map((cat) => {
                const count = initialProducts.filter(
                  (p: any) => getCategoriaPadronizada(p) === cat
                ).length;
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleSelectCategory(cat)}
                    className={`whitespace-nowrap px-4 py-2 text-[11px] font-bold uppercase rounded-full transition-all cursor-pointer ${
                      active
                        ? "bg-black text-white shadow-sm"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex justify-between items-center pt-1">
          <span className="text-[11px] text-gray-500 font-medium">
            Exibindo <strong className="text-black">{filteredProducts.length}</strong>{" "}
            produtos
            {queryParam && (
              <span>
                {" "}
                para &ldquo;<strong>{queryParam}</strong>&rdquo;
                <button
                  type="button"
                  onClick={() => router.push("/")}
                  className="ml-2 text-blue-600 hover:underline text-[10px] uppercase font-bold cursor-pointer"
                >
                  (Limpar busca)
                </button>
              </span>
            )}
          </span>
        </div>
      </div>

      {/* GRADE DE PRODUTOS */}
      {filteredProducts.length === 0 ? (
        <div className="text-center py-16 flex flex-col items-center gap-3">
          <p className="text-gray-400 text-xs">Nenhum produto encontrado.</p>
          <button
            type="button"
            onClick={() => router.push("/")}
            className="bg-black text-white text-[10px] font-bold uppercase px-6 py-2.5 rounded-full hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            Ver todos os produtos
          </button>
        </div>
      ) : (
        <div
          key={selectedCategory}
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6"
        >
          {filteredProducts.map((product, index) => (
            <ProductCard
              key={`${product.id || "prod"}-${index}`}
              product={product}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function Catalog({ initialProducts = [] }: CatalogProps) {
  return (
    <Suspense
      fallback={
        <div className="text-center py-20 text-xs text-gray-400">
          Carregando catálogo...
        </div>
      }
    >
      <CatalogContent initialProducts={initialProducts} />
    </Suspense>
  );
}