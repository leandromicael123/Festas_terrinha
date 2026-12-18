import axios from "axios";

const cliente = axios.create({
  withCredentials: true,
  timeout: 15000,
  adapter: "fetch",
  // Os formulários distinguem erros de validação, permissões e falhas de rede.
  validateStatus: () => true,
  responseType: "text",
  transformResponse: [(texto: string) => texto],
});

type Opcoes = {
  method?: string;
  body?: string | FormData;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  keepalive?: boolean;
};

export async function enviar(url: string, opcoes: Opcoes = {}) {
  const { body, keepalive, ...config } = opcoes;
  try {
    return await cliente.request<string>({
      ...config,
      url,
      data: body,
      fetchOptions: { keepalive },
    });
  } catch (erro) {
    if (opcoes.signal?.aborted) throw erro;
    throw new Error(SEM_SERVIDOR);
  }
}

function explicar(valor: unknown): string {
  if (Array.isArray(valor)) return valor.map(explicar).join(" ");
  if (valor && typeof valor === "object")
    return Object.entries(valor)
      .map(([k, v]) => (k === "detail" ? "" : k + " – ") + explicar(v))
      .join(" ");
  return String(valor);
}

export async function pedido<T>(url: string, opcoes: Opcoes = {}): Promise<T> {
  const resposta = await enviar(url, opcoes);
  if (resposta.status < 200 || resposta.status >= 300) {
    if (resposta.status === 400 && (url.includes("/registo/") || url.includes("/gestao/"))) {
      let erro;
      try {
        erro = JSON.parse(resposta.data);
      } catch {
        throw new Error(PEDIDO_FALHADO);
      }
      throw new Error(
        erro.detail ||
          (url.includes("/gestao/")
            ? explicar(erro) || "Verifica os dados da edição."
            : "Verifica os dados da conta."),
      );
    }
    throw new Error(
      resposta.status === 401
        ? "Verifica o nome de utilizador e a palavra-passe."
        : resposta.status === 400 && url.includes("/pesquisa/")
          ? "Verifica os filtros e as datas do ano selecionado."
          : "Não foi possível concluir o pedido.",
    );
  }
  try {
    const texto = resposta.data;
    return texto ? (JSON.parse(texto) as T) : (undefined as T);
  } catch (erro) {
    if (opcoes.signal?.aborted) throw erro;
    throw new Error("Não foi possível ler a resposta do servidor.");
  }
}

export const SEM_SERVIDOR = "Não foi possível contactar o servidor.";
export const PEDIDO_FALHADO = "O pedido falhou. Tenta novamente.";
