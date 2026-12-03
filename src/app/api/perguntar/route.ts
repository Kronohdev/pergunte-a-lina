import { NextResponse } from "next/server";
import {
  LIMITES,
  MENSAGENS,
  MENSAGENS_ERRO,
  type CodigoErro,
  type ErroApi,
  type RespostaLina,
} from "../../../lib/contratos";
import { lerConfigDeepseek } from "../../../lib/env";
import { obterSupabase, supabaseConfigurado } from "../../../lib/supabase/servidor";
import { criarDependenciasPadrao, executarNucleo } from "../../../lib/nucleo/nucleo";
import { hojeEmFuso, validarPedido } from "../../../lib/api/validar-pedido";
import {
  criarEntradaFila,
  extrairIp,
  hashIp,
  registrarPergunta,
  verificarLimites,
} from "../../../lib/api/persistencia";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

function erro(status: number, mensagem: string, codigo: CodigoErro, extra: Record<string, string> = {}) {
  const corpo: ErroApi = { erro: mensagem, codigo };
  return NextResponse.json(corpo, { status, headers: { "Cache-Control": "no-store", ...extra } });
}

export async function POST(req: Request) {
  try {
    const configDeepseek = lerConfigDeepseek();
    if (!supabaseConfigurado() || configDeepseek === null) {
      console.error(!supabaseConfigurado() ? MENSAGENS.SUPABASE_AUSENTE : MENSAGENS.DEEPSEEK_AUSENTE);
      return erro(503, MENSAGENS_ERRO.CONFIGURACAO, "configuracao_ausente");
    }

    const texto = await req.text();
    if (Buffer.byteLength(texto, "utf8") > LIMITES.CORPO_MAX_BYTES) {
      return erro(400, MENSAGENS_ERRO.CORPO_GRANDE, "entrada_invalida");
    }
    let json: unknown;
    try {
      json = JSON.parse(texto);
    } catch {
      return erro(400, MENSAGENS_ERRO.CORPO_INVALIDO, "entrada_invalida");
    }

    const v = validarPedido(json, hojeEmFuso());
    if (!v.ok) return erro(400, v.erro, "entrada_invalida");

    const supabase = obterSupabase();
    const ipHash = hashIp(extrairIp(req.headers));

    const limites = await verificarLimites(supabase, ipHash);
    if (!limites.permitido) {
      const segundos = Math.max(1, Math.ceil((Date.parse(limites.reinicia_em) - Date.now()) / 1000) || 1);
      return erro(
        429,
        limites.escopo === "ip" ? MENSAGENS_ERRO.LIMITE_IP : MENSAGENS_ERRO.LIMITE_GLOBAL,
        "limite_excedido",
        { "Retry-After": String(segundos) },
      );
    }

    const resultado = await executarNucleo(
      { pergunta: v.pergunta, dataReferencia: v.data_referencia },
      criarDependenciasPadrao(supabase, configDeepseek),
    );

    const perguntaId = await registrarPergunta(supabase, {
      pergunta: v.pergunta,
      data_referencia: v.data_referencia,
      sessao: v.sessao,
      ip_hash: ipHash,
      resultado,
    });

    let encaminhamento: RespostaLina["encaminhamento"] = null;
    if (resultado.acao === "abster_e_encaminhar") {
      const motivo = resultado.motivo_encaminhamento ?? "sem_evidencia";
      const fila = await criarEntradaFila(supabase, {
        pergunta_id: perguntaId,
        pergunta: v.pergunta,
        data_referencia: v.data_referencia,
        motivo,
      });
      encaminhamento = { fila_id: fila?.id ?? null, protocolo: fila?.protocolo ?? null, motivo };
    }

    const resposta: RespostaLina = {
      pergunta_id: perguntaId,
      acao: resultado.acao,
      texto: resultado.texto,
      citacoes: resultado.citacoes,
      data_referencia: resultado.data_referencia,
      pose: resultado.pose,
      encaminhamento,
      aviso: resultado.aviso,
      etapas: resultado.etapas,
      verificacao: {
        status: resultado.verificacao.status,
        conferidas: resultado.verificacao.validas,
        bloqueadas: resultado.verificacao.invalidas,
      },
      manipulacao_detectada: resultado.manipulacao_detectada,
    };
    return NextResponse.json(resposta, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("erro em /api/perguntar: " + (e instanceof Error ? e.message : "desconhecido"));
    return erro(500, MENSAGENS_ERRO.INTERNO, "erro_interno");
  }
}
