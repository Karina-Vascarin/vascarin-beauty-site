export function gerarSlugProduto(product: any): string {
  const base = String(product?.nome || product?.id || "produto")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  const sufixo = String(product?.id || "")
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 12);

  return sufixo ? `${base}-${sufixo}` : base || "produto";
}

export function obterUrlProduto(product: any): string {
  const slug = gerarSlugProduto(product);
  const path = `/produto/${encodeURIComponent(slug)}`;
  if (typeof window !== "undefined" && window.location?.origin) {
    return `${window.location.origin}${path}`;
  }
  return path;
}