export function DataCivil({ nome, valor, mudar, ano, min, max, required }: {
  min?: string; max?: string; required?: boolean;
  ano: string; nome: string; valor: string; mudar: (data: string) => void;
}) {
  return <label>{nome}
    <span className="data-civil">
      <input type="date" required={required} min={min ?? ano+"-01-01"} max={max ?? ano+"-12-31"} aria-label={nome}
        value={valor} onChange={e => mudar(e.target.value)} />
      <span aria-hidden="true">{valor ? valor.split("-").reverse().join("/") : "dd/mm/aaaa"}</span>
    </span>
  </label>;
}
