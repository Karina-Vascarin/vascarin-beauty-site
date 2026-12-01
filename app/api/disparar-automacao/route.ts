import { NextResponse } from "next/server";

export async function POST() {
  const token = process.env.GITHUB_TOKEN;
  const owner = process.env.GITHUB_OWNER;
  const repo = process.env.GITHUB_REPO;
  const workflowId = process.env.GITHUB_WORKFLOW_ID || "atualizar-site.ymll";
  const ref = process.env.GITHUB_REF || "main";

  if (!token || !owner || !repo) {
    return NextResponse.json(
      {
        error:
          "Variáveis GITHUB_TOKEN, GITHUB_OWNER ou GITHUB_REPO não configuradas na Vercel.",
      },
      { status: 500 }
    );
  }

  try {
    const response = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/actions/workflows/${workflowId}/dispatches`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json",
          "X-GitHub-Api-Version": "2022-11-28",
        },
        body: JSON.stringify({ ref }),
      }
    );

    if (!response.ok) {
      const detalhes = await response.text();
      return NextResponse.json(
        {
          error: `GitHub recusou o disparo (status ${response.status}): ${detalhes}`,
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