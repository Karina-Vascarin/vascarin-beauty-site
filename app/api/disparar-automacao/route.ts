import { NextResponse } from "next/server";

export async function POST() {
  const owner = process.env.GITHUB_OWNER;
  const repo = process.env.GITHUB_REPO;
  const token = process.env.GITHUB_TOKEN;

  if (!owner || !repo || !token) {
    return NextResponse.json({ error: "Faltam variáveis na Vercel." }, { status: 500 });
  }

  const res = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/actions/workflows/atualizar-site.yml/dispatches`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ref: "main" }),
    }
  );

  if (!res.ok) {
    return NextResponse.json({ error: "Erro ao chamar o GitHub." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, message: "Atualização iniciada na nuvem!" });
}