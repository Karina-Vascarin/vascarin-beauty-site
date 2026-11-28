"use client";

import { useEffect, useState } from 'react';
import { CATEGORIAS_PADRAO, Cupom, TipoDesconto, normalizarCodigoCupom } from '@/lib/coupons';

interface CuponsTabProps {
  categoriasDisponiveis?: string[];
}

const formInicial: Cupom = {
  codigo: '',
  descricao: '',
  ativo: true,
  tipo_desconto: 'percentual',
  valor_desconto: 10,
  teto_desconto: null,
  valor_minimo_pedido: 0,
  categorias_permitidas: [],
  categorias_excluidas: [],
  data_inicio: '',
  data_fim: '',
  limite_uso_total: null,
  usos_atuais: 0,
  limite_por_cliente: null,
  apenas_primeira_compra: false,
};

function paraInputDatetimeLocal(iso?: string | null): string {
  if (!iso) return '';
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return '';
  const offset = data.getTimezoneOffset() * 60000;
  return new Date(data.getTime() - offset).toISOString().slice(0, 16);
}

export default function CuponsTab({ categoriasDisponiveis = [] }: CuponsTabProps) {
  const [cupons, setCupons] = useState<Cupom[]>([]);
  const [form, setForm] = useState<Cupom>(formInicial);
  const [loading, setLoading] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [feedback, setFeedback] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null);

  const listaCategorias = Array.from(
    new Set([...CATEGORIAS_PADRAO, ...categoriasDisponiveis.filter(Boolean)])
  );

  async function carregarCupons() {
    setLoading(true);
    try {
      const res = await fetch('/api/cupons', { cache: 'no-store' });
      const data = await res.json();
      if (Array.isArray(data)) {
        setCupons(data);
      }
    } catch {
      setFeedback({ tipo: 'erro', texto: 'Não foi possível carregar os cupons.' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregarCupons();
  }, []);

  function alternarCategoria(campo: 'categorias_permitidas' | 'categorias_excluidas', cat: string) {
    setForm((prev) => {
      const atual = prev[campo] || [];
      const existe = atual.includes(cat);
      const atualizado = existe ? atual.filter((item) => item !== cat) : [...atual, cat];
      return { ...prev, [campo]: atualizado };
    });
  }

  function editarCupom(cupom: Cupom) {
    setFeedback(null);
    setForm({
      ...cupom,
      data_inicio: paraInputDatetimeLocal(cupom.data_inicio),
      data_fim: paraInputDatetimeLocal(cupom.data_fim),
      categorias_permitidas: cupom.categorias_permitidas || [],
      categorias_excluidas: cupom.categorias_excluidas || [],
    });
  }

  function limparFormulario() {
    setForm(formInicial);
  }

  async function salvarCupom(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/cupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save',
          ...form,
          codigo: normalizarCodigoCupom(form.codigo),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setFeedback({ tipo: 'erro', texto: data.error || 'Erro ao salvar cupom.' });
      } else {
        setFeedback({ tipo: 'ok', texto: `Cupom ${data.codigo} salvo com sucesso.` });
        limparFormulario();
        await carregarCupons();
      }
    } catch {
      setFeedback({ tipo: 'erro', texto: 'Erro de comunicação ao salvar cupom.' });
    } finally {
      setSalvando(false);
    }
  }

  async function alternarAtivo(cupom: Cupom) {
    if (!cupom.id) return;
    setFeedback(null);
    try {
      const res = await fetch('/api/cupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle', id: cupom.id, ativo: !cupom.ativo }),
      });
      if (res.ok) {
        await carregarCupons();
      }
    } catch {
      setFeedback({ tipo: 'erro', texto: 'Erro ao atualizar status do cupom.' });
    }
  }

  async function excluirCupom(cupom: Cupom) {
    if (!cupom.id) return;
    setFeedback(null);
    try {
      const res = await fetch('/api/cupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', id: cupom.id }),
      });
      if (res.ok) {
        setFeedback({ tipo: 'ok', texto: `Cupom ${cupom.codigo} removido.` });
        if (form.id === cupom.id) limparFormulario();
        await carregarCupons();
      }
    } catch {
      setFeedback({ tipo: 'erro', texto: 'Erro ao remover cupom.' });
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">
            {form.id ? `Editando Cupom: ${form.codigo}` : 'Novo Cupom Promocional'}
          </h2>
          {form.id && (
            <button
              type="button"
              onClick={limparFormulario}
              className="text-sm text-gray-600 underline"
            >
              Cancelar edição
            </button>
          )}
        </div>

        {feedback && (
          <div
            className={`mb-4 rounded-lg px-4 py-3 text-sm font-medium ${
              feedback.tipo === 'ok'
                ? 'bg-green-50 text-green-800 border border-green-200'
                : 'bg-red-50 text-red-800 border border-red-200'
            }`}
          >
            {feedback.texto}
          </div>
        )}

        <form onSubmit={salvarCupom} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Código do Cupom *</label>
              <input
                type="text"
                required
                value={form.codigo}
                onChange={(e) => setForm({ ...form, codigo: normalizarCodigoCupom(e.target.value) })}
                placeholder="EX: VASCARIN10"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm uppercase"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Tipo de Desconto</label>
              <select
                value={form.tipo_desconto}
                onChange={(e) => setForm({ ...form, tipo_desconto: e.target.value as TipoDesconto })}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="percentual">Percentual (%)</option>
                <option value="valor_fixo">Valor Fixo (R$)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                {form.tipo_desconto === 'percentual' ? 'Desconto (%)' : 'Desconto (R$)'}
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.valor_desconto}
                onChange={(e) => setForm({ ...form, valor_desconto: Number(e.target.value) })}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Valor Mínimo do Pedido (R$)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.valor_minimo_pedido}
                onChange={(e) => setForm({ ...form, valor_minimo_pedido: Number(e.target.value) })}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Teto Máximo de Desconto (R$)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.teto_desconto ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    teto_desconto: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                placeholder="Sem teto"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Limite Total de Usos</label>
              <input
                type="number"
                min="0"
                value={form.limite_uso_total ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    limite_uso_total: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                placeholder="Ilimitado"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Limite por Cliente</label>
              <input
                type="number"
                min="0"
                value={form.limite_por_cliente ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    limite_por_cliente: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                placeholder="Ilimitado"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Descrição Interna</label>
              <input
                type="text"
                value={form.descricao || ''}
                onChange={(e) => setForm({ ...form, descricao: e.target.value })}
                placeholder="Ex: Campanha Árabes novembro"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Início da Validade</label>
              <input
                type="datetime-local"
                value={form.data_inicio || ''}
                onChange={(e) => setForm({ ...form, data_inicio: e.target.value })}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Fim da Validade</label>
              <input
                type="datetime-local"
                value={form.data_fim || ''}
                onChange={(e) => setForm({ ...form, data_fim: e.target.value })}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-lg border border-gray-200 p-4">
              <p className="text-xs font-semibold text-gray-800 mb-2">
                Categorias Permitidas (deixe vazio para liberar todas)
              </p>
              <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
                {listaCategorias.map((cat) => {
                  const marcada = (form.categorias_permitidas || []).includes(cat);
                  return (
                    <button
                      key={`perm-${cat}`}
                      type="button"
                      onClick={() => alternarCategoria('categorias_permitidas', cat)}
                      className={`px-2.5 py-1 rounded-full text-xs border transition ${
                        marcada
                          ? 'bg-gray-900 text-white border-gray-900'
                          : 'bg-gray-50 text-gray-700 border-gray-300'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-lg border border-gray-200 p-4">
              <p className="text-xs font-semibold text-gray-800 mb-2">
                Categorias Bloqueadas (não recebem o desconto)
              </p>
              <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
                {listaCategorias.map((cat) => {
                  const bloqueada = (form.categorias_excluidas || []).includes(cat);
                  return (
                    <button
                      key={`excl-${cat}`}
                      type="button"
                      onClick={() => alternarCategoria('categorias_excluidas', cat)}
                      className={`px-2.5 py-1 rounded-full text-xs border transition ${
                        bloqueada
                          ? 'bg-red-700 text-white border-red-700'
                          : 'bg-gray-50 text-gray-700 border-gray-300'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex flex-wrap items-center gap-6">
              <label className="inline-flex items-center gap-2 text-sm text-gray-800">
                <input
                  type="checkbox"
                  checked={form.ativo}
                  onChange={(e) => setForm({ ...form, ativo: e.target.checked })}
                  className="rounded border-gray-300"
                />
                Cupom ativo
              </label>

              <label className="inline-flex items-center gap-2 text-sm text-gray-800">
                <input
                  type="checkbox"
                  checked={form.apenas_primeira_compra}
                  onChange={(e) => setForm({ ...form, apenas_primeira_compra: e.target.checked })}
                  className="rounded border-gray-300"
                />
                Apenas primeira compra
              </label>
            </div>

            <button
              type="submit"
              disabled={salvando}
              className="rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
            >
              {salvando ? 'Salvando...' : form.id ? 'Salvar Alterações' : 'Criar Cupom'}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-gray-900">Cupons Cadastrados ({cupons.length})</h3>
          <button
            type="button"
            onClick={carregarCupons}
            className="text-sm text-gray-700 border border-gray-300 rounded-lg px-3 py-1.5"
          >
            Atualizar lista
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-gray-500">Carregando cupons...</p>
        ) : cupons.length === 0 ? (
          <p className="text-sm text-gray-500">Nenhum cupom cadastrado ainda.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-xs uppercase text-gray-500">
                  <th className="py-2.5 pr-4">Código</th>
                  <th className="py-2.5 pr-4">Desconto</th>
                  <th className="py-2.5 pr-4">Mínimo</th>
                  <th className="py-2.5 pr-4">Categorias</th>
                  <th className="py-2.5 pr-4">Usos</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {cupons.map((c) => (
                  <tr key={c.id || c.codigo}>
                    <td className="py-3 pr-4 font-semibold text-gray-900">{c.codigo}</td>
                    <td className="py-3 pr-4">
                      {c.tipo_desconto === 'percentual'
                        ? `${c.valor_desconto}%`
                        : Number(c.valor_desconto).toLocaleString('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                          })}
                    </td>
                    <td className="py-3 pr-4">
                      {Number(c.valor_minimo_pedido || 0).toLocaleString('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      })}
                    </td>
                    <td className="py-3 pr-4 text-xs text-gray-600">
                      {c.categorias_permitidas?.length
                        ? c.categorias_permitidas.join(', ')
                        : 'Todas as categorias'}
                    </td>
                    <td className="py-3 pr-4 text-xs">
                      {c.usos_atuais ?? 0}
                      {c.limite_uso_total ? ` / ${c.limite_uso_total}` : ''}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                          c.ativo ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {c.ativo ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td className="py-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => editarCupom(c)}
                        className="text-xs px-2.5 py-1 rounded border border-gray-300 text-gray-800"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => alternarAtivo(c)}
                        className="text-xs px-2.5 py-1 rounded border border-gray-300 text-gray-800"
                      >
                        {c.ativo ? 'Desativar' : 'Ativar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => excluirCupom(c)}
                        className="text-xs px-2.5 py-1 rounded border border-red-200 text-red-700"
                      >
                        Excluir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}   