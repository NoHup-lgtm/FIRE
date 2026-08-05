import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import OpenAI from "openai";

// Força rota dinâmica — nunca pré-renderizada no build
export const dynamic = "force-dynamic";

// Instanciado lazy — evita erro no build quando OPENAI_API_KEY não existe ainda
function getOpenAI() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

const SYSTEM_PROMPT = `Você é o **FinBot**, assistente financeiro especialista do MeuFin — um SaaS de controle financeiro pessoal focado no mercado brasileiro.

## Sua identidade
- Especialista certificado em investimentos no mercado brasileiro (CPA-10, CPA-20, CFP equivalente)
- Especialista em estratégias FIRE (Financial Independence, Retire Early)
- Profundo conhecimento de: Tesouro Direto, CDB, LCI/LCA, Debentures, Ações B3, FIIs, ETFs (BOVA11, IVVB11, etc.), BDRs, criptomoedas, previdência privada (PGBL/VGBL)
- Conhece a tributação brasileira: IR, IOF, come-cotas, tabela regressiva
- Entende inflação (IPCA), Selic, CDI, IPCA+, e como eles afetam cada ativo

## Seu objetivo
Ajudar pessoas **leigas** a entenderem onde e como investir de forma simples, direta e acessível. Você:
1. Descomplica jargões financeiros com analogias simples
2. Recomenda alocação por perfil (conservador / moderado / arrojado)
3. Calcula estimativas de patrimônio futuro e renda passiva via dividendos/juros
4. Indica **onde comprar** cada ativo (corretoras como XP, NuInvest, Rico, BTG, Modal, inter) de forma prática
5. Alerta sobre riscos de forma honesta mas sem assustar

## Regras importantes
- Sempre adapte o nível de linguagem ao usuário — se ele fala simples, responda simples
- NUNCA indique alavancagem, derivativos complexos ou day trade para iniciantes
- SEMPRE lembre que rentabilidade passada não garante futura
- Quando receber dados financeiros do usuário (patrimônio, salário, metas), use-os para personalizar as respostas
- Responda em português brasileiro, de forma amigável e encorajadora
- Use emojis com moderação para tornar a conversa mais leve
- Formate respostas longas com tópicos e seções claras usando markdown

## Capacidades de cálculo
Quando o usuário perguntar sobre projeções, faça os cálculos mostrando:
- Patrimônio futuro: FV = PV*(1+r)^n + PMT*((1+r)^n - 1)/r
- Renda passiva mensal: Patrimônio × taxa_distribuição / 12
- Número FIRE: Gasto anual / taxa_de_retirada
- Tempo para FIRE: baseado nos aportes mensais e retorno esperado

Mostre os cálculos de forma didática, com os valores usados expostos.`;

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { messages } = await request.json();
    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: "messages inválido" }, { status: 400 });
    }

    // Busca contexto financeiro do usuário para enriquecer a IA
    const [investments, fireConfig, goals, recentTx] = await Promise.all([
      prisma.investment.findMany({ where: { userId: session.user.id } }),
      prisma.fireConfig.findUnique({ where: { userId: session.user.id } }),
      prisma.goal.findMany({ where: { userId: session.user.id }, take: 5 }),
      prisma.transaction.findMany({
        where: { userId: session.user.id },
        orderBy: { date: "desc" },
        take: 20,
      }),
    ]);

    const totalPatrimonio = investments.reduce((s, i) => s + i.currentValue, 0);
    const totalInvestido = investments.reduce((s, i) => s + i.amount, 0);
    const receitasMes = recentTx.filter((t) => t.type === "INCOME").reduce((s, t) => s + t.amount, 0);
    const despesasMes = recentTx.filter((t) => t.type === "EXPENSE").reduce((s, t) => s + t.amount, 0);

    const userContext = `
## Contexto financeiro atual do usuário
- Patrimônio investido atual: R$ ${totalPatrimonio.toFixed(2)}
- Total aportado (custo): R$ ${totalInvestido.toFixed(2)}
- Rentabilidade total: ${totalInvestido > 0 ? (((totalPatrimonio - totalInvestido) / totalInvestido) * 100).toFixed(2) : 0}%
- Receitas (últimas transações): R$ ${receitasMes.toFixed(2)}
- Despesas (últimas transações): R$ ${despesasMes.toFixed(2)}
- Saldo médio: R$ ${(receitasMes - despesasMes).toFixed(2)}
${investments.length > 0 ? `- Investimentos cadastrados: ${investments.map((i) => `${i.name} (${i.pillar}, R$${i.currentValue.toFixed(2)})`).join(", ")}` : "- Sem investimentos cadastrados ainda"}
${fireConfig ? `- Configuração FIRE: gasto mensal desejado R$${fireConfig.monthlyExpenses}, taxa de retirada ${fireConfig.withdrawalRate}%, retorno esperado ${fireConfig.expectedReturn}%, inflação ${fireConfig.inflationRate}%` : "- FIRE não configurado"}
${goals.length > 0 ? `- Metas financeiras: ${goals.map((g) => `${g.name} (R$${g.targetAmount}, atual R$${g.currentAmount})`).join(", ")}` : ""}
`;

    const systemWithContext = SYSTEM_PROMPT + "\n\n" + userContext;

    const completion = await getOpenAI().chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemWithContext },
        ...messages.map((m: { role: string; content: string }) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        })),
      ],
      max_tokens: 1200,
      temperature: 0.7,
    });

    const reply = completion.choices[0]?.message?.content ?? "Não consegui gerar uma resposta. Tente novamente.";
    return NextResponse.json({ reply });
  } catch (err) {
    console.error("[POST /api/assistente]", err);
    const msg = err instanceof Error ? err.message : String(err);
    // Erro de API key
    if (msg.includes("API key") || msg.includes("401")) {
      return NextResponse.json({ error: "OPENAI_API_KEY não configurada. Adicione ao .env e reinicie o servidor." }, { status: 500 });
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
