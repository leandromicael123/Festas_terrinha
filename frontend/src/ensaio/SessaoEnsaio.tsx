import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { lerCookie } from "../csrf";
import type { Utilizador } from "../utilizador";

interface Props {
  aoMudar: (utilizador: Utilizador | null) => void;
}

// Só para as páginas de ensaio: entrar e sair, enquanto não existe a página P4 (tarefa 05)
function SessaoEnsaio({ aoMudar }: Props) {
  const [utilizador, setUtilizador] = useState<Utilizador | null>(null);
  const [erro, setErro] = useState("");

  const guardar = (novo: Utilizador | null) => {
    setUtilizador(novo);
    aoMudar(novo);
  };

  // ao abrir, pergunta ao Django quem tem sessão (o pedido também cria o cookie csrftoken)
  useEffect(() => {
    fetch("/api/contas/sessao/")
      .then((resposta) => resposta.json())
      .then((dados) => guardar(dados.user))
      .catch(() => setErro("Sem resposta do servidor."));
  }, []);

  const entrar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const campos = new FormData(evento.currentTarget);
    fetch("/api/contas/sessao/", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-CSRFToken": lerCookie("csrftoken") },
      body: JSON.stringify({ username: campos.get("username"), password: campos.get("password") }),
    })
      .then((resposta) => {
        if (resposta.ok) {
          setErro("");
          resposta.json().then((dados) => guardar(dados.user));
        } else {
          setErro("Credenciais inválidas.");
        }
      })
      .catch(() => setErro("Sem resposta do servidor."));
  };

  const sair = () => {
    fetch("/api/contas/sessao/", {
      method: "DELETE",
      headers: { "X-CSRFToken": lerCookie("csrftoken") },
    })
      .then(() => guardar(null))
      .catch(() => setErro("Sem resposta do servidor."));
  };

  if (utilizador) {
    return (
      <p className="ensaio-sessao">
        Sessão iniciada como <strong>{utilizador.username}</strong>. <button onClick={sair}>Sair</button>
      </p>
    );
  }
  return (
    <form className="ensaio-sessao" onSubmit={entrar}>
      <input name="username" placeholder="Nome de utilizador" required />
      <input name="password" type="password" placeholder="Palavra-passe" required />
      <button type="submit">Entrar</button>
      {erro && <span role="alert">{erro}</span>}
    </form>
  );
}

export default SessaoEnsaio;
