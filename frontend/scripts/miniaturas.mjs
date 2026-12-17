import { mkdir, readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const capas = JSON.parse(await readFile("../backend/catalogo/calendario2026.json", "utf8"));
const agenda = JSON.parse(await readFile("../backend/catalogo/agenda/capas.json", "utf8"));
capas.push(...Object.values(agenda).map(edicao => ({edicao})));
const larguras = [160, 320, 480, 720];
const variantes = {};
await mkdir("public/festas/mini", {recursive: true});
for (const {edicao: {capa}} of capas) {
  const arquivo = "/festas/" + capa + ".webp";
  const foto = sharp("public" + arquivo);
  const {width} = await foto.metadata();
  const candidatas = [];
  for (const largura of larguras.filter(l => l < width * .95)) {
    const nome = "/festas/mini/" + capa + "-" + largura + ".webp";
    await foto.clone().resize({width: largura}).webp({quality: 78}).toFile("public" + nome);
    candidatas.push(nome + " " + largura + "w");
  }
  candidatas.push(arquivo + " " + width + "w");
  variantes[capa] = candidatas.join(", ");
}
await writeFile("src/miniaturas.json", JSON.stringify(variantes, null, 2) + "\n");
