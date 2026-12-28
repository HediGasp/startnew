# Configurar PostgreSQL + pgvector na VPS (EasyPanel)

Guia passo a passo para subir o banco de dados dedicado do **Gestão 3D Prints** no seu EasyPanel, **separado do n8n** e **sem porta pública aberta na internet**.

## 1. Criar um projeto novo no EasyPanel

1. Acesse o painel do seu EasyPanel.
2. Clique em **Create Project** → nome: `gestao-3d`.
   *(Manter em projeto separado isola a rede e os volumes do n8n.)*

## 2. Adicionar o serviço de banco (PostgreSQL 16 + pgvector)

Dentro do projeto `gestao-3d`:

1. Clique em **+ Service** → **App** (ou **Database → Postgres** se quiser o padrão; para já ter `pgvector` pronto, a opção **App** com imagem oficial é mais simples e garantida):
   - **Nome do serviço:** `postgres`
   - **Source:** Docker Image → `pgvector/pgvector:pg16`
2. Em **Environment** do serviço `postgres`, adicione:
   ```env
   POSTGRES_DB=gestao3d
   POSTGRES_USER=gestao3d
   POSTGRES_PASSWORD=GERE_UMA_SENHA_FORTE_AQUI
   ```
   *(Dica: gere uma senha longa e aleatória — sem espaços nem caracteres especiais quebrando URL, só letras e números.)*
3. Em **Mounts / Volumes**, adicione um volume persistente:
   - **Type:** Volume
   - **Name:** `gestao3d_postgres_data`
   - **Mount Path:** `/var/lib/postgresql/data`
4. Em **Domains / Ports:** **não** exponha a porta `5432` publicamente! O acesso fica restrito à rede interna do Docker/EasyPanel.
5. Clique em **Deploy**.

## 3. Ativar a extensão `pgvector`

Depois que o container `postgres` estiver verde (Running), abra o **Console** dele no EasyPanel e rode:

```bash
psql -U gestao3d -d gestao3d -c "CREATE EXTENSION IF NOT EXISTS vector;"
```

Para confirmar que ativou:

```bash
psql -U gestao3d -d gestao3d -c "\dx"
```

Deve aparecer `vector` na lista.

## 4. Pegar a `DATABASE_URL` interna

No mesmo projeto `gestao-3d`, os serviços (`app` e `worker`) conversam com o banco pelo **nome do serviço** (`postgres`), usando a rede interna:

```env
DATABASE_URL=postgresql://gestao3d:SUA_SENHA_AQUI@postgres:5432/gestao3d
```

*(Se o EasyPanel gerar um hostname interno diferente, como `gestao-3d_postgres`, use o hostname exato mostrado na aba **Overview** do serviço.)*

## 5. Subir o `app` (Next.js) no EasyPanel

1. Conecte este repositório privado no GitHub.
2. No projeto `gestao-3d`, crie **+ Service → App** (`web`):
   - **Source:** GitHub → branch `main`
   - **Build:** Dockerfile → caminho `apps/web/Dockerfile`
3. Em **Environment**, adicione:
   ```env
   NODE_ENV=production
   DATABASE_URL=postgresql://gestao3d:SUA_SENHA_AQUI@postgres:5432/gestao3d
   APP_URL=https://SEU-SUBDOMINIO
   BETTER_AUTH_SECRET=CHAVE_LONGA_ALEATORIA_32_CHARS
   MASTER_KEY=CHAVE_HEX_64_CHARS
   ```
4. Em **Domains**, configure seu subdomínio (HTTPS automático pelo EasyPanel).

## 6. Backup diário (recomendado)

Na VPS (via cron ou serviço de backup do EasyPanel), rode diariamente:

```bash
docker exec $(docker ps -qf "name=postgres") pg_dump -U gestao3d gestao3d | gzip > /root/backups/gestao3d-$(date +%Y%m%d).sql.gz
```

*(No PRD também recomendamos cifrar com `openssl` e copiar fora da VPS, mantendo 30 dias.)*
