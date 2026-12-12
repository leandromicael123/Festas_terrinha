import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { guardarPerfil, obterInteresses, obterPerfil, type Interesse, type Perfil } from "./api";

function EditarPerfil() {
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [interesses, setInteresses] = useState<Interesse[]>([]);
  const [nomePublico, setNomePublico] = useState("");
  const [biografia, setBiografia] = useState("");
  const [localidade, setLocalidade] = useState("");
  const [escolhidos, setEscolhidos] = useState<number[]>([]);
  const [imagem, setImagem] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [mensagem, setMensagem] = useState("");

  function preencher(dados: Perfil) {
    setPerfil(dados);
    setNomePublico(dados.nome_publico);
    setBiografia(dados.biografia);
    setLocalidade(dados.localidade_preferida);
    setEscolhidos(dados.interesses);
  }

  useEffect(() => {
    obterPerfil().then(preencher).catch(() => setPerfil(null));
    obterInteresses().then(setInteresses).catch(() => setInteresses([]));
  }, []);

  function escolherImagem(e: ChangeEvent<HTMLInputElement>) {
    const ficheiro = e.target.files?.[0];
    if (ficheiro) {
      setImagem(ficheiro);
      setPreviewUrl(URL.createObjectURL(ficheiro));
    } else {
      setImagem(null);
      setPreviewUrl("");
    }
  }

  function alternarInteresse(id: number) {
    setEscolhidos(escolhidos.includes(id) ? escolhidos.filter(i => i !== id) : [...escolhidos, id]);
  }

  function submeter(e: FormEvent) {
    e.preventDefault();
    if (nomePublico.trim() === "") {
      alert("O nome público é obrigatório.");
      return;
    }
    const dados = new FormData();
    dados.append("nome_publico", nomePublico);
    dados.append("biografia", biografia);
    dados.append("localidade_preferida", localidade);
    escolhidos.forEach(id => dados.append("interesses", String(id)));
    if (imagem) dados.append("fotografia", imagem);
    guardarPerfil(dados)
      .then(novo => {
        preencher(novo);
        setImagem(null);
        setPreviewUrl("");
        setMensagem("Perfil guardado.");
      })
      .catch(() => setMensagem("Não foi possível guardar o perfil."));
  }

  if (perfil === null) return null;

  return (
    <section>
      <h2>O meu perfil</h2>
      <p>Username: {perfil.username}</p>
      {perfil.fotografia && <img src={perfil.fotografia} alt="Fotografia de perfil" height="150" />}
      <form onSubmit={submeter}>
        <p>
          <label>Nome público: </label>
          <input type="text" value={nomePublico} onChange={e => setNomePublico(e.target.value)} />
        </p>
        <p>
          <label>Biografia: </label>
          <textarea value={biografia} onChange={e => setBiografia(e.target.value)} />
        </p>
        <p>
          <label>Localidade preferida: </label>
          <input type="text" value={localidade} onChange={e => setLocalidade(e.target.value)} />
        </p>
        <p>Interesses:</p>
        {interesses.map(i => (
          <label key={i.id}>
            <input type="checkbox" checked={escolhidos.includes(i.id)} onChange={() => alternarInteresse(i.id)} />
            {i.nome}{" "}
          </label>
        ))}
        <p>
          <label>Fotografia: </label>
          <input type="file" accept="image/*" onChange={escolherImagem} />
        </p>
        {previewUrl && <img src={previewUrl} alt="Pré-visualização" height="100" />}
        <p><button type="submit">Guardar perfil</button></p>
      </form>
      {mensagem && <p>{mensagem}</p>}
    </section>
  );
}

export default EditarPerfil;