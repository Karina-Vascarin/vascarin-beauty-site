import sys
import os

print("1. Iniciando script...", flush=True)

import re
import time
import pandas as pd
import gspread
from playwright.sync_api import sync_playwright

print("2. Bibliotecas importadas com sucesso.", flush=True)


def resource_path(relative_path: str) -> str:
    base_path = getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(base_path, relative_path)


SPREADSHEET_ID = "1thPkJFXfqg-2ftTF6V1OT7b21Rm4GD9yjbF-bfvv3RA"
TAB_NAME = "todos"
CREDENTIALS_FILE = resource_path("credenciais.json")

print(f"3. Caminho da credencial: {CREDENTIALS_FILE}", flush=True)

CATEGORIAS = [
    "Importados", "Nicho", "Tester", "Árabes", "Brand Collection",
    "Victoria's Secrets", "Tree Hut", "Bath Body Works", "Isabelle La Belle",
    "Secret's hair e parfum", "Decante", "Stella Dustin", "Cuba", "Afeer", "Ciclo",
    "Maquiagem", "Produtos de Beleza"
]


def conectar_google_sheets():
    client = gspread.service_account(filename=CREDENTIALS_FILE)
    sheet = client.open_by_key(SPREADSHEET_ID).worksheet(TAB_NAME)
    return sheet


def main():
    print("Conectando ao Google Sheets...", flush=True)
    worksheet = conectar_google_sheets()

    dados_existentes = worksheet.get_all_records()
    if not dados_existentes:
        print("A planilha está vazia.", flush=True)
        return

    df = pd.DataFrame(dados_existentes)

    if "Nome pesquisa" not in df.columns or "Estoque" not in df.columns:
        print("Erro: As colunas 'Nome pesquisa' e/ou 'Estoque' não foram encontradas na planilha.", flush=True)
        return

    mapa_linhas = {}
    for i in range(len(df)):
        nome_pesquisa = str(df.iloc[i]["Nome pesquisa"]).strip()
        if nome_pesquisa and nome_pesquisa.lower() != "nan":
            mapa_linhas[nome_pesquisa] = i + 2

    print(f"Total de produtos mapeados na planilha para atualização: {len(mapa_linhas)}", flush=True)

    estoque_encontrado_no_site = {}

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1366, "height": 768})
        page = context.new_page()
        page.set_default_timeout(15000)

        print("Acessando o site...", flush=True)
        page.goto("https://marperfumes.vendizap.com/", wait_until="domcontentloaded", timeout=30000)
        page.wait_for_timeout(3000)

        try:
            btn_cookies = page.locator('button[data-acao="aceitar-todas"]')
            if btn_cookies.is_visible(timeout=5000):
                btn_cookies.click()
                print("Cookies aceitos.", flush=True)
                page.wait_for_timeout(1000)
        except Exception:
            pass

        for cat_nome in CATEGORIAS:
            print(f"\n--- Verificando Categoria: {cat_nome} ---", flush=True)

            try:
                page.evaluate("window.scrollTo(0, 0)")
                page.wait_for_timeout(1000)

                elem_cat = page.locator('.vz-secao-categorias__item, .vz-categoria-card, body').get_by_text(cat_nome, exact=True).first
                if not elem_cat.is_visible(timeout=4000):
                    elem_cat = page.get_by_text(cat_nome).first

                if not elem_cat.is_visible(timeout=2000):
                    print(f"Categoria '{cat_nome}' não encontrada. Pulando...", flush=True)
                    continue

                elem_cat.scroll_into_view_if_needed()
                page.wait_for_timeout(800)
                elem_cat.click()
                page.wait_for_timeout(2500)

                print("Carregando todos os produtos da categoria...", flush=True)
                btn_ver_todos = page.locator('button').filter(has_text="Ver todos os produtos").first

                tentativas = 0
                max_tentativas = 25
                ultimo_total = -1
                sem_mudanca = 0

                while tentativas < max_tentativas:
                    try:
                        if btn_ver_todos.is_visible(timeout=500):
                            btn_ver_todos.click()
                            page.wait_for_timeout(1500)
                            break
                    except Exception:
                        pass

                    page.keyboard.press("End")
                    page.wait_for_timeout(700)

                    total_atual = page.locator('.vz-produto-card').count()
                    if total_atual == ultimo_total:
                        sem_mudanca += 1
                        if sem_mudanca >= 3:
                            break
                    else:
                        sem_mudanca = 0
                        ultimo_total = total_atual

                    tentativas += 1

                cards = page.locator('.vz-produto-card').all()
                print(f"Total de cards encontrados: {len(cards)}. Analisando estoque...", flush=True)

                for card in cards:
                    try:
                        nome_elem = card.locator('.vz-produto-card__descricao')
                        if not nome_elem.is_visible(timeout=500):
                            continue
                        nome_pesquisa = nome_elem.inner_text().strip()

                        if not nome_pesquisa or "complemento" in nome_pesquisa.lower():
                            continue

                        if nome_pesquisa in mapa_linhas:
                            estoque = 0
                            if card.locator('text="Comprar"').is_visible(timeout=300):
                                estoque = 5
                            elif card.locator('text="Esgotado"').is_visible(timeout=300):
                                estoque = 0

                            estoque_encontrado_no_site[nome_pesquisa] = estoque
                            print(f"[ESTOQUE CAPTURADO] {nome_pesquisa} -> {estoque}", flush=True)

                    except Exception:
                        continue
            except Exception as e_cat:
                print(f"[AVISO] Erro na categoria '{cat_nome}': {e_cat}", flush=True)
                continue

        browser.close()

    cabecalhos = worksheet.row_values(1)
    try:
        col_index_estoque = cabecalhos.index("Estoque") + 1
    except ValueError:
        print("Coluna 'Estoque' não encontrada no cabeçalho da planilha.", flush=True)
        return

    col_letra = gspread.utils.rowcol_to_a1(1, col_index_estoque)
    col_letra = ''.join([c for c in col_letra if c.isalpha()])

    print(f"\nAtualizando o estoque de {len(estoque_encontrado_no_site)} produtos em lote na planilha...", flush=True)

    batch_data = []
    for nome, novo_estoque in estoque_encontrado_no_site.items():
        linha = mapa_linhas[nome]
        celula_a1 = f"{col_letra}{linha}"
        batch_data.append({
            'range': celula_a1,
            'values': [[novo_estoque]]
        })

    if batch_data:
        tamanho_lote = 100
        for inicio in range(0, len(batch_data), tamanho_lote):
            lote = batch_data[inicio : inicio + tamanho_lote]
            worksheet.batch_update(lote)
            time.sleep(1)
        print("\nAtualização de estoque em lote concluída com sucesso!", flush=True)
    else:
        print("\nNenhum estoque para atualizar.", flush=True)


if __name__ == "__main__":
    rodando_no_actions = os.environ.get("GITHUB_ACTIONS") == "true"
    erro_ocorreu = False

    try:
        main()
    except Exception as e:
        erro_ocorreu = True
        print(f"\n[ERRO CRÍTICO]: {e}", flush=True)
    finally:
        if not rodando_no_actions:
            input("\nPressione ENTER para fechar o console...")

    if erro_ocorreu:
        sys.exit(1)