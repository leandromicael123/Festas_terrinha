import { Botao } from "./ui/Botao";
import { useEffect, useState } from "react";
import { pedido, type Festa } from "../api";
import { categorias, datas } from "../pesquisa";
import type { useConta } from "../useConta";
import { Dialogo } from "./ui/Dialogo";

const base = "/api/catalogo/gestao/";

export function Organizador({ conta, entrar }: { conta: ReturnType<typeof useConta>; entrar: () => void }) {
  const [lista, definir] = useState<Festa[]>();
  const [edicao, editar] = useState<Festa | null>();
  const [anterior, escolher] = useState<Festa>();
  const [erro, avisar] = useState("");
  const [ocupado, bloquear] = useState(false);
  const [versao, atualizar] = useState(0);
  useEffect(() => {
    definir(undefined);
    if (!conta.utilizador?.organizador) return;
    const c = new AbortController();
    pedido<Festa[]>(base, {signal:c.signal})
      .then(valor => { if (!c.signal.aborted) definir(valor); })
      .catch(() => { if (!c.signal.aborted) avisar("Não foi possível ler as edições."); });
    return () => c.abort();
  }, [conta.utilizador,versao]);
  function abrir(item: Festa | null, origem?: Festa) {
    avisar(""); editar(item); escolher(origem);
  }
  return <main className="largura gestao" id="resultados">
    <h1>Área do organizador</h1>
    {!conta.utilizador ? <Botao variante="principal" onClick={entrar}>Entrar</Botao> :
      !conta.utilizador.organizador ? <p>É preciso ter a validação de organizador para criar edições.</p> :
      !lista ? <p role="status">{erro || "A carregar edições…"}</p> : <>
      <Botao variante="principal" onClick={() => abrir(null)}>Criar festa</Botao>
      {lista.length === 0 && <p>Ainda não criaste nenhuma edição.</p>}
      {lista.map(item => <article key={item.id}>
        <h2>{item.nome_festa} {item.ano}</h2>
        <p>{datas(item.data_inicio,item.data_fim)} em {item.localidade}</p>
        <p>{item.aprovada ? <a href={"/edicoes/"+item.id}>Ver edição publicada</a> : "A aguardar aprovação"}</p>
        <Botao variante="texto" onClick={() => abrir(item)}>Editar edição</Botao>
        <Botao variante="texto" onClick={() => abrir(null,item)}>Criar edição de outro ano</Botao>
      </article>)}
      {edicao !== undefined && <Dialogo titulo={edicao ? "Editar edição" : anterior?.nome_festa ?? "Criar festa"} fechar={() => editar(undefined)}>
        <form className="opcoes" onSubmit={async e => {
          e.preventDefault();
          const campos = Object.fromEntries(new FormData(e.currentTarget));
          bloquear(true);
          try {
            await pedido(base + (edicao ? edicao.id + "/" : ""), {
              method: edicao ? "PUT" : "POST",
              headers: { "Content-Type": "application/json", "X-CSRFToken": conta.csrf! },
              body: JSON.stringify({ ...campos, preco: campos.preco || null, festa: anterior?.festa }),
            });
            editar(undefined); atualizar(n=>n+1);
          } catch { avisar("Não foi possível guardar. Confirma os dados e se já existe uma edição para esse ano."); }
          finally { bloquear(false); }
        }}>
          {!edicao && !anterior && <>
            <label>Nome da festa<input name="nome" required maxLength={160} /></label>
            <label>Categoria<select name="categoria">{categorias.map(c => <option key={c}>{c}</option>)}</select></label>
            <label>Localidade<input name="localidade" required maxLength={120} /></label>
            <label>Concelho<input name="concelho" required maxLength={120} /></label>
            <label>Distrito ou região autónoma<input name="distrito" required maxLength={120} /></label>
            <label>Descrição<textarea name="descricao" rows={3} /></label>
          </>}
          <div className="datas">
            <label>Início<input type="date" name="data_inicio" defaultValue={edicao?.data_inicio} required /></label>
            <label>Fim<input type="date" name="data_fim" defaultValue={edicao?.data_fim} required /></label>
          </div>
          <label>Recinto<input name="recinto" defaultValue={(edicao ?? anterior)?.recinto} required maxLength={180} /></label>
          <div className="datas">
            <label>Latitude<input type="number" step="0.000001" min="-90" max="90" name="latitude" defaultValue={(edicao ?? anterior)?.latitude} required /></label>
            <label>Longitude<input type="number" step="0.000001" min="-180" max="180" name="longitude" defaultValue={(edicao ?? anterior)?.longitude} required /></label>
          </div>
          <label>Preço em euros (0 para entrada livre)<input type="number" step="0.01" min="0" name="preco" defaultValue={edicao?.preco ?? ""} /></label>
          <p>Depois de guardar, a edição fica em análise até ser aprovada.</p>
          {erro && <p role="alert">{erro}</p>}
          <Botao type="submit" disabled={ocupado} variante="principal">Enviar para aprovação</Botao>
        </form>
      </Dialogo>}
    </>}
  </main>;
}
