import { NextResponse } from "next/server";

export async function POST() {
  const token = process.env.GITHUB_TOKEN?.trim();
  const owner = (process.env.GITHUB_OWNER || "Karina-Vascarin").trim();
  const repo = (process.env.GITHUB_REPO || "vascarin-beauty-site").trim();
  const workflowId = (process.env.GITHUB_WORKFLOW_ID || "atualizar-py-hora.yml").trim();
  const ref = (process.env.GITHUB_REF || "main").trim();

  if (!token) {
    return NextResponse.json(
      { error: "GITHUB_TOKEN não configurado na Vercel." },
      { status: 500 }
    );
  }

  const endpoint = `https://api.github.com/repos/${owner}/${repo}/actions/workflows/${workflowId}/dispatches`;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      body: JSON.stringify({ ref }),
    });

    if (!response.ok) {
      const detalhes = await response.text();
      return NextResponse.json(
        {
          error: `GitHub recusou (${response.status}) em ${owner}/${repo} -> ${workflowId}: ${detalhes}`,
        },
        { status: response.status }
      );
    }

    return NextResponse.json({
      message: "Automação disparada no GitHub Actions com sucesso!",
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Falha ao comunicar com a API do GitHub." },
      { status: 500 }
    );
  }
}