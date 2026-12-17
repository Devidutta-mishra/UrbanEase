# UrbanEase Backend

Milestone 1 backend foundation for UrbanEase.

## Local setup

1. Install dependencies:

   ```sh
   npm install
   ```

2. Create local environment:

   ```sh
   cp .env.example .env
   ```

3. Start PostgreSQL:

   ```sh
   docker compose up -d postgres
   ```

4. Run migrations:

   ```sh
   npm run db:migrate
   ```

5. Start the API:

   ```sh
   npm run dev
   ```

6. Check health:

   ```sh
   curl http://localhost:4000/health
   ```

Expected response:

```json
{
  "data": {
    "status": "ok",
    "database": "ok"
  },
  "error": null,
  "meta": {
    "requestId": "..."
  }
}
```
