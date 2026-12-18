import { perfil as rotasPerfil } from "../services/conta";
import { useConta } from "../contexts/ContaContext";
import { Fotografias } from "../components/ui/Fotografias";
import { useEffect, useState } from "react";
import { pedido, type Perfil, type Interesse } from "../api";
import { Botao } from "../components/ui/Botao";
import { Imagem } from "../components/ui/Imagem";

const url = rotasPerfil.dados;

export function EditarPerfil({ voltar }: { voltar: () => void }) {
  const conta = useConta();
  const [perfil, definir] = useState<Perfil>();
  const [opcoes, listar] = useState<Interesse[]>([]);
  const [erro, avisar] = useState("");
  const [versao, incrementar] = useState(0);
  const [guardado, confirmar] = useState(false);
  const [ocupado, bloquear] = useState(false);
  const [tentativa, repetir] = useState(0);

  useEffect(() => {
    const c = new AbortController();
    avisar("");
    Promise.all([
      pedido<Perfil>(url, { signal: c.signal }),
      pedido<Interesse[]>(rotasPerfil.interesses, { signal: c.signal }),
    ])
      .then(([p, interesses]) => {
        if (!c.signal.aborted) {
          definir(p);
          listar(interesses);
        }
      })
      .catch(() => {
        if (!c.signal.aborted) avisar("Não foi possível carregar o perfil.");
      });
    return () => c.abort();
  }, [tentativa]);

  if (!perfil)
    return erro ? (
      <div role="alert">
        {erro}
        <Botao variante="texto" onClick={() => repetir((n) => n + 1)}>
          Tentar novamente
        </Botao>
      </div>
    ) : (
      <p role="status">A carregar perfil…</p>
    );

  return (
    <form
      className="opcoes perfil"
      onChange={() => confirmar(false)}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const campos = new FormData(form);
        const foto = campos.get("fotografia") as File;
        if (!foto.name) campos.delete("fotografia");
        if (foto.size > 5 * 1024 * 1024) return avisar("Escolhe uma fotografia até 5 MB.");
        bloquear(true);
        avisar("");
        try {
          const atualizado = await pedido<Perfil>(url, {
            method: "PUT",
            body: campos,
            headers: { "X-CSRFToken": conta.csrf! },
          });
          conta.atualizarPerfil(atualizado.localidade_preferida);
          definir(atualizado);
          confirmar(true);
          incrementar((n) => n + 1);
        } catch {
          avisar("Não foi possível guardar o perfil. Confirma os dados e a fotografia.");
        } finally {
          bloquear(false);
        }
      }}
    >
      <label>
        Nome público
        <input name="nome_publico" required maxLength={120} defaultValue={perfil.nome_publico} />
      </label>
      <div>
        {perfil.fotografia && <Imagem src={perfil.fotografia} alt="Fotografia de perfil" />}
        <Fotografias key={versao} titulo="Fotografia de perfil (até 5 MB)" />
      </div>
      <label>
        Biografia
        <textarea name="biografia" rows={2} maxLength={1000} defaultValue={perfil.biografia} />
      </label>
      <label>
        Concelho preferido
        <input
          name="localidade_preferida"
          maxLength={120}
          defaultValue={perfil.localidade_preferida}
        />
      </label>
      <fieldset>
        <legend>Que festas te interessam?</legend>
        {opcoes.map((i) => (
          <label key={i.id} className="radio">
            <input
              type="checkbox"
              name="interesses"
              value={i.id}
              defaultChecked={perfil.interesses.includes(i.id)}
            />
            {i.nome}
          </label>
        ))}
      </fieldset>
      {erro && <p role="alert">{erro}</p>}
      {guardado && <p role="status">Perfil guardado</p>}
      <div className="acoes">
        <Botao variante="texto" onClick={voltar}>
          Voltar
        </Botao>
        <Botao type="submit" variante="principal" disabled={ocupado}>
          Guardar perfil
        </Botao>
      </div>
    </form>
  );
}
