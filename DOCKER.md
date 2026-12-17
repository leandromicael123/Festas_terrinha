# Docker para desenvolvimento e ensaio de produção

## Desenvolvimento

Na raiz, `compose.yaml` define os serviços de frontend, backend e agenda. O serviço de agenda espera pelo arranque do Django, atualiza os dados de 2027 por API e repete a consulta diariamente. O Django aplica as migrações e carrega o calendário de 2026, os programas e as datas confirmadas de 2027. A porta interna 8000 é publicada em `127.0.0.1:8001` por defeito. A variável `DJANGO_PORT` altera a porta local.

| Ação | Comando |
|---|---|
| Validar a configuração | `docker compose config --quiet` |
| Construir e iniciar | `docker compose up --build -d` |
| Repor edições em falta | `docker compose exec backend python manage.py carregar_2026` |
| Ver o estado e os registos | `docker compose ps` e `docker compose logs backend frontend agenda` |
| Executar os testes | `docker compose exec backend python manage.py test` |
| Criar um administrador local | `docker compose exec backend python manage.py createsuperuser` |
| Parar | `docker compose down` |

Abrir o site em **http://localhost:5173**. A pasta `backend/` está montada em `/app`: a base `db.sqlite3` e as fotografias em `media/` ficam no computador e sobrevivem à recriação dos contentores. Docker e o arranque local usam o mesmo ficheiro. Usar só um dos dois modos de cada vez.

## Alterar a configuração

- **Dependências Python:** atualizar `backend/requirements.txt` e executar `docker compose up -d --build backend`.
- **Dependências npm:** usar `npm install` em `frontend/`, guardar o `package-lock.json` e reconstruir o frontend.
- **Código:** alterações no backend e em `frontend/src/` são lidas diretamente. Após alterar `vite.config.js` ou `index.html`, reconstruir o frontend.
- **Versões de Python ou Node:** alterar a imagem `FROM` no Dockerfile do respetivo componente e voltar a construir.
- Usar `DJANGO_PORT` e `VITE_PORT` para alterar as portas locais. O Vite comunica com o Django pela porta interna 8000.

## Ensaio local com HTTPS

O ficheiro `compose.producao.yaml` compila o React, serve os ficheiros através do Caddy e executa o Django com Gunicorn sem privilégios de administrador. A base SQLite e os ficheiros de utilizadores ficam em volumes independentes da instalação de desenvolvimento. Só o Caddy publica uma porta.

Para uma instalação local nova em PowerShell, gerar uma chave uma única vez. Guardá-la num gestor de segredos e voltar a fornecê-la no ambiente quando for preciso recriar os serviços. Não incluir a chave no Git.

```powershell
$env:DJANGO_SECRET_KEY = python -c "import secrets; print(secrets.token_urlsafe(64))"
$env:FESTAS_HOST = "localhost"
docker compose -p terrinha-https -f compose.producao.yaml up -d --build --wait
docker compose -p terrinha-https -f compose.producao.yaml exec backend python manage.py check --deploy
```

O endereço local é [https://localhost:8443](https://localhost:8443). O certificado local é emitido pela autoridade interna do Caddy e pode não ser reconhecido no computador. `FESTAS_BIND` usa `127.0.0.1` e `FESTAS_HTTPS` define a porta publicada. O endereço da aplicação e o da API têm a mesma origem. O Django só deve receber tráfego do [proxy do Caddy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy).

Para parar sem remover os dados, executar `docker compose -p terrinha-https -f compose.producao.yaml down`. Evitar `down -v` em instalações com dados a preservar.

## Antes de disponibilizar na Internet

- Configurar o domínio em `FESTAS_HOST`, o DNS, a terminação TLS e as portas públicas do servidor. Confirmar a renovação dos certificados e o redirecionamento de HTTP para HTTPS na infraestrutura escolhida.
- Rever a [lista de publicação do Django](https://docs.djangoproject.com/en/5.2/howto/deployment/checklist/). A configuração usa cookies seguros, `DEBUG=False` e HSTS de uma hora em todas as respostas HTTPS do Caddy e do Django. O comando de verificação assinala W005 e W021. Avaliar a cobertura HTTPS de todos os subdomínios e a duração de HSTS antes de ativar a extensão aos subdomínios ou a pré-carga. Só depois de validar o domínio e todos os subdomínios, definir `FESTAS_HSTS_COMPLETO=1` e recriar os serviços para aplicar um ano, `includeSubDomains` e `preload`. Esta opção não submete o domínio a nenhuma lista externa. Repetir `python manage.py check --deploy` no contentor e confirmar o cabeçalho nas páginas e na API.
- Preparar e testar o restauro conjunto da base e das imagens. SQLite usa um único volume. Medir a concorrência de escrita antes de escalar os serviços.
- Validar num telefone real a localização, o teclado virtual, o envio de fotografias, os gestos e a navegação inferior.
