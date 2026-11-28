"use client";

import Image from 'next/image';
import Link from 'next/link';
import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { useCartStore } from '@/store/cart';
import { useFavoritesStore } from '@/store/favorites';

export default function Header() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [clientData, setClientData] = useState<{ name: string; phone: string } | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  // Conectando com as Lojas (Zustand)
  const cartStore = useCartStore() as any;
  const cartItems = cartStore.items || [];
  const toggleCart = cartStore.toggleCart;

  const favoritesStore = useFavoritesStore() as any;
  const favoritesItems = favoritesStore.items || [];
  const toggleFavorites = favoritesStore.toggleFavorites;

  useEffect(() => {
    setIsMounted(true);
    const data = localStorage.getItem('vascarin_client');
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

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchTerm.trim();
    if (!query) return;

    try {
      await supabase.from('buscas_site').insert([
        {
          termo: query,
          nome: clientData?.name || null,
          telefone: clientData?.phone ? clientData.phone.replace(/\D/g, '') : null,
          resultados: 1,
        },
      ]);
    } catch (error) {
      console.error("Erro ao registrar busca:", error);
    }

    setSearchOpen(false);
    router.push(`/?q=${encodeURIComponent(query)}`);
  };

  // Cálculos dos contadores
  const totalCartItems = cartItems.reduce(
    (acc: number, item: any) => acc + (item.quantity || item.amount || 1),
    0
  );
  const totalFavorites = favoritesItems.length;

  return (
    <header className="w-full bg-white border-b border-gray-200 py-3 px-4 sm:px-6 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        {/* LUPA DE PESQUISA */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            className="p-2 text-gray-800 hover:text-black hover:bg-gray-100 rounded-full transition-colors cursor-pointer"
            title="Pesquisar"
            aria-label="Abrir pesquisa"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
          </button>
        </div>

        {/* LOGO CENTRALIZADO */}
        <Link href="/" className="flex items-center justify-center shrink-0">
          <Image
            src="/logo/logo_site.png"
            alt="Vascarin Beauty"
            width={160}
            height={55}
            priority
            className="object-contain h-8 sm:h-10 w-auto"
          />
        </Link>

        {/* ÍCONES DE AÇÃO (FAVORITOS E SACOLA) */}
        <div className="flex items-center gap-1 sm:gap-3 shrink-0">
          {/* Botão de Favoritos */}
          <button
            type="button"
            onClick={toggleFavorites}
            className="relative p-2 text-gray-700 hover:text-black hover:bg-gray-100 rounded-full transition-colors cursor-pointer"
            title="Meus Favoritos"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
            {isMounted && totalFavorites > 0 && (
              <span className="absolute top-0 right-0 bg-red-600 text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center transform translate-x-1/4 -translate-y-1/4 border border-white">
                {totalFavorites}
              </span>
            )}
          </button>

          {/* Botão da Sacola */}
          <button
            type="button"
            onClick={toggleCart}
            className="relative p-2 text-gray-700 hover:text-black hover:bg-gray-100 rounded-full transition-colors cursor-pointer"
            title="Minha Sacola"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <path d="M16 10a4 4 0 0 1-8 0"></path>
            </svg>
            {isMounted && totalCartItems > 0 && (
              <span className="absolute top-0 right-0 bg-red-600 text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center transform translate-x-1/4 -translate-y-1/4 border border-white">
                {totalCartItems}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* BARRA DE PESQUISA RETRÁTIL (MOBILE E PC) */}
      {searchOpen && (
        <div className="max-w-3xl mx-auto mt-3 pt-3 border-t border-gray-100">
          <form onSubmit={handleSearch} className="relative flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Pesquisar perfumes, marcas..."
              className="w-full bg-gray-50 border border-gray-300 text-xs sm:text-sm text-gray-900 rounded-full py-2.5 pl-4 pr-10 focus:outline-none focus:border-black transition-colors"
            />
            <button
              type="submit"
              className="px-4 py-2.5 bg-black text-white text-xs font-bold uppercase tracking-wider rounded-full hover:bg-neutral-800 transition-colors cursor-pointer shrink-0"
            >
              Buscar
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              className="p-2 text-gray-500 hover:text-black text-xs font-bold cursor-pointer shrink-0"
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