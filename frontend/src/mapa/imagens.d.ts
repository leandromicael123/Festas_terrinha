// permite importar as imagens do marcador do Leaflet num ficheiro TypeScript
declare module "*.png" {
  const endereco: string;
  export default endereco;
}
