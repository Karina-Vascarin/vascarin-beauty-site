"use client";

import { useCartStore } from '@/store/cart';
import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import TermsModal from './TermsModal';
import { supabase } from '@/lib/supabase';
import { normalizarCodigoCupom } from '@/lib/coupons';

interface CupomAplicado {
  codigo: string;
  desconto: number;
  descricao?: string | null;
}

export default function FloatingCart() {
  const [isMounted, setIsMounted] = useState(false);
  const [localOpen, setLocalOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [hasAcceptedTerms, setHasAcceptedTerms] = useState(false);

  const [deliveryMethod, setDeliveryMethod] = useState<'envio' | 'combinar'>('envio');
  const FRETE_FIXO = 15.00;

  const cartStore = useCartStore() as any;
  const items = cartStore.items || [];
  const storeIsOpen = Boolean(cartStore.isOpen);
  const storeToggleCart = cartStore.toggleCart;
  const storeCloseCart = cartStore.closeCart;
  const removeItem = cartStore.removeItem;
  const updateQuantity = cartStore.updateQuantity || cartStore.updateAmount || (() => {});

  const isOpen = storeIsOpen || localOpen;

  const handleCloseCart = useCallback(() => {
    setLocalOpen(false);
    if (typeof storeCloseCart === "function") {
      storeCloseCart();
    } else if (typeof storeToggleCart === "function" && storeIsOpen) {
      storeToggleCart();
    }
  }, [storeCloseCart, storeToggleCart, storeIsOpen]);

  const [paymentMethod, setPaymentMethod] = useState<'pix' | 'credit'>('pix');
  const [selectedInstallment, setSelectedInstallment] = useState<number>(1);
  const [step, setStep] = useState<'cart' | 'checkout'>('cart');

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');

  // ESTADOS DO CUPOM
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CupomAplicado | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);

  const formatPhone = (value: string) => {
    return value.replace(/\D/g, "").replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{5})(\d)/, "$1-$2").slice(0, 15);
  };

  useEffect(() => {
    setIsMounted(true);
    const clientData = localStorage.getItem('vascarin_client');
    if (clientData) {
      try {
        const parsed = JSON.parse(clientData);
        if (parsed.name) setCustomerName(parsed.name);
        if (parsed.phone) setCustomerPhone(parsed.phone);
      } catch (err) {}
    }

    const onOpenCartEvent = () => {
      setLocalOpen(true);
    };

    window.addEventListener("vascarin:open-cart", onOpenCartEvent);
    return () => {
      window.removeEventListener("vascarin:open-cart", onOpenCartEvent);
    };
  }, []);

  useEffect(() => {
    if (!isMounted) return;

    const syncCartWithSupabase = async () => {
      const clientData = localStorage.getItem('vascarin_client');
      if (!clientData) return;

      const client = JSON.parse(clientData);
      const cleanPhone = client.phone.replace(/\D/g, '');

      try {
        if (items.length > 0) {
          const itensSummary = items.map((i: any) => `${i.quantity || i.amount || 1}x ${i.nome}`).join(', ');

          await supabase.from('carrinhos_abandonados').upsert({
            telefone: cleanPhone,
            nome: client.name,
            itens_summary: itensSummary,
            status: 'Com itens na sacola',
            updated_at: new Date().toISOString()
          }, { onConflict: 'telefone' });
        } else {
          await supabase.from('carrinhos_abandonados').update({
            status: 'Esvaziou a sacola',
            updated_at: new Date().toISOString()
          }).eq('telefone', cleanPhone);
        }
      } catch (error) {
        console.error("Erro ao sincronizar sacola:", error);
      }
    };

    syncCartWithSupabase();
  }, [items, isMounted]);

  const getInfinitePayRate = (installments: number) => {
    switch (installments) {
      case 1: return 0.0420; case 2: return 0.0609; case 3: return 0.0701;
      case 4: return 0.0791; case 5: return 0.0880; case 6: return 0.0967;
      case 7: return 0.1259; case 8: return 0.1342; case 9: return 0.1425;
      case 10: return 0.1506; case 11: return 0.1587; case 12: return 0.1666;
      default: return 0.0420;
    }
  };

  const frete = (step === 'checkout' && deliveryMethod === 'envio') ? FRETE_FIXO : 0;
  const totalProducts = items.reduce((acc: number, item: any) => acc + (Number(item.preco) * (item.quantity || item.amount || 1)), 0);

  const validarCodigoNaApi = useCallback(async (codigoRaw: string) => {
    const codigo = normalizarCodigoCupom(codigoRaw);
    if (!codigo) {
      return { ok: false, motivo: 'Digite um código de cupom.', desconto: 0, codigo: '' };
    }

    const itensFormatados = items.map((item: any) => ({
      nome: item.nome,
      categoria: item.categoria,
      preco: Number(item.preco || 0),
      quantidade: Number(item.quantity || item.amount || 1),
    }));

    const res = await fetch('/api/cupons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'validate',
        codigo,
        subtotalPedido: totalProducts,
        itens: itensFormatados,
      }),
    });

    const data = await res.json();
    if (!res.ok || !data.valido) {
      return {
        ok: false,
        motivo: data.motivo || 'Cupom inválido para este pedido.',
        desconto: 0,
        codigo,
      };
    }

    return {
      ok: true,
      desconto: Number(data.desconto || 0),
      codigo: data.cupom?.codigo || codigo,
      descricao: data.cupom?.descricao || null,
    };
  }, [items, totalProducts]);

  useEffect(() => {
    if (!appliedCoupon || !isMounted) return;

    if (items.length === 0 || totalProducts <= 0) {
      setAppliedCoupon(null);
      setCouponError(null);
      return;
    }

    let ativo = true;
    (async () => {
      try {
        const resultado = await validarCodigoNaApi(appliedCoupon.codigo);
        if (!ativo) return;
        if (resultado.ok) {
          setAppliedCoupon({
            codigo: resultado.codigo,
            desconto: resultado.desconto,
            descricao: resultado.descricao,
          });
          setCouponError(null);
        } else {
          setAppliedCoupon(null);
          setCouponError(resultado.motivo || 'O cupom foi removido por não atender mais às regras.');
        }
      } catch {}
    })();

    return () => {
      ativo = false;
    };
  }, [items, totalProducts, appliedCoupon?.codigo, isMounted, validarCodigoNaApi]);

  const registrarCupomDigitado = useCallback(
    async (
      codigo: string,
      status: 'aplicado' | 'invalido',
      motivo?: string | null
    ) => {
      if (!codigo) return;

      const cleanPhone = customerPhone.replace(/\D/g, '') || null;
      const cleanName = customerName.trim() || null;

      try {
        const { error } = await supabase.from('cupons_digitados').insert({
          codigo_cupom: codigo,
          status_cupom: status,
          motivo: motivo || null,
          subtotal_pedido: totalProducts,
          cliente_nome: cleanName,
          cliente_telefone: cleanPhone,
        });

        if (error) {
          console.error('Erro ao registrar cupom no Supabase:', error.message, error);
        }
      } catch (err) {
        console.error('Falha inesperada ao registrar cupom:', err);
      }
    },
    [customerName, customerPhone, totalProducts]
  );

  const handleApplyCoupon = async (codigoDireto?: string) => {
    const codigoAlvo = normalizarCodigoCupom(codigoDireto ?? couponInput);
    if (!codigoAlvo || items.length === 0) return;
    setIsValidatingCoupon(true);
    setCouponError(null);

    try {
      const resultado = await validarCodigoNaApi(codigoAlvo);
      if (!resultado.ok) {
        const motivoErro = resultado.motivo || 'Cupom inválido.';
        setAppliedCoupon(null);
        setCouponError(motivoErro);
        await registrarCupomDigitado(codigoAlvo, 'invalido', motivoErro);
        return;
      }

      setAppliedCoupon({
        codigo: resultado.codigo,
        desconto: resultado.desconto,
        descricao: resultado.descricao,
      });
      setCouponInput(resultado.codigo);
      await registrarCupomDigitado(resultado.codigo, 'aplicado', null);
    } catch {
      const erroComunicacao = 'Erro ao validar o cupom. Tente novamente.';
      setCouponError(erroComunicacao);
      await registrarCupomDigitado(codigoAlvo, 'invalido', erroComunicacao);
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  const handleApplyCoupon = async (codigoDireto?: string) => {
    const codigoAlvo = normalizarCodigoCupom(codigoDireto ?? couponInput);
    if (!codigoAlvo || items.length === 0) return;
    setIsValidatingCoupon(true);
    setCouponError(null);

    try {
      const resultado = await validarCodigoNaApi(codigoAlvo);
      if (!resultado.ok) {
        setAppliedCoupon(null);
        setCouponError(resultado.motivo || 'Cupom inválido.');
        return;
      }

      setAppliedCoupon({
        codigo: resultado.codigo,
        desconto: resultado.desconto,
        descricao: resultado.descricao,
      });
      setCouponInput(resultado.codigo);
    } catch {
      setCouponError('Erro ao validar o cupom. Tente novamente.');
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  const handlePasteCoupon = async () => {
    setCouponError(null);
    try {
      if (!navigator?.clipboard?.readText) {
        setCouponError('Seu navegador não permite colar automaticamente. Toque no campo e cole.');
        return;
      }
      const text = await navigator.clipboard.readText();
      const cleanCode = normalizarCodigoCupom(text || '');
      if (!cleanCode) {
        setCouponError('Nenhum código encontrado na área de transferência.');
        return;
      }
      setCouponInput(cleanCode);
      if (items.length > 0) {
        await handleApplyCoupon(cleanCode);
      }
    } catch {
      setCouponError('Permissão de colar bloqueada pelo navegador. Cole manualmente no campo.');
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponError(null);
  };

  const descontoCupom = appliedCoupon ? Math.min(Number(appliedCoupon.desconto || 0), totalProducts) : 0;
  const subtotalComDesconto = Math.max(0, totalProducts - descontoCupom);
  const baseTotal = subtotalComDesconto + frete;
  const taxRate = (step === 'checkout' && paymentMethod === 'credit') ? getInfinitePayRate(selectedInstallment) : 0;
  const simulatedTotalWithTax = taxRate > 0 ? (subtotalComDesconto / (1 - taxRate)) + frete : baseTotal;

  const formatPrice = (value: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);

  const handleCheckout = async () => {
    if (!hasAcceptedTerms) {
      alert("Por favor, leia e aceite os Termos de Troca e Devolução para prosseguir.");
      return;
    }
    if (!customerName || !customerPhone) {
      alert("Por favor, preencha seus dados de Nome e WhatsApp.");
      return;
    }

    setIsProcessing(true);

    try {
      const cleanPhone = customerPhone.replace(/\D/g, '');
      const orderId = `VASC-${Date.now().toString().slice(-5)}`;
      const itemsSummary = items.map((i: any) => `${i.quantity || i.amount || 1}x ${i.nome}`).join(', ');

      let cupomFinal: CupomAplicado | null = null;
      let descontoFinal = 0;
      if (appliedCoupon) {
        const recheck = await validarCodigoNaApi(appliedCoupon.codigo);
        if (recheck.ok) {
          cupomFinal = {
            codigo: recheck.codigo,
            desconto: recheck.desconto,
            descricao: recheck.descricao,
          };
          descontoFinal = Math.min(recheck.desconto, totalProducts);
        } else {
          setAppliedCoupon(null);
          setCouponError(recheck.motivo || 'O cupom não é mais válido.');
          alert(recheck.motivo || 'O cupom não é mais válido para este pedido.');
          setIsProcessing(false);
          return;
        }
      }

      const produtosLiquidos = Math.max(0, totalProducts - descontoFinal);
      const totalPedidoFinal = Number((produtosLiquidos + frete).toFixed(2));

      let paymentUrl = "";
      try {
        const response = await fetch('/api/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: items.map((item: any) => ({
              nome: item.nome,
              categoria: item.categoria,
              quantity: item.quantity || item.amount || 1,
              preco: Number(item.preco)
            })),
            couponCode: cupomFinal?.codigo || null,
            discountAmount: descontoFinal,
            total: totalPedidoFinal,
            customer: { name: customerName, phone: cleanPhone, email: "cliente@vascarinbeauty.com" }
          })
        });
        const data = await response.json();
        paymentUrl = data.url || "";
      } catch (e) {
        console.error("Erro ao gerar InfinitePay:", e);
      }

      const pedidoPayloadBase: any = {
        id: orderId,
        nome: customerName,
        telefone: cleanPhone,
        items: itemsSummary,
        total: totalPedidoFinal,
        forma_pagamento: paymentMethod === 'pix' ? 'PIX' : `Cartão (${selectedInstallment}x)`,
        link_pagamento: paymentUrl || 'Link via WhatsApp',
        status: 'Pendente / A Separar',
        tipo: 'Site'
      };

      const { error: insertError } = await supabase.from('pedidos').insert([{
        ...pedidoPayloadBase,
        ...(cupomFinal ? { cupom_codigo: cupomFinal.codigo, desconto_aplicado: descontoFinal } : {})
      }]);

      if (insertError) {
        await supabase.from('pedidos').insert([pedidoPayloadBase]);
      }

      if (cupomFinal) {
        const { data: cupomAtual } = await supabase
          .from('cupons')
          .select('usos_atuais')
          .eq('codigo', cupomFinal.codigo)
          .single();

        if (cupomAtual) {
          await supabase
            .from('cupons')
            .update({
              usos_atuais: Number(cupomAtual.usos_atuais || 0) + 1,
              updated_at: new Date().toISOString()
            })
            .eq('codigo', cupomFinal.codigo);
        }
      }

      await supabase.from('carrinhos_abandonados').delete().eq('telefone', cleanPhone);

      let msg = `NOVO PEDIDO #${orderId}\n\n`;
      msg += `Cliente: ${customerName}\nWhatsApp: ${customerPhone}\n\n`;
      msg += `ITENS:\n`;
      items.forEach((item: any) => {
        const qty = item.quantity || item.amount || 1;
        msg += `- ${qty}x ${item.nome} — ${formatPrice(Number(item.preco) * qty)}\n`;
      });
      if (cupomFinal && descontoFinal > 0) {
        msg += `\nCupom (${cupomFinal.codigo}): -${formatPrice(descontoFinal)}`;
      }
      msg += `\nEntrega: ${deliveryMethod === 'envio' ? `Envio (R$ ${FRETE_FIXO.toFixed(2)})` : 'A Combinar'}`;
      msg += `\nTotal: *${formatPrice(totalPedidoFinal)}*\n`;
      if (paymentUrl) msg += `\nLink InfinitePay: ${paymentUrl}\n`;
      msg += `\nAtenção: Se o pagamento não for realizado, o pedido será desconsiderado.`;

      window.open(`https://wa.me/5511992465042?text=${encodeURIComponent(msg)}`, '_blank');

      if (paymentUrl) {
        window.location.href = paymentUrl;
      } else {
        alert(`Pedido #${orderId} gerado com sucesso!`);
      }

    } catch (error) {
      console.error("Erro ao finalizar:", error);
      alert("Houve um erro ao processar o pedido. Tente novamente.");
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isMounted || !isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex justify-end bg-black/50 backdrop-blur-sm transition-opacity">
      <div className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-300">
        
        {/* Cabeçalho */}
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
          <h2 className="text-sm font-black uppercase tracking-wider text-black">
            Sua Sacola ({items.length})
          </h2>
          <button onClick={handleCloseCart} className="text-gray-400 hover:text-black transition-colors cursor-pointer text-lg font-bold">
            ✕
          </button>
        </div>

        {/* Lista de Itens */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
          {items.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center">
              <p className="text-gray-400 text-sm mb-4">Sua sacola está vazia.</p>
              <button onClick={handleCloseCart} className="bg-black text-white text-xs font-bold uppercase px-6 py-3 hover:bg-zinc-800 transition-colors cursor-pointer rounded-lg">
                Ver Catálogo
              </button>
            </div>
          ) : (
            <>
              {step === 'cart' ? (
                <div className="flex flex-col gap-4">
                  {items.map((item: any, index: number) => {
                    const qty = item.quantity || item.amount || 1;
                    let imageSrc = "";
                    const semImagem = !item.imagem || String(item.imagem).includes('default-image');
                    if (!semImagem) {
                      let rawPath = String(item.imagem).replace(/[\r\n]+/g, '').trim();
                      if (rawPath.startsWith('/produtos/')) rawPath = rawPath.replace('/produtos/', '');
                      else if (rawPath.startsWith('produtos/')) rawPath = rawPath.replace('produtos/', '');
                      const hasExtension = /\.(png|jpe?g|webp)$/i.test(rawPath);
                      imageSrc = encodeURI(`/produtos/${rawPath}${hasExtension ? '' : '.png'}`);
                    }

                    return (
                      <div key={`${item.id || item.nome}-${index}`} className="flex gap-4 items-center border-b border-gray-100 pb-4">
                        <div className="relative w-16 h-16 bg-gray-50 flex-shrink-0 border border-gray-100 rounded-lg overflow-hidden">
                          {imageSrc && <Image src={imageSrc} alt={item.nome} fill unoptimized className="object-contain p-1" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-semibold text-gray-800 truncate">{item.nome}</h4>
                          <span className="text-xs font-bold text-black mt-1 block">{formatPrice(Number(item.preco))}</span>
                          
                          <div className="flex items-center gap-3 mt-2">
                            <div className="flex items-center border border-gray-200 rounded">
                              <button onClick={() => updateQuantity(item.id || item.nome, qty - 1)} className="px-2 py-0.5 text-gray-500 hover:bg-gray-100 cursor-pointer">-</button>
                              <span className="px-2 text-xs font-bold">{qty}</span>
                              <button onClick={() => updateQuantity(item.id || item.nome, qty + 1)} className="px-2 py-0.5 text-gray-500 hover:bg-gray-100 cursor-pointer">+</button>
                            </div>
                            <button onClick={() => removeItem(item.id || item.nome)} className="text-[10px] uppercase font-bold text-red-500 hover:underline cursor-pointer">
                              Remover
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">Dados para Envio</h3>
                    <input 
                      type="text" 
                      placeholder="Nome Completo" 
                      value={customerName} 
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full border border-gray-300 p-3 text-xs rounded-lg focus:outline-none focus:border-black text-gray-900"
                    />
                    <input 
                      type="text" 
                      placeholder="WhatsApp" 
                      value={customerPhone} 
                      onChange={(e) => setCustomerPhone(formatPhone(e.target.value))}
                      className="w-full border border-gray-300 p-3 text-xs rounded-lg focus:outline-none focus:border-black text-gray-900"
                    />
                  </div>

                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-3">
                    <div className="text-[11px] text-amber-900 leading-tight">
                      <span className="font-bold block">Prazo de Entrega</span>
                      <span>Envio estimado de 2 a 3 dias úteis.</span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Forma de Entrega</h3>
                    <div className="grid grid-cols-2 gap-2 mb-3">
                      <button 
                        type="button" 
                        onClick={() => setDeliveryMethod('envio')} 
                        className={`p-3 text-[11px] font-bold uppercase border rounded-lg transition-colors cursor-pointer ${deliveryMethod === 'envio' ? 'border-black bg-black text-white' : 'border-gray-200 text-gray-700 bg-white'}`}
                      >
                        Envio (+R$ 15,00)
                      </button>
                      <button 
                        type="button" 
                        onClick={() => setDeliveryMethod('combinar')} 
                        className={`p-3 text-[11px] font-bold uppercase border rounded-lg transition-colors cursor-pointer ${deliveryMethod === 'combinar' ? 'border-black bg-black text-white' : 'border-gray-200 text-gray-700 bg-white'}`}
                      >
                        A Combinar
                      </button>
                    </div>
                  </div>

                  <div className="mt-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Forma de Pagamento</h3>
                    <div className="grid grid-cols-2 gap-2 mb-3">
                      <button 
                        type="button" 
                        onClick={() => setPaymentMethod('pix')} 
                        className={`p-3 text-xs font-bold uppercase border rounded-lg transition-colors cursor-pointer ${paymentMethod === 'pix' ? 'border-black bg-black text-white' : 'border-gray-200 text-gray-700 bg-white'}`}
                      >
                        PIX
                      </button>
                      <button 
                        type="button" 
                        onClick={() => setPaymentMethod('credit')} 
                        className={`p-3 text-xs font-bold uppercase border rounded-lg transition-colors cursor-pointer ${paymentMethod === 'credit' ? 'border-black bg-black text-white' : 'border-gray-200 text-gray-700 bg-white'}`}
                      >
                        Cartão
                      </button>
                    </div>

                    {paymentMethod === 'credit' && (
                      <select 
                        value={selectedInstallment} 
                        onChange={(e) => setSelectedInstallment(Number(e.target.value))}
                        className="w-full border border-gray-300 p-3 text-xs font-bold rounded-lg bg-white text-gray-900 focus:outline-none focus:border-black cursor-pointer"
                      >
                        <option value={1} className="text-gray-900 font-medium">1x de {formatPrice((subtotalComDesconto / (1 - 0.0420)) + frete)}</option>
                        <option value={2} className="text-gray-900 font-medium">2x de {formatPrice(((subtotalComDesconto / (1 - 0.0609)) + frete) / 2)}</option>
                        <option value={3} className="text-gray-900 font-medium">3x de {formatPrice(((subtotalComDesconto / (1 - 0.0701)) + frete) / 3)}</option>
                        <option value={4} className="text-gray-900 font-medium">4x de {formatPrice(((subtotalComDesconto / (1 - 0.0791)) + frete) / 4)}</option>
                        <option value={5} className="text-gray-900 font-medium">5x de {formatPrice(((subtotalComDesconto / (1 - 0.0880)) + frete) / 5)}</option>
                        <option value={6} className="text-gray-900 font-medium">6x de {formatPrice(((subtotalComDesconto / (1 - 0.0967)) + frete) / 6)}</option>
                      </select>
                    )}
                  </div>

                  <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg flex items-start gap-3 mt-2">
                    <input 
                      type="checkbox" 
                      id="acceptTerms" 
                      checked={hasAcceptedTerms} 
                      onChange={(e) => setHasAcceptedTerms(e.target.checked)} 
                      className="mt-0.5 cursor-pointer accent-black"
                    />
                    <label htmlFor="acceptTerms" className="text-[10px] text-gray-700 leading-tight">
                        Declaro que li e aceito os <TermsModal /> antes de finalizar a compra.
                    </label>
                  </div>
                </div>
              )}

              <div className="p-3.5 bg-gray-50 border border-gray-200 rounded-xl flex flex-col gap-2">
                <label className="text-[10px] font-bold uppercase tracking-wider text-gray-600">
                  Cupom Promocional
                </label>
                {appliedCoupon ? (
                  <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                    <div className="text-xs">
                      <span className="font-black text-green-800">{appliedCoupon.codigo}</span>
                      <span className="text-green-700 ml-2 font-semibold">
                        (-{formatPrice(descontoCupom)})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="text-[10px] font-bold uppercase text-red-600 hover:underline cursor-pointer"
                    >
                      Remover
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      placeholder="Digite seu cupom"
                      value={couponInput}
                      onChange={(e) => setCouponInput(normalizarCodigoCupom(e.target.value))}
                      className="flex-1 min-w-0 border border-gray-300 bg-white px-3 py-2 text-xs rounded-lg uppercase outline-none focus:border-black text-gray-900"
                    />
                    <button
                      type="button"
                      onClick={handlePasteCoupon}
                      disabled={isValidatingCoupon}
                      title="Colar cupom"
                      aria-label="Colar cupom"
                      className="inline-flex items-center justify-center px-2.5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-300 rounded-lg disabled:opacity-50 transition-colors cursor-pointer shrink-0"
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
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyCoupon()}
                      disabled={isValidatingCoupon || !couponInput.trim()}
                      className="px-3.5 py-2 bg-black text-white text-[11px] font-bold uppercase rounded-lg hover:bg-zinc-800 disabled:opacity-50 transition-colors cursor-pointer shrink-0"
                    >
                      {isValidatingCoupon ? 'Validando...' : 'Aplicar'}
                    </button>
                  </div>
                )}
                {couponError && (
                  <p className="text-[11px] font-medium text-red-600">{couponError}</p>
                )}
              </div>
            </>
          )}
        </div>

        {/* Rodapé */}
        {items.length > 0 && (
          <div className="p-6 border-t border-gray-100 bg-gray-50 flex flex-col gap-2.5">
            {descontoCupom > 0 && (
              <>
                <div className="flex justify-between items-center text-xs text-gray-500">
                  <span>Subtotal:</span>
                  <span className="font-semibold text-gray-700">{formatPrice(totalProducts)}</span>
                </div>
                <div className="flex justify-between items-center text-xs text-green-700 font-bold">
                  <span>Desconto ({appliedCoupon?.codigo}):</span>
                  <span>-{formatPrice(descontoCupom)}</span>
                </div>
              </>
            )}

            {step === 'checkout' && deliveryMethod === 'envio' && (
              <div className="flex justify-between items-center text-xs text-gray-500 border-b border-gray-200 pb-2">
                <span>Frete Fixo:</span>
                <span className="font-bold text-black">{formatPrice(FRETE_FIXO)}</span>
              </div>
            )}
            
            <div className="flex justify-between items-center text-sm pt-1">
              <span className="text-gray-500 font-medium">Total:</span>
              <span className="text-xl font-black text-black">
                {formatPrice(step === 'checkout' ? simulatedTotalWithTax : baseTotal)}
              </span>
            </div>

            {step === 'cart' ? (
              <button 
                onClick={() => setStep('checkout')} 
                className="w-full bg-black text-white text-xs font-bold uppercase py-4 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                Avançar para Pagamento
              </button>
            ) : (
              <div className="flex flex-col gap-2">
                <button 
                  onClick={handleCheckout} 
                  disabled={isProcessing || !hasAcceptedTerms} 
                  className="w-full bg-green-600 text-white text-xs font-bold uppercase py-4 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 cursor-pointer shadow-md"
                >
                  {isProcessing ? "GERANDO PEDIDO..." : "IR PARA PAGAMENTO E WHATSAPP"}
                </button>
                <button 
                  onClick={() => setStep('cart')} 
                  className="w-full text-gray-500 text-[10px] font-bold uppercase py-2 hover:text-black transition-colors cursor-pointer"
                >
                  Voltar para sacola
                </button>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}