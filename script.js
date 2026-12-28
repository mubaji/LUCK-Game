
const COLORS = [
    "#35a5ff", "#eeeeee", "#ff5555",
    "#4be58a", "#ffad42", "#c18cff"
];

const LETTERS = ["L", "U", "C", "K"];

let players = [];
let grid = [];
let size = 10;
let turn = 0;
let selected = null;
let history = [];
let finished = false;
let winning = [];

const $ = id => document.getElementById(id);

function setup() {
    const n = +$("count").value;
    let html = "";

    for (let i = 0; i < n; i++) {
        html += `
            <div class="player">
                <b style="color:${COLORS[i]}">Player ${i + 1}</b>
                <select id="type${i}">
                    <option value="human">Хүн</option>
                    <option value="bot">Bot</option>
                </select>
            </div>
        `;
    }

    $("players").innerHTML = html;
    $("difficulty").style.display = n === 1 ? "block" : "none";
}

function start() {
    size = +$("size").value;
    const n = +$("count").value;

    players = [];

    for (let i = 0; i < n; i++) {
        players.push({
            id: i,
            color: COLORS[i],
            type: $("type" + i).value
        });
    }

    if (n === 1) {
        players.push({
            id: 1,
            color: COLORS[1],
            type: "bot"
        });
    }

    grid = Array.from(
        { length: size },
        () => Array(size).fill(null)
    );

    turn = 0;
    history = [];
    selected = null;
    finished = false;
    winning = [];

    clearSelection();
    render();
    nextTurn();
}

function choose(letter, btn) {
    if (finished || !players.length) return;
    if (players[turn].type !== "human") return;

    selected = letter;

    document.querySelectorAll(".letter-btn")
        .forEach(b => b.classList.remove("active"));

    btn.classList.add("active");
}

function clearSelection() {
    document.querySelectorAll(".letter-btn")
        .forEach(b => b.classList.remove("active"));
}

function render() {
    let html = "<table>";

    for (let r = 0; r < size; r++) {
        html += "<tr>";

        for (let c = 0; c < size; c++) {
            const cell = grid[r][c];
            const win = winning.some(
                ([a, b]) => a === r && b === c
            );

            html += `
                <td class="${win ? "win" : ""}"
                    style="color:${cell ? players[cell.p].color : ""}"
                    data-row="${r}"
                    data-col="${c}">
                    ${cell ? cell.l : ""}
                </td>
            `;
        }

        html += "</tr>";
    }

    html += "</table>";
    $("board").innerHTML = html;
}

function humanMove(r, c) {
    if (finished || !players.length) return;
    if (players[turn].type !== "human") return;
    if (grid[r][c]) return;

    if (!selected) {
        alert("Эхлээд үсгээ сонгоно уу.");
        return;
    }

    makeMove(r, c, turn, selected);
}

function makeMove(r, c, p, l) {
    if (finished || grid[r][c]) return;

    grid[r][c] = { l, p };

    history.push({
        r, c, p, l,
        turnBefore: turn
    });

    const result = checkWin(p);

    if (result) {
        winning = result;
        finished = true;
        render();

        $("status").innerText =
            `🏆 PLAYER ${p + 1} ЯЛЛАА!`;

        return;
    }

    if (grid.every(row => row.every(cell => cell))) {
        finished = true;
        render();
        $("status").innerText = "ТЭНЦЛЭЭ!";
        return;
    }

    turn = (turn + 1) % players.length;
    selected = null;
    clearSelection();
    render();
    nextTurn();
}

function nextTurn() {
    if (finished) return;

    const p = players[turn];

    $("status").innerText =
        `Player ${turn + 1} (${p.type}) нүүх ээлж`;

    if (p.type === "bot") {
        setTimeout(botMove, 350);
    }
}

function checkWin(pid) {
    const directions = [
        [0, 1], [1, 0], [1, 1], [1, -1]
    ];

    const sequences = [
        ["L", "U", "C", "K"],
        ["K", "C", "U", "L"]
    ];

    for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
            for (const [dr, dc] of directions) {
                for (const seq of sequences) {
                    const cells = [];
                    let ok = true;

                    for (let i = 0; i < 4; i++) {
                        const rr = r + dr * i;
                        const cc = c + dc * i;

                        if (
                            rr < 0 || cc < 0 ||
                            rr >= size || cc >= size
                        ) {
                            ok = false;
                            break;
                        }

                        const x = grid[rr][cc];

                        if (!x || x.p !== pid || x.l !== seq[i]) {
                            ok = false;
                            break;
                        }

                        cells.push([rr, cc]);
                    }

                    if (ok) return cells;
                }
            }
        }
    }

    return null;
}

function patternScore(pid, r, c) {
    let score = 0;

    const dirs = [
        [0, 1], [1, 0], [1, 1], [1, -1]
    ];

    const sequences = [
        ["L", "U", "C", "K"],
        ["K", "C", "U", "L"]
    ];

    for (const [dr, dc] of dirs) {
        for (let start = -3; start <= 0; start++) {
            for (const seq of sequences) {
                let matches = 0;
                let valid = true;

                for (let i = 0; i < 4; i++) {
                    const rr = r + (start + i) * dr;
                    const cc = c + (start + i) * dc;

                    if (
                        rr < 0 || cc < 0 ||
                        rr >= size || cc >= size
                    ) {
                        valid = false;
                        break;
                    }

                    const x = grid[rr][cc];

                    if (x) {
                        if (x.p !== pid || x.l !== seq[i]) {
                            valid = false;
                            break;
                        }

                        matches++;
                    }
                }

                if (valid) {
                    score += matches * matches * 10;
                    if (matches === 3) score += 200;
                }
            }
        }
    }

    return score;
}

function botMove() {
    if (finished || players[turn].type !== "bot") return;

    const level = $("level").value;
    const candidates = [];

    for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
            if (grid[r][c]) continue;

            for (const l of LETTERS) {
                grid[r][c] = { l, p: turn };

                let score = checkWin(turn) ? 100000 : 0;
                score += patternScore(turn, r, c);

                if (level === "easy") score += Math.random() * 20;
                if (level === "normal") score += Math.random() * 5;
                if (level === "hard") score += Math.random();

                candidates.push({ r, c, l, score });
                grid[r][c] = null;
            }
        }
    }

    if (!candidates.length) return;

    candidates.sort((a, b) => b.score - a.score);

    let best = candidates[0];

    if (level === "easy" && Math.random() < 0.3) {
        best = candidates[
            Math.floor(Math.random() * Math.min(10, candidates.length))
        ];
    }

    makeMove(best.r, best.c, turn, best.l);
}

function undo() {
    if (!history.length) return;

    let count = 1;

    if (
        players.length === 2 &&
        players.some(p => p.type === "bot") &&
        history.length >= 2
    ) {
        count = 2;
    }

    for (let i = 0; i < count; i++) {
        const last = history.pop();
        if (!last) break;

        grid[last.r][last.c] = null;
        turn = last.turnBefore;
    }

    finished = false;
    winning = [];
    selected = null;

    clearSelection();
    render();
    nextTurn();
}

// Event listeners
$("count").addEventListener("change", setup);
$("startBtn").addEventListener("click", start);
$("restartBtn").addEventListener("click", start);
$("undoBtn").addEventListener("click", undo);

document.querySelectorAll(".letter-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        choose(btn.dataset.letter, btn);
    });
});

$("board").addEventListener("click", event => {
    const cell = event.target.closest("td");
    if (!cell) return;

    humanMove(
        +cell.dataset.row,
        +cell.dataset.col
    );
});

setup();
