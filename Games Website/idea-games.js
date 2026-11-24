(() => {
  const $ = (selector) => document.querySelector(selector);

  // Breakout: keyboard, pointer, and on-screen paddle controls.
  const breakoutCanvas = $("#breakout-canvas");
  if (breakoutCanvas) {
    const ctx = breakoutCanvas.getContext("2d");
    const card = breakoutCanvas.closest(".breakout-game");
    const scoreEl = $("#breakout-score");
    const livesEl = $("#breakout-lives");
    const statusEl = $("#breakout-status");
    const startButton = $("#breakout-start");
    const W = breakoutCanvas.width;
    const H = breakoutCanvas.height;
    const paddle = { x: W / 2 - 38, y: H - 22, w: 76, h: 9 };
    const keys = { left: false, right: false };
    let ball;
    let bricks;
    let score = 0;
    let lives = 3;
    let running = false;
    let ended = false;
    let frame = null;
    let lastTime = 0;

    function resetBreakout() {
      score = 0;
      lives = 3;
      ended = false;
      scoreEl.textContent = "0";
      livesEl.textContent = "3";
      bricks = Array.from({ length: 4 }, (_, row) => Array.from({ length: 8 }, (_, col) => ({
        x: 10 + col * 43,
        y: 18 + row * 19,
        w: 37,
        h: 13,
        alive: true,
        color: ["#ffca59", "#ff8d68", "#ab8cf5", "#54c8cf"][row]
      })));
      paddle.x = W / 2 - paddle.w / 2;
      ball = { x: W / 2, y: H - 45, dx: 2.5, dy: -3.1, r: 6 };
      drawBreakout();
    }

    function drawBreakout() {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#101a3d";
      ctx.fillRect(0, 0, W, H);
      bricks.flat().forEach((brick) => {
        if (!brick.alive) return;
        ctx.fillStyle = brick.color;
        ctx.beginPath();
        ctx.roundRect(brick.x, brick.y, brick.w, brick.h, 4);
        ctx.fill();
      });
      ctx.fillStyle = "#edf3ff";
      ctx.beginPath();
      ctx.roundRect(paddle.x, paddle.y, paddle.w, paddle.h, 5);
      ctx.fill();
      ctx.fillStyle = "#ffe071";
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      ctx.fill();
    }

    function endBreakout(message) {
      running = false;
      ended = true;
      if (frame) cancelAnimationFrame(frame);
      frame = null;
      statusEl.textContent = message;
      startButton.textContent = "Play again";
    }

    function breakoutLoop(time) {
      if (!running) return;
      const dt = Math.min(2, (time - (lastTime || time)) / 16.67 || 1);
      lastTime = time;
      if (keys.left) paddle.x -= 5 * dt;
      if (keys.right) paddle.x += 5 * dt;
      paddle.x = Math.max(0, Math.min(W - paddle.w, paddle.x));
      ball.x += ball.dx * dt;
      ball.y += ball.dy * dt;
      if (ball.x < ball.r || ball.x > W - ball.r) ball.dx *= -1;
      if (ball.y < ball.r) ball.dy = Math.abs(ball.dy);
      if (ball.dy > 0 && ball.y + ball.r >= paddle.y && ball.y - ball.r < paddle.y + paddle.h && ball.x >= paddle.x && ball.x <= paddle.x + paddle.w) {
        ball.dy = -Math.abs(ball.dy);
        ball.dx += ((ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2)) * 0.8;
      }
      let hitBrick = false;
      for (const brick of bricks.flat()) {
        if (brick.alive && !hitBrick && ball.x + ball.r > brick.x && ball.x - ball.r < brick.x + brick.w && ball.y + ball.r > brick.y && ball.y - ball.r < brick.y + brick.h) {
          brick.alive = false;
          ball.dy *= -1;
          score += 10;
          scoreEl.textContent = String(score);
          hitBrick = true;
        }
      }
      if (ball.y > H + ball.r) {
        lives -= 1;
        livesEl.textContent = String(lives);
        if (!lives) {
          endBreakout(`Game over! You scored ${score}.`);
          return;
        }
        ball = { x: W / 2, y: H - 45, dx: 2.5, dy: -3.1, r: 6 };
      }
      drawBreakout();
      if (bricks.flat().every((brick) => !brick.alive)) {
        endBreakout(`You cleared the bricks! Final score: ${score}.`);
        return;
      }
      frame = requestAnimationFrame(breakoutLoop);
    }

    function movePaddleFromPointer(event) {
      const rect = breakoutCanvas.getBoundingClientRect();
      paddle.x = ((event.clientX - rect.left) / rect.width) * W - paddle.w / 2;
      paddle.x = Math.max(0, Math.min(W - paddle.w, paddle.x));
      drawBreakout();
    }

    breakoutCanvas.addEventListener("pointermove", (event) => {
      if (event.buttons) movePaddleFromPointer(event);
    });
    breakoutCanvas.addEventListener("pointerdown", movePaddleFromPointer);
    card.tabIndex = 0;
    breakoutCanvas.addEventListener("click", () => card.focus());
    card.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") keys.left = true;
      if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") keys.right = true;
      if (["ArrowLeft", "ArrowRight", " "].includes(event.key)) {
        event.preventDefault();
        event.stopPropagation();
      }
    });
    card.addEventListener("keyup", (event) => {
      if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") keys.left = false;
      if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") keys.right = false;
    });
    document.querySelector('[data-controls="breakout"]').addEventListener("click", (event) => {
      if (event.target.dataset.dir === "left") paddle.x -= 24;
      if (event.target.dataset.dir === "right") paddle.x += 24;
      paddle.x = Math.max(0, Math.min(W - paddle.w, paddle.x));
      drawBreakout();
    });
    startButton.addEventListener("click", () => {
      if (running) {
        running = false;
        if (frame) cancelAnimationFrame(frame);
        frame = null;
        startButton.textContent = "Resume";
        statusEl.textContent = "Paused. Press Resume when you're ready.";
        return;
      }
      if (ended) resetBreakout();
      running = true;
      lastTime = 0;
      statusEl.textContent = "Move the paddle and keep the ball bouncing!";
      startButton.textContent = "Pause";
      frame = requestAnimationFrame(breakoutLoop);
    });
    resetBreakout();
  }

  // Minesweeper: a first click can never be a mine.
  const minesBoard = $("#mines-board");
  if (minesBoard) {
    const size = 8;
    const mineTotal = 10;
    const flagsEl = $("#mines-flags");
    const leftEl = $("#mines-left");
    const statusEl = $("#mines-status");
    const resetButton = $("#mines-reset");
    const flagModeButton = $("#mines-flag-mode");
    let cells = [];
    let mines = new Set();
    let opened = new Set();
    let flags = new Set();
    let generated = false;
    let ended = false;
    let flagMode = false;

    function neighbors(index) {
      const x = index % size;
      const y = Math.floor(index / size);
      const result = [];
      for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) {
        const nx = x + dx;
        const ny = y + dy;
        if ((dx || dy) && nx >= 0 && nx < size && ny >= 0 && ny < size) result.push(ny * size + nx);
      }
      return result;
    }

    function makeMines(safeIndex) {
      const choices = Array.from({ length: size * size }, (_, index) => index).filter((index) => index !== safeIndex);
      for (let i = choices.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [choices[i], choices[j]] = [choices[j], choices[i]];
      }
      mines = new Set(choices.slice(0, mineTotal));
      generated = true;
    }

    function updateMineCount() {
      flagsEl.textContent = String(flags.size);
      leftEl.textContent = String(Math.max(0, mineTotal - flags.size));
    }

    function reveal(index) {
      if (ended || opened.has(index) || flags.has(index)) return;
      if (!generated) makeMines(index);
      if (mines.has(index)) {
        ended = true;
        statusEl.textContent = "Boom! Start a new board and try again.";
        mines.forEach((mine) => {
          cells[mine].classList.add("is-open");
          cells[mine].textContent = "✹";
        });
        cells[index].classList.add("is-hit");
        return;
      }
      opened.add(index);
      cells[index].classList.add("is-open");
      const count = neighbors(index).filter((neighbor) => mines.has(neighbor)).length;
      if (count) {
        cells[index].textContent = String(count);
        cells[index].style.color = ["", "#2563eb", "#16834b", "#dc2626", "#6d28d9", "#b45309", "#0891b2", "#111827", "#111827"][count];
      } else {
        neighbors(index).forEach(reveal);
      }
      if (opened.size === size * size - mineTotal) {
        ended = true;
        statusEl.textContent = "All clear! You found every safe square.";
      }
    }

    function toggleFlag(index) {
      if (ended || opened.has(index)) return;
      if (flags.has(index)) {
        flags.delete(index);
        cells[index].classList.remove("is-flagged");
        cells[index].textContent = "";
        cells[index].setAttribute("aria-label", `Covered square ${index + 1}`);
      } else if (flags.size < mineTotal) {
        flags.add(index);
        cells[index].classList.add("is-flagged");
        cells[index].textContent = "⚑";
        cells[index].setAttribute("aria-label", `Flagged square ${index + 1}`);
      }
      updateMineCount();
    }

    function createMineBoard() {
      mines = new Set();
      opened = new Set();
      flags = new Set();
      generated = false;
      ended = false;
      flagMode = false;
      flagModeButton.setAttribute("aria-pressed", "false");
      statusEl.textContent = "Reveal every safe square. Right-click to flag a mine.";
      updateMineCount();
      minesBoard.replaceChildren();
      cells = Array.from({ length: size * size }, (_, index) => {
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "mine-cell";
        cell.setAttribute("aria-label", `Covered square ${index + 1}`);
        cell.addEventListener("click", () => {
          if (flagMode) toggleFlag(index);
          else reveal(index);
          cell.setAttribute("aria-label", cell.textContent ? `${cell.textContent} on square ${index + 1}` : `Revealed square ${index + 1}`);
        });
        cell.addEventListener("contextmenu", (event) => {
          event.preventDefault();
          toggleFlag(index);
        });
        minesBoard.appendChild(cell);
        return cell;
      });
    }
    resetButton.addEventListener("click", createMineBoard);
    flagModeButton.addEventListener("click", () => {
      flagMode = !flagMode;
      flagModeButton.setAttribute("aria-pressed", String(flagMode));
      statusEl.textContent = flagMode ? "Flag mode on. Tap a square to mark or unmark it." : "Flag mode off. Tap a square to reveal it.";
    });
    createMineBoard();
  }

  // Word Scramble: a clean word list with no countdown pressure.
  const wordScramble = $("#word-scramble");
  if (wordScramble) {
    const words = ["planet", "puzzle", "rocket", "garden", "kitten", "castle", "orange", "winter", "guitar", "marble", "dragon", "sunrise"];
    const answer = $("#word-answer");
    const scoreEl = $("#word-score");
    const feedback = $("#word-feedback");
    const checkButton = $("#word-check");
    const skipButton = $("#word-skip");
    let word = "";
    let score = 0;
    let solved = false;

    function nextWord() {
      word = words[Math.floor(Math.random() * words.length)];
      const letters = word.split("");
      for (let i = letters.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [letters[i], letters[j]] = [letters[j], letters[i]];
      }
      if (letters.join("") === word) letters.push(letters.shift());
      const scrambled = letters.join("");
      wordScramble.textContent = scrambled.toUpperCase().split("").join(" · ");
      answer.value = "";
      answer.disabled = false;
      solved = false;
      checkButton.textContent = "Check";
      feedback.textContent = "Type your guess and press Check.";
      answer.focus();
    }

    function checkWord() {
      if (solved) {
        nextWord();
        return;
      }
      if (answer.value.trim().toLowerCase() === word) {
        score += 1;
        scoreEl.textContent = String(score);
        feedback.textContent = "Correct! Nice unscrambling.";
        answer.disabled = true;
        solved = true;
        checkButton.textContent = "Next word";
      } else {
        feedback.textContent = "Not quite. Give it another try!";
        answer.select();
      }
    }

    checkButton.addEventListener("click", checkWord);
    skipButton.addEventListener("click", nextWord);
    answer.addEventListener("keydown", (event) => {
      if (event.key === "Enter") checkWord();
    });
    nextWord();
  }

  // Flappy Flyer: simple gravity, pipes, and tap/Space flap controls.
  const flappyCanvas = $("#flappy-canvas");
  if (flappyCanvas) {
    const ctx = flappyCanvas.getContext("2d");
    const card = flappyCanvas.closest(".flappy-game");
    const scoreEl = $("#flappy-score");
    const bestEl = $("#flappy-best");
    const statusEl = $("#flappy-status");
    const startButton = $("#flappy-start");
    const W = flappyCanvas.width;
    const H = flappyCanvas.height;
    const bestKey = "flappy-best-score";
    let best = Number(localStorage.getItem(bestKey) || 0);
    let bird;
    let pipes;
    let score = 0;
    let running = false;
    let ended = false;
    let frame = null;
    let lastTime = 0;
    bestEl.textContent = String(best);

    function drawFlappy() {
      ctx.fillStyle = "#bdeaff";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#e8f5a8";
      ctx.fillRect(0, H - 22, W, 22);
      pipes.forEach((pipe) => {
        ctx.fillStyle = "#35a75a";
        ctx.fillRect(pipe.x, 0, 38, pipe.gapY - pipe.gap / 2);
        ctx.fillRect(pipe.x, pipe.gapY + pipe.gap / 2, 38, H - 22 - (pipe.gapY + pipe.gap / 2));
        ctx.fillStyle = "#248847";
        ctx.fillRect(pipe.x - 4, pipe.gapY - pipe.gap / 2 - 8, 46, 8);
        ctx.fillRect(pipe.x - 4, pipe.gapY + pipe.gap / 2, 46, 8);
      });
      ctx.fillStyle = "#ffca42";
      ctx.beginPath();
      ctx.arc(bird.x, bird.y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#26304a";
      ctx.beginPath();
      ctx.arc(bird.x + 4, bird.y - 3, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    function resetFlappy() {
      bird = { x: 78, y: H / 2, velocity: 0 };
      pipes = [{ x: W + 10, gapY: 105 + Math.random() * 40, gap: 88, scored: false }];
      score = 0;
      scoreEl.textContent = "0";
      ended = false;
      drawFlappy();
    }

    function stopFlappy(message) {
      running = false;
      ended = true;
      if (frame) cancelAnimationFrame(frame);
      frame = null;
      statusEl.textContent = message;
      startButton.textContent = "Play again";
    }

    function flap() {
      if (!running) {
        if (ended) resetFlappy();
        running = true;
        statusEl.textContent = "Tap or press Space to flap through the gaps.";
        startButton.textContent = "Pause";
        lastTime = 0;
        frame = requestAnimationFrame(flappyLoop);
      }
      bird.velocity = -4.7;
    }

    function flappyLoop(time) {
      if (!running) return;
      const dt = Math.min(2, (time - (lastTime || time)) / 16.67 || 1);
      lastTime = time;
      bird.velocity += 0.22 * dt;
      bird.y += bird.velocity * dt;
      pipes.forEach((pipe) => {
        pipe.x -= 2.4 * dt;
        if (!pipe.scored && pipe.x + 38 < bird.x) {
          pipe.scored = true;
          score += 1;
          scoreEl.textContent = String(score);
          if (score > best) {
            best = score;
            bestEl.textContent = String(best);
            localStorage.setItem(bestKey, String(best));
          }
        }
      });
      if (pipes[pipes.length - 1].x < W - 150) pipes.push({ x: W + 10, gapY: 78 + Math.random() * 85, gap: 88, scored: false });
      pipes = pipes.filter((pipe) => pipe.x > -55);
      const hitPipe = pipes.some((pipe) => bird.x + 9 > pipe.x && bird.x - 9 < pipe.x + 38 && (bird.y - 9 < pipe.gapY - pipe.gap / 2 || bird.y + 9 > pipe.gapY + pipe.gap / 2));
      if (hitPipe || bird.y > H - 31 || bird.y < 8) {
        drawFlappy();
        stopFlappy(`Game over! You flew through ${score} gap${score === 1 ? "" : "s"}.`);
        return;
      }
      drawFlappy();
      frame = requestAnimationFrame(flappyLoop);
    }

    flappyCanvas.addEventListener("pointerdown", flap);
    card.tabIndex = 0;
    flappyCanvas.addEventListener("click", () => card.focus());
    card.addEventListener("keydown", (event) => {
      if (event.code === "Space" || event.key === "ArrowUp") {
        event.preventDefault();
        event.stopPropagation();
        flap();
      }
    });
    startButton.addEventListener("click", () => {
      if (running) {
        running = false;
        if (frame) cancelAnimationFrame(frame);
        frame = null;
        startButton.textContent = "Resume";
        statusEl.textContent = "Paused. Tap the game or press Resume to keep flying.";
        return;
      }
      if (ended) resetFlappy();
      flap();
    });
    resetFlappy();
  }

  // Trivia Quiz: eight friendly general-knowledge questions.
  const triviaOptions = $("#trivia-options");
  if (triviaOptions) {
    const questions = [
      { q: "Which planet is known as the Red Planet?", a: ["Mars", "Venus", "Jupiter", "Neptune"], c: 0 },
      { q: "How many sides does a hexagon have?", a: ["Five", "Six", "Seven", "Eight"], c: 1 },
      { q: "What do bees collect from flowers?", a: ["Sand", "Nectar", "Leaves", "Rain"], c: 1 },
      { q: "Which is the largest ocean on Earth?", a: ["Atlantic", "Indian", "Arctic", "Pacific"], c: 3 },
      { q: "What is a baby frog called?", a: ["Calf", "Tadpole", "Cub", "Chick"], c: 1 },
      { q: "How many colors are in a rainbow?", a: ["Five", "Six", "Seven", "Eight"], c: 2 },
      { q: "Which instrument has black and white keys?", a: ["Flute", "Drum", "Piano", "Trumpet"], c: 2 },
      { q: "What is the closest star to Earth?", a: ["Sirius", "The Sun", "Polaris", "Vega"], c: 1 }
    ];
    const questionEl = $("#trivia-question");
    const statusEl = $("#trivia-status");
    const scoreEl = $("#trivia-score");
    const progressEl = $("#trivia-progress");
    const startButton = $("#trivia-start");
    let order = [];
    let current = 0;
    let score = 0;
    let locked = true;
    let advanceTimer = null;

    function showTriviaQuestion() {
      if (current >= order.length) {
        questionEl.textContent = `Quiz complete! You got ${score} out of ${order.length}.`;
        statusEl.textContent = score === order.length ? "Perfect score! Brilliant!" : "Play again and see if you can beat your score.";
        progressEl.textContent = `${order.length}/${order.length}`;
        triviaOptions.replaceChildren();
        startButton.textContent = "Play again";
        locked = true;
        return;
      }
      const item = questions[order[current]];
      questionEl.textContent = item.q;
      progressEl.textContent = `${current + 1}/${order.length}`;
      statusEl.textContent = "Choose your answer.";
      locked = false;
      triviaOptions.replaceChildren();
      item.a.forEach((choice, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "trivia-option";
        button.textContent = choice;
        button.addEventListener("click", () => {
          if (locked) return;
          locked = true;
          const correct = index === item.c;
          if (correct) {
            score += 1;
            scoreEl.textContent = String(score);
            button.classList.add("is-correct");
            statusEl.textContent = "Correct!";
          } else {
            button.classList.add("is-wrong");
            triviaOptions.children[item.c].classList.add("is-correct");
            statusEl.textContent = `The answer is ${item.a[item.c]}.`;
          }
          Array.from(triviaOptions.children).forEach((option) => { option.disabled = true; });
          current += 1;
          advanceTimer = window.setTimeout(showTriviaQuestion, 900);
        });
        triviaOptions.appendChild(button);
      });
    }

    startButton.addEventListener("click", () => {
      clearTimeout(advanceTimer);
      order = questions.map((_, index) => index).sort(() => Math.random() - 0.5);
      current = 0;
      score = 0;
      scoreEl.textContent = "0";
      startButton.textContent = "Restart";
      showTriviaQuestion();
    });
  }

  // Connect Four: two players, gravity, and four-direction win checks.
  const connectBoard = $("#connect-board");
  if (connectBoard) {
    const statusEl = $("#connect-status");
    const turnEl = document.querySelector(".connect-turn");
    const resetButton = $("#connect-reset");
    const rows = 6;
    const cols = 7;
    let board = Array.from({ length: rows }, () => Array(cols).fill(""));
    let turn = "red";
    let ended = false;

    function hasFour(row, col, player) {
      for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
        let count = 1;
        for (const sign of [-1, 1]) {
          let r = row + dr * sign;
          let c = col + dc * sign;
          while (board[r]?.[c] === player) {
            count += 1;
            r += dr * sign;
            c += dc * sign;
          }
        }
        if (count >= 4) return true;
      }
      return false;
    }

    function drawConnect() {
      connectBoard.replaceChildren();
      for (let row = 0; row < rows; row += 1) for (let col = 0; col < cols; col += 1) {
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = `connect-cell${board[row][col] ? ` is-${board[row][col]}` : ""}`;
        cell.setAttribute("aria-label", `Row ${row + 1}, column ${col + 1}${board[row][col] ? `, ${board[row][col]}` : ""}`);
        cell.addEventListener("click", () => dropChecker(col));
        connectBoard.appendChild(cell);
      }
      turnEl.textContent = turn === "red" ? "Red" : "Yellow";
      turnEl.style.color = turn === "red" ? "#e04f46" : "#a27600";
    }

    function dropChecker(col) {
      if (ended) return;
      let row = rows - 1;
      while (row >= 0 && board[row][col]) row -= 1;
      if (row < 0) {
        statusEl.textContent = "That column is full. Try another one.";
        return;
      }
      board[row][col] = turn;
      if (hasFour(row, col, turn)) {
        ended = true;
        statusEl.textContent = `${turn === "red" ? "Red" : "Yellow"} wins! Start a new game.`;
      } else if (board.every((line) => line.every(Boolean))) {
        ended = true;
        statusEl.textContent = "It's a draw. Start a new game.";
      } else {
        turn = turn === "red" ? "yellow" : "red";
        statusEl.textContent = `${turn === "red" ? "Red" : "Yellow"}'s turn.`;
      }
      drawConnect();
    }

    function resetConnect() {
      board = Array.from({ length: rows }, () => Array(cols).fill(""));
      turn = "red";
      ended = false;
      statusEl.textContent = "Drop a checker into any column.";
      drawConnect();
    }
    resetButton.addEventListener("click", resetConnect);
    resetConnect();
  }

  // Pong: two-player keyboard controls and a first-to-five score.
  const pongCanvas = $("#pong-canvas");
  if (pongCanvas) {
    const ctx = pongCanvas.getContext("2d");
    const card = pongCanvas.closest(".pong-game");
    const scoreEl = $("#pong-score");
    const statusEl = $("#pong-status");
    const startButton = $("#pong-start");
    const W = pongCanvas.width;
    const H = pongCanvas.height;
    const left = { x: 15, y: H / 2 - 28, w: 8, h: 56 };
    const right = { x: W - 23, y: H / 2 - 28, w: 8, h: 56 };
    const keys = new Set();
    let ball;
    let scores = [0, 0];
    let running = false;
    let ended = false;
    let frame = null;
    let lastTime = 0;

    function resetBall(direction = 1) {
      ball = { x: W / 2, y: H / 2, dx: 3.2 * direction, dy: (Math.random() * 2 - 1) * 2.7, r: 6 };
    }

    function drawPong() {
      ctx.fillStyle = "#101a3d";
      ctx.fillRect(0, 0, W, H);
      ctx.setLineDash([7, 8]);
      ctx.strokeStyle = "#607099";
      ctx.beginPath();
      ctx.moveTo(W / 2, 0);
      ctx.lineTo(W / 2, H);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#edf3ff";
      ctx.fillRect(left.x, left.y, left.w, left.h);
      ctx.fillRect(right.x, right.y, right.w, right.h);
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      ctx.fill();
    }

    function endPong() {
      running = false;
      ended = true;
      if (frame) cancelAnimationFrame(frame);
      frame = null;
      const winner = scores[0] === 5 ? "Player 1" : "Player 2";
      statusEl.textContent = `${winner} wins! Start a new match.`;
      startButton.textContent = "Play again";
    }

    function pongLoop(time) {
      if (!running) return;
      const dt = Math.min(2, (time - (lastTime || time)) / 16.67 || 1);
      lastTime = time;
      if (keys.has("w")) left.y -= 4.5 * dt;
      if (keys.has("s")) left.y += 4.5 * dt;
      if (keys.has("ArrowUp")) right.y -= 4.5 * dt;
      if (keys.has("ArrowDown")) right.y += 4.5 * dt;
      left.y = Math.max(0, Math.min(H - left.h, left.y));
      right.y = Math.max(0, Math.min(H - right.h, right.y));
      ball.x += ball.dx * dt;
      ball.y += ball.dy * dt;
      if (ball.y < ball.r || ball.y > H - ball.r) ball.dy *= -1;
      if (ball.dx < 0 && ball.x - ball.r < left.x + left.w && ball.y > left.y && ball.y < left.y + left.h) {
        ball.dx = Math.abs(ball.dx) + 0.15;
        ball.dy += ((ball.y - (left.y + left.h / 2)) / (left.h / 2)) * 1.5;
      }
      if (ball.dx > 0 && ball.x + ball.r > right.x && ball.y > right.y && ball.y < right.y + right.h) {
        ball.dx = -Math.abs(ball.dx) - 0.15;
        ball.dy += ((ball.y - (right.y + right.h / 2)) / (right.h / 2)) * 1.5;
      }
      if (ball.x < -ball.r) {
        scores[1] += 1;
        resetBall(-1);
      } else if (ball.x > W + ball.r) {
        scores[0] += 1;
        resetBall(1);
      }
      scoreEl.textContent = `${scores[0]} : ${scores[1]}`;
      drawPong();
      if (scores.some((score) => score >= 5)) {
        endPong();
        return;
      }
      frame = requestAnimationFrame(pongLoop);
    }

    card.tabIndex = 0;
    card.addEventListener("keydown", (event) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (["w", "s", "ArrowUp", "ArrowDown"].includes(key)) {
        keys.add(key);
        event.preventDefault();
        event.stopPropagation();
      }
    });
    card.addEventListener("keyup", (event) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      keys.delete(key);
    });
    card.addEventListener("click", () => card.focus());
    startButton.addEventListener("click", () => {
      if (running) {
        running = false;
        if (frame) cancelAnimationFrame(frame);
        frame = null;
        startButton.textContent = "Resume";
        statusEl.textContent = "Paused. Press Resume when you're ready.";
        return;
      }
      if (ended) {
        scores = [0, 0];
        left.y = H / 2 - left.h / 2;
        right.y = H / 2 - right.h / 2;
        ended = false;
      }
      resetBall(Math.random() < 0.5 ? -1 : 1);
      running = true;
      lastTime = 0;
      statusEl.textContent = "Player 1: W/S · Player 2: Up/Down";
      startButton.textContent = "Pause";
      frame = requestAnimationFrame(pongLoop);
    });
    resetBall();
    drawPong();
  }

  // Maze Runner: randomized perfect maze with a guaranteed route to the exit.
  const mazeBoard = $("#maze-runner-board");
  if (mazeBoard) {
    const size = 11;
    const stepsEl = $("#maze-steps");
    const statusEl = $("#maze-status");
    const resetButton = $("#maze-reset");
    let maze;
    let player;
    let steps = 0;
    let won = false;

    function buildMaze() {
      maze = Array.from({ length: size }, () => Array(size).fill("#"));
      const stack = [{ x: 1, y: 1 }];
      maze[1][1] = ".";
      while (stack.length) {
        const current = stack[stack.length - 1];
        const choices = [[0, -2], [0, 2], [-2, 0], [2, 0]]
          .map(([dx, dy]) => ({ x: current.x + dx, y: current.y + dy, dx, dy }))
          .filter((next) => next.x > 0 && next.x < size - 1 && next.y > 0 && next.y < size - 1 && maze[next.y][next.x] === "#");
        if (!choices.length) {
          stack.pop();
          continue;
        }
        const next = choices[Math.floor(Math.random() * choices.length)];
        maze[current.y + next.dy / 2][current.x + next.dx / 2] = ".";
        maze[next.y][next.x] = ".";
        stack.push({ x: next.x, y: next.y });
      }
      player = { x: 1, y: 1 };
      maze[size - 2][size - 2] = "E";
      steps = 0;
      won = false;
      stepsEl.textContent = "0";
      statusEl.textContent = "Find the green exit. Use arrows or buttons.";
      drawMaze();
    }

    function drawMaze() {
      mazeBoard.replaceChildren();
      maze.forEach((row, y) => row.forEach((tile, x) => {
        const cell = document.createElement("div");
        cell.className = "maze-runner-cell";
        if (tile === "#") cell.classList.add("is-wall");
        if (tile === "E") {
          cell.classList.add("is-exit");
          cell.textContent = "★";
        }
        if (player.x === x && player.y === y) {
          cell.classList.add("is-player");
          cell.textContent = "●";
        }
        mazeBoard.appendChild(cell);
      }));
    }

    function moveMaze(direction) {
      if (won) return;
      const delta = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[direction];
      if (!delta) return;
      const x = player.x + delta[0];
      const y = player.y + delta[1];
      if (maze[y]?.[x] === "#") return;
      player = { x, y };
      steps += 1;
      stepsEl.textContent = String(steps);
      if (maze[y][x] === "E") {
        won = true;
        statusEl.textContent = `You found the exit in ${steps} steps! Press New maze to play again.`;
      }
      drawMaze();
    }

    mazeBoard.tabIndex = 0;
    mazeBoard.addEventListener("click", () => mazeBoard.focus());
    mazeBoard.closest(".maze-game").addEventListener("keydown", (event) => {
      const map = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
      if (map[event.key]) {
        event.preventDefault();
        event.stopPropagation();
        moveMaze(map[event.key]);
      }
    });
    document.querySelector('[data-controls="maze"]').addEventListener("click", (event) => {
      if (event.target.dataset.dir) moveMaze(event.target.dataset.dir);
    });
    resetButton.addEventListener("click", buildMaze);
    buildMaze();
  }
})();
