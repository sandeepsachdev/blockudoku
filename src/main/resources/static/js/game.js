(() => {
    "use strict";

    const SIZE = 9;
    const BOARD_PX = 540;
    const CELL = BOARD_PX / SIZE;
    const GAP = 2;

    // Piece shapes: lists of [row, col] offsets. Pieces are never rotated by the
    // player; each distinct orientation is its own entry, mirroring the original.
    const SHAPES = [
        [[0, 0]],
        [[0, 0], [0, 1]],
        [[0, 0], [1, 0]],
        [[0, 0], [0, 1], [0, 2]],
        [[0, 0], [1, 0], [2, 0]],
        [[0, 0], [0, 1], [0, 2], [0, 3]],
        [[0, 0], [1, 0], [2, 0], [3, 0]],
        [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]],
        [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]],
        [[0, 0], [0, 1], [1, 0], [1, 1]],
        [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]],
        // L / corner pieces (all 4 orientations)
        [[0, 0], [1, 0], [1, 1]],
        [[0, 1], [1, 1], [1, 0]],
        [[0, 0], [0, 1], [1, 1]],
        [[0, 0], [0, 1], [1, 0]],
        // big L (3-long legs)
        [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]],
        [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]],
        [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]],
        [[0, 2], [1, 2], [2, 0], [2, 1], [2, 2]],
        // T pieces (all 4 orientations)
        [[0, 0], [0, 1], [0, 2], [1, 1]],
        [[0, 1], [1, 1], [2, 1], [1, 0]],
        [[1, 0], [1, 1], [1, 2], [0, 1]],
        [[0, 0], [1, 0], [2, 0], [1, 1]],
        // S / Z pieces
        [[0, 1], [0, 2], [1, 0], [1, 1]],
        [[0, 0], [1, 0], [1, 1], [2, 1]],
        [[0, 0], [0, 1], [1, 1], [1, 2]],
        [[0, 1], [1, 0], [1, 1], [2, 0]],
        // diagonals
        [[0, 0], [1, 1]],
        [[0, 1], [1, 0]],
        [[0, 0], [1, 1], [2, 2]],
        [[0, 2], [1, 1], [2, 0]],
        // plus
        [[0, 1], [1, 0], [1, 1], [1, 2], [2, 1]]
    ];

    const COLORS = ["#4f9cf9", "#5ad19a", "#f7b955", "#f97066", "#b692f6", "#56c7d6"];

    const board = document.getElementById("board");
    const ctx = board.getContext("2d");
    const tray = document.getElementById("tray");
    const scoreEl = document.getElementById("score");
    const bestEl = document.getElementById("best");
    const streakEl = document.getElementById("streak");
    const overlay = document.getElementById("overlay");
    const modalTitle = document.getElementById("modalTitle");
    const modalScore = document.getElementById("modalScore");
    const leaderboardEl = document.getElementById("leaderboard");
    const playerNameEl = document.getElementById("playerName");

    let grid, score, best, streak, pieces, gameOver;
    let drag = null; // { pieceIndex, shape, color, offsetX, offsetY, x, y }

    function newGrid() {
        return Array.from({ length: SIZE }, () => new Array(SIZE).fill(null));
    }

    function randomPiece() {
        const shape = SHAPES[(Math.random() * SHAPES.length) | 0];
        const color = COLORS[(Math.random() * COLORS.length) | 0];
        return { shape, color, used: false };
    }

    function dealPieces() {
        pieces = [randomPiece(), randomPiece(), randomPiece()];
    }

    function init() {
        grid = newGrid();
        score = 0;
        streak = 0;
        gameOver = false;
        best = Number(localStorage.getItem("blockudoku.best") || 0);
        dealPieces();
        overlay.classList.add("hidden");
        streakEl.classList.add("hidden");
        render();
        renderTray();
        updateScores();
    }

    function updateScores() {
        scoreEl.textContent = score;
        bestEl.textContent = best;
    }

    function cellOrigin(r, c) {
        return { x: c * CELL, y: r * CELL };
    }

    function roundRect(c, x, y, w, h, r) {
        c.beginPath();
        c.moveTo(x + r, y);
        c.arcTo(x + w, y, x + w, y + h, r);
        c.arcTo(x + w, y + h, x, y + h, r);
        c.arcTo(x, y + h, x, y, r);
        c.arcTo(x, y, x + w, y, r);
        c.closePath();
    }

    function drawCell(r, c, color, alpha) {
        const { x, y } = cellOrigin(r, c);
        ctx.globalAlpha = alpha == null ? 1 : alpha;
        ctx.fillStyle = color;
        roundRect(ctx, x + GAP, y + GAP, CELL - GAP * 2, CELL - GAP * 2, 6);
        ctx.fill();
        ctx.globalAlpha = 1;
    }

    function render(ghostCells, ghostColor, ghostValid) {
        ctx.clearRect(0, 0, BOARD_PX, BOARD_PX);

        // base cells
        for (let r = 0; r < SIZE; r++) {
            for (let c = 0; c < SIZE; c++) {
                const v = grid[r][c];
                drawCell(r, c, v ? v : "#2f3c48");
            }
        }

        // ghost preview
        if (ghostCells) {
            for (const [r, c] of ghostCells) {
                if (r >= 0 && r < SIZE && c >= 0 && c < SIZE) {
                    drawCell(r, c, ghostValid ? ghostColor : "#f97066", ghostValid ? 0.55 : 0.4);
                }
            }
        }

        // 3x3 box separators
        ctx.strokeStyle = "rgba(0,0,0,0.45)";
        ctx.lineWidth = 3;
        for (let i = 0; i <= SIZE; i += 3) {
            ctx.beginPath();
            ctx.moveTo(i * CELL, 0);
            ctx.lineTo(i * CELL, BOARD_PX);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, i * CELL);
            ctx.lineTo(BOARD_PX, i * CELL);
            ctx.stroke();
        }
    }

    function pieceBounds(shape) {
        let maxR = 0, maxC = 0;
        for (const [r, c] of shape) {
            if (r > maxR) maxR = r;
            if (c > maxC) maxC = c;
        }
        return { rows: maxR + 1, cols: maxC + 1 };
    }

    function renderTray() {
        tray.innerHTML = "";
        pieces.forEach((piece, index) => {
            const slot = document.createElement("div");
            slot.className = "piece-slot" + (piece.used ? " used" : "");
            slot.dataset.index = String(index);

            const { rows, cols } = pieceBounds(piece.shape);
            const unit = 26;
            const canvas = document.createElement("canvas");
            canvas.width = cols * unit;
            canvas.height = rows * unit;
            const c = canvas.getContext("2d");
            for (const [r, col] of piece.shape) {
                c.fillStyle = piece.color;
                roundRect(c, col * unit + 1, r * unit + 1, unit - 2, unit - 2, 5);
                c.fill();
            }
            slot.appendChild(canvas);
            if (!piece.used && !gameOver) {
                slot.addEventListener("pointerdown", (e) => startDrag(e, index));
            }
            tray.appendChild(slot);
        });
    }

    function canPlace(shape, row, col) {
        for (const [dr, dc] of shape) {
            const r = row + dr;
            const c = col + dc;
            if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) return false;
            if (grid[r][c]) return false;
        }
        return true;
    }

    function anyPlacement(shape) {
        for (let r = 0; r < SIZE; r++) {
            for (let c = 0; c < SIZE; c++) {
                if (canPlace(shape, r, c)) return true;
            }
        }
        return false;
    }

    function startDrag(e, index) {
        if (gameOver || pieces[index].used) return;
        e.preventDefault();
        const piece = pieces[index];
        const slot = tray.querySelector(`.piece-slot[data-index="${index}"]`);
        slot.classList.add("dragging");

        const { rows, cols } = pieceBounds(piece.shape);
        drag = {
            pieceIndex: index,
            shape: piece.shape,
            color: piece.color,
            rows,
            cols,
            x: e.clientX,
            y: e.clientY
        };

        window.addEventListener("pointermove", onDragMove);
        window.addEventListener("pointerup", onDragEnd);
        window.addEventListener("pointercancel", onDragEnd);
        onDragMove(e);
    }

    function dragAnchorCell() {
        // The board cell under the drag point, offset so the piece sits
        // centered above the finger/cursor for visibility.
        const rect = board.getBoundingClientRect();
        const scale = BOARD_PX / rect.width;
        const px = (drag.x - rect.left) * scale;
        const py = (drag.y - rect.top) * scale - CELL * 1.2;
        const col = Math.round(px / CELL - drag.cols / 2);
        const row = Math.round(py / CELL - drag.rows / 2 + 0.5);
        return { row, col };
    }

    function onDragMove(e) {
        if (!drag) return;
        drag.x = e.clientX;
        drag.y = e.clientY;
        const { row, col } = dragAnchorCell();
        const cells = drag.shape.map(([dr, dc]) => [row + dr, col + dc]);
        const valid = canPlace(drag.shape, row, col);
        render(cells, drag.color, valid);
    }

    function onDragEnd() {
        if (!drag) return;
        const { row, col } = dragAnchorCell();
        const index = drag.pieceIndex;
        const slot = tray.querySelector(`.piece-slot[data-index="${index}"]`);
        if (slot) slot.classList.remove("dragging");

        window.removeEventListener("pointermove", onDragMove);
        window.removeEventListener("pointerup", onDragEnd);
        window.removeEventListener("pointercancel", onDragEnd);

        if (canPlace(drag.shape, row, col)) {
            placePiece(index, drag.shape, drag.color, row, col);
        } else {
            render();
        }
        drag = null;
    }

    function placePiece(index, shape, color, row, col) {
        for (const [dr, dc] of shape) {
            grid[row + dr][col + dc] = color;
        }
        score += shape.length;
        pieces[index].used = true;

        const cleared = clearLines();
        if (cleared > 0) {
            streak++;
            const comboBonus = cleared * 10 + Math.max(0, cleared - 1) * 10;
            const streakBonus = (streak - 1) * 10;
            score += comboBonus + streakBonus;
            showStreak(cleared, streakBonus);
        } else {
            streak = 0;
            streakEl.classList.add("hidden");
        }

        if (best < score) {
            best = score;
            localStorage.setItem("blockudoku.best", String(best));
        }
        updateScores();

        if (pieces.every((p) => p.used)) {
            dealPieces();
        }
        renderTray();
        render();

        if (!hasAnyMove()) {
            endGame();
        }
    }

    function showStreak(cleared, streakBonus) {
        let msg = cleared >= 2 ? `Combo x${cleared}!` : "Clear!";
        if (streakBonus > 0) msg += ` Streak +${streakBonus}`;
        streakEl.textContent = msg;
        streakEl.classList.remove("hidden");
    }

    function clearLines() {
        const fullRows = [];
        const fullCols = [];
        const fullBoxes = [];

        for (let r = 0; r < SIZE; r++) {
            if (grid[r].every((v) => v)) fullRows.push(r);
        }
        for (let c = 0; c < SIZE; c++) {
            let full = true;
            for (let r = 0; r < SIZE; r++) {
                if (!grid[r][c]) { full = false; break; }
            }
            if (full) fullCols.push(c);
        }
        for (let br = 0; br < SIZE; br += 3) {
            for (let bc = 0; bc < SIZE; bc += 3) {
                let full = true;
                for (let r = br; r < br + 3 && full; r++) {
                    for (let c = bc; c < bc + 3; c++) {
                        if (!grid[r][c]) { full = false; break; }
                    }
                }
                if (full) fullBoxes.push([br, bc]);
            }
        }

        const total = fullRows.length + fullCols.length + fullBoxes.length;
        if (total === 0) return 0;

        for (const r of fullRows) {
            for (let c = 0; c < SIZE; c++) grid[r][c] = null;
        }
        for (const c of fullCols) {
            for (let r = 0; r < SIZE; r++) grid[r][c] = null;
        }
        for (const [br, bc] of fullBoxes) {
            for (let r = br; r < br + 3; r++) {
                for (let c = bc; c < bc + 3; c++) grid[r][c] = null;
            }
        }
        return total;
    }

    function hasAnyMove() {
        return pieces.some((p) => !p.used && anyPlacement(p.shape));
    }

    function endGame() {
        gameOver = true;
        modalTitle.textContent = "Game Over";
        modalScore.innerHTML = `You scored <strong>${score}</strong>`;
        overlay.classList.remove("hidden");
        loadLeaderboard();
    }

    async function loadLeaderboard() {
        try {
            const res = await fetch("/api/scores");
            const data = await res.json();
            renderLeaderboard(data);
        } catch (err) {
            renderLeaderboard([]);
        }
    }

    function renderLeaderboard(data) {
        leaderboardEl.innerHTML = "";
        if (!data || data.length === 0) {
            const li = document.createElement("li");
            li.className = "empty";
            li.textContent = "No scores yet — be the first!";
            leaderboardEl.appendChild(li);
            return;
        }
        data.forEach((entry, i) => {
            const li = document.createElement("li");
            const left = document.createElement("span");
            left.innerHTML = `<span class="rank">#${i + 1}</span>${escapeHtml(entry.name)}`;
            const right = document.createElement("span");
            right.className = "pts";
            right.textContent = entry.score;
            li.appendChild(left);
            li.appendChild(right);
            leaderboardEl.appendChild(li);
        });
    }

    function escapeHtml(s) {
        const div = document.createElement("div");
        div.textContent = s == null ? "" : String(s);
        return div.innerHTML;
    }

    async function submitScore() {
        const name = playerNameEl.value.trim() || "Player";
        try {
            const res = await fetch("/api/scores", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, score })
            });
            const data = await res.json();
            renderLeaderboard(data);
        } catch (err) {
            // ignore network errors; leaderboard simply won't update
        }
    }

    document.getElementById("newGame").addEventListener("click", init);
    document.getElementById("leaderboardBtn").addEventListener("click", () => {
        modalTitle.textContent = "Leaderboard";
        modalScore.innerHTML = `Current score <strong>${score}</strong>`;
        overlay.classList.remove("hidden");
        loadLeaderboard();
    });
    document.getElementById("closeModal").addEventListener("click", () => {
        overlay.classList.add("hidden");
    });
    document.getElementById("submitScore").addEventListener("click", submitScore);

    init();
})();
