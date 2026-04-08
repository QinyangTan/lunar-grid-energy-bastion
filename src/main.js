import { GameApp } from "./game/app.js";

const canvas = document.getElementById("gameCanvas");
const overlay = document.getElementById("overlay");
const startButton = document.getElementById("startButton");
const pauseButton = document.getElementById("pauseButton");

const hud = {
  score: document.getElementById("scoreValue"),
  integrity: document.getElementById("integrityValue"),
  hull: document.getElementById("hullValue"),
  best: document.getElementById("bestValue"),
  wave: document.getElementById("waveValue"),
  waveLabel: document.getElementById("waveLabel"),
};

const app = new GameApp({
  canvas,
  overlay,
  hud,
  startButton,
  pauseButton,
});

app.mount();
