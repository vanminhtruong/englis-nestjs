import type { GameConfig, GameResult, Vocabulary } from "../types";
import { Snake } from "./Snake";
import { shuffleRound } from "../../seasonalGameTheme";
import { FoodManager } from "./FoodManager";
import { Renderer } from "./Renderer";

export class GameEngine {
  private snake: Snake;
  private foodManager: FoodManager;
  private renderer: Renderer;
  private config: GameConfig;
  private animationId: number | null = null;
  private lastTime: number = 0;
  private accumulator: number = 0;
  private isPaused: boolean = false;
  private pausedAt = 0;
  private isGameOver: boolean = false;

  private vocabularies: Vocabulary[] = [];
  private currentVocabIndex: number = 0;
  private previousRoundFirst?: string;
  private score: number = 0;
  private results: GameResult[] = [];
  private startTime: number = 0;

  private onGameOver: (results: { score: number; results: GameResult[] }) => void;
  private onScoreUpdate: (score: number) => void;
  private onWordChange: (word: Vocabulary) => void;

  constructor(
    canvas: HTMLCanvasElement,
    config: GameConfig,
    vocabularies: Vocabulary[],
    callbacks: {
      onGameOver: (results: { score: number; results: GameResult[] }) => void;
      onScoreUpdate: (score: number) => void;
      onWordChange: (word: Vocabulary) => void;
    },
  ) {
    this.config = config;
    this.vocabularies = [...new Map(vocabularies.map(word => [word.vocabularyId, word])).values()];
    this.onGameOver = callbacks.onGameOver;
    this.onScoreUpdate = callbacks.onScoreUpdate;
    this.onWordChange = callbacks.onWordChange;

    const ctx = canvas.getContext("2d")!;
    const gridW = config.canvasWidth / config.gridSize;
    const gridH = config.canvasHeight / config.gridSize;

    this.snake = new Snake(Math.floor(gridW / 2), Math.floor(gridH / 2), gridW, gridH);
    this.foodManager = new FoodManager(gridW, gridH);
    this.renderer = new Renderer(ctx, config);
  }

  // Only invoked before starting a round; keep a whole number of cells.
  resizeBoard(width: number, height: number) {
    this.config.canvasWidth = width;
    this.config.canvasHeight = height;
    const gridW = width / this.config.gridSize;
    const gridH = height / this.config.gridSize;
    this.snake = new Snake(Math.floor(gridW / 2), Math.floor(gridH / 2), gridW, gridH);
    this.foodManager = new FoodManager(gridW, gridH);
  }

  start() {
    this.stop();
    this.startTime = Date.now();
    this.reset();
    if (this.isGameOver) return;
    this.startTime = Date.now();
    this.lastTime = 0;
    this.accumulator = 0;
    this.animationId = requestAnimationFrame(this.loop.bind(this));
  }

  reset() {
    this.snake.reset(
      Math.floor(this.config.canvasWidth / this.config.gridSize / 2),
      Math.floor(this.config.canvasHeight / this.config.gridSize / 2),
    );
    this.vocabularies = shuffleRound(this.vocabularies, this.previousRoundFirst);
    this.previousRoundFirst = this.vocabularies[0]?.vocabularyId;
    this.currentVocabIndex = 0;
    this.score = 0;
    this.results = [];
    this.isPaused = false;
    this.pausedAt = 0;
    this.isGameOver = false;
    this.onScoreUpdate(0);
    this.nextLevel();
  }

  private pickDistractor(current: Vocabulary): Vocabulary | undefined {
    const normalize = (value: string) => value.normalize('NFKC').trim().toLowerCase();
    const pool = this.vocabularies.filter(v => v.vocabularyId !== current.vocabularyId &&
      normalize(v.meaning) !== normalize(current.meaning));
    return pool[Math.floor(Math.random() * pool.length)];
  }

  private nextLevel() {
    if (this.currentVocabIndex >= this.vocabularies.length) {
      this.finishGame();
      return;
    }

    const current = this.vocabularies[this.currentVocabIndex];
    if (!current) {
      this.finishGame();
      return;
    }
    this.onWordChange(current);

    const distractor = this.pickDistractor(current);

    this.foodManager.spawnFood(this.snake.getBody(), current, distractor, {
      correct: this.config.colors.foodCorrect,
      incorrect: this.config.colors.foodIncorrect,
    });
  }

  private loop(timestamp: number) {
    if (this.isGameOver) return;

    if (!this.lastTime) this.lastTime = timestamp;
    const deltaTime = timestamp - this.lastTime;
    this.lastTime = timestamp;

    if (!this.isPaused) {
      this.accumulator += deltaTime;
      // Fixed time step update
      const step = 1000 / this.config.speed;

      while (!this.isGameOver && this.accumulator >= step) {
        this.update();
        this.accumulator -= step;
      }
    }

    this.render();
    if (!this.isGameOver) this.animationId = requestAnimationFrame(this.loop.bind(this));
  }

  private update() {
    if (this.isGameOver) return;
    const newHead = this.snake.move();

    // Check collision with self
    if (this.snake.checkCollision(newHead)) {
      this.score = Math.max(0, this.score - 50);
      this.onScoreUpdate(this.score);
      // Optional: Reset snake position
      return;
    }

    // Check collision with food
    const food = this.foodManager.checkCollision(newHead);
    if (food) {
      const currentVocab = this.vocabularies[this.currentVocabIndex];
      if (!currentVocab) return;

      if (food.isCorrect) {
        // Correct!
        this.score += 100;
        this.results.push({
          vocabularyId: currentVocab.vocabularyId,
          isCorrect: true,
          score: 100,
          timeSpent: (Date.now() - this.startTime) / 1000,
        });
        // Explosion effect for correct food
        this.renderer.createExplosion(newHead.x, newHead.y, this.config.colors.foodCorrect, true);

        // Reserve enough cells for both answers on small boards / long sessions.
        const capacity = (this.config.canvasWidth / this.config.gridSize) * (this.config.canvasHeight / this.config.gridSize);
        if (this.snake.getBody().length < capacity - 2) this.snake.grow(newHead);
        else this.snake.step(newHead);
      } else {
        // Incorrect!
        this.score = Math.max(0, this.score - 50);
        this.results.push({
          vocabularyId: currentVocab.vocabularyId,
          isCorrect: false,
          score: 0,
          timeSpent: (Date.now() - this.startTime) / 1000,
        });

        // Explosion effect for incorrect food
        this.renderer.createExplosion(newHead.x, newHead.y, this.config.colors.foodIncorrect);

        this.snake.step(newHead); // Move normally (don't grow)
      }
      // One recorded attempt per word, whether right or wrong. Never retry
      // implicitly or wrap the index when the selected round is exhausted.
      this.currentVocabIndex++;
      this.onScoreUpdate(this.score);
      this.startTime = Date.now();
      this.nextLevel();
    } else {
      this.snake.step(newHead);
    }
  }

  private render() {
    this.renderer.clear();
    this.renderer.drawFoods(this.foodManager.getFoods());
    this.renderer.updateParticles(); // Update particles
    this.renderer.drawParticles(); // Draw particles
    this.renderer.drawSnake(this.snake);
  }

  private finishGame() {
    if (this.isGameOver) return;
    this.stop();
    this.onGameOver({
      score: this.score,
      results: [...this.results],
    });
  }

  setPaused(paused: boolean) {
    if (paused === this.isPaused || this.isGameOver) return;
    if (paused) this.pausedAt = Date.now();
    else if (this.pausedAt) this.startTime += Date.now() - this.pausedAt;
    this.isPaused = paused;
    this.accumulator = 0;
  }

  handleInput(key: string) {
    if (this.isPaused || this.isGameOver) return;
    switch (key) {
      case "ArrowUp":
        this.snake.setDirection({ x: 0, y: -1 });
        break;
      case "ArrowDown":
        this.snake.setDirection({ x: 0, y: 1 });
        break;
      case "ArrowLeft":
        this.snake.setDirection({ x: -1, y: 0 });
        break;
      case "ArrowRight":
        this.snake.setDirection({ x: 1, y: 0 });
        break;
    }
  }

  stop() {
    this.isGameOver = true;
    if (this.animationId !== null) cancelAnimationFrame(this.animationId);
    this.animationId = null;
  }
}
