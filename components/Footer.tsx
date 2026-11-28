"use client";

import Link from "next/link";

export default function Footer() {
  return (
    <footer className="w-full mt-auto">
      {/* FAIXA PRETA INSTITUCIONAL E CONFIANÇA */}
      <section
        aria-label="Informações da loja e segurança"
        style={{
          backgroundColor: "#000000",
          color: "#ffffff",
          padding: "32px 16px",
          width: "100%",
        }}
        className="w-full bg-black text-white py-8 px-4 sm:px-6 border-t border-neutral-800"
      >
        <div
          style={{
            maxWidth: "1280px",
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "24px",
          }}
          className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-left"
        >
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 mb-1.5">
              Origem e Atendimento
            </p>
            <p className="text-sm font-bold text-white">São Paulo - SP</p>
            <p className="text-xs text-neutral-300 mt-1">
              Operação em São Paulo com envio para todo o Brasil.
            </p>
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 mb-1.5">
              Entregas
            </p>
            <p className="text-sm font-bold text-white">Envio para todo o Brasil</p>
            <p className="text-xs text-neutral-300 mt-1">
              Despacho organizado com acompanhamento do pedido.
            </p>
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 mb-1.5">
              Pagamento Seguro
            </p>
            <p className="text-sm font-bold text-white">Checkout InfinitePay</p>
            <p className="text-xs text-neutral-300 mt-1">
              Ambiente de pagamento confiável e protegido via InfinitePay.
            </p>
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 mb-1.5">
              Redes Sociais
            </p>
            <a
              href="https://www.instagram.com/vascarin.beauty/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block text-sm font-bold text-white underline underline-offset-4 hover:text-neutral-300 transition-colors"
            >
              Instagram: @vascarin.beauty
            </a>
            <p className="text-xs text-neutral-300 mt-1">
              Novidades, lançamentos e atendimento direto.
            </p>
          </div>
        </div>
      </section>

      {/* BASE INFERIOR */}
      <div className="w-full bg-white text-gray-600 border-t border-gray-200 py-4 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
          <span>© 2026 VASCARIN BEAUTY. Todos os direitos reservados.</span>
          <div className="flex items-center gap-4">
            <Link href="/termos" className="hover:text-black underline underline-offset-2">
              Termos de Troca e Devolução
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}