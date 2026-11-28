export type TipoDesconto = 'percentual' | 'valor_fixo';

export interface Cupom {
  id?: string;
  codigo: string;
  descricao?: string | null;
  ativo: boolean;
  tipo_desconto: TipoDesconto;
  valor_desconto: number;
  teto_desconto?: number | null;
  valor_minimo_pedido: number;
  categorias_permitidas: string[];
  categorias_excluidas: string[];
  data_inicio?: string | null;
  data_fim?: string | null;
  limite_uso_total?: number | null;
  usos_atuais: number;
  limite_por_cliente?: number | null;
  apenas_primeira_compra: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ItemCarrinhoCupom {
  nome?: string;
  categoria?: string;
  preco: number;
  quantidade: number;
}

export interface ResultadoValidacaoCupom {
  valido: boolean;
  motivo?: string;
  desconto: number;
  cupom?: Cupom;
}

export const CATEGORIAS_PADRAO = [
  'Importados',
  'Nicho',
  'Tester',
  'Árabes',
  'Brand Collection',
  "Victoria's Secrets",
  'Tree Hut',
  'Bath Body Works',
  'Isabelle La Belle',
  "Secret's hair e parfum",
  'Decante',
  'Stella Dustin',
  'Cuba',
  'Afeer',
  'Ciclo',
  'Maquiagem',
  'Produtos de Beleza',
];

export function normalizarCodigoCupom(codigo: string): string {
  return codigo.trim().toUpperCase().replace(/\s+/g, '');
}

export function avaliarCupomNoPedido(params: {
  cupom: Cupom;
  itens: ItemCarrinhoCupom[];
  subtotalPedido: number;
  usosDoCliente?: number;
  ehPrimeiraCompra?: boolean;
  agora?: Date;
}): ResultadoValidacaoCupom {
  const {
    cupom,
    itens,
    subtotalPedido,
    usosDoCliente = 0,
    ehPrimeiraCompra = true,
    agora = new Date(),
  } = params;

  if (!cupom.ativo) {
    return { valido: false, motivo: 'Este cupom está inativo.', desconto: 0 };
  }

  if (cupom.data_inicio) {
    const inicio = new Date(cupom.data_inicio);
    if (!Number.isNaN(inicio.getTime()) && agora < inicio) {
      return { valido: false, motivo: 'Este cupom ainda não entrou em vigência.', desconto: 0 };
    }
  }

  if (cupom.data_fim) {
    const fim = new Date(cupom.data_fim);
    if (!Number.isNaN(fim.getTime()) && agora > fim) {
      return { valido: false, motivo: 'Este cupom já expirou.', desconto: 0 };
    }
  }

  if (
    cupom.limite_uso_total !== null &&
    cupom.limite_uso_total !== undefined &&
    cupom.usos_atuais >= cupom.limite_uso_total
  ) {
    return { valido: false, motivo: 'Limite total de usos deste cupom atingido.', desconto: 0 };
  }

  if (
    cupom.limite_por_cliente !== null &&
    cupom.limite_por_cliente !== undefined &&
    usosDoCliente >= cupom.limite_por_cliente
  ) {
    return { valido: false, motivo: 'Você já atingiu o limite de uso deste cupom.', desconto: 0 };
  }

  if (cupom.apenas_primeira_compra && !ehPrimeiraCompra) {
    return { valido: false, motivo: 'Cupom válido apenas para a primeira compra.', desconto: 0 };
  }

  if (subtotalPedido < Number(cupom.valor_minimo_pedido || 0)) {
    const minimoFormatado = Number(cupom.valor_minimo_pedido || 0).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });
    return {
      valido: false,
      motivo: `Pedido mínimo de ${minimoFormatado} para liberar este cupom.`,
      desconto: 0,
    };
  }

  const permitidas = (cupom.categorias_permitidas || []).map((c) => c.toLowerCase().trim());
  const excluidas = (cupom.categorias_excluidas || []).map((c) => c.toLowerCase().trim());

  const itensElegiveis = itens.filter((item) => {
    const cat = (item.categoria || '').toLowerCase().trim();
    if (excluidas.length > 0 && cat && excluidas.includes(cat)) {
      return false;
    }
    if (permitidas.length > 0) {
      return Boolean(cat && permitidas.includes(cat));
    }
    return true;
  });

  if (itens.length > 0 && itensElegiveis.length === 0) {
    return {
      valido: false,
      motivo: 'Nenhum item do carrinho se enquadra nas categorias permitidas deste cupom.',
      desconto: 0,
    };
  }

  const baseCalculo =
    itensElegiveis.length > 0
      ? itensElegiveis.reduce((acc, item) => acc + Number(item.preco || 0) * Number(item.quantidade || 1), 0)
      : subtotalPedido;

  let desconto = 0;
  if (cupom.tipo_desconto === 'percentual') {
    desconto = (baseCalculo * Number(cupom.valor_desconto || 0)) / 100;
    if (cupom.teto_desconto !== null && cupom.teto_desconto !== undefined && cupom.teto_desconto > 0) {
      desconto = Math.min(desconto, Number(cupom.teto_desconto));
    }
  } else {
    desconto = Number(cupom.valor_desconto || 0);
  }

  desconto = Math.max(0, Math.min(desconto, baseCalculo, subtotalPedido));
  desconto = Number(desconto.toFixed(2));

  if (desconto <= 0) {
    return { valido: false, motivo: 'Não foi possível aplicar desconto para os itens selecionados.', desconto: 0 };
  }

  return {
    valido: true,
    desconto,
    cupom,
  };
}