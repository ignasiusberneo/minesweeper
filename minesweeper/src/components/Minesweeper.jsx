import React, { useEffect, useMemo, useState } from "react";

// Cell shape
function createCell(x, y) {
  return {
    x,
    y,
    isMine: false,
    adjacent: 0,
    revealed: false,
    flagged: false,
  };
}

function generateBoard(cols, rows, mineCount) {
  const board = Array.from({ length: rows }, (_, y) =>
    Array.from({ length: cols }, (_, x) => createCell(x, y))
  );

  // Place mines randomly
  let minesPlaced = 0;
  const total = cols * rows;
  const taken = new Set();

  while (minesPlaced < mineCount) {
    const idx = Math.floor(Math.random() * total);
    if (taken.has(idx)) continue;
    taken.add(idx);
    const x = idx % cols;
    const y = Math.floor(idx / cols);
    board[y][x].isMine = true;
    minesPlaced++;
  }

  // Compute adjacent counts
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (board[y][x].isMine) continue;
      let count = 0;
      for (let yy = y - 1; yy <= y + 1; yy++) {
        for (let xx = x - 1; xx <= x + 1; xx++) {
          if (xx === x && yy === y) continue;
          if (yy >= 0 && yy < rows && xx >= 0 && xx < cols) {
            if (board[yy][xx].isMine) count++;
          }
        }
      }
      board[y][x].adjacent = count;
    }
  }

  return board;
}

function cloneBoard(board) {
  return board.map((row) => row.map((c) => ({ ...c })));
}

export default function Minesweeper() {
  const difficulties = useMemo(
    () => ({
      Easy: { cols: 9, rows: 9, mines: 10 },
      Medium: { cols: 16, rows: 16, mines: 40 },
      Hard: { cols: 30, rows: 16, mines: 99 },
    }),
    []
  );

  const [difficulty, setDifficulty] = useState("Easy");
  const [{ cols, rows, mines }, setConfig] = useState(difficulties[difficulty]);
  const [board, setBoard] = useState(() => generateBoard(cols, rows, mines));
  const [gameOver, setGameOver] = useState(false);
  const [won, setWon] = useState(false);
  const [flagsLeft, setFlagsLeft] = useState(mines);
  const [started, setStarted] = useState(false);
  const [seconds, setSeconds] = useState(0);

  // Re-init board when difficulty changes
  useEffect(() => {
    const cfg = difficulties[difficulty];
    setConfig(cfg);
    setBoard(generateBoard(cfg.cols, cfg.rows, cfg.mines));
    setGameOver(false);
    setWon(false);
    setFlagsLeft(cfg.mines);
    setStarted(false);
    setSeconds(0);
  }, [difficulty, difficulties]);

  // Timer
  useEffect(() => {
    if (!started || gameOver || won) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [started, gameOver, won]);

  function revealAllMines(nextBoard) {
    for (let r of nextBoard) {
      for (let c of r) {
        if (c.isMine) c.revealed = true;
      }
    }
  }

  function checkWin(nextBoard) {
    for (let row of nextBoard) {
      for (let cell of row) {
        if (!cell.isMine && !cell.revealed) return false;
      }
    }
    return true;
  }

  // Flood reveal for empty cells
  function floodReveal(boardCopy, x, y) {
    const stack = [[x, y]];
    const visited = new Set();
    while (stack.length) {
      const [cx, cy] = stack.pop();
      const key = `${cx},${cy}`;
      if (visited.has(key)) continue;
      visited.add(key);
      const cell = boardCopy[cy][cx];
      if (cell.revealed || cell.flagged) continue;
      cell.revealed = true;
      if (cell.adjacent === 0 && !cell.isMine) {
        for (let yy = cy - 1; yy <= cy + 1; yy++) {
          for (let xx = cx - 1; xx <= cx + 1; xx++) {
            if (
              xx >= 0 &&
              xx < cols &&
              yy >= 0 &&
              yy < rows &&
              !(xx === cx && yy === cy)
            ) {
              stack.push([xx, yy]);
            }
          }
        }
      }
    }
  }

  function handleReveal(x, y) {
    if (gameOver || won) return;
    const boardCopy = cloneBoard(board);
    const cell = boardCopy[y][x];
    if (cell.revealed || cell.flagged) return;

    if (!started) setStarted(true);

    if (cell.isMine) {
      cell.revealed = true;
      revealAllMines(boardCopy);
      setBoard(boardCopy);
      setGameOver(true);
      setWon(false);
      return;
    }

    if (cell.adjacent === 0) {
      floodReveal(boardCopy, x, y);
    } else {
      cell.revealed = true;
    }

    const didWin = checkWin(boardCopy);
    if (didWin) {
      setWon(true);
      revealAllMines(boardCopy);
    }

    setBoard(boardCopy);
    if (didWin) setGameOver(true);
  }

  function handleRightClick(e, x, y) {
    e.preventDefault();
    if (gameOver || won) return;
    const boardCopy = cloneBoard(board);
    const cell = boardCopy[y][x];
    if (cell.revealed) return;
    cell.flagged = !cell.flagged;
    setBoard(boardCopy);
    setFlagsLeft((f) => f + (cell.flagged ? -1 : 1));
  }

  function resetBoard() {
    setBoard(generateBoard(cols, rows, mines));
    setGameOver(false);
    setWon(false);
    setFlagsLeft(mines);
    setStarted(false);
    setSeconds(0);
  }

  // Fixed: grid uses same size as cell
  const cellSize = 28; // px
  const gridStyle = {
    gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
  };

  return (
    <div className="p-4 flex flex-col items-center gap-4">
      <h2 className="text-2xl font-semibold">Minesweeper</h2>

      <div className="w-full max-w-full bg-white/80 dark:bg-slate-800/80 rounded-2xl p-4 shadow-md">
        <div className="flex items-center justify-between mb-3">
          <div className="flex gap-2 items-center">
            <div className="px-3 py-1 rounded-md bg-gray-100 dark:bg-slate-700 text-sm font-medium">
              Mines: {mines}
            </div>
            <div className="px-3 py-1 rounded-md bg-gray-100 dark:bg-slate-700 text-sm font-medium">
              Flags left: {flagsLeft}
            </div>
            <div className="px-3 py-1 rounded-md bg-gray-100 dark:bg-slate-700 text-sm font-medium">
              Time: {seconds}s
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="px-2 py-1 border rounded-md text-sm"
            >
              {Object.keys(difficulties).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <button
              onClick={resetBoard}
              className="px-3 py-1 rounded-md bg-indigo-500 text-white text-sm font-medium hover:bg-indigo-600"
            >
              New Game
            </button>
          </div>
        </div>

        <div className="w-full overflow-auto">
          <div
            className="mx-auto grid gap-0.5 bg-slate-300 dark:bg-slate-700 p-1 rounded-lg"
            style={gridStyle}
          >
            {board.map((row, y) =>
              row.map((cell, x) => {
                const cls = [
                  "flex items-center justify-center select-none text-sm font-semibold",
                ];
                let content = null;
                if (cell.revealed) {
                  cls.push(
                    "bg-white dark:bg-slate-600 border border-slate-200 dark:border-slate-700"
                  );
                  if (cell.isMine) content = "💣";
                  else if (cell.adjacent > 0) content = cell.adjacent;
                } else {
                  cls.push(
                    "bg-slate-200 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                  );
                  if (cell.flagged) content = "🚩";
                }

                const numColor = {
                  1: "text-blue-600",
                  2: "text-green-600",
                  3: "text-red-600",
                  4: "text-indigo-700",
                  5: "text-red-700",
                  6: "text-cyan-700",
                  7: "text-black",
                  8: "text-gray-700",
                }[cell.adjacent];

                if (cell.revealed && cell.adjacent > 0)
                  cls.push(numColor || "text-black");

                return (
                  <div
                    key={`${x}-${y}`}
                    onClick={() => handleReveal(x, y)}
                    onContextMenu={(e) => handleRightClick(e, x, y)}
                    className={cls.join(" ")}
                    style={{
                      width: `${cellSize}px`,
                      height: `${cellSize}px`,
                    }}
                    title={
                      cell.revealed
                        ? cell.isMine
                          ? "Mine"
                          : `${cell.adjacent} adjacent`
                        : cell.flagged
                        ? "Flagged"
                        : ""
                    }
                    aria-label={`cell-${x}-${y}`}
                  >
                    {content}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between">
          <div>
            {gameOver && !won ? (
              <div className="text-red-600 font-bold">
                Game Over — you hit a mine 💥
              </div>
            ) : won ? (
              <div className="text-green-600 font-bold">
                You Win — congrats! 🏆
              </div>
            ) : (
              <div className="text-sm text-slate-600">
                Left-click to reveal, right-click to flag.
              </div>
            )}
          </div>

          <div className="text-sm text-slate-500">
            Grid: {cols} × {rows}
          </div>
        </div>
      </div>

      <div className="text-xs text-slate-400">
        Tip: use right-click to place flags (or long press on mobile).
      </div>
    </div>
  );
}
