import { useEffect, useRef, useState, type ReactNode } from "react";
import { Heart, MapPin, X } from "lucide-react";
import { categorias, type Filtros } from "../pesquisa";
import type { Area, Festa } from "../api";
import type { useConta } from "../useConta";

type Conta = ReturnType<typeof useConta>;

export function Dialogo({ titulo, fechar, children, classe = "" }: {
  titulo: string; fechar: () => void; children: ReactNode; classe?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const janela = ref.current!;
    janela.showModal();
    return () => janela.close();
  }, []);
  return <dialog ref={ref} aria-label={titulo} className={classe} onCancel={fechar}
    onClick={e => { if (e.target === e.currentTarget) fechar(); }}>
    <div className="painel">
      <div className="topo">
        <h2>{titulo}</h2>
        <button aria-label="Fechar" onClick={fechar}><X /></button>
      </div>
      {children}
    </div>
  </dialog>;
}

function DataCivil({ nome, valor, mudar, ano }: {
  ano: string; nome: string; valor: string; mudar: (data: string) => void;
}) {
  return <label>{nome}
    <span className="data-civil">
      <input type="date" min={ano+"-01-01"} max={ano+"-12-31"} aria-label={nome}
        value={valor} onChange={e => mudar(e.target.value)} />
      <span aria-hidden="true">{valor ? valor.split("-").reverse().join("/") : "dd/mm/aaaa"}</span>
    </span>
  </label>;
}

const mesesDoAno = (ano: string) => Array.from({ length: 12 }, (_, i) => {
  const valor = String(i + 1).padStart(2, "0");
  const ultimoDia = new Date(Number(ano), i + 1, 0);
  return {
    valor, nome: ultimoDia.toLocaleString("pt-PT", { month: "long" }),
    inicio: ano + "-" + valor + "-01", fim: ano + "-" + valor + "-" + ultimoDia.getDate(),
  };
});

export function EscolherFiltros({ atuais, distritos, soData, aplicar, areas, anos, localidade }: {
  areas: Area[]; anos: number[]; localidade?: string;
  atuais: Filtros; distritos: string[]; soData: boolean; aplicar: (v: Partial<Filtros>) => void;
}) {
  const [ano, mudarAno] = useState(atuais.ano);
  const [nota, avaliar] = useState(atuais.nota);
  const [concelho, selecionar] = useState(atuais.concelho);
  const [info, aviso] = useState("");
  const meses = mesesDoAno(ano);
  const [inicio, desde] = useState(atuais.inicio);
  const [fim, ate] = useState(atuais.fim);
  const [distrito, zona] = useState(atuais.distrito);
  const [entrada, custo] = useState(atuais.entrada);
  const [categoria, escolher] = useState(atuais.categoria);
  const municipios = [...new Set(areas.filter(a => !distrito || distrito === a.festa__distrito)
    .map(a => a.festa__concelho))].sort((a,b) => a.localeCompare(b,"pt-PT"));
  function naArea() {
    const perfil = areas.find(a => a.festa__concelho.toLowerCase() === localidade?.toLowerCase());
    const usar = (a: Area) => {
      selecionar(a.festa__concelho); zona("");
      aviso("Selecionámos " + a.festa__concelho + ". Confirma o concelho antes de aplicar.");
    };
    if (perfil) return usar(perfil);
    const falha = () => aviso("Escolhe o concelho manualmente.");
    if (!navigator.geolocation) return falha();
    aviso("A localizar…");
    navigator.geolocation.getCurrentPosition(({coords}) => {
      const km = (a: Area) => Math.hypot((a.latitude-coords.latitude)*111, (a.longitude-coords.longitude)*85);
      const perto = [...areas].sort((a,b) => km(a)-km(b))[0];
      if (perto && km(perto) <= 20) usar(perto);
      else falha();
    }, falha, { timeout: 8000 });
  }
  const invalido = Boolean(inicio && fim && fim < inicio);
  const completo = meses.find(m => m.inicio === inicio && m.fim === fim);
  return <form className="opcoes" onSubmit={e => {
    e.preventDefault();
    if (!invalido) aplicar({ inicio, fim, distrito, entrada, categoria, nota, ano, concelho });
  }}>
    {!soData && <label>Categoria
      <select value={categoria} onChange={e => escolher(e.target.value)}>
        <option value="">Todas as categorias</option>
        {categorias.map(c => <option key={c}>{c}</option>)}
      </select>
    </label>}
    <fieldset>
      <legend>Datas de {ano}</legend>
      <div className="atalhos">
        <button type="button" className="limpar" onClick={() => {
          const hoje = new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Lisbon"});
          mudarAno(hoje.slice(0,4)); desde(hoje); ate(hoje);
        }}>Hoje</button>
        {anos.length > 1 && <select aria-label="Ano" value={ano} onChange={e => {
          mudarAno(e.target.value); desde(""); ate(""); selecionar(""); zona("");
        }}>{anos.map(a => <option key={a}>{a}</option>)}</select>}
      </div>
      <div className="datas">
        <DataCivil ano={ano} nome="De" valor={inicio} mudar={desde} />
        <DataCivil ano={ano} nome="Até" valor={fim} mudar={ate} />
      </div>
      {invalido && <p role="alert">A data final tem de ser igual ou posterior à inicial.</p>}
      <label>Mês completo<select value={completo?.valor ?? ""} onChange={e => {
        const mes = meses.find(m => m.valor === e.target.value);
        desde(mes?.inicio ?? "");
        ate(mes?.fim ?? "");
      }}>
        <option value="">Escolher mês</option>
        {meses.map(m => <option key={m.valor} value={m.valor}>{m.nome}</option>)}
      </select></label>
    </fieldset>
    {!soData && <>
      <label>Distrito ou região autónoma
        <select value={distrito} onChange={e => {zona(e.target.value); selecionar(""); aviso("");}}>
          <option value="">Todo o país</option>
          {distritos.map(d => <option key={d}>{d}</option>)}
        </select>
      </label>
      <div>
        <label>Concelho<select value={concelho} onChange={e=>{selecionar(e.target.value); aviso("");}}>
          <option value="">Todos os concelhos</option>
          {municipios.map(m => <option key={m}>{m}</option>)}
        </select></label>
        <button type="button" className="limpar" onClick={naArea}>Na minha área</button>
        {info && <p role="status">{info}</p>}
      </div>
      <label>Avaliação mínima<select value={nota} onChange={e => avaliar(e.target.value)}>
        <option value="">Todas as avaliações</option>
        {[3,4,4.5,5].map(n => <option key={n} value={n}>{n.toLocaleString("pt-PT")} ou mais</option>)}
      </select></label>
      <fieldset>
        <legend>Entrada</legend>
        {[["", "Todas"], ["livre", "Livre"], ["paga", "Paga"]].map(([v, texto]) =>
          <label className="radio" key={v}><input type="radio" name="entrada" value={v}
            checked={entrada === v} onChange={() => custo(v)} />{texto}</label>)}
      </fieldset>
    </>}
    <div className="acoes">
      <button type="button" className="limpar" onClick={() => {
        desde(""); ate(""); mudarAno("2026");
        if (!soData) { selecionar(""); avaliar(""); aviso(""); }
        if (!soData) { zona(""); custo(""); escolher(""); }
      }}>Limpar</button>
      <button className="principal" disabled={invalido}>{soData ? "Aplicar datas" : "Aplicar filtros"}</button>
    </div>
  </form>;
}

export function ContaForm({ conta, fechar }: { conta: Conta; fechar: () => void }) {
  const [erro, avisar] = useState("");
  const [registo, registar] = useState(false);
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
      {conta.utilizador.admin && <a href="/admin/">Administração</a>}
      {conta.utilizador.organizador ? <a href="/organizador">Área do organizador</a> :
        conta.utilizador.pendente ? <p>A validação de organizador está pendente.</p> :
          <button type="button" className="limpar" onClick={() => conta.pedirValidacao()
            .catch(() => avisar("Não foi possível pedir a validação."))}>Pedir acesso de organizador</button>}
    </> : <>
      {registo && <label>Nome público nas avaliações<input name="nome" maxLength={60} required /></label>}
      <label>Nome de utilizador<input name="username" autoComplete="username" maxLength={150} required /></label>
      <label>Palavra-passe<input name="password" type="password" minLength={registo ? 8 : undefined}
        autoComplete={registo ? "new-password" : "current-password"} required /></label>
      {registo && <label className="radio"><input type="checkbox" name="organizador" />Quero organizar festas</label>}
      <p>Os favoritos guardados neste dispositivo ficam separados dos da conta.</p>
    </>}
    {erro && <p role="alert">{erro}</p>}
    <button className="principal" disabled={conta.ocupado}>{conta.utilizador ? "Sair" : registo ? "Criar conta" : "Entrar"}</button>
    {!conta.utilizador && <button type="button" className="limpar" onClick={() => {
      registar(!registo); avisar("");
    }}>{registo ? "Já tenho conta" : "Criar uma conta"}</button>}
  </form>;
}

export function Guardar({ festa, conta, texto = false }: { festa: Festa; conta: Conta; texto?: boolean }) {
  const ativo = conta.ids.includes(festa.id);
  const nome = ativo ? "Retirar dos favoritos" : "Guardar nos favoritos";
  return <button aria-label={nome + " — " + festa.nome_festa} aria-pressed={ativo}
    className={texto ? "principal" : "coracao"} disabled={conta.ocupado}
    onClick={() => conta.alternar(festa.id)}>
    <Heart fill={ativo ? "currentColor" : "none"} />{texto && nome}
  </button>;
}

export function Foto({ festa }: { festa: Festa }) {
  const [falhou, erro] = useState(false);
  return <img className={"foto " + festa.capa} alt="" loading="lazy"
    src={festa.capa && !falhou ? "/festas/" + festa.capa + ".webp" : "/manjerico.svg"}
    onError={() => erro(true)} />;
}
