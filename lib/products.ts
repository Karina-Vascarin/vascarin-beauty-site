export async function getProducts() {
  // URL formatada para exportar diretamente os dados em CSV da planilha nova
  const PLANILHA_URL = "https://docs.google.com/spreadsheets/d/1OCL4031TtnsRLFJqf_mf5KSv0R6Eev8cqKfMR5YMb7A/gviz/tq?tqx=out:csv&sheet=todos";

  try {
    const response = await fetch(PLANILHA_URL, { 
      cache: 'no-store',
      next: { revalidate: 0 } 
    });
    
    if (!response.ok) {
      throw new Error("Não foi possível acessar a planilha online.");
    }
    
    const csvText = await response.text();

    const linhas = csvText.split('\n').map(l => l.trim()).filter(l => l !== '');
    if (linhas.length === 0) return [];

    const separador = linhas[0].includes(';') ? ';' : ',';
    
    const parseLine = (linha: string) => {
      const resultado = [];
      let celula = '';
      let dentroDeAspas = false;
      for (let i = 0; i < linha.length; i++) {
        const char = linha[i];
        if (char === '"' && linha[i+1] === '"') {
          celula += '"';
          i++;
        } else if (char === '"') {
          dentroDeAspas = !dentroDeAspas;
        } else if (char === separador && !dentroDeAspas) {
          resultado.push(celula);
          celula = '';
        } else {
          celula += char;
        }
      }
      resultado.push(celula);
      return resultado;
    };

    const cabecalhosRaw = parseLine(linhas[0]);
    const cabecalhos = cabecalhosRaw.map(c => 
      c.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    );

    const produtos = linhas.slice(1).map((linha, index) => {
      const valores = parseLine(linha);
      const produto: any = { id: `prod_${index}`, categoria: 'Geral' };
      
      cabecalhos.forEach((cabecalho, idx) => {
        let valor = (valores[idx] || '').trim();
        
        if (cabecalho.includes('nome') || cabecalho.includes('produto')) {
          produto.nome = valor;
        } 
        else if (cabecalho.includes('preco') || cabecalho.includes('valor') || cabecalho === 'preco atual') {
          const numeroLimpo = valor.replace('R$', '').replace(/\./g, '').replace(',', '.').trim();
          produto.preco = Number(numeroLimpo) || 0;
        } 
        else if (cabecalho.includes('estoque') || cabecalho.includes('quantidade') || cabecalho.includes('qtd')) {
          produto.estoque = Number(valor) || 0;
          produto.quantidade = Number(valor) || 0;
        } 
        else if (cabecalho.includes('imagem') || cabecalho.includes('foto') || cabecalho.includes('img')) {
          produto.imagem = valor;
        } 
        else if (cabecalho.includes('categoria')) {
          produto.categoria = valor || 'Geral';
        }
        else if (cabecalho.includes('marca') && (!produto.categoria || produto.categoria === 'Geral')) {
          produto.categoria = valor || 'Geral';
        }
        else {
          produto[cabecalho] = valor;
        }
      });
      
      // Garante que se a categoria veio vazia, assume um valor padrão para aparecer na aba
      if (!produto.categoria) {
        produto.categoria = 'Brand Collection';
      }

      return produto;
    });
    // ⬇️ COLE ESTAS LINHAS AQUI, LOGO ANTES DO RETURN PRODUTOS:
    produtos.sort((a, b) => {
      const estoqueA = Number(a.estoque ?? a.quantidade ?? a.disponibilidade ?? 0);
      const estoqueB = Number(b.estoque ?? b.quantidade ?? b.disponibilidade ?? 0);

      const dispA = estoqueA > 0 ? 1 : 0;
      const dispB = estoqueB > 0 ? 1 : 0;

      // Joga os produtos esgotados (estoque <= 0) para o final da lista
      return dispB - dispA;
    });

    return produtos;

  } catch (error) {
    console.error("Erro ao ler a planilha do Google Sheets:", error);
    return []; 
  }
}