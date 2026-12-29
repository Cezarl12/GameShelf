# Teste de încărcare (k6) – GameShelf

## Scenariu
* **Durată totală:** 60s (`0 → 10 → 25 → 0` utilizatori virtuali)
* **Endpoint-uri testate:** `GET /api/health`, `GET /api/me`, `GET /api/me/stats`, `GET /api/library`
* **Praguri de acceptanță (thresholds):**
  * Rata de eroare (`http_req_failed`): `< 1%`
  * Latența p95 (`http_req_duration`): `< 500 ms`

## Rulare (cu Docker, fără instalare locală k6)

Asigură-te că aplicația rulează (`docker compose up -d`), apoi rulează din folderul principal `GameShelf`:

```powershell
docker run --rm -v "\${PWD}/load-tests:/scripts" -e BASE_URL=[http://host.docker.internal:3000](http://host.docker.internal:3000) grafana/k6 run /scripts/k6-load-test.js