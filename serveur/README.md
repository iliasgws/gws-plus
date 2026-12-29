# Greenwood School self-hosted server

Node.js 22+/TypeScript + PostgreSQL service for issue #259: Boti-compatible
facade for the Android app and clean REST API for the teacher web client.

```bash
cd serveur
cp .env.example .env   # fill secrets
docker compose up --build -d
curl http://localhost:3000/health
```

Full documentation: [`../docs/development/SCHOOL-SERVER.md`](../docs/development/SCHOOL-SERVER.md)
and the REST contract [`../docs/api/SELF-HOSTED-API.md`](../docs/api/SELF-HOSTED-API.md).
Tests: `docker compose up -d db && npm test` (Node 22+, PostgreSQL on port
5433 or set `TEST_DATABASE_URL`).

All seeded data is fictional; never commit real credentials or personal data.
