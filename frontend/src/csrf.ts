// Lê o valor de um cookie pelo nome.
// Nos pedidos de escrita, o valor do cookie "csrftoken" segue no cabeçalho X-CSRFToken.
export function lerCookie(nome: string): string {
  const partes = document.cookie.split("; ");
  for (const parte of partes) {
    if (parte.startsWith(nome + "=")) {
      return parte.substring(nome.length + 1);
    }
  }
  return "";
}
