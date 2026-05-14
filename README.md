# Blockudoku

A block-placement puzzle game (block puzzle meets sudoku) built as a Spring Boot
app and packaged with a Dockerfile for deployment on [Render](https://render.com).

## Gameplay

- Drag pieces from the tray onto the 9x9 board.
- Pieces cannot be rotated — place them as shown.
- Fill a full row, full column, or full 3x3 box to clear it.
- Clear multiple groups at once for combo bonuses; clear on consecutive
  placements to build a streak.
- The game ends when none of the remaining pieces can fit on the board.
- Top scores are kept by the backend and shown on the leaderboard.

## Tech

- Java 21 + Spring Boot 3 (`spring-boot-starter-web`)
- Game runs in the browser on an HTML canvas; static assets served by Spring Boot
- `GET /api/scores` / `POST /api/scores` — in-memory high score list

## Run locally

```bash
mvn spring-boot:run
```

Then open http://localhost:8080.

## Run with Docker

```bash
docker build -t blockudoku .
docker run -p 8080:8080 blockudoku
```

## Deploy to Render

The repo includes a `render.yaml` blueprint and a `Dockerfile`. On Render:

1. Create a new **Web Service** from this repo (or use the Blueprint).
2. Select the **Docker** runtime — no build/start command needed.
3. Render injects the `PORT` environment variable; the app binds to it
   automatically (`server.port=${PORT}`).
