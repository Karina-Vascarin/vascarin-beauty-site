"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { obterUrlProduto } from "@/lib/product-link";

interface ShareProductButtonProps {
  productId?: string;
  productName: string;
  productCategory?: string;
  className?: string;
}

export default function ShareProductButton({
  productId = "",
  productName,
  productCategory = "",
  className = "",
}: ShareProductButtonProps) {
  const [sharedFeedback, setSharedFeedback] = useState(false);
  const [clientData, setClientData] = useState<{ name?: string; phone?: string } | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("vascarin_client");
      if (raw) setClientData(JSON.parse(raw));
    } catch {}
  }, []);

  const registrarCompartilhamento = async (canal: string, url: string) => {
    const titulo = productName || "Produto Vascarin Beauty";
    const payloadCompleto = {
      produto_id: productId || null,
      produto_nome: titulo,
      categoria: productCategory || null,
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
          produto_nome: titulo,
          url_compartilhada: url,
          canal,
        },
      ]);
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const url = obterUrlProduto({ id: productId, nome: productName });
    const titulo = productName || "Produto Vascarin Beauty";
    const texto = `Confira ${titulo} na Vascarin Beauty: ${url}`;

    let canal = "copiar_link";
    let compartilhou = false;

    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({
          title: titulo,
          text: texto,
        });
        canal = "native_share";
        compartilhou = true;
      } else if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        canal = "copiar_link";
        compartilhou = true;
      }
    } catch (err: any) {
      if (err?.name === "AbortError") return;
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url).catch(() => {});
        canal = "copiar_link";
        compartilhou = true;
      }
    }

    if (!compartilhou) return;

    setSharedFeedback(true);
    setTimeout(() => setSharedFeedback(false), 1800);

    try {
      await registrarCompartilhamento(canal, url);
    } catch (dbErr) {
      console.error("Erro ao registrar compartilhamento:", dbErr);
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      title={sharedFeedback ? "Link copiado/compartilhado" : "Compartilhar produto"}
      aria-label="Compartilhar produto"
      className={`inline-flex items-center justify-center w-8 h-8 rounded-full border transition-colors cursor-pointer shrink-0 ${
        sharedFeedback
          ? "bg-black text-white border-black"
          : "bg-white text-gray-800 border-gray-200 hover:border-black hover:text-black"
      } ${className}`}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M22 2L11 13"></path>
        <path d="M22 2L15 22L11 13L2 9L22 2Z"></path>
      </svg>
    </button>
  );
}