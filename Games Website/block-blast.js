(() => {
  const boardEl = document.querySelector("#block-blast-board");
  if (!boardEl) return;

  const trayEl = document.querySelector("#block-blast-tray");
  const scoreEl = document.querySelector("#block-blast-score");
  const statusEl = document.querySelector("#block-blast-status");
  const resetButton = document.querySelector("#block-blast-reset");
  const size = 8;
  const palette = ["#55a9e8", "#ed79a8", "#f2b84b", "#69c992", "#9b82e8", "#ed795e"];
  const shapes = [
    [[0, 0]],
    [[0, 0], [1, 0]],
    [[0, 0], [1, 0], [2, 0]],
    [[0, 0], [0, 1], [0, 2]],
    [[0, 0], [1, 0], [0, 1], [1, 1]],
    [[0, 0], [0, 1], [1, 1]],
    [[1, 0], [0, 1], [1, 1], [2, 1]],
    [[0, 0], [1, 0], [1, 1], [2, 1]],
    [[0, 0], [1, 0], [2, 0], [1, 1]],
    [[0, 0], [0, 1], [0, 2], [1, 2]]
  ];
  let board;
  let pieces;
  let selectedPiece = -1;
  let score = 0;
  let gameEnded = false;
  let drag = null;

  function randomPiece() {
    const shape = shapes[Math.floor(Math.random() * shapes.length)];
    return {
      cells: shape.map(([x, y]) => [x, y]),
      color: palette[Math.floor(Math.random() * palette.length)]
    };
  }

  function fits(piece, startX, startY) {
    return piece.cells.every(([x, y]) => {
      const boardX = startX + x;
      const boardY = startY + y;
      return boardX >= 0 && boardX < size && boardY >= 0 && boardY < size && !board[boardY][boardX];
    });
  }

  function hasAnyMove() {
    return pieces.some((piece) => piece && board.some((row, y) => row.some((_, x) => fits(piece, x, y))));
  }

  function renderBoard() {
    boardEl.replaceChildren();
    board.forEach((row, y) => row.forEach((value, x) => {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = `blast-cell${value ? " is-filled" : ""}`;
      if (value) cell.style.setProperty("--block-color", value);
      cell.dataset.x = String(x);
      cell.dataset.y = String(y);
      cell.setAttribute("aria-label", `${value ? "Filled" : "Empty"} square, row ${y + 1}, column ${x + 1}`);
      cell.addEventListener("click", () => placeSelectedPiece(x, y));
      boardEl.appendChild(cell);
    }));
  }

  function renderTray() {
    trayEl.replaceChildren();
    pieces.forEach((piece, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `blast-piece${selectedPiece === index ? " is-selected" : ""}`;
      button.disabled = !piece || gameEnded;
      button.setAttribute("aria-pressed", String(selectedPiece === index));
      button.setAttribute("aria-label", piece ? `Select shape ${index + 1}, ${piece.cells.length} blocks` : `Shape ${index + 1} used`);
      if (piece) {
        const preview = document.createElement("span");
        preview.className = "blast-piece-preview";
        const columns = Math.max(...piece.cells.map(([x]) => x)) + 1;
        const rows = Math.max(...piece.cells.map(([, y]) => y)) + 1;
        preview.style.setProperty("--preview-cols", String(columns));
        preview.style.setProperty("--preview-rows", String(rows));
        preview.style.setProperty("--piece-color", piece.color);
        piece.cells.forEach(([x, y]) => {
          const block = document.createElement("span");
          block.className = "blast-preview-block";
          block.style.gridColumn = String(x + 1);
          block.style.gridRow = String(y + 1);
          preview.appendChild(block);
        });
        button.appendChild(preview);
      } else {
        button.textContent = "✓";
      }
      button.addEventListener("click", () => {
        if (drag?.moved) return;
        if (!piece || gameEnded) return;
        selectedPiece = index;
        statusEl.textContent = "Shape selected. Tap an empty square for its top-left corner.";
        renderTray();
      });
      trayEl.appendChild(button);
    });
  }

  function placeSelectedPiece(x, y) {
    if (gameEnded) return;
    if (selectedPiece < 0 || !pieces[selectedPiece]) {
      statusEl.textContent = "Choose a shape below first.";
      return;
    }
    const piece = pieces[selectedPiece];
    if (!fits(piece, x, y)) {
      statusEl.textContent = "That shape won't fit there. Try another square.";
      return;
    }

    piece.cells.forEach(([dx, dy]) => { board[y + dy][x + dx] = piece.color; });
    score += piece.cells.length;
    pieces[selectedPiece] = null;
    selectedPiece = -1;

    const fullRows = board.map((row, index) => row.every(Boolean) ? index : -1).filter((index) => index >= 0);
    const fullCols = Array.from({ length: size }, (_, col) => col).filter((col) => board.every((row) => row[col]));
    fullRows.forEach((row) => { board[row] = Array(size).fill(null); });
    fullCols.forEach((col) => { board.forEach((row) => { row[col] = null; }); });
    const cleared = fullRows.length + fullCols.length;
    if (cleared) {
      score += cleared * 10;
      statusEl.textContent = `Nice! Cleared ${cleared} line${cleared === 1 ? "" : "s"}.`;
    } else {
      statusEl.textContent = "Good placement! Choose another shape.";
    }
    scoreEl.textContent = String(score);

    if (pieces.every((available) => !available)) {
      pieces = [randomPiece(), randomPiece(), randomPiece()];
    }
    if (!hasAnyMove()) {
      gameEnded = true;
      statusEl.textContent = `No more moves. Final score: ${score}. Start a new game to play again.`;
    }
    renderBoard();
    renderTray();
  }

  function clearPlacementPreview() {
    boardEl.querySelectorAll(".blast-cell.is-preview").forEach((cell) => {
      cell.classList.remove("is-preview");
      cell.style.removeProperty("--block-color");
    });
  }

  function showPlacementPreview(x, y) {
    clearPlacementPreview();
    const piece = pieces[drag?.pieceIndex ?? selectedPiece];
    if (!piece || !fits(piece, x, y)) return false;
    piece.cells.forEach(([dx, dy]) => {
      const cell = boardEl.querySelector(`[data-x="${x + dx}"][data-y="${y + dy}"]`);
      if (cell) {
        cell.classList.add("is-preview");
        cell.style.setProperty("--block-color", piece.color);
      }
    });
    return true;
  }

  function boardCellAtPoint(x, y) {
    const element = document.elementFromPoint(x, y);
    const cell = element?.closest(".blast-cell");
    return cell && boardEl.contains(cell) ? { x: Number(cell.dataset.x), y: Number(cell.dataset.y) } : null;
  }

  trayEl.addEventListener("pointerdown", (event) => {
    const button = event.target.closest(".blast-piece");
    if (!button || button.disabled || gameEnded) return;
    event.preventDefault();
    const pieceIndex = Array.from(trayEl.children).indexOf(button);
    selectedPiece = pieceIndex;
    statusEl.textContent = "Drag the shape onto the grid, or tap an empty square to place it.";
    trayEl.querySelectorAll(".blast-piece").forEach((pieceButton, index) => {
      pieceButton.classList.toggle("is-selected", index === pieceIndex);
      pieceButton.setAttribute("aria-pressed", String(index === pieceIndex));
    });
    drag = { pointerId: event.pointerId, pieceIndex, startX: event.clientX, startY: event.clientY, moved: false };
  });

  document.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 5) drag.moved = true;
    if (!drag.moved) return;
    const cell = boardCellAtPoint(event.clientX, event.clientY);
    if (cell) showPlacementPreview(cell.x, cell.y);
    else clearPlacementPreview();
  });

  document.addEventListener("pointerup", (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const currentDrag = drag;
    const cell = boardCellAtPoint(event.clientX, event.clientY);
    clearPlacementPreview();
    drag = null;
    if (currentDrag.moved && cell) placeSelectedPiece(cell.x, cell.y);
  });

  document.addEventListener("pointercancel", (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    clearPlacementPreview();
    drag = null;
  });

  function newGame() {
    board = Array.from({ length: size }, () => Array(size).fill(null));
    pieces = [randomPiece(), randomPiece(), randomPiece()];
    selectedPiece = -1;
    drag = null;
    score = 0;
    gameEnded = false;
    scoreEl.textContent = "0";
    statusEl.textContent = "Pick one of the three shapes below to start.";
    renderBoard();
    renderTray();
  }

  resetButton.addEventListener("click", newGame);
  newGame();
})();
