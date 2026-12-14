# Sinclair & CO.

Strona lombardu i panel pracownika: skup, sprzedaż do PostOP, cennik, pracownicy, rangi i logi.
Stack: Next.js 16, Prisma 7 + PostgreSQL, better-auth (logowanie przez Discord).

## Development

Potrzebny jest Node 24, pnpm i PostgreSQL. W `.env` ustaw `DATABASE_URL`, `BETTER_AUTH_SECRET`,
`BETTER_AUTH_URL=http://localhost:3000`, `DISCORD_CLIENT_ID` i `DISCORD_CLIENT_SECRET`.

```bash
pnpm install
pnpm exec prisma migrate deploy   # schemat i domyślne rangi
pnpm exec prisma generate
pnpm employee:add <discordId> "Imię Nazwisko" "Właściciel"
pnpm dev
```

Nowa zmiana schematu: edytuj `prisma/schema.prisma`, potem `pnpm exec prisma migrate dev --name <opis>`.

Obraz `tools` (migracje i skrypty na produkcji) ma własne zależności w `tools/package.json`. Przy aktualizacji Prismy
podnieś ją też tam: `cd tools && pnpm install --ignore-workspace`.

## Deploy

Push na `master` wdraża [Deployer](https://github.com/MuDzYNN/deployer): buduje obrazy na serwerze i uruchamia
`docker-compose.yml`. Zmienne z [`.env.example`](.env.example) są ustawione w panelu, slug projektu to `pawnshop`.
Domena `sinclair.mudzyn.xyz` wskazuje na `app:3000`.

Dodanie pracownika na produkcji:

```bash
docker run --rm --network pawnshop_db \
  --env-file <(docker inspect pawnshop-tools-1 -f '{{range .Config.Env}}{{println .}}{{end}}') \
  $(docker inspect pawnshop-tools-1 -f '{{.Config.Image}}') tsx scripts/add-employee.mts <discordId> "Imię Nazwisko" "Właściciel"
```

Backupy bazy robi Deployer. Odtworzenie pliku z R2 (klucz prywatny age tylko lokalnie):

```bash
age -d -i key.txt db-YYYYMMDDTHHMMSS.dump.age | docker exec -i pawnshop-db-1 pg_restore -U pawnshop -d pawnshop --clean --if-exists
```
