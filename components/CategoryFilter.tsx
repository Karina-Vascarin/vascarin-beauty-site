"use client";

import { useState } from "react";

interface CategoryOption {
  name: string;
  count?: number;
}

interface CategoryFilterProps {
  categories: (string | CategoryOption)[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
}

export default function CategoryFilter({
  categories,
  selectedCategory,
  onSelectCategory,
}: CategoryFilterProps) {
  const [open, setOpen] = useState(false);

  const normalizedCategories: CategoryOption[] = categories.map((item) =>
    typeof item === "string" ? { name: item } : item
  );

  const handleChoose = (catName: string) => {
    onSelectCategory(catName);
    setOpen(false);
  };

  return (
    <div className="w-full mb-4">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-haspopup="dialog"
          aria-expanded={open}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "8px 14px",
            backgroundColor: "#ffffff",
            color: "#111827",
            border: "1px solid #d1d5db",
            borderRadius: "8px",
            fontSize: "12px",
            fontWeight: 700,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            cursor: "pointer",
          }}
          className="inline-flex items-center gap-2 px-3.5 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg text-xs font-bold uppercase tracking-wider hover:border-black transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center justify-center shrink-0">
            <svg
              aria-hidden="true"
              width="21"
              height="20"
              viewBox="0 0 21 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              style={{ width: "20px", height: "20px", display: "block" }}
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
          {selectedCategory && selectedCategory !== "Todos" && (
            <span className="text-[11px] font-normal text-gray-600">
              ({selectedCategory})
            </span>
          )}
        </button>

        {selectedCategory && selectedCategory !== "Todos" && (
          <button
            type="button"
            onClick={() => onSelectCategory("Todos")}
            className="text-xs font-semibold text-gray-600 hover:text-black underline cursor-pointer"
          >
            Limpar
          </button>
        )}
      </div>

      {open && (
        <div
          role="dialog"
          aria-label="Filtrar por categoria"
          style={{
            marginTop: "10px",
            padding: "14px",
            backgroundColor: "#ffffff",
            border: "1px solid #e5e7eb",
            borderRadius: "10px",
          }}
          className="mt-2.5 p-4 bg-white border border-gray-200 rounded-xl shadow-sm"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold uppercase tracking-widest text-gray-700">
              Categorias
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs font-bold text-gray-500 hover:text-black cursor-pointer"
            >
              Fechar
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {normalizedCategories.map((cat) => {
              const active = selectedCategory === cat.name;
              return (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => handleChoose(cat.name)}
                  style={{
                    padding: "7px 12px",
                    borderRadius: "9999px",
                    fontSize: "12px",
                    fontWeight: active ? 700 : 500,
                    backgroundColor: active ? "#000000" : "#f3f4f6",
                    color: active ? "#ffffff" : "#1f2937",
                    border: active ? "1px solid #000000" : "1px solid #e5e7eb",
                    cursor: "pointer",
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs transition-colors cursor-pointer ${
                    active
                      ? "bg-black text-white font-bold border border-black"
                      : "bg-gray-100 text-gray-800 hover:bg-gray-200 border border-gray-200"
                  }`}
                >
                  {cat.name}
                  {typeof cat.count === "number" ? ` (${cat.count})` : ""}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}