# Browser (Playwright) tests

> **Status: written but NOT yet run.** They were authored in an environment with no browser, from the real labels and routes in the code. Expect to fix a selector or two the first time. The business journeys they cover are verified, and were run, at API level in `apps/api/tests/e2e-workflows.test.ts`.

## Run locally
```bash
# 1. a throwaway database (the seed script refuses any name without "e2e" or "test")
export MONGODB_URI=mongodb://127.0.0.1:27017/webtivora_e2e
export JWT_ACCESS_SECRET=$(node -e "console.log(require('crypto').randomBytes(48).toString('hex'))")
npm run e2e:seed -w @webtivora/api                       # admin@, manager@, client@e2e.test + a project
# 2. start the API and web app against it (two terminals)
npm run dev:api
npm run dev:web
# 3. run the tests
cd e2e && npm install && npm run install:browsers && npm test
```
Set `E2E_PASSWORD` to change the seeded password. Tests run serially because they share one database.
