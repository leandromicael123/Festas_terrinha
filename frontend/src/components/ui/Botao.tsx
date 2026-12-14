import type { ComponentPropsWithoutRef } from "react";

type Props = ComponentPropsWithoutRef<"button"> & {
  variante?: "principal" | "texto" | "icone" | "contorno" | "simples";
};

const classes = {
  principal: "principal",
  texto: "limpar",
  icone: "botao-icone",
  contorno: "botao-contorno",
  simples: "",
};

export function Botao({ variante = "simples", type = "button", className, ...props }: Props) {
  const estilo = [classes[variante], className].filter(Boolean).join(" ");
  return <button type={type} className={estilo || undefined} {...props} />;
}
