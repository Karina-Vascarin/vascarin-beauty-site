"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/store/cart";

export default function Header() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [clientData, setClientData] = useState<{ name: string; phone: string } | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const cartStore = useCartStore() as any;
  const cartItems = cartStore.items || [];
  const toggleCart = cartStore.toggleCart;
  const openCart = cartStore.openCart;

  useEffect(() => {
    setIsMounted(true);
    const data = localStorage.getItem("vascarin_client");
    if (data) {
      try {
        setClientData(JSON.parse(data));
      } catch (e) {}
    }
  }, []);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [searchOpen]);

  const handleOpenCartClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (typeof openCart === "function") {
      openCart();
    } else if (typeof toggleCart === "function") {
      toggleCart();
    }

    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("vascarin:open-cart"));
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchTerm.trim();
    if (!query) return;

    try {
      await supabase.from("buscas_site").insert([
        {
          termo: query,
          nome: clientData?.name || null,
          telefone: clientData?.phone ? clientData.phone.replace(/\D/g, "") : null,
          resultados: 1,
        },
      ]);
    } catch (error) {
      console.error("Erro ao registrar busca:", error);
    }

    setSearchOpen(false);
    router.push(`/?q=${encodeURIComponent(query)}`);
  };

  const totalCartItems = cartItems.reduce(
    (acc: number, item: any) => acc + (item.quantity || item.amount || 1),
    0
  );

  return (
    <header
      style={{
        width: "100%",
        backgroundColor: "#ffffff",
        borderBottom: "1px solid #e5e7eb",
        padding: "12px 16px",
        position: "sticky",
        top: 0,
        zIndex: 50,
      }}
      className="w-full bg-white border-b border-gray-200 py-3 px-4 sm:px-6 sticky top-0 z-50 shadow-sm"
    >
      <div
        style={{
          maxWidth: "1280px",
          margin: "0 auto",
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
        }}
        className="max-w-7xl mx-auto flex items-center justify-between gap-3 sm:gap-6"
      >
        {/* 1. LUPA */}
        <div style={{ display: "flex", alignItems: "center", flexShrink: 0 }} className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label="Pesquisa"
            aria-haspopup="dialog"
            style={{
              padding: "8px",
              color: "#111827",
              backgroundColor: "transparent",
              border: "none",
              borderRadius: "9999px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
            className="p-2 text-gray-900 hover:text-black hover:bg-gray-100 rounded-full transition-colors cursor-pointer"
          >
            <span className="sr-only">Pesquisa</span>
            <svg
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="none"
              width="20"
              height="20"
              style={{ width: "20px", height: "20px", display: "block" }}
            >
              <circle cx="9" cy="9" r="4.75" stroke="currentColor" strokeWidth="1.5"></circle>
              <path
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
                d="m12.5 12.5 3.25 3.25"
              ></path>
            </svg>
          </button>
        </div>

        {/* 2. LOGO */}
        <Link
          href="/"
          style={{ display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}
          className="flex items-center justify-center shrink-0"
        >
          <Image
            src="/logo/logo_site.png"
            alt="Vascarin Beauty"
            width={160}
            height={55}
            priority
            style={{ height: "34px", width: "auto", objectFit: "contain", display: "block" }}
            className="object-contain h-8 sm:h-10 w-auto"
          />
        </Link>

        {/* 3. SACOLA */}
        <div style={{ display: "flex", alignItems: "center", flexShrink: 0 }} className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleOpenCartClick}
            style={{
              position: "relative",
              padding: "8px",
              color: "#111827",
              backgroundColor: "transparent",
              border: "none",
              borderRadius: "9999px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
            className="relative p-2 text-gray-800 hover:text-black hover:bg-gray-100 rounded-full transition-colors cursor-pointer"
            title="Minha Sacola"
            aria-label="Minha Sacola"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="21"
              height="21"
              style={{ width: "21px", height: "21px", display: "block" }}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <path d="M16 10a4 4 0 0 1-8 0"></path>
            </svg>
            {isMounted && totalCartItems > 0 && (
              <span
                style={{
                  position: "absolute",
                  top: "2px",
                  right: "2px",
                  backgroundColor: "#dc2626",
                  color: "#ffffff",
                  fontSize: "9px",
                  fontWeight: 700,
                  width: "15px",
                  height: "15px",
                  borderRadius: "9999px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {totalCartItems}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* BARRA DE PESQUISA AO CLICAR NA LUPA */}
      {searchOpen && (
        <div
          style={{ maxWidth: "768px", margin: "12px auto 0", paddingTop: "12px", borderTop: "1px solid #f3f4f6" }}
          className="max-w-3xl mx-auto mt-3 pt-3 border-t border-gray-100"
        >
          <form
            onSubmit={handleSearch}
            style={{ display: "flex", alignItems: "center", gap: "8px" }}
            className="flex items-center gap-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Pesquisar perfumes, marcas..."
              style={{
                flex: 1,
                backgroundColor: "#f9fafb",
                border: "1px solid #d1d5db",
                color: "#111827",
                fontSize: "13px",
                borderRadius: "9999px",
                padding: "9px 16px",
              }}
              className="w-full bg-gray-50 border border-gray-300 text-xs sm:text-sm text-gray-900 rounded-full py-2.5 px-4 focus:outline-none focus:border-black"
            />
            <button
              type="submit"
              style={{
                padding: "9px 16px",
                backgroundColor: "#000000",
                color: "#ffffff",
                fontSize: "11px",
                fontWeight: 700,
                textTransform: "uppercase",
                borderRadius: "9999px",
                border: "none",
                cursor: "pointer",
              }}
              className="px-4 py-2.5 bg-black text-white text-xs font-bold uppercase rounded-full cursor-pointer"
            >
              Buscar
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              style={{
                padding: "8px",
                color: "#4b5563",
                backgroundColor: "transparent",
                border: "none",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
              }}
              className="p-2 text-gray-600 hover:text-black text-xs font-bold cursor-pointer"
              aria-label="Fechar pesquisa"
            >
              X
            </button>
          </form>
        </div>
      )}
    </header>
  );
}