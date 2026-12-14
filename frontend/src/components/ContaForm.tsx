import { EditarPerfil } from "../perfil/EditarPerfil";
import { Botao } from "./ui/Botao";
import { useState } from "react";
import type { useConta } from "../useConta";

type Conta = ReturnType<typeof useConta>;

export function ContaForm({ conta, fechar }: { conta: Conta; fechar: () => void }) {
  const [erro, avisar] = useState("");
  const [registo, registar] = useState(false);
  const [perfil, abrir] = useState(false);
  if (perfil && conta.utilizador) return <EditarPerfil conta={conta} voltar={() => abrir(false)} />;
  return <form className="opcoes" onSubmit={async e => {
    e.preventDefault();
    const campos = new FormData(e.currentTarget);
    try {
      await conta.autenticar(conta.utilizador ? undefined : {
        organizador: campos.has("organizador"),
        nome: registo ? String(campos.get("nome")) : undefined,
        username: String(campos.get("username")), password: String(campos.get("password"))
      });
      fechar();
    } catch (e) {
      avisar(e instanceof Error ? e.message : "Não foi possível aceder à conta.");
    }
  }}>
    {conta.utilizador ? <>
      <p>Sessão iniciada como <strong>{conta.utilizador.username}</strong></p>
      <Botao variante="contorno" onClick={() => abrir(true)}>Editar perfil e interesses</Botao>
      <a href="/?favoritos=1">Os meus favoritos ({conta.ids.length})</a>
      {conta.utilizador.admin && <a href="/admin/">Administração</a>}
      {conta.utilizador.organizador ? <a href="/organizador">Área do organizador</a> :
        conta.utilizador.pendente ? <p>A validação de organizador está pendente.</p> :
          <Botao variante="texto" onClick={() => conta.pedirValidacao()
            .catch(() => avisar("Não foi possível pedir a validação."))}>Pedir acesso de organizador</Botao>}
    </> : <>
      {registo && <label>Nome público nas avaliações<input name="nome" maxLength={60} required /></label>}
      <label>Nome de utilizador<input name="username" autoComplete="username" maxLength={150} required /></label>
      <label>Palavra-passe<input name="password" type="password" minLength={registo ? 8 : undefined}
        autoComplete={registo ? "new-password" : "current-password"} required /></label>
      {registo && <label className="radio"><input type="checkbox" name="organizador" />Quero organizar festas</label>}
      <p>Os favoritos guardados neste dispositivo ficam separados dos da conta.</p>
    </>}
    {erro && <p role="alert">{erro}</p>}
    <Botao type="submit" variante="principal" disabled={conta.ocupado}>{conta.utilizador ? "Sair" : registo ? "Criar conta" : "Entrar"}</Botao>
    {!conta.utilizador && <Botao variante="texto" onClick={() => {
      registar(!registo); avisar("");
    }}>{registo ? "Já tenho conta" : "Criar uma conta"}</Botao>}
  </form>;
}
