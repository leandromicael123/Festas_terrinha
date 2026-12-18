import { createRoot } from "react-dom/client";
import { App } from "./App";
import { ContaProvider } from "./contexts/ContaContext";
import "@fontsource/anton/latin.css";
import "@fontsource/bree-serif/latin.css";
import "@fontsource-variable/archivo";
import "./styles/tema.css";
import "./components/ui/botoes.css";
import "./styles/base.css";
import "./styles/descoberta.css";
import "./styles/edicao.css";
import "./styles/mobile.css";
import "./styles/descobrir.css";
import "./styles/explorar.css";
import "./styles/organizacao.css";

createRoot(document.getElementById("root")!).render(
  <ContaProvider>
    <App />
  </ContaProvider>,
);
