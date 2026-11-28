"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { obterUrlProduto } from "@/lib/product-link";

interface ShareProductButtonProps {
  product: any;
  className?: string;
}

export default function ShareProductButton({
  product,
  className = "",
}: ShareProductButtonProps) {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [clientData, setClientData] = useState<{ name?: string; phone?: string } | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("vascarin_client");
      if (raw) setClientData(JSON.parse(raw));
    } catch {}
  }, []);

  const registrarCompartilhamento = async (canal: string, url: string) => {
    const payloadCompleto = {
      produto_id: String(product?.id ?? ""),
      produto_nome: String(product?.nome ?? ""),
      categoria: String(product?.categoria ?? product?.marca ?? ""),
      url_compartilhada: url,
      canal,
      cliente_nome: clientData?.name || null,
      cliente_telefone: clientData?.phone ? clientData.phone.replace(/\D/g, "") : null,
    };

    const { error } = await supabase
      .from("compartilhamentos_produto")
      .insert([payloadCompleto]);

    if (error) {
      await supabase.from("compartilhamentos_produto").insert([
        {
          produto_nome: String(product?.nome ?? ""),
          url_compartilhada: url,
          canal,
        },
      ]);
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const url = obterUrlProduto(product);
    const titulo = String(product?.nome || "Produto Vascarin Beauty");
    const texto = `Confira ${titulo} na Vascarin Beauty: ${url}`;

    let canal = "copiar_link";

    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({
          title: titulo,
          text: texto,
          url,
        });
        canal = "natura_share";
        setStatusMsg("Compartilhado");
      } else if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        canal = "copiar_link";
        setStatusMsg("Link copiado");
      } else {
        setStatusMsg(url);
      }
    } catch (err: any) {
      if (err?.name === "AbortError") return;
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url).catch(() => {});
        canal = "copiar_link";
        setStatusMsg("Link copiado");
      }
    }

    try {
      await registrarCompartilhamento(canal, url);
    } catch (dbErr) {
      console.error("Erro ao registrar compartilhamento:", dbErr);
    }

    setTimeout(() => setStatusMsg(null), 2500);
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      title="Compartilhar produto"
      aria-label="Compartilhar produto"
      className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider border border-gray-300 bg-white text-gray-900 rounded-lg hover:border-black transition-colors cursor-pointer ${className}`}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="18" cy="5" r="3"></circle>
        <circle cx="6" cy="12" r="3"></circle>
        <circle cx="18" cy="19" r="3"></circle>
        <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
        <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
      </svg>
      <span>{statusMsg || "Compartilhar"}</span>
    </button>
  );
}