"use client";

import Link from 'next/link';
import { useCartStore } from '@/store/cart';
import { useState, useEffect } from 'react';
import ProductModal from './ProductModal';
import ShareProductButton from './ShareProductButton';
import { supabase } from '@/lib/supabase';
import { gerarSlugProduto } from '@/lib/product-link';

interface ProductCardProps {
  product: any;
}

function parseValor(val: unknown): number {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : 0;
  }
  if (val === null || val === undefined) return 0;

  const limpo = String(val)
    .replace(/R\$/gi, '')
    .replace(/%/g, '')
    .replace(/\s+/g, '')
    .trim();

  if (!limpo) return 0;

  const normalizado =
    limpo.includes(',') && limpo.includes('.')
      ? limpo.replace(/\./g, '').replace(',', '.')
      : limpo.includes(',')
      ? limpo.replace(',', '.')
      : limpo;

  const num = Number(normalizado);
  return Number.isFinite(num) ? num : 0;
}

function formatarBRL(valor: number): string {
  return Number(valor || 0).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function ProductCard({ product }: ProductCardProps) {
  const addItemToCart = useCartStore((state) => state.addItem);

  const [isModalOpen, setIsModalOpen] = useState(false);

  // ESTADOS DO MODAL "AVISE-ME"
  const [showAviseModal, setShowAviseModal] = useState(false);
  const [aviseName, setAviseName] = useState('');
  const [avisePhone, setAvisePhone] = useState('');
  const [isSubmittingAvise, setIsSubmittingAvise] = useState(false);

  const productSlug = gerarSlugProduto(product);
  const productHref = `/produto/${encodeURIComponent(productSlug)}`;

  // Tratamento do estoque
  const estoqueBruto =
    product.estoque ?? product.quantidade ?? product.disponibilidade ?? product.qtd ?? 0;
  const estoqueNum =
    estoqueBruto !== undefined && estoqueBruto !== '' && !isNaN(Number(estoqueBruto))
      ? Number(estoqueBruto)
      : 0;
  const isEsgotado = estoqueNum <= 0;

  // Leitura segura de preço e desconto sem duplicar cálculo
  const descontoBruto = parseValor(
    product.descontoPercentual ??
      product.desconto ??
      product.Desconto ??
      product['Porcentagem de Desconto'] ??
      0
  );
  const temDesconto = descontoBruto > 0 && descontoBruto < 100;
  const percentualExibido = temDesconto ? Math.round(descontoBruto) : 0;

  const precoBasePlanilha = parseValor(
    product.precoOriginal ??
      product.preco_original ??
      product.Preco ??
      product.Preço ??
      product.preco ??
      product.valor ??
      0
  );
  const precoAtualCampo = parseValor(product.preco ?? product.valor ?? 0);

  let precoAntigoExibido = precoBasePlanilha;
  let precoNovoExibido = precoAtualCampo > 0 ? precoAtualCampo : precoBasePlanilha;

  if (temDesconto) {
    // Se a API já enviou precoOriginal maior que precoAtual, respeita exatamente os dois valores
    if (
      product.precoOriginal !== undefined &&
      product.precoOriginal !== null &&
      parseValor(product.precoOriginal) > 0 &&
      precoAtualCampo > 0 &&
      parseValor(product.precoOriginal) > precoAtualCampo
    ) {
      precoAntigoExibido = parseValor(product.precoOriginal);
      precoNovoExibido = precoAtualCampo;
    } else {
      // Caso contrário, trata o valor base como original e aplica o desconto uma única vez
      const base = precoBasePlanilha > 0 ? precoBasePlanilha : precoAtualCampo;
      precoAntigoExibido = base;
      precoNovoExibido = Number((base * (1 - percentualExibido / 100)).toFixed(2));
    }
  } else {
    // Sem desconto: mostra o valor normal sem alterar nem riscar
    precoNovoExibido = precoAtualCampo > 0 ? precoAtualCampo : precoBasePlanilha;
    precoAntigoExibido = precoNovoExibido;
  }

  const mostrarPromocao =
    temDesconto && precoNovoExibido > 0 && precoAntigoExibido > precoNovoExibido;

  const produtoParaCarrinho = {
    ...product,
    preco: precoNovoExibido,
    precoOriginal: mostrarPromocao ? precoAntigoExibido : precoNovoExibido,
    descontoPercentual: mostrarPromocao ? percentualExibido : 0,
    quantidade: 1,
  };

  // Função da Máscara de Telefone
  const formatPhone = (value: string) => {
    return value
      .replace(/\D/g, '')
      .replace(/(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{5})(\d)/, '$1-$2')
      .slice(0, 15);
  };

  const triggerAviseMe = () => {
    let clientName = '';
    let clientPhone = '';

    try {
      const localData = localStorage.getItem('vascarin_client');
      if (localData) {
        const parsed = JSON.parse(localData);
        clientName = parsed.name || '';
        clientPhone = parsed.phone || '';
      }
    } catch (e) {}

    if (clientName && clientPhone) {
      registrarAviseMe(clientName, clientPhone);
    } else {
      setShowAviseModal(true);
    }
  };

  const registrarAviseMe = async (nome: string, telefone: string) => {
    const cleanPhone = telefone.replace(/\D/g, '');

    if (cleanPhone.length !== 11) {
      alert('Por favor, digite um número de WhatsApp válido com 11 dígitos.');
      return;
    }

    setIsSubmittingAvise(true);

    try {
      await supabase.from('fila_espera').insert([
        {
          nome: nome,
          telefone: cleanPhone,
          produto: product.nome,
        },
      ]);

      alert(
        `Pronto, ${nome}! Vamos te avisar no WhatsApp assim que o ${product.nome} estiver disponível.`
      );
      setShowAviseModal(false);

      localStorage.setItem(
        'vascarin_client',
        JSON.stringify({ name: nome, phone: cleanPhone, wantsUpdates: true })
      );

      await supabase.from('clientes').upsert(
        {
          telefone: cleanPhone,
          nome: nome,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'telefone' }
      );
    } catch (err) {
      alert('Erro ao registrar na fila de espera. Tente novamente.');
    } finally {
      setIsSubmittingAvise(false);
    }
  };

  const handleSubmitAviseModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aviseName || !avisePhone) return;
    registrarAviseMe(aviseName, avisePhone);
  };

  // MONTAGEM DO CAMINHO DA IMAGEM E VERIFICAÇÃO DE CÉLULA EM BRANCO
  let basePath = '';
  const imagemValor = product.imagem ? String(product.imagem).trim() : '';

  if (imagemValor !== '' && !imagemValor.includes('default-image')) {
    let rawPath = imagemValor.replace(/[\r\n]+/g, '').trim();
    if (rawPath.startsWith('/produtos/')) rawPath = rawPath.replace('/produtos/', '');
    if (rawPath.startsWith('produtos/')) rawPath = rawPath.replace('produtos/', '');
    const hasExtension = /\.(png|jpe?g|webp)$/i.test(rawPath);
    basePath = `/produtos/${rawPath}${hasExtension ? '' : '.png'}`;
  }

  const [imgSrc, setImgSrc] = useState(basePath);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgSrc(basePath);
    setImgError(false);
  }, [basePath]);

  const mostrarImagem = basePath !== '' && !!imgSrc && !imgError;
  const categoriaExibida = product.categoria || product.marca || 'Perfumes';

  return (
    <>
      <div className="bg-white border border-gray-100 flex flex-col relative group p-4 rounded-2xl shadow-sm hover:border-black transition-all">
        {/* Imagem do Produto com link próprio */}
        <Link
          href={productHref}
          className="relative w-full h-48 mb-4 bg-gray-50 rounded-xl overflow-hidden flex items-center justify-center group-hover:opacity-90 transition-opacity"
          title={`Abrir página de ${product.nome}`}
        >
          {mostrarPromocao && !isEsgotado && (
            <span className="absolute top-2.5 left-2.5 z-10 bg-black text-white text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full shadow-sm">
              -{percentualExibido}% OFF
            </span>
          )}

          {mostrarImagem ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={imgSrc}
              alt={product.nome}
              className="w-full h-full object-contain p-2"
              onError={() => setImgError(true)}
            />
          ) : (
            <span className="text-xs text-gray-400 font-bold uppercase tracking-widest">
              Sem foto
            </span>
          )}

          {isEsgotado && (
            <div className="absolute inset-0 bg-white/75 flex items-center justify-center">
              <span className="bg-red-600 text-white text-[10px] uppercase font-bold px-3 py-1 tracking-wider shadow-sm rounded-full">
                Esgotado
              </span>
            </div>
          )}
        </Link>

        {/* Detalhes do Produto */}
        <div className="flex flex-col flex-1 justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
              {categoriaExibida}
            </span>
            <Link
              href={productHref}
              className="block text-xs font-medium text-gray-800 line-clamp-2 mt-1 mb-2 hover:underline"
            >
              {product.nome}
            </Link>
          </div>

          <div>
            <div className="mb-3 flex items-end justify-between gap-2">
              <div className="flex flex-col">
                {mostrarPromocao ? (
                  <>
                    <span className="text-[11px] text-gray-400 line-through">
                      R$ {formatarBRL(precoAntigoExibido)}
                    </span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-sm font-black text-black">
                        R$ {formatarBRL(precoNovoExibido)}
                      </span>
                      <span className="text-[10px] font-extrabold uppercase text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                        {percentualExibido}% off
                      </span>
                    </div>
                  </>
                ) : (
                  <span className="text-sm font-bold text-black">
                    R$ {formatarBRL(precoNovoExibido)}
                  </span>
                )}
              </div>

              <ShareProductButton
                productId={String(product?.id ?? '')}
                productName={String(product?.nome ?? '')}
                productCategory={String(categoriaExibida)}
              />
            </div>

            {isEsgotado ? (
              <button
                type="button"
                onClick={triggerAviseMe}
                className="w-full bg-zinc-800 text-white text-[10px] font-bold uppercase py-3 rounded-xl hover:bg-black transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              >
                Avise-me quando chegar
              </button>
            ) : (
              <button
                type="button"
                onClick={() => addItemToCart(produtoParaCarrinho)}
                className="w-full bg-black text-white text-xs font-bold uppercase py-3 rounded-xl hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                Comprar
              </button>
            )}
          </div>
        </div>
      </div>

      <ProductModal
        product={produtoParaCarrinho}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAddToCart={(item: any) => addItemToCart({ ...item, quantidade: 1 })}
      />

      {/* MODAL "AVISE-ME QUANDO CHEGAR" */}
      {showAviseModal && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="bg-white relative w-full max-w-md rounded-2xl shadow-2xl p-8 flex flex-col gap-5 animate-in fade-in zoom-in duration-300">
            <button
              type="button"
              onClick={() => setShowAviseModal(false)}
              className="absolute top-4 right-4 p-2 text-gray-400 hover:text-black hover:bg-gray-100 rounded-full transition-colors cursor-pointer"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>

            <div className="text-center mt-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 block mb-1">
                Fila de Espera
              </span>
              <h2 className="text-sm font-bold text-gray-800 pr-4 pl-4">
                Avise-me quando chegar!
              </h2>
              <p className="text-xs text-gray-500 mt-2">
                Identifique-se para avisarmos assim que o{' '}
                <strong className="text-black">{product.nome}</strong> voltar ao estoque.
              </p>
            </div>

            <form onSubmit={handleSubmitAviseModal} className="flex flex-col gap-3 mt-2">
              <div>
                <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">
                  Seu Nome
                </label>
                <input
                  type="text"
                  placeholder="Digite seu nome"
                  value={aviseName}
                  onChange={(e) => setAviseName(e.target.value)}
                  className="w-full border border-gray-300 p-3 text-xs rounded-lg focus:outline-none focus:border-black"
                  required
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">
                  Seu WhatsApp
                </label>
                <input
                  type="text"
                  placeholder="(11) 99999-9999"
                  value={avisePhone}
                  onChange={(e) => setAvisePhone(formatPhone(e.target.value))}
                  className="w-full border border-gray-300 p-3 text-xs rounded-lg focus:outline-none focus:border-black"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isSubmittingAvise}
                className="w-full bg-black text-white text-xs font-bold uppercase py-4 rounded-lg hover:bg-zinc-800 transition-colors mt-2 cursor-pointer disabled:opacity-50"
              >
                {isSubmittingAvise ? 'Registrando...' : 'Me avise no WhatsApp'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}