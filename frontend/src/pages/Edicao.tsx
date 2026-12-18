import { useConta } from "../contexts/ContaContext";
import { Botao } from "../components/ui/Botao";
import { useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  MapPin,
  Ticket,
  ExternalLink,
  Images,
  Navigation,
  Share2,
} from "lucide-react";
import { obterFicha, type Ficha, type Festa } from "../api";
import { datas, preco } from "../pesquisa";
import galeria from "../galeria.json";
import { AvisoConta, Guardar, Pontuacao } from "../components/Festa";
import { Avaliacoes } from "../components/Avaliacoes";
import { Destaques } from "../components/Destaques";
import { Programa } from "../components/Programa";
import { Dialogo } from "../components/ui/Dialogo";
import Publicacoes from "../publicacoes/Publicacoes";

function Galeria({ ficha }: { ficha: Ficha }) {
  const [aberta, abrir] = useState<number | null>(null);
  const fotos = [
    ...(ficha.capa
      ? [
          {
            src: "/festas/" + ficha.capa + ".webp",
            fonte: ficha.fonte_foto,
            autor: ficha.autor_foto,
            licenca: ficha.licenca,
            url: ficha.url_licenca,
          },
        ]
      : []),
    ...ficha.fotos.map((src) => ({ src, fonte: "", autor: "Organização", licenca: "", url: "" })),
    ...(Object.hasOwn(galeria, ficha.capa) ? galeria[ficha.capa as keyof typeof galeria] : []),
  ];
  if (!fotos.length) return null;
  const foto = fotos[aberta ?? 0];
  return (
    <div className="galeria" data-fotos={Math.min(3, fotos.length)}>
      {fotos.slice(0, 3).map((imagem, i) => (
        <Botao key={imagem.src} onClick={() => abrir(i)} aria-label={"Abrir fotografia " + (i + 1)}>
          <img alt="" src={imagem.src} />
          {i === 0 && (
            <span>
              <Images size={17} />
              {fotos.length === 1 ? "Ver fotografia" : "Ver as " + fotos.length + " fotografias"}
            </span>
          )}
        </Botao>
      ))}
      {aberta !== null && (
        <Dialogo titulo={ficha.nome_festa} classe="ampliada" fechar={() => abrir(null)}>
          <img
            src={foto.src}
            alt={
              ficha.capa?.startsWith("pt-")
                ? "Arquivo de " + ficha.localidade
                : ficha.nome_festa + " em " + ficha.localidade
            }
          />
          <div className="acoes">
            {fotos.length > 1 && (
              <Botao
                aria-label="Fotografia anterior"
                onClick={() => abrir((aberta + fotos.length - 1) % fotos.length)}
              >
                <ChevronLeft />
              </Botao>
            )}
            <span>
              {aberta + 1} / {fotos.length}
            </span>
            {fotos.length > 1 && (
              <Botao
                aria-label="Fotografia seguinte"
                onClick={() => abrir((aberta + 1) % fotos.length)}
              >
                <ChevronRight />
              </Botao>
            )}
          </div>
          <small>
            {foto.fonte ? (
              <>
                Fotografia de <a href={foto.fonte}>{foto.autor}</a>{" "}
                <a href={foto.url}>{foto.licenca}</a> (recorte na galeria)
              </>
            ) : (
              foto.autor
            )}
          </small>
        </Dialogo>
      )}
    </div>
  );
}

export function Edicao({
  entrar,
  voltar,
  abrir,
}: {
  abrir: (item: Festa, opinioes?: boolean) => void;
  entrar: () => void;
  voltar: () => void;
}) {
  const conta = useConta();
  const [ficha, definirFicha] = useState<Ficha>();
  const [versao, atualizar] = useState(0);
  const [erro, definirErro] = useState(false);
  const [partilha, partilhar] = useState("");
  useEffect(() => {
    const controlador = new AbortController();
    definirErro(false);
    obterFicha(location.pathname, controlador.signal)
      .then((valor) => {
        if (!controlador.signal.aborted) definirFicha(valor);
      })
      .catch(() => {
        if (!controlador.signal.aborted) definirErro(true);
      });
    return () => controlador.abort();
  }, [versao, conta.utilizador]);

  const irParaNotas = useRef(location.hash === "#avaliacoes");
  function mostrarNotas() {
    irParaNotas.current = false;
    document.getElementById("avaliacoes")?.scrollIntoView();
  }
  useEffect(() => {
    const cancelar = () => {
      irParaNotas.current = false;
    };
    const eventos = ["wheel", "touchmove", "keydown"];
    eventos.forEach((tipo) => window.addEventListener(tipo, cancelar));
    return () => eventos.forEach((tipo) => window.removeEventListener(tipo, cancelar));
  }, []);
  useEffect(() => {
    if (!ficha) return;
    const anterior = document.title;
    document.title = ficha.nome_festa + " " + ficha.ano + " — Festas da Terrinha";
    return () => {
      document.title = anterior;
    };
  }, [ficha]);
  const retroceder = (
    <Botao className="voltar" onClick={voltar}>
      <ArrowLeft size={18} />
      Voltar à pesquisa
    </Botao>
  );
  if (!ficha)
    return (
      <main className="largura">
        {retroceder}
        {erro ? (
          <div role="alert">
            Edição indisponível.{" "}
            <Botao variante="texto" onClick={() => atualizar((n) => n + 1)}>
              Tentar novamente
            </Botao>
          </div>
        ) : (
          <p role="status">A abrir a festa…</p>
        )}
      </main>
    );
  const url = location.origin + "/edicoes/" + ficha.id;
  return (
    <main className="largura edicao" id="resultados">
      <div className="caminho">
        {retroceder}
        <a href={"/festas/" + ficha.festa}>{ficha.nome_festa}</a>
        {ficha.historico.length > 1 ? (
          <select
            aria-label="Escolher edição"
            value={ficha.id}
            onChange={(e) => location.assign("/edicoes/" + e.target.value)}
          >
            {ficha.historico.map((h) => (
              <option value={h.id} key={h.id}>
                {h.ano}
              </option>
            ))}
          </select>
        ) : (
          <span>{ficha.ano}</span>
        )}
      </div>
      <h1>{ficha.nome_festa}</h1>
      {ficha.organizacao && (
        <p className="assinatura-org">
          Organização
          <a href={"/organizadores/" + ficha.organizacao.chave}>{ficha.organizacao.nome}</a>
        </p>
      )}
      <div className="resumo">
        <a
          href="#avaliacoes"
          aria-label="Ver avaliações"
          onClick={(e) => {
            e.preventDefault();
            mostrarNotas();
          }}
        >
          <Pontuacao notas={ficha.notas} />
        </a>
        <span>
          <MapPin size={18} />
          {ficha.localidade}
        </span>
        <div>
          <Guardar festa={ficha} texto />
          <Botao
            onClick={async () => {
              try {
                if (navigator.share) await navigator.share({ title: ficha.nome_festa, url });
                else {
                  await navigator.clipboard.writeText(url);
                  partilhar("Ligação copiada");
                }
              } catch (e) {
                if ((e as Error).name !== "AbortError") partilhar(url);
              }
            }}
          >
            <Share2 size={19} />
            Partilhar
          </Botao>
        </div>
      </div>
      {partilha && <p role="status">{partilha}</p>}
      <AvisoConta />
      {erro && (
        <Botao variante="texto" onClick={() => atualizar((n) => n + 1)}>
          Atualizar dados da edição
        </Botao>
      )}
      <div className="conteudo-edicao">
        <div className="apresentacao">
          <Galeria ficha={ficha} />
          {ficha.capa?.startsWith("pt-") && (
            <small className="arquivo">Fotografia de arquivo da festa ou da localidade</small>
          )}
          {ficha.descricao && !(ficha.ano > 2026 && ficha.capa && !ficha.cartaz.length) && (
            <p>{ficha.descricao}</p>
          )}
        </div>
        <aside>
          <div>
            <CalendarDays />
            <p>
              <b>
                {datas(ficha.data_inicio, ficha.data_fim)} de {ficha.ano}
              </b>
              {ficha.categoria}
            </p>
          </div>
          <div>
            <MapPin />
            <p>
              <b>{ficha.recinto}</b>
              {ficha.localidade}
              {ficha.distrito !== ficha.localidade && ", " + ficha.distrito}
            </p>
          </div>
          <div>
            <Ticket />
            <b>
              {ficha.preco === null && !ficha.cartaz.length
                ? "Preço por confirmar"
                : preco(ficha.preco)}
            </b>
          </div>
          <a
            className="principal"
            target="_blank"
            rel="noreferrer"
            href={
              "https://www.google.com/maps/dir/?api=1&travelmode=transit&destination=" +
              ficha.latitude +
              "," +
              ficha.longitude
            }
          >
            <Navigation size={18} />
            Como chegar
          </a>
          {ficha.fonte && (
            <a className="fonte" target="_blank" rel="noreferrer" href={ficha.fonte}>
              {ficha.cartaz.length ? "Consultar programa" : "Consultar a fonte"}{" "}
              <ExternalLink size={16} />
            </a>
          )}
        </aside>
        <div className="comunidade">
          <Programa
            horarios={ficha.cartaz}
            cartazUrl={ficha.cartaz_url}
            distrito={ficha.distrito}
          />
          {ficha.videos.length > 0 && (
            <section className="videos">
              <h2>Vídeos da organização</h2>
              {ficha.videos.map((url, i) => (
                <a key={i} href={url} target="_blank" rel="noreferrer">
                  Ver vídeo {i + 1} <ExternalLink size={16} />
                </a>
              ))}
            </section>
          )}
          <Avaliacoes
            key={conta.utilizador?.id}
            festa={ficha}
            entrar={entrar}
            aoCarregar={() => {
              if (irParaNotas.current) mostrarNotas();
            }}
            atualizar={() => atualizar((n) => n + 1)}
          />
          <Publicacoes
            key={"posts-" + conta.utilizador?.id}
            edicao={ficha}
            entrar={entrar}
            atualizar={() => atualizar((n) => n + 1)}
          />
        </div>
      </div>
      {!!ficha.semelhantes?.length && (
        <Destaques relacionadas festas={ficha.semelhantes} abrir={abrir} />
      )}
    </main>
  );
}
