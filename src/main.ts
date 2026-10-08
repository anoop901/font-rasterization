import { redraw } from "./drawing";
import type { Vector } from "./geometry";
import { parseFont } from "./parseFont";
import "./style.css";
import { canvasToGrid } from "./transforms";

export interface AppState {
  charCode: number,
  fontSize: number,
  mousePos: Vector,
}

let parsedFont: ReturnType<typeof parseFont> | null = null;
let state: AppState = {
  charCode: 'A'.charCodeAt(0),
  fontSize: 32,
  mousePos: { x: 0, y: 0 }
}

function updateUI() {
  const fontSizeDisplay = document.getElementById("font-size-display")!;
  fontSizeDisplay.innerText = `${state.fontSize}px`;
}

async function main() {
  const response = await fetch('NotoSans-Regular.ttf');
  const arrayBuffer = await response.arrayBuffer();

  parsedFont = parseFont(arrayBuffer);

  const charInputElem = document.getElementById("char-input")! as HTMLInputElement;
  charInputElem.addEventListener('input', () => {
    const value = charInputElem.value;
    if (value.length === 1) {
      state.charCode = value.charCodeAt(0);
      if (parsedFont) {
        redraw(parsedFont, state);
      }
    }
  });
  const fontSizeInputElem = document.getElementById("font-size-input")! as HTMLInputElement;
  fontSizeInputElem.addEventListener('input', () => {
    const value = fontSizeInputElem.value;
    state.fontSize = parseInt(value);
    if (parsedFont) {
      redraw(parsedFont, state);
    }
    updateUI();
  });

  const canvas = document.getElementById('canvas')! as HTMLCanvasElement;
  canvas.addEventListener('pointermove', (e) => {
    var rect = canvas.getBoundingClientRect();
    const v = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
    state.mousePos = canvasToGrid(v);
    if (parsedFont) {
      redraw(parsedFont, state);
    }
  })

  redraw(parsedFont, state);
}

main();