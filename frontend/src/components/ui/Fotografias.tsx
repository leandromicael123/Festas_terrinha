import { useEffect, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import "./fotografias.css";

export function Fotografias({
  name = "fotografia",
  multiple,
  required,
  titulo,
}: {
  name?: string;
  multiple?: boolean;
  required?: boolean;
  titulo: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [selecao, mostrar] = useState("");
  useEffect(() => {
    const form = ref.current?.form;
    const limpar = () => mostrar("");
    form?.addEventListener("reset", limpar);
    return () => form?.removeEventListener("reset", limpar);
  }, []);
  return (
    <label className="ficheiros">
      {titulo}
      <span className="escolha-foto">
        <ImagePlus size={19} />
        {multiple ? "Escolher fotografias" : "Escolher fotografia"}
        <input
          ref={ref}
          aria-label={titulo}
          type="file"
          name={name}
          accept="image/*"
          multiple={multiple}
          required={required}
          onChange={(e) => {
            const lista = Array.from(e.currentTarget.files ?? []);
            mostrar(lista.length > 1 ? lista.length + " fotografias" : (lista[0]?.name ?? ""));
          }}
        />
      </span>
      <small aria-live="polite">{selecao}</small>
    </label>
  );
}
