export function DataCivil({
  nome,
  valor,
  mudar,
  ano,
  min,
  max,
  required,
  campo,
}: {
  min?: string;
  max?: string;
  required?: boolean;
  ano?: string;
  campo?: string;
  nome: string;
  valor: string;
  mudar: (data: string) => void;
}) {
  return (
    <label>
      {nome}
      <span className="data-civil">
        <input
          type="date"
          name={campo}
          required={required}
          min={min ?? (ano ? ano + "-01-01" : undefined)}
          max={max ?? (ano ? ano + "-12-31" : undefined)}
          aria-label={nome}
          value={valor}
          onChange={(e) => mudar(e.target.value)}
        />
        <span aria-hidden="true">
          {valor ? valor.split("-").reverse().join("/") : "dd/mm/aaaa"}
        </span>
      </span>
    </label>
  );
}
