import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { avaliarCupomNoPedido, Cupom, normalizarCodigoCupom } from '@/lib/coupons';

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('cupons')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data || []);
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao buscar cupons.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const action = body.action || 'save';

    if (action === 'validate') {
      const codigo = normalizarCodigoCupom(String(body.codigo || ''));
      if (!codigo) {
        return NextResponse.json({ valido: false, motivo: 'Informe um código de cupom.', desconto: 0 }, { status: 400 });
      }

      const { data: cupom, error } = await supabase
        .from('cupons')
        .select('*')
        .eq('codigo', codigo)
        .single();

      if (error || !cupom) {
        return NextResponse.json({ valido: false, motivo: 'Cupom não encontrado.', desconto: 0 }, { status: 404 });
      }

      const resultado = avaliarCupomNoPedido({
        cupom: cupom as Cupom,
        itens: Array.isArray(body.itens) ? body.itens : [],
        subtotalPedido: Number(body.subtotalPedido || 0),
        usosDoCliente: Number(body.usosDoCliente || 0),
        ehPrimeiraCompra: body.ehPrimeiraCompra !== false,
      });

      return NextResponse.json(resultado, { status: resultado.valido ? 200 : 400 });
    }

    if (action === 'toggle') {
      const { id, ativo } = body;
      if (!id) {
        return NextResponse.json({ error: 'ID do cupom é obrigatório.' }, { status: 400 });
      }

      const { data, error } = await supabase
        .from('cupons')
        .update({ ativo: Boolean(ativo), updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      return NextResponse.json(data);
    }

    if (action === 'delete') {
      const { id } = body;
      if (!id) {
        return NextResponse.json({ error: 'ID do cupom é obrigatório.' }, { status: 400 });
      }

      const { error } = await supabase.from('cupons').delete().eq('id', id);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      return NextResponse.json({ success: true });
    }

    // action === 'save' (criar ou atualizar)
    const codigo = normalizarCodigoCupom(String(body.codigo || ''));
    if (!codigo) {
      return NextResponse.json({ error: 'O código do cupom é obrigatório.' }, { status: 400 });
    }

    const payload = {
      codigo,
      descricao: body.descricao ? String(body.descricao).trim() : null,
      ativo: body.ativo !== false,
      tipo_desconto: body.tipo_desconto === 'valor_fixo' ? 'valor_fixo' : 'percentual',
      valor_desconto: Number(body.valor_desconto || 0),
      teto_desconto:
        body.teto_desconto === '' || body.teto_desconto === null || body.teto_desconto === undefined
          ? null
          : Number(body.teto_desconto),
      valor_minimo_pedido: Number(body.valor_minimo_pedido || 0),
      categorias_permitidas: Array.isArray(body.categorias_permitidas)
        ? body.categorias_permitidas.filter(Boolean)
        : [],
      categorias_excluidas: Array.isArray(body.categorias_excluidas)
        ? body.categorias_excluidas.filter(Boolean)
        : [],
      data_inicio: body.data_inicio ? new Date(body.data_inicio).toISOString() : null,
      data_fim: body.data_fim ? new Date(body.data_fim).toISOString() : null,
      limite_uso_total:
        body.limite_uso_total === '' || body.limite_uso_total === null || body.limite_uso_total === undefined
          ? null
          : Number(body.limite_uso_total),
      usos_atuais: Number(body.usos_atuais || 0),
      limite_por_cliente:
        body.limite_por_cliente === '' || body.limite_por_cliente === null || body.limite_por_cliente === undefined
          ? null
          : Number(body.limite_por_cliente),
      apenas_primeira_compra: Boolean(body.apenas_primeira_compra),
      updated_at: new Date().toISOString(),
    };

    if (body.id) {
      const { data, error } = await supabase
        .from('cupons')
        .update(payload)
        .eq('id', body.id)
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json(data);
    } else {
      const { data, error } = await supabase
        .from('cupons')
        .insert([payload])
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json(data, { status: 201 });
    }
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao processar solicitação de cupom.' }, { status: 500 });
  }
}