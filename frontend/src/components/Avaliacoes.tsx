import { Fotografias } from "../components/ui/Fotografias";
import { Imagem } from "./ui/Imagem";
import { Botao } from "./ui/Botao";
import { useEffect, useLayoutEffect, useState } from "react";
import { Star } from "lucide-react";
import { aspetos, type NotasAspetos, pedido, type Festa, type Opinioes } from "../api";
import type { useConta } from "../useConta";

import { media, Pontuacao } from "./Festa";
import { Denunciar, Responder } from "./Moderacao";

const chaves = Object.keys(aspetos) as (keyof typeof aspetos)[];
export function Avaliacoes({ festa, conta, entrar, atualizar, aoCarregar }: {
  aoCarregar: () => void;
  festa: Festa; conta: ReturnType<typeof useConta>; entrar: () => void; atualizar: () => void;
}) {
  const url = "/api/catalogo/edicoes/" + festa.id + "/avaliacoes/";
  const [dados, receber] = useState<Opinioes>();
  const [pagina, ir] = useState(1);
  const [revisao, recarregar] = useState(0);
  const [erro, avisar] = useState("");
  const [mensagem, informar] = useState("");
  const [aEditar, editar] = useState(false);
  const [confirmar, pedirConfirmacao] = useState(false);
  const [ocupado, bloquear] = useState(false);
  const [parciais, pontuar] = useState<NotasAspetos>({});
  const [nota, avaliar] = useState(0);
  const [texto, escrever] = useState("");

  useLayoutEffect(() => {
    if (dados || erro) aoCarregar();
  }, [dados, erro, aoCarregar]);

  useEffect(() => {
    const c = new AbortController();
    avisar("");
    receber(undefined);
    pedido<Opinioes>(url + "?page=" + pagina, { signal: c.signal })
      .then(valor => { if (!c.signal.aborted) receber(valor); })
      .catch(() => { if (!c.signal.aborted) avisar("Não foi possível carregar as avaliações."); });
    return () => c.abort();
  }, [url, pagina, revisao, conta.utilizador?.id]);

  async function enviar(remover = false, form?: HTMLFormElement) {
    if (!conta.csrf || ocupado) return;
    bloquear(true);
    avisar("");
    informar("");
    try {
      const campos = new FormData();
      if (form) {
        const dados = new FormData(form);
        campos.set("estrelas_globais",String(nota));
        campos.set("comentario",texto.trim());
        campos.set("etiquetas", JSON.stringify(dados.getAll("etiqueta")));
        for (const k of chaves) campos.set(k, parciais[k] == null ? "" : String(parciais[k]));
        const foto = dados.get("fotografia") as File;
        if (foto.size > 5 * 1024 * 1024) {
          avisar("Escolhe uma fotografia até 5 MB.");
          return;
        }
        if (foto.name) campos.set("fotografia",foto);
      }
      await pedido(url, {
        method: remover ? "DELETE" : "PUT",
        headers: {"X-CSRFToken": conta.csrf},
        body: remover ? undefined : campos,
      });
      informar(remover ? "Avaliação removida" : "Avaliação guardada");
      editar(false);
      pedirConfirmacao(false);
      ir(1);
      recarregar(n => n + 1);
      atualizar();
    } catch {
      avisar("Não foi possível guardar a alteração. Verifica a sessão e tenta novamente.");
    } finally {
      bloquear(false);
    }
  }

  return <section className="opinioes" id="avaliacoes" aria-label="Avaliações da festa">
    <div className="linha-nota"><h2>Avaliações</h2><Pontuacao notas={festa.notas} /></div>
    {erro && <p role="alert">{erro}</p>}
    {mensagem && <p role="status">{mensagem}</p>}
    {!dados ? erro ? <Botao variante="texto" onClick={() => recarregar(n => n + 1)}>Tentar novamente</Botao> :
      <p role="status">A carregar avaliações…</p> : <>
      {chaves.some(k => dados.aspetos[k] != null) && <div className="medias">
        {chaves.map(k => dados.aspetos[k] != null && <div key={k}>
          <span>{aspetos[k]}</span><b>{media.format(dados.aspetos[k]!)}</b>
          <meter value={dados.aspetos[k]!} max={5} aria-label={aspetos[k]} />
        </div>)}
      </div>}
      {!conta.utilizador ? <Botao variante="principal" onClick={entrar}>Entrar para avaliar</Botao> :
        festa.organizador === conta.utilizador.id ? null : aEditar ? <form className="opiniao-form" onSubmit={e => { e.preventDefault(); enviar(false, e.currentTarget); }}>
          <fieldset>
            <legend>Que nota dás à festa?</legend>
            {[1, 2, 3, 4, 5].map(i => <label key={i}>
              <input type="radio" name="estrelas" value={i} checked={nota === i}
                onChange={() => avaliar(i)} aria-label={i === 1 ? "1 estrela" : i + " estrelas"} required />
              <Star size={30} fill={nota >= i ? "currentColor" : "none"} />
            </label>)}
          </fieldset>
          <fieldset className="parciais">
            <legend>O que experimentaste? (opcional)</legend>
            {chaves.map(k => <label key={k}>{aspetos[k]}
              <select value={parciais[k] ?? ""} onChange={e => pontuar({ ...parciais, [k]: Number(e.target.value) || null })}>
                <option value="">Sem nota</option>
                {[1,2,3,4,5].map(n => <option value={n} key={n}>{n} / 5</option>)}
              </select>
            </label>)}
          </fieldset>
          <fieldset className="etiquetas">
            <legend>O que se destacou?</legend>
            {dados.etiquetas_possiveis.map(nome => <label key={nome}>
              <input type="checkbox" name="etiqueta" value={nome} defaultChecked={dados.minha?.etiquetas.includes(nome)}/>
              {nome}
            </label>)}
          </fieldset>
          <Fotografias titulo={dados.minha?.fotografia ? "Substituir fotografia" : "Fotografia (opcional, até 5 MB)"} />
          <label>Comentário (opcional)
            <textarea rows={3} maxLength={1000} value={texto} onChange={e => escrever(e.target.value)} />
          </label>
          <div className="acoes">
            <Botao variante="texto" disabled={ocupado} onClick={() => editar(false)}>Cancelar</Botao>
            <Botao type="submit" variante="principal" disabled={!nota || ocupado}>
              {dados.minha ? "Guardar alterações" : "Publicar avaliação"}
            </Botao>
          </div>
        </form> : <div className="acoes">
          {!confirmar ? <>
            <Botao variante="principal" onClick={() => {
              pontuar(dados.minha?.aspetos ?? {});
              avaliar(dados.minha?.estrelas ?? 0);
              escrever(dados.minha?.comentario ?? "");
              informar(""); avisar(""); editar(true);
            }}>{dados.minha ? "Editar avaliação" : "Avaliar festa"}</Botao>
            {dados.minha && <Botao variante="texto" onClick={() => pedirConfirmacao(true)}>Remover</Botao>}
          </> : <>
            <Botao onClick={() => pedirConfirmacao(false)}>Cancelar</Botao>
            <Botao variante="texto" disabled={ocupado} onClick={() => enviar(true)}>Confirmar remoção</Botao>
          </>}
        </div>}
      <div className="comentarios">
      {dados.avaliacoes.map(a => <article key={a.id}>
        <div><b>{a.minha ? "A tua avaliação" : a.nome}</b>
          <span className="pontuacao">{[1,2,3,4,5].map(i => <Star aria-hidden="true" size={16} key={i} fill={a.estrelas >= i ? "currentColor" : "none"} />)}<span className="sr">{a.estrelas} / 5</span></span>
        </div>
        {a.fotografia && <Imagem src={a.fotografia} alt={"Fotografia da avaliação de " + a.nome}/>}
        {a.etiquetas.length > 0 && <p className="atributos">{a.etiquetas.join(" · ")}</p>}
        {a.comentario && <p>{a.comentario}</p>}
        <dl>{chaves.map(k => a.aspetos[k] != null && <div key={k}>
          <dt>{aspetos[k]}</dt><dd>{a.aspetos[k]}/5</dd>
        </div>)}</dl>
        {a.resposta && <blockquote><b>Resposta da organização</b><p>{a.resposta}</p></blockquote>}
        {conta.utilizador?.organizador && conta.utilizador.id === festa.organizador &&
          <Responder id={a.id} conta={conta} atualizar={() => recarregar(n => n + 1)} />}
        {!a.minha && <Denunciar tipo="avaliacao" id={a.id} conta={conta} entrar={entrar} />}
      </article>)}
      </div>
      {dados.paginas > 1 && <div className="acoes">
        <Botao disabled={pagina === 1} onClick={() => ir(pagina - 1)}>Anterior</Botao>
        {pagina} de {dados.paginas}
        <Botao disabled={pagina === dados.paginas} onClick={() => ir(pagina + 1)}>Seguinte</Botao>
      </div>}
    </>}
  </section>;
}
