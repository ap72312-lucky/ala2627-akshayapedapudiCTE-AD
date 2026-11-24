(() => {
  const pacBoard = document.querySelector("#pacman-board");
  const snakeBoard = document.querySelector("#snake-board");
  const directions = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 }
  };

  // Pac-Man: a compact maze with collectible dots and two roaming ghosts.
  if (pacBoard) {
    const originalMaze = [
      "###############",
      "#.....#.......#",
      "#.##..#..##...#",
      "#.....#.......#",
      "#.............#",
      "#.###.###.###.#",
      "#.............#",
      "#...##...##...#",
      "#.....#.......#",
      "#.............#",
      "###############"
    ];
    const playerStart = { x: 7, y: 4 };
    const ghostStarts = [
      { x: 1, y: 1, color: "#f45678" },
      { x: 13, y: 1, color: "#48c6de" }
    ];
    const scoreEl = document.querySelector("#pacman-score");
    const livesEl = document.querySelector("#pacman-lives");
    const statusEl = document.querySelector("#pacman-status");
    const startButton = document.querySelector("#pacman-start");
    let maze;
    let player;
    let ghosts;
    let score = 0;
    let lives = 3;
    let timer = null;
    let running = false;
    let finished = false;
    let desiredDirection = "left";
    document.addEventListener("pacman-direction", (event) => {
      if (directions[event.detail]) desiredDirection = event.detail;
    });

    function drawPacman() {
      pacBoard.replaceChildren();
      maze.forEach((row, y) => row.forEach((tile, x) => {
        const cell = document.createElement("div");
        cell.className = "maze-cell";
        if (tile === "#") cell.classList.add("maze-wall");
        else if (tile === ".") cell.classList.add("maze-pellet");
        if (player.x === x && player.y === y) cell.classList.add("maze-player");
        const ghost = ghosts.find((item) => item.x === x && item.y === y);
        if (ghost) {
          cell.classList.add("maze-ghost");
          cell.style.setProperty("--ghost-color", ghost.color);
        }
        pacBoard.appendChild(cell);
      }));
    }

    function restartPacman() {
      maze = originalMaze.map((row) => row.split(""));
      player = { ...playerStart };
      ghosts = ghostStarts.map((ghost) => ({ ...ghost }));
      // Clear the dots under the starting characters.
      maze[player.y][player.x] = " ";
      ghosts.forEach((ghost) => { maze[ghost.y][ghost.x] = " "; });
      score = 0;
      lives = 3;
      scoreEl.textContent = "0";
      livesEl.textContent = "3";
      desiredDirection = "left";
      running = false;
      finished = false;
      clearInterval(timer);
      timer = null;
      startButton.textContent = "Start";
      statusEl.textContent = "Eat every dot. Use the arrows or buttons.";
      drawPacman();
    }

    function moveGhost(ghost) {
      const options = Object.entries(directions)
        .map(([name, delta]) => ({ name, x: ghost.x + delta.x, y: ghost.y + delta.y }))
        .filter((next) => maze[next.y]?.[next.x] && maze[next.y][next.x] !== "#");
      if (!options.length) return;
      options.sort((a, b) => {
        const distA = Math.abs(a.x - player.x) + Math.abs(a.y - player.y);
        const distB = Math.abs(b.x - player.x) + Math.abs(b.y - player.y);
        return distA - distB;
      });
      const next = Math.random() < 0.68
        ? options[0]
        : options[Math.floor(Math.random() * options.length)];
      ghost.x = next.x;
      ghost.y = next.y;
    }

    function tickPacman() {
      const delta = directions[desiredDirection];
      const nextX = player.x + delta.x;
      const nextY = player.y + delta.y;
      if (maze[nextY]?.[nextX] && maze[nextY][nextX] !== "#") {
        player.x = nextX;
        player.y = nextY;
        if (maze[nextY][nextX] === ".") {
          maze[nextY][nextX] = " ";
          score += 10;
          scoreEl.textContent = String(score);
        }
      }
      ghosts.forEach(moveGhost);
      const hit = ghosts.some((ghost) => ghost.x === player.x && ghost.y === player.y);
      if (hit) {
        lives -= 1;
        livesEl.textContent = String(lives);
        if (lives <= 0) {
          running = false;
          finished = true;
          clearInterval(timer);
          startButton.textContent = "Play again";
          statusEl.textContent = `Game over! Final score: ${score}.`;
        } else {
          player = { ...playerStart };
          statusEl.textContent = `Caught! ${lives} ${lives === 1 ? "life" : "lives"} left.`;
        }
      } else if (maze.every((row) => row.every((tile) => tile !== "."))) {
        running = false;
        finished = true;
        clearInterval(timer);
        startButton.textContent = "Play again";
        statusEl.textContent = `Maze cleared! You scored ${score}.`;
      }
      drawPacman();
    }

    startButton.addEventListener("click", () => {
      if (running) {
        running = false;
        clearInterval(timer);
        startButton.textContent = "Resume";
        statusEl.textContent = "Paused. Press Resume when you're ready.";
      } else {
        if (finished) restartPacman();
        running = true;
        startButton.textContent = "Pause";
        statusEl.textContent = "Keep moving and watch out for the ghosts!";
        clearInterval(timer);
        timer = window.setInterval(tickPacman, 330);
      }
    });

    restartPacman();
  }

  // Snake: keyboard and touch controls share the same direction handler.
  if (snakeBoard) {
    const size = 15;
    const scoreEl = document.querySelector("#snake-score");
    const bestEl = document.querySelector("#snake-best");
    const statusEl = document.querySelector("#snake-status");
    const startButton = document.querySelector("#snake-start");
    const bestKey = "snake-best-score";
    let snake;
    let food;
    let direction = directions.right;
    let nextDirection = direction;
    let score = 0;
    let timer = null;
    let running = false;
    let cells = [];
    let best = Number(localStorage.getItem(bestKey) || 0);
    bestEl.textContent = String(best);

    function drawSnake() {
      cells.forEach((cell) => cell.classList.remove("is-snake", "is-head", "is-food"));
      snake.forEach((part, index) => {
        const cell = cells[part.y * size + part.x];
        cell.classList.add(index === 0 ? "is-head" : "is-snake");
      });
      const foodCell = cells[food.y * size + food.x];
      foodCell.classList.add("is-food");
      foodCell.textContent = "●";
    }

    function randomFood() {
      let point;
      do {
        point = { x: Math.floor(Math.random() * size), y: Math.floor(Math.random() * size) };
      } while (snake.some((part) => part.x === point.x && part.y === point.y));
      return point;
    }

    function finishSnake(message) {
      running = false;
      clearInterval(timer);
      timer = null;
      startButton.textContent = "Play again";
      statusEl.textContent = message;
    }

    function tickSnake() {
      direction = nextDirection;
      const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
      const eating = head.x === food.x && head.y === food.y;
      const bodyToCheck = eating ? snake : snake.slice(0, -1);
      if (head.x < 0 || head.x >= size || head.y < 0 || head.y >= size || bodyToCheck.some((part) => part.x === head.x && part.y === head.y)) {
        finishSnake(`Game over! You scored ${score}.`);
        return;
      }
      snake.unshift(head);
      if (eating) {
        score += 1;
        scoreEl.textContent = String(score);
        if (score > best) {
          best = score;
          bestEl.textContent = String(best);
          localStorage.setItem(bestKey, String(best));
        }
        if (snake.length === size * size) {
          finishSnake("You filled the whole board. Amazing!");
          drawSnake();
          return;
        }
        food = randomFood();
        clearInterval(timer);
        timer = window.setInterval(tickSnake, Math.max(75, 170 - score * 4));
      } else {
        snake.pop();
      }
      drawSnake();
    }

    function setSnakeDirection(name) {
      const candidate = directions[name];
      if (!candidate || (candidate.x === -direction.x && candidate.y === -direction.y)) return;
      nextDirection = candidate;
    }

    function startSnake() {
      clearInterval(timer);
      snake = [{ x: 7, y: 7 }, { x: 6, y: 7 }, { x: 5, y: 7 }];
      direction = directions.right;
      nextDirection = direction;
      score = 0;
      scoreEl.textContent = "0";
      food = randomFood();
      running = true;
      startButton.textContent = "Restart";
      statusEl.textContent = "Use the arrow keys or buttons to steer.";
      timer = window.setInterval(tickSnake, 170);
      drawSnake();
    }

    cells = Array.from({ length: size * size }, () => {
      const cell = document.createElement("div");
      cell.className = "snake-cell";
      snakeBoard.appendChild(cell);
      return cell;
    });
    startButton.addEventListener("click", startSnake);
    restartSnakePreview();

    function restartSnakePreview() {
      snake = [{ x: 7, y: 7 }, { x: 6, y: 7 }, { x: 5, y: 7 }];
      food = { x: 10, y: 7 };
      drawSnake();
    }

    snakeBoard.addEventListener("click", () => snakeBoard.focus());
    snakeBoard.tabIndex = 0;
    snakeBoard.closest(".snake-game").addEventListener("keydown", (event) => {
      const map = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
      if (map[event.key]) {
        event.preventDefault();
        event.stopPropagation();
        setSnakeDirection(map[event.key]);
      }
    });
    const snakeDpad = document.querySelector('[data-controls="snake"]');
    snakeDpad.addEventListener("click", (event) => {
      const name = event.target.dataset.dir;
      if (name) setSnakeDirection(name);
    });
  }

  // Pac-Man controls. The board can be focused for arrow-key play.
  if (pacBoard) {
    function setPacmanDirection(name) {
      if (directions[name]) pacBoard.dataset.direction = name;
      document.dispatchEvent(new CustomEvent("pacman-direction", { detail: name }));
    }
    pacBoard.tabIndex = 0;
    pacBoard.addEventListener("click", () => pacBoard.focus());
    pacBoard.closest(".pacman-game").addEventListener("keydown", (event) => {
      const map = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
      if (map[event.key]) {
        event.preventDefault();
        event.stopPropagation();
        setPacmanDirection(map[event.key]);
      }
    });
    const pacDpad = document.querySelector('[data-controls="pacman"]');
    pacDpad.addEventListener("click", (event) => {
      if (event.target.dataset.dir) setPacmanDirection(event.target.dataset.dir);
    });
  }

  // Simon Says: the player repeats a growing sequence.
  const simonPads = Array.from(document.querySelectorAll(".simon-pad"));
  if (simonPads.length) {
    const roundEl = document.querySelector("#simon-round");
    const bestEl = document.querySelector("#simon-best");
    const statusEl = document.querySelector("#simon-status");
    const startButton = document.querySelector("#simon-start");
    const bestKey = "simon-best-round";
    let best = Number(localStorage.getItem(bestKey) || 0);
    let sequence = [];
    let inputIndex = 0;
    let acceptingInput = false;
    let playToken = 0;
    let advanceTimer = null;
    bestEl.textContent = String(best);

    const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
    async function flashPad(index) {
      simonPads[index].classList.add("is-lit");
      await wait(360);
      simonPads[index].classList.remove("is-lit");
      await wait(170);
    }

    async function showSequence(token) {
      acceptingInput = false;
      statusEl.textContent = "Watch the colors...";
      await wait(450);
      if (token !== playToken) return;
      for (const index of sequence) {
        await flashPad(index);
        if (token !== playToken) return;
      }
      inputIndex = 0;
      acceptingInput = true;
      statusEl.textContent = "Your turn! Repeat the pattern.";
    }

    function startSimon() {
      clearTimeout(advanceTimer);
      playToken += 1;
      sequence = [];
      roundEl.textContent = "0";
      startButton.textContent = "Restart";
      nextRound();
    }

    function nextRound() {
      sequence.push(Math.floor(Math.random() * simonPads.length));
      roundEl.textContent = String(sequence.length);
      showSequence(playToken);
    }

    function choosePad(index) {
      if (!acceptingInput) return;
      flashPad(index);
      if (sequence[inputIndex] !== index) {
        acceptingInput = false;
        const completed = sequence.length - 1;
        if (completed > best) {
          best = completed;
          bestEl.textContent = String(best);
          localStorage.setItem(bestKey, String(best));
        }
        statusEl.textContent = `Oops! You reached round ${completed}. Press Restart to try again.`;
        startButton.textContent = "Play again";
        return;
      }
      inputIndex += 1;
      if (inputIndex === sequence.length) {
        acceptingInput = false;
        statusEl.textContent = "Nice! Get ready for the next round.";
        advanceTimer = window.setTimeout(nextRound, 650);
      }
    }

    simonPads.forEach((pad, index) => pad.addEventListener("click", () => choosePad(index)));
    startButton.addEventListener("click", startSimon);
  }

  // Tic-Tac-Toe: local two-player, with win and draw detection.
  const ticBoard = document.querySelector("#tic-board");
  if (ticBoard) {
    const statusEl = document.querySelector("#tic-status");
    const xScoreEl = document.querySelector("#tic-x-score");
    const oScoreEl = document.querySelector("#tic-o-score");
    const drawsEl = document.querySelector("#tic-draws");
    const resetButton = document.querySelector("#tic-reset");
    const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
    let cells = [];
    let board = Array(9).fill("");
    let turn = "X";
    let roundOver = false;
    let xScore = 0;
    let oScore = 0;
    let draws = 0;

    function makeMove(index) {
      if (roundOver || board[index]) return;
      board[index] = turn;
      cells[index].textContent = turn;
      cells[index].setAttribute("aria-label", `Square ${index + 1}: ${turn}`);
      const winningLine = lines.find((line) => line.every((position) => board[position] === turn));
      if (winningLine) {
        roundOver = true;
        winningLine.forEach((position) => cells[position].classList.add("is-win"));
        if (turn === "X") xScore += 1;
        else oScore += 1;
        xScoreEl.textContent = String(xScore);
        oScoreEl.textContent = String(oScore);
        statusEl.textContent = `${turn} wins! Start a new round.`;
      } else if (board.every(Boolean)) {
        roundOver = true;
        draws += 1;
        drawsEl.textContent = String(draws);
        statusEl.textContent = "It's a draw! Start a new round.";
      } else {
        turn = turn === "X" ? "O" : "X";
        statusEl.textContent = `${turn}'s turn.`;
      }
    }

    function resetTicTacToe() {
      board = Array(9).fill("");
      turn = "X";
      roundOver = false;
      statusEl.textContent = "X goes first. Take turns!";
      cells.forEach((cell, index) => {
        cell.textContent = "";
        cell.classList.remove("is-win");
        cell.setAttribute("aria-label", `Empty square ${index + 1}`);
      });
    }

    cells = Array.from({ length: 9 }, (_, index) => {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "tic-cell";
      cell.setAttribute("aria-label", `Empty square ${index + 1}`);
      cell.addEventListener("click", () => makeMove(index));
      ticBoard.appendChild(cell);
      return cell;
    });
    resetButton.addEventListener("click", resetTicTacToe);
  }

  // Reaction Rush: tap once the waiting screen turns green.
  const reactionPad = document.querySelector("#reaction-pad");
  if (reactionPad) {
    const startButton = document.querySelector("#reaction-start");
    const statusEl = document.querySelector("#reaction-status");
    const timeEl = document.querySelector("#reaction-time");
    const bestEl = document.querySelector("#reaction-best");
    const bestKey = "reaction-best-ms";
    let best = Number(localStorage.getItem(bestKey) || 0);
    let timer = null;
    let readyAt = 0;
    let phase = "idle";
    bestEl.textContent = best ? `${best} ms` : "—";

    function startReaction() {
      clearTimeout(timer);
      phase = "waiting";
      reactionPad.className = "reaction-pad is-waiting";
      reactionPad.innerHTML = "Wait for green...";
      statusEl.textContent = "Hold on. Don't tap yet!";
      startButton.textContent = "Restart";
      timer = window.setTimeout(() => {
        phase = "ready";
        readyAt = performance.now();
        reactionPad.className = "reaction-pad is-ready";
        reactionPad.textContent = "TAP NOW!";
        statusEl.textContent = "Go!";
      }, 1400 + Math.random() * 2600);
    }

    reactionPad.addEventListener("click", () => {
      if (phase === "waiting") {
        clearTimeout(timer);
        phase = "early";
        reactionPad.className = "reaction-pad is-early";
        reactionPad.textContent = "Too soon!";
        statusEl.textContent = "Wait until the pad turns green, then tap.";
        startButton.textContent = "Try again";
      } else if (phase === "ready") {
        const elapsed = Math.round(performance.now() - readyAt);
        phase = "done";
        reactionPad.className = "reaction-pad";
        reactionPad.textContent = `${elapsed} ms`;
        timeEl.textContent = `${elapsed} ms`;
        statusEl.textContent = elapsed < 250 ? "Lightning fast!" : "Nice reflexes! Try to beat your best.";
        if (!best || elapsed < best) {
          best = elapsed;
          bestEl.textContent = `${best} ms`;
          localStorage.setItem(bestKey, String(best));
        }
        startButton.textContent = "Play again";
      }
    });
    startButton.addEventListener("click", startReaction);
  }

})();
