let photos = [];
let photoObjs = [];
let flashAlpha = 0;

const IMAGE_SOURCES = [
  "1.jpg",
  "2.jpg",
  "3.jpg"
];

let FRAMES = [];
const STRIP_W = 400;

// 떠다니는 카메라용 변수
let camImg;
let t = 0;
let camBaseX, camBaseY;

// ----------------- preload -----------------
function preload() {
  for (let src of IMAGE_SOURCES) {
    photos.push(loadImage(src));
  }
  camImg = loadImage("camera.png"); // 니콘 카메라 이미지
}

// ----------------- setup / resize -----------------
function setup() {
  pixelDensity(1);
  createCanvas(windowWidth, windowHeight);
  imageMode(CENTER);
  textAlign(CENTER, CENTER);
  textFont("sans-serif");

  buildFrames();
  updateCameraBasePosition();

  for (let img of photos) photoObjs.push(new Photo(img));
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  buildFrames();
  updateCameraBasePosition();
}

// 화면 중앙을 기준으로 카메라 기본 위치 정하기
function updateCameraBasePosition() {
  camBaseX = width / 2;
  camBaseY = height / 2;
}

// ----------------- draw -----------------
function draw() {
  background(255);

  drawSideStrip();

  for (let p of photoObjs) p.update();

  for (let i = 0; i < FRAMES.length; i++) {
    const f = FRAMES[i];
    const p = photoObjs[i % photoObjs.length];
    if (p) p.displayInFrame(f);
  }

  // 공중에 떠다니는 카메라
  drawFloatingCamera();

  // 플래시
  if (flashAlpha > 0) {
    noStroke();
    fill(255, flashAlpha);
    rect(0, 0, width, height);
    flashAlpha = max(0, flashAlpha - 25);
  }

  // 타이틀 텍스트
  if (FRAMES.length > 0) {
    const topY = FRAMES[0].y;
    fill(0);
    textSize(35);
    text("FRAMED MEMORIES", width / 2, topY - 50);
    textSize(12);
    text("Click → Effect   |   Space → Shuffle", width / 2, topY + 550);
  }

  // HD / 4K 박스 (오른쪽 아래)
  drawModeBoxes();
}

// 클릭하면 사진 효과 + 플래시
function mousePressed() {
  for (let p of photoObjs) p.toggleEffect();
  flashAlpha = 200;
}

function keyPressed() {
  if (key === " " || key === "Space" || key === "space") {
    shuffle(photoObjs, true);
  }
}

// ----------------- 레이아웃 -----------------
function buildFrames() {
  const framesBlockH = min(height * 0.8, 500);
  const topMargin = 10;
  const gap = 10;

  const rectH = (framesBlockH - 2 * topMargin - 1 * gap) / 3;
  const rectW = min(width * 0.35, 400);

  const baseY = height / 2 - framesBlockH / 2 + topMargin;
  const frameX = width / 2 - rectW / 2;

  FRAMES = [];
  for (let i = 0; i < 3; i++) {
    const x = frameX;
    const y = baseY + i * (rectH + gap);
    FRAMES.push({ x, y, w: rectW, h: rectH });
  }
}

function drawSideStrip() {
  if (FRAMES.length === 0) return;

  const stripW = STRIP_W;

  const first = FRAMES[0];
  const last = FRAMES[FRAMES.length - 1];

  const stripX = first.x - 10 - stripW;
  const stripTop = first.y;
  const stripBottom = last.y + last.h;
  const stripH = stripBottom - stripTop;

  noStroke();
  fill(255);
  rect(stripX, stripTop, stripW, stripH);

  const labels = ["2025.05", "2025.08", "2025.04"];

  fill(0);
  for (let i = 0; i < FRAMES.length; i++) {
    const f = FRAMES[i];
    const cy = f.y + f.h / 20;

    triangle(
      stripX + stripW + 6,
      cy - 0,
      stripX + stripW - 6,
      cy,
      stripX + stripW,
      cy + 18
    );

    push();
    translate(stripX + 390, cy);
    rotate(-HALF_PI);
    textSize(12);
    text(labels[i], -45, 10);
    pop();
  }
}

// ----------------- HD / 4K 박스 -----------------
function drawModeBoxes() {
  const margin = 40;      // 화면 끝에서 떨어진 거리
  const boxW = 60;
  const boxH = 28;
  const gap = 8;

  const baseY = height - margin - boxH;
  const box4KX = width - margin - boxW;      // 오른쪽 4K
  const boxHDX = box4KX - gap - boxW;        // 왼쪽 HD

  rectMode(CORNER);
  stroke(0);
  strokeWeight(1.5);
  noFill();

  // HD 박스
  rect(boxHDX, baseY, boxW, boxH, 0);
  // 4K 박스
  rect(box4KX, baseY, boxW, boxH, 0);

  noStroke();
  fill(0);
  textAlign(CENTER, CENTER);
  textSize(12);
  text("HD", boxHDX + boxW / 2, baseY + boxH / 2);
  text("4K", box4KX + boxW / 2, baseY + boxH / 2);
}

// ----------------- 떠다니는 카메라 -----------------
function drawFloatingCamera() {
  if (!camImg) return;

  t += 0.01;

  const floatX = sin(t * 1.8) * 100;
  const floatY = cos(t * 2.1) * 100;
  const angle  = sin(t * -1.6) * 0.5;

  const targetW = min(width * 0.5, camImg.width);
  const scale   = targetW / camImg.width;
  const drawW   = camImg.width * scale;
  const drawH   = camImg.height * scale;

  push();
  translate(camBaseX + floatX, camBaseY + floatY);
  rotate(angle);
  image(camImg, 0, 0, drawW, drawH);
  pop();
}

// ----------------- Photo 클래스 -----------------
class Photo {
  constructor(img) {
    this.img = img;
    this.gOriginal = createGraphics(img.width, img.height);
    this.gEffect = createGraphics(img.width, img.height);
    this.prepared = false;

    this.scale = 1.0;
    this.targetScale = 1.0;
    this.rotation = 0;
    this.offsetX = 0;
    this.offsetY = 0;

    this.effectOn = false;

    this.params = {
      sampleWidth: 540,
      step: 2,
      dotMin: 0.1,
      dotMax: 1.3,
      jitter: 0.2,
      grainDensity: 0.02,
      grainAlpha: 10,
      contrast: 0.5,
      brightness: +50
    };
  }

  prepare() {
    if (this.prepared) return;

    this.gOriginal.clear();
    this.gOriginal.image(
      this.img,
      0,
      0,
      this.gOriginal.width,
      this.gOriginal.height
    );

    this.buildEffect();
    this.prepared = true;
  }

  resetView() {
    this.effectOn = false;
    this.scale = 1.0;
    this.targetScale = 1.0;
  }

  toggleEffect() {
    this.prepare();
    this.effectOn = !this.effectOn;
  }

  update() {
    this.scale += (this.targetScale - this.scale) * 0.08;
  }

  displayInFrame(fRect) {
    const { x, y, w, h } = fRect;

    push();
    translate(x + w / 2 + this.offsetX, y + h / 2 + this.offsetY);
    rotate(this.rotation);

    const innerW = w * 0.95;
    const innerH = h * 0.95;
    const s = min(innerW / this.img.width, innerH / this.img.height) * this.scale;

    const drawW = this.img.width * s;
    const drawH = this.img.height * s;

    noStroke();
    fill(0);
    rect(-drawW / 2, -drawH / 2, drawW, drawH);

    image(
      this.effectOn ? this.gEffect : this.gOriginal,
      0,
      0,
      drawW,
      drawH
    );

    pop();
  }

  buildEffect() {
    const p = this.params;

    let sampleH = floor(this.img.height * (p.sampleWidth / this.img.width));
    const sample = createImage(p.sampleWidth, sampleH);
    sample.copy(
      this.img,
      0,
      0,
      this.img.width,
      this.img.height,
      0,
      0,
      sample.width,
      sample.height
    );
    sample.loadPixels();

    this.gEffect.push();
    this.gEffect.background(255);
    this.gEffect.noStroke();

    const scaleX = this.img.width / sample.width;
    const scaleY = this.img.height / sample.height;

    for (let y = 0; y < sample.height; y += p.step) {
      for (let x = 0; x < sample.width; x += p.step) {
        const i = 4 * (y * sample.width + x);

        let r = sample.pixels[i];
        let g = sample.pixels[i + 1];
        let b = sample.pixels[i + 2];

        let v = 0.299 * r + 0.587 * g + 0.114 * b;
        v = (v - 128) * p.contrast + 128 + p.brightness;
        v = constrain(v, 0, 255);

        const inv = 1.0 - v / 255.0;
        const rad = map(inv, 0, 1, p.step * p.dotMin, p.step * p.dotMax);

        const jx = (random() - 0.5) * p.step * p.jitter;
        const jy = (random() - 0.5) * p.step * p.jitter;

        this.gEffect.fill(0);
        this.gEffect.circle(
          (x + jx) * scaleX,
          (y + jy) * scaleY,
          rad * (scaleX + scaleY)
        );
      }
    }

    const total = floor(this.img.width * this.img.height * p.grainDensity);
    this.gEffect.stroke(0, p.grainAlpha);
    for (let k = 0; k < total; k++) {
      const gx = random(this.img.width);
      const gy = random(this.img.height);
      this.gEffect.point(gx, gy);
    }
    this.gEffect.pop();
  }
}
