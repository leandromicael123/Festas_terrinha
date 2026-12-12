// Faz um pedido GET à API e devolve os dados da resposta, já convertidos de JSON.
// Se o servidor responder com erro (404 ou 500, por exemplo), a promessa falha
// e o componente que fez o pedido mostra o seu aviso no catch.
export function obterJson(endereco: string) {
  return fetch(endereco).then((resposta) => {
    if (!resposta.ok) {
      throw new Error("pedido falhado: " + resposta.status);
    }
    return resposta.json();
  });
}

// Avisos comuns aos formulários, para os pedidos de escrita que não chegam ao fim:
// o servidor não respondeu (o fetch falhou)...
export const SEM_SERVIDOR = "Não foi possível contactar o servidor.";
// ...ou respondeu com um estado que não é o de dados inválidos (400) nem o de falta de permissão (403)
export const PEDIDO_FALHADO = "O pedido falhou. Atualize a página e tente outra vez.";
