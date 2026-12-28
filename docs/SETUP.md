# Setup Local e Operação — Gestão 3D Prints

## 1. Rodar localmente (sem banco)

Todas as telas da versão atual (Calculadora, Orçamentos, Link/PDF, Clientes, Estoque e Configurações) funcionam imediatamente salvando os dados no `localStorage` do navegador.

No PowerShell (Windows):

```powershell
npm.cmd install
npm.cmd run dev
```

Abra `http://localhost:3000`.

> Se aparecer erro de política de execução ao digitar `npm`, use sempre `npm.cmd` no PowerShell.

## 2. Subir PostgreSQL + pgvector localmente (Docker)

Quando quiser ligar o banco real:

```powershell
copy .env.example .env
docker compose up -d
```

O serviço `postgres` usa `pgvector/pgvector:pg16` na porta `5432` com volume persistente.

## 3. Testes e build

```powershell
npm.cmd run test
npm.cmd run typecheck
npm.cmd run build
```

## 4. Backup diário cifrado (VPS / EasyPanel)

Exemplo de script diário (reter 30 dias fora da VPS):

```bash
#!/usr/bin/env bash
set -euo pipefail
DATA=$(date +%Y%m%d-%H%M%S)
ARQ="/backups/gestao3d-${DATA}.sql.gz.enc"
pg_dump "$DATABASE_URL" | gzip | openssl enc -aes-256-cbc -salt -pbkdf2 -pass env:BACKUP_KEY -out "$ARQ"
find /backups -name "gestao3d-*.sql.gz.enc" -mtime +30 -delete
```

Teste de restauração mensal:

```bash
openssl enc -d -aes-256-cbc -pbkdf2 -pass env:BACKUP_KEY -in "$ARQ" | gunzip | psql "$RESTORE_DATABASE_URL"
```
