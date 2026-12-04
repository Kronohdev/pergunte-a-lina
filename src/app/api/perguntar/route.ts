import { NextResponse, after } from "next/server";
import {
  LIMITES,
  MENSAGENS,
  TIPO_FLUXO_PERGUNTA,
  MENSAGENS_ERRO,
  type CodigoErro,
  type ErroApi,
  type EventoPergunta,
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
import { obterSessaoDemo } from "../../../lib/assessor/sessao-demo";
import { perguntasRelacionadas } from "../../../lib/opcoes/relacionadas";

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

    const supabaseCliente = supabase;
    // Sessão de demo (cookie anônimo compartilhado entre abas): liga a pergunta à fila do
    // painel deste navegador e inclui as FAQs que este navegador promoveu.
    const sessaoDemo = obterSessaoDemo(req.headers);
    const comCookie = (h: Record<string, string>): HeadersInit =>
      sessaoDemo.setCookie ? { ...h, "Set-Cookie": sessaoDemo.setCookie } : h;
    const dadosLog = {
      pergunta: v.pergunta,
      data_referencia: v.data_referencia,
      sessao: sessaoDemo.etiqueta,
      ip_hash: ipHash,
    };

    // Roda o núcleo e monta a RespostaLina. `aoEvento` recebe o progresso dos passos (fluxo NDJSON).
    const responder = async (aoEvento?: (e: EventoPergunta) => void): Promise<RespostaLina> => {
      const resultado = await executarNucleo(
        { pergunta: v.pergunta, dataReferencia: v.data_referencia, aoEvento },
        criarDependenciasPadrao(supabaseCliente, configDeepseek, sessaoDemo.etiqueta),
      );

      let perguntaId: string | null;
      let encaminhamento: RespostaLina["encaminhamento"] = null;
      if (resultado.acao === "abster_e_encaminhar") {
        // A fila precisa do protocolo na resposta: gravação síncrona.
        perguntaId = await registrarPergunta(supabaseCliente, { ...dadosLog, resultado });
        const motivo = resultado.motivo_encaminhamento ?? "sem_evidencia";
        const fila = await criarEntradaFila(supabaseCliente, {
          pergunta_id: perguntaId,
          pergunta: v.pergunta,
          data_referencia: v.data_referencia,
          motivo,
        });
        encaminhamento = { fila_id: fila?.id ?? null, protocolo: fila?.protocolo ?? null, motivo };
      } else {
        // Sem fila: o log é gravado depois da resposta, com id gerado aqui.
        perguntaId = crypto.randomUUID();
        const gravar = () =>
          registrarPergunta(supabaseCliente, { ...dadosLog, id: perguntaId ?? undefined, resultado }).catch(() => null);
        try {
          after(gravar);
        } catch {
          void gravar();
        }
      }

      return {
        pergunta_id: perguntaId,
        acao: resultado.acao,
        texto: resultado.texto,
        citacoes: resultado.citacoes,
        data_referencia: resultado.data_referencia,
        pose: resultado.pose,
        encaminhamento,
        aviso: resultado.aviso,
        etapas: resultado.etapas,
        equipe: resultado.equipe,
        verificacao: {
          status: resultado.verificacao.status,
          conferidas: resultado.verificacao.validas,
          bloqueadas: resultado.verificacao.invalidas,
        },
        manipulacao_detectada: resultado.manipulacao_detectada,
        relacionadas:
          resultado.acao === "responder" ? perguntasRelacionadas(v.pergunta, resultado.citacoes) : [],
      };
    };

    if (!(req.headers.get("accept") ?? "").includes(TIPO_FLUXO_PERGUNTA)) {
      const resposta = await responder();
      return NextResponse.json(resposta, { headers: comCookie({ "Cache-Control": "no-store" }) });
    }

    // Fluxo NDJSON: uma linha JSON por evento; o texto só vem na linha final "resposta".
    const codificador = new TextEncoder();
    const fluxo = new ReadableStream<Uint8Array>({
      async start(controle) {
        const escrever = (e: EventoPergunta) => {
          try {
            controle.enqueue(codificador.encode(JSON.stringify(e) + "\n"));
          } catch {
            // cliente desconectou
          }
        };
        try {
          escrever({ tipo: "resposta", resposta: await responder(escrever) });
        } catch (e) {
          console.error("erro em /api/perguntar (fluxo): " + (e instanceof Error ? e.message : "desconhecido"));
          escrever({ tipo: "erro", erro: MENSAGENS_ERRO.INTERNO, codigo: "erro_interno" });
        }
        try {
          controle.close();
        } catch {
          // já fechado
        }
      },
    });
    return new Response(fluxo, {
      headers: comCookie({
        "Content-Type": `${TIPO_FLUXO_PERGUNTA}; charset=utf-8`,
        "Cache-Control": "no-store",
        "X-Accel-Buffering": "no",
      }),
    });
  } catch (e) {
    console.error("erro em /api/perguntar: " + (e instanceof Error ? e.message : "desconhecido"));
    return erro(500, MENSAGENS_ERRO.INTERNO, "erro_interno");
  }
}
