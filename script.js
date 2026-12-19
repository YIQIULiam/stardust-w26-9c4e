/* =========================================================
 * 黑金粒子 3D 圣诞树
 * 想修改称呼、祝福语、信件内容、音乐或照片说明，直接编辑 CONFIG 即可
 * ========================================================= */
import * as THREE from './vendor/three/three.module.js';
import { EffectComposer } from './vendor/three/postprocessing/EffectComposer.js';
import { RenderPass } from './vendor/three/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './vendor/three/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './vendor/three/postprocessing/OutputPass.js';

const CONFIG = {
  herName: '宝贝',
  fromName: '爱你的我',
  eyebrow: 'WINTER MEMORIES · 2026',
  subtitle: '七十帧光影 · 皆是与你',
  introDesc: '我把我们的 70 段回忆\n藏进了一棵会发光的星尘树里',
  letterTitle: '亲爱的宝贝：',
  letter: [
    '这棵星尘树里，藏着我们的 70 段回忆——普吉岛的海风、迪士尼的夜色、和猫猫赖床的早晨，还有视频时你可爱的鬼脸。',
    '每一张照片，都是我私藏的闪光时刻。谢谢你陪我走过这么多地方，也谢谢你让每一个寻常日子都值得被记住。',
    '今年的圣诞礼物，想把这一整片只属于我们的金色星海送给你。往后的每一个冬天，我都想牵着你的手一起过。',
    '圣诞快乐，岁岁年年，我都爱你。',
  ],
  photoCount: 70,
  // 优先展示在树身黄金位置的精选编号（其余照片自动铺满整棵树）
  featured: [70, 38, 66, 44, 37, 40, 61, 63],
  // Merry Christmas · Shane Ivers，署名和授权见开场页与 music/放音乐说明.txt
  music: 'music/bgm.mp3',
  autoRotateSpeed: 0.14,
  captions: {
    31: '和猫猫赖床的清晨',
    32: '柔软的冬日与白猫',
    36: '窝在一起的慵懒时光',
    65: '镜头外的你在看我',
    66: '想把你抱紧一点',
    69: '视频通话里的可爱鬼脸',
    70: '城堡前属于我们的童话',
  },
  captionRanges: [
    [11, 20, '海风与阳光的记忆'],
    [21, 29, '普吉岛的盛夏漫游'],
    [33, 35, '一起吃好吃的日常'],
    [37, 40, '定格心动的情侣写真'],
    [41, 43, '复古小店的午后光影'],
    [44, 59, '上海迪士尼的奇梦时刻'],
    [61, 64, '冬日街头与并肩的我们'],
  ],
};

// 70 张照片的原始宽高比（预置尺寸避免卡片加载前跳动）
const PHOTO_ASPECTS = [
  0.75, 0.75, 1.33, 1.33, 1.33, 1.33, 0.75, 0.75, 0.75, 0.75,
  0.75, 0.75, 0.56, 0.75, 0.75, 0.75, 0.75, 1.33, 0.75, 0.75,
  1.33, 0.75, 0.75, 0.75, 0.75, 0.75, 1.33, 1.33, 1.33, 1.33,
  0.75, 1.33, 0.75, 0.75, 0.75, 1.33, 1.50, 1.50, 1.50, 1.50,
  0.75, 0.75, 0.56, 0.75, 1.33, 1.33, 0.75, 0.75, 0.75, 1.33,
  0.56, 0.75, 1.33, 0.75, 1.33, 1.33, 0.75, 0.75, 0.75, 0.75,
  0.75, 0.75, 0.75, 0.75, 0.75, 0.75, 0.75, 0.75, 0.46, 0.75,
];

/* ---------- 工具函数 ---------- */
const $ = (s) => document.querySelector(s);
const pad = (n) => String(n).padStart(2, '0');
const thumbUrl = (n) => `photos/thumbs/photo_${pad(n)}.jpg`;
const fullUrl = (n) => `photos/photo_${pad(n)}.jpg`;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

function captionOf(n) {
  if (CONFIG.captions[n]) return CONFIG.captions[n];
  const hit = CONFIG.captionRanges.find(([a, b]) => n >= a && n <= b);
  return hit ? hit[2] : '我们的闪光记忆';
}

const photoOrder = [
  ...new Set([
    ...CONFIG.featured,
    ...Array.from({ length: CONFIG.photoCount }, (_, i) => i + 1),
  ]),
];

/* ---------- 填充文案 ---------- */
$('#header-eyebrow').textContent = CONFIG.eyebrow;
$('#header-sub').textContent = CONFIG.subtitle;
$('#intro-to').textContent = `致 ${CONFIG.herName}`;
$('#intro-desc').textContent = CONFIG.introDesc;
$('#letter-title').textContent = CONFIG.letterTitle;
$('#letter-body').innerHTML = CONFIG.letter.map((p) => `<p>${p}</p>`).join('');
$('#letter-sign').textContent = `—— ${CONFIG.fromName}`;

/* ---------- WebGL 渲染器与辉光后处理 ---------- */
const wrap = $('#canvas-wrap');
const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || innerWidth < 768;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    antialias: !isMobile,
    powerPreference: 'high-performance',
    alpha: false,
  });
} catch {
  $('#fallback').classList.remove('hidden');
  throw new Error('WebGL unavailable');
}

const maxDpr = 2;
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, maxDpr));
renderer.setSize(innerWidth, innerHeight);
renderer.setClearColor(0x020204, 1);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
wrap.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x020204, 0.015);

const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 140);

// 辉光管线：高阈值保证只有金色星尘/星顶/细金边框绽放辉光，照片画面保持通透清晰
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(innerWidth, innerHeight),
  isMobile ? 0.54 : 0.60,  // strength：克制高级的丝滑金辉，避免过曝发白
  0.52,                     // radius
  0.86                      // threshold（照片线性亮度被控制在 0.84 以内，不会过曝泛白）
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

/* ---------- 圣诞树轮廓数学模型 ---------- */
const TREE = {
  baseY: -4.2,
  height: 9.0,
  radius: 3.35,
  topY: 4.8,
};

// 带优雅树冠层级起伏与底部微张的有机轮廓
function treeRadiusAt(h, angle) {
  const base = Math.pow(1.0 - h, 0.86) * TREE.radius;
  const tier = 1.0 + 0.13 * Math.sin(h * Math.PI * 15.0) * (1.0 - h * 0.62);
  const flute = 1.0 + 0.065 * Math.cos(angle * 5.0 + h * 11.0);
  const skirt = h < 0.08 ? 1.0 + (0.08 - h) * 1.4 : 1.0;
  return base * tier * flute * skirt;
}

// 银河星云散开态的 3D 坐标
function galaxyPoint(radiusScale = 1.0) {
  const arm = Math.floor(Math.random() * 3);
  const dist = (2.8 + Math.pow(Math.random(), 0.72) * 10.5) * radiusScale;
  const angle = arm * ((Math.PI * 2) / 3) + dist * 0.52 + rand(-0.65, 0.65);
  const y = rand(-1, 1) * (1.1 + dist * 0.28) + Math.sin(dist * 0.6) * 0.6;
  return [Math.cos(angle) * dist, y, Math.sin(angle) * dist];
}

// 整棵树容器（随交互缓慢旋转）
const treeGroup = new THREE.Group();
scene.add(treeGroup);

/* =========================================================
 * 1. 22,000+ 黑金多层次 GPU 粒子圣诞树（星尘树体 + 双螺旋金带 + 晶钻光斑 + 地面波纹）
 * ========================================================= */
const COUNTS = isMobile
  ? { foliage: 10500, ribbon: 2600, bokeh: 260, floor: 2000, ambient: 700 }
  : { foliage: 15500, ribbon: 3600, bokeh: 380, floor: 3000, ambient: 1100 };

function createTreeParticles() {
  const total = COUNTS.foliage + COUNTS.ribbon + COUNTS.bokeh + COUNTS.floor;
  const pos = new Float32Array(total * 3);
  const scatter = new Float32Array(total * 3);
  const col = new Float32Array(total * 3);
  const size = new Float32Array(total);
  const seed = new Float32Array(total);
  const delay = new Float32Array(total);
  const kind = new Float32Array(total); // 0=树叶 1=螺旋金带 2=晶钻光斑 3=星尘地面波纹

  // 奢华黑金配色板（深邃温润的 24K 鎏金与香槟金，叠加依然保持高级金调而不发白）
  const cChampagne = new THREE.Color('#ffebc2');
  const cGold = new THREE.Color('#f0b648');
  const cAmber = new THREE.Color('#c8761e');
  const cBronze = new THREE.Color('#5a300c');
  const cRoseGold = new THREE.Color('#f0ab8e');
  const cDiamond = new THREE.Color('#fff7e2');
  const tmp = new THREE.Color();

  let idx = 0;
  const put = (tx, ty, tz, sx, sy, sz, color, hdr, szVal, dly, k) => {
    const i3 = idx * 3;
    pos[i3] = tx; pos[i3 + 1] = ty; pos[i3 + 2] = tz;
    scatter[i3] = sx; scatter[i3 + 1] = sy; scatter[i3 + 2] = sz;
    col[i3] = color.r * hdr; col[i3 + 1] = color.g * hdr; col[i3 + 2] = color.b * hdr;
    size[idx] = szVal;
    seed[idx] = Math.random() * 100.0;
    delay[idx] = dly;
    kind[idx] = k;
    idx++;
  };

  // A. 多层立体树冠粒子（外廓清晰、内芯深邃古铜金、外缘细碎星雾）
  for (let i = 0; i < COUNTS.foliage; i++) {
    const h = 1.0 - Math.sqrt(Math.random()); // 底部更丰盈，顶部自然收尖
    const angle = Math.random() * Math.PI * 2;
    const roll = Math.random();
    let shell, hdr, szVal;
    if (roll < 0.56) {
      // 外轮廓主光点
      shell = rand(0.85, 1.02);
      tmp.copy(cGold).lerp(cChampagne, Math.random() * 0.42);
      hdr = rand(0.82, 1.28);
      szVal = rand(1.0, 2.1);
    } else if (roll < 0.86) {
      // 内部纵深古铜琥珀芯
      shell = rand(0.24, 0.85);
      tmp.copy(cBronze).lerp(cAmber, Math.random() * 0.7);
      hdr = rand(0.55, 0.92);
      szVal = rand(0.95, 1.8);
    } else {
      // 树梢外逸的细密星雾
      shell = rand(1.02, 1.18);
      tmp.copy(cChampagne).lerp(cDiamond, Math.random() * 0.35);
      hdr = rand(0.95, 1.55);
      szVal = rand(0.75, 1.5);
    }
    const r = treeRadiusAt(h, angle) * shell;
    const tx = Math.cos(angle) * r;
    const ty = TREE.baseY + h * TREE.height + rand(-0.08, 0.08);
    const tz = Math.sin(angle) * r;
    const [sx, sy, sz] = galaxyPoint(1.0);
    put(tx, ty, tz, sx, sy, sz, tmp, hdr, szVal, h * 0.65 + Math.random() * 0.35, 0);
  }

  // B. 两条缠绕而上的流光星尘金带（轮廓更清晰优雅）
  for (let i = 0; i < COUNTS.ribbon; i++) {
    const u = i / COUNTS.ribbon;
    const strand = i % 2;
    const h = 0.02 + u * 0.965;
    const turns = 5.2;
    const angle = u * Math.PI * 2 * turns + strand * Math.PI + rand(-0.06, 0.06);
    const r = treeRadiusAt(h, angle) * 1.055 + rand(-0.05, 0.05);
    const tx = Math.cos(angle) * r;
    const ty = TREE.baseY + h * TREE.height + rand(-0.08, 0.08);
    const tz = Math.sin(angle) * r;
    const [sx, sy, sz] = galaxyPoint(0.95);
    const isCore = Math.random() < 0.62;
    tmp.copy(isCore ? cChampagne : cGold);
    put(tx, ty, tz, sx, sy, sz, tmp, isCore ? 2.15 : 1.5, isCore ? rand(1.6, 2.7) : rand(1.0, 1.8), h * 0.72 + Math.random() * 0.2, 1);
  }

  // C. 闪烁晶钻光斑 / 香槟珍珠装饰球
  for (let i = 0; i < COUNTS.bokeh; i++) {
    const h = 0.06 + (1.0 - Math.sqrt(Math.random())) * 0.88;
    const angle = i * GOLDEN_ANGLE + rand(-0.2, 0.2);
    const r = treeRadiusAt(h, angle) * rand(0.94, 1.08);
    const tx = Math.cos(angle) * r;
    const ty = TREE.baseY + h * TREE.height;
    const tz = Math.sin(angle) * r;
    const [sx, sy, sz] = galaxyPoint(1.05);
    const p = Math.random();
    if (p < 0.5) tmp.copy(cChampagne);
    else if (p < 0.82) tmp.copy(cRoseGold);
    else tmp.copy(cDiamond);
    put(tx, ty, tz, sx, sy, sz, tmp, rand(1.45, 2.25), rand(3.2, 5.4), h * 0.7 + Math.random() * 0.25, 2);
  }

  // D. 树底同心金色涟漪星尘池（黑金氛围的灵魂细节）
  for (let i = 0; i < COUNTS.floor; i++) {
    const ringIdx = Math.floor(Math.random() * 6);
    const baseR = 1.15 + ringIdx * 0.78 + rand(-0.18, 0.18);
    const angle = Math.random() * Math.PI * 2;
    const tx = Math.cos(angle) * baseR;
    const tz = Math.sin(angle) * baseR;
    const ty = TREE.baseY - 0.12 + rand(-0.04, 0.04);
    const [sx, sy, sz] = galaxyPoint(1.25);
    const fade = 1.0 - ringIdx * 0.13;
    tmp.copy(cGold).lerp(cChampagne, Math.random() * 0.45);
    put(tx, ty, tz, sx, sy, sz, tmp, fade * rand(1.05, 1.65), rand(1.1, 2.2), Math.random() * 0.3, 3);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aScatter', new THREE.BufferAttribute(scatter, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  geo.setAttribute('aDelay', new THREE.BufferAttribute(delay, 1));
  geo.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uMorph: { value: 0 }, // 0 = 银河星海，1 = 汇聚成圣诞树
      uPixelRatio: { value: renderer.getPixelRatio() },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aScatter;
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aSeed;
      attribute float aDelay;
      attribute float aKind;

      uniform float uTime;
      uniform float uMorph;
      uniform float uPixelRatio;

      varying vec3 vColor;
      varying float vAlpha;
      varying float vKind;

      float easeInOutCubic(float x) {
        return x < 0.5 ? 4.0 * x * x * x : 1.0 - pow(-2.0 * x + 2.0, 3.0) / 2.0;
      }

      void main() {
        // 按高度与随机延迟错峰汇聚，形成自下而上的星尘漩涡
        float span = 0.58;
        float localM = clamp((uMorph - aDelay * (1.0 - span)) / span, 0.0, 1.0);
        float p = easeInOutCubic(localM);

        // 银河态缓慢公转
        float galAng = uTime * 0.065 + aSeed * 0.01;
        float gc = cos(galAng), gs = sin(galAng);
        vec3 sPos = vec3(
          aScatter.x * gc - aScatter.z * gs,
          aScatter.y + sin(uTime * 0.5 + aSeed) * 0.18,
          aScatter.x * gs + aScatter.z * gc
        );

        vec3 tPos = position;

        // 树底涟漪微动
        if (aKind > 2.5) {
          float distR = length(tPos.xz);
          tPos.y += sin(distR * 2.4 - uTime * 1.4 + aSeed * 0.1) * 0.045;
        } else {
          // 枝叶微风呼吸感
          tPos.x += sin(uTime * 0.9 + aSeed) * 0.025;
          tPos.y += cos(uTime * 0.75 + aSeed * 1.3) * 0.025;
        }

        // 汇聚过渡期间叠加华丽的 3D 螺旋卷入扭转
        vec3 mixed = mix(sPos, tPos, p);
        float swirl = sin(p * 3.14159265) * (2.6 + aDelay * 2.2);
        float sc = cos(swirl), ss = sin(swirl);
        mixed.xz = mat2(sc, -ss, ss, sc) * mixed.xz;

        vec4 mvPosition = modelViewMatrix * vec4(mixed, 1.0);
        gl_Position = projectionMatrix * mvPosition;

        // 闪烁呼吸 + 流光金带向上涌动的光波
        float twinkle = 0.62 + 0.38 * sin(uTime * (1.6 + fract(aSeed) * 2.2) + aSeed * 6.28);
        float wave = 1.0;
        if (aKind > 0.5 && aKind < 1.5) {
          float hNorm = clamp((position.y + 4.2) / 9.0, 0.0, 1.0);
          wave = 0.78 + 0.55 * pow(0.5 + 0.5 * sin(hNorm * 14.0 - uTime * 2.4), 3.0);
        }

        vColor = aColor * twinkle * wave;
        vKind = aKind;
        vAlpha = mix(0.75, 1.0, p);

        float distScale = 230.0 / max(1.0, -mvPosition.z);
        gl_PointSize = clamp(aSize * distScale * uPixelRatio * 0.108, 1.1, 34.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      varying float vKind;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        if (d > 0.5) discard;

        // 晶钻光斑带柔和星芒与光晕，普通星尘为丝滑高光点
        float core = exp(-d * d * (vKind > 1.5 && vKind < 2.5 ? 18.0 : 32.0));
        float halo = pow(clamp(1.0 - d * 2.0, 0.0, 1.0), 2.8);
        float alpha = (core * 0.74 + halo * 0.22) * vAlpha;

        if (vKind > 1.5 && vKind < 2.5) {
          float crossRay = exp(-abs(uv.x) * 28.0) * exp(-abs(uv.y) * 5.2)
                         + exp(-abs(uv.y) * 28.0) * exp(-abs(uv.x) * 5.2);
          alpha += crossRay * 0.30 * vAlpha;
        }

        gl_FragColor = vec4(vColor, alpha);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, mat };
}

const treeParticles = createTreeParticles();
treeGroup.add(treeParticles.points);

/* =========================================================
 * 2. 环境浮尘星雪（随视角 3D 视差飘落）
 * ========================================================= */
function createAmbientDust() {
  const n = COUNTS.ambient;
  const pos = new Float32Array(n * 3);
  const sz = new Float32Array(n);
  const sd = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = rand(-18, 18);
    pos[i * 3 + 1] = rand(-9, 13);
    pos[i * 3 + 2] = rand(-18, 18);
    sz[i] = rand(0.9, 2.6);
    sd[i] = Math.random() * 100;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: renderer.getPixelRatio() },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aSeed;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vAlpha;
      varying float vWarm;

      void main() {
        vec3 p = position;
        float speed = 0.25 + fract(aSeed) * 0.35;
        p.y = mod(p.y - uTime * speed + 9.0, 22.0) - 9.0;
        p.x += sin(uTime * 0.4 + aSeed) * 0.45;
        p.z += cos(uTime * 0.35 + aSeed * 1.4) * 0.45;

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(aSize * (180.0 / max(1.0, -mv.z)) * uPixelRatio * 0.12, 1.0, 14.0);
        vAlpha = 0.22 + 0.42 * (0.5 + 0.5 * sin(uTime * 1.4 + aSeed * 5.0));
        vWarm = fract(aSeed * 3.7);
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      varying float vWarm;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float g = exp(-d * d * 20.0);
        vec3 c = mix(vec3(1.0, 0.96, 0.88), vec3(1.15, 0.88, 0.48), vWarm);
        gl_FragColor = vec4(c, g * vAlpha);
      }
    `,
  });

  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  return { pts, mat };
}

const ambientDust = createAmbientDust();
scene.add(ambientDust.pts);

/* =========================================================
 * 3. 树顶 3D 晶钻星芒（可点击打开圣诞来信）
 * ========================================================= */
function createFlareTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const cx = 128, cy = 128;

  // 柔和金色核心光晕
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 128);
  g.addColorStop(0.0, 'rgba(255, 252, 238, 1.0)');
  g.addColorStop(0.14, 'rgba(255, 224, 150, 0.82)');
  g.addColorStop(0.38, 'rgba(232, 180, 82, 0.24)');
  g.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // 精致十字星芒射线
  ctx.save();
  ctx.translate(cx, cy);
  for (const [ang, len, wid, alpha] of [
    [0, 124, 2.6, 0.95],
    [Math.PI / 2, 124, 2.6, 0.95],
    [Math.PI / 4, 72, 1.6, 0.55],
    [-Math.PI / 4, 72, 1.6, 0.55],
  ]) {
    ctx.save();
    ctx.rotate(ang);
    const rg = ctx.createLinearGradient(-len, 0, len, 0);
    rg.addColorStop(0, 'rgba(255,240,190,0)');
    rg.addColorStop(0.5, `rgba(255,250,232,${alpha})`);
    rg.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(-len, -wid / 2, len * 2, wid);
    ctx.restore();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildCrystalStarGeometry(outerR, innerR, depth, spikes = 4) {
  const verts = [];
  const step = (Math.PI * 2) / (spikes * 2);
  const ring = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = i * step + Math.PI / 2;
    ring.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[(i + 1) % n];
    // 正面锥体面片
    verts.push(0, 0, depth, x1, y1, 0, x2, y2, 0);
    // 背面锥体面片
    verts.push(0, 0, -depth, x2, y2, 0, x1, y1, 0);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  return geo;
}

function createStarTopper() {
  const group = new THREE.Group();
  group.position.set(0, TREE.topY + 0.34, 0);

  const starMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        float ndv = abs(dot(vNormal, vView));
        float pulse = 0.92 + 0.14 * sin(uTime * 2.4);
        vec3 baseGold = vec3(1.55, 1.08, 0.38);
        vec3 whiteCore = vec3(2.25, 1.98, 1.38);
        vec3 col = mix(baseGold, whiteCore, pow(ndv, 1.35)) * pulse;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  // 主 4 芒修长晶钻星 + 交错次 4 芒星
  const mainStar = new THREE.Mesh(buildCrystalStarGeometry(0.62, 0.14, 0.16, 4), starMat);
  const subStar = new THREE.Mesh(buildCrystalStarGeometry(0.38, 0.10, 0.11, 4), starMat);
  subStar.rotation.z = Math.PI / 4;
  subStar.rotation.y = Math.PI / 6;
  group.add(mainStar, subStar);

  // 纤细金色光环
  const ringGeo = new THREE.TorusGeometry(0.56, 0.008, 8, 64);
  const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.15, 0.55), transparent: true, opacity: 0.65 });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI * 0.36;
  group.add(ring);

  // 柔和十字光斑精灵
  const flareMat = new THREE.SpriteMaterial({
    map: createFlareTexture(),
    color: new THREE.Color(1.42, 1.08, 0.52),
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flare = new THREE.Sprite(flareMat);
  flare.scale.set(2.15, 2.15, 1);
  group.add(flare);

  // 隐形点击热区（手机上更容易点中星星）
  const hitSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 12, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitSphere.userData.isStar = true;
  group.add(hitSphere);

  return { group, mainStar, subStar, ring, flare, starMat, hitSphere };
}

const starTopper = createStarTopper();
treeGroup.add(starTopper.group);

/* =========================================================
 * 4. 70 张悬浮黑金发光回忆卡片（支持 3D 飞至眼前放大）
 * ========================================================= */
const textureLoader = new THREE.TextureLoader();
const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());

// 卡片共享圆角与细金边框着色器：仅极细金属金边触发辉光，照片画面保持真彩不泛白
const cardVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const cardFrontFragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uUvScale;
  uniform float uAspect;
  uniform float uOpacity;
  uniform float uBright;
  uniform float uFocus;
  uniform float uTime;
  uniform float uSeed;
  varying vec2 vUv;

  float sdRoundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
  }

  void main() {
    // 将 UV 映射到等比例坐标以画出均匀圆角和等宽细金边
    vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
    vec2 halfSize = vec2(uAspect * 0.5, 0.5);
    float radius = mix(0.048, 0.022, uFocus);
    float d = sdRoundBox(p, halfSize, radius);
    if (d > 0.0) discard;

    float aa = mix(0.008, 0.003, uFocus);
    float outerMask = 1.0 - smoothstep(-aa, 0.0, d);
    float borderW = mix(0.028, 0.011, uFocus);
    float innerMask = 1.0 - smoothstep(-borderW - aa, -borderW, d);

    // 照片采样（自动居中 cover 裁切，不变形）
    vec2 photoUv = (vUv - 0.5) * uUvScale + 0.5;
    vec3 photoCol = texture2D(uMap, photoUv).rgb * uBright;

    // 纤细香槟金边框 + 流光掠影（聚焦时收细为极精致金属细边，克制不抢镜）
    float sheen = 0.5 + 0.5 * sin((vUv.x + vUv.y) * 5.0 - uTime * 1.8 + uSeed);
    vec3 goldEdge = mix(vec3(1.12, 0.82, 0.36), vec3(1.65, 1.36, 0.78), pow(sheen, 3.0));
    goldEdge *= mix(1.0, 0.62, uFocus);

    // 边框内缘微暗细线增强画框层次
    float rimShadow = smoothstep(-borderW - 0.025, -borderW, d);
    photoCol *= mix(1.0, 0.86, rimShadow * 0.5);

    vec3 finalCol = mix(goldEdge, photoCol, innerMask);
    gl_FragColor = vec4(finalCol, outerMask * uOpacity);
  }
`;

const cardBackFragmentShader = /* glsl */ `
  uniform float uAspect;
  uniform float uOpacity;
  varying vec2 vUv;

  float sdRoundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
  }

  void main() {
    vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
    vec2 halfSize = vec2(uAspect * 0.5, 0.5);
    float d = sdRoundBox(p, halfSize, 0.055);
    if (d > 0.0) discard;

    float outerMask = 1.0 - smoothstep(-0.008, 0.0, d);
    float border = smoothstep(-0.032, -0.024, d);
    // 卡片背面：黑金丝绒底 + 细金菱形暗纹
    float diamond = abs(p.x) + abs(p.y);
    float motif = 1.0 - smoothstep(0.0, 0.012, abs(diamond - 0.16));

    vec3 velvet = vec3(0.028, 0.022, 0.016);
    vec3 gold = vec3(0.72, 0.54, 0.25);
    vec3 col = mix(velvet, gold * 0.68, max(border * 0.65, motif * 0.35));
    gl_FragColor = vec4(col, outerMask * uOpacity);
  }
`;

function setCardAspect(card, aspect) {
  const ratio = aspect / card.imageAspect;
  card.frontMat.uniforms.uUvScale.value.set(Math.min(1, ratio), Math.min(1, 1 / ratio));
  card.frontMat.uniforms.uAspect.value = aspect;
  card.backMat.uniforms.uAspect.value = aspect;
}

const photoCards = [];
const cardHitMeshes = [];
const cardGroup = new THREE.Group();
treeGroup.add(cardGroup);

photoOrder.forEach((photoNum, i) => {
  // 沿树身黄金角均匀螺旋排布，约占树面 22%，既完整呈现 70 张照片又完全不遮挡黑金粒子树形
  const frac = (i + 0.5) / photoOrder.length;
  const h = 0.89 - Math.pow(frac, 0.62) * 0.78; // 精选在上方黄金视线区，越往下面积越大分布更广
  const angle = i * GOLDEN_ANGLE;
  const r = treeRadiusAt(h, angle) * rand(1.03, 1.11);

  const treePos = new THREE.Vector3(
    Math.cos(angle) * r,
    TREE.baseY + h * TREE.height,
    Math.sin(angle) * r
  );

  // 卡片朝外并带轻微自然倾斜
  const dummy = new THREE.Object3D();
  dummy.position.copy(treePos);
  dummy.lookAt(treePos.x * 2.2, treePos.y + 0.35, treePos.z * 2.2);
  dummy.rotateZ(rand(-0.14, 0.14));
  const treeQuat = dummy.quaternion.clone();

  // 银河散开态时的环绕悬浮画廊坐标（错落分布在星海前景与环带中）
  const galAngle = i * GOLDEN_ANGLE * 1.3;
  const galR = 4.2 + (i % 7) * 0.62 + rand(-0.25, 0.25);
  const galY = ((i / photoOrder.length) - 0.5) * 6.4 + rand(-0.35, 0.35);
  const galaxyPos = new THREE.Vector3(Math.cos(galAngle) * galR, galY, Math.sin(galAngle) * galR);
  dummy.position.copy(galaxyPos);
  dummy.lookAt(galaxyPos.x * 2, galY, galaxyPos.z * 2);
  const galaxyQuat = dummy.quaternion.clone();

  // 根据原图朝向决定卡片比例（限制极端长图保持精致画廊比例）
  const rawAspect = PHOTO_ASPECTS[photoNum - 1] || 0.75;
  const cardAspect = clamp(rawAspect, 0.72, 1.36);
  const sizeScale = 0.44 + (1.0 - h) * 0.16; // 顶部精致小巧，底部舒展大气
  const cardH = sizeScale * (cardAspect > 1 ? 0.88 : 1.08);
  const cardW = cardH * cardAspect;

  const seed = Math.random() * 6.28;

  const geo = new THREE.PlaneGeometry(cardW, cardH);
  const frontMat = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.FrontSide,
    uniforms: {
      uMap: { value: null },
      uUvScale: { value: new THREE.Vector2(1, 1) },
      uAspect: { value: cardAspect },
      uOpacity: { value: 0 },
      uBright: { value: 0.76 },
      uFocus: { value: 0 },
      uTime: { value: 0 },
      uSeed: { value: seed },
    },
    vertexShader: cardVertexShader,
    fragmentShader: cardFrontFragmentShader,
  });

  const backMat = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.FrontSide,
    uniforms: {
      uAspect: { value: cardAspect },
      uOpacity: { value: 0 },
    },
    vertexShader: cardVertexShader,
    fragmentShader: cardBackFragmentShader,
  });

  const frontMesh = new THREE.Mesh(geo, frontMat);
  const backMesh = new THREE.Mesh(geo, backMat);
  backMesh.rotation.y = Math.PI;
  backMesh.position.z = -0.004;

  const group = new THREE.Group();
  group.add(frontMesh, backMesh);
  group.visible = false;
  group.position.copy(galaxyPos);
  group.quaternion.copy(galaxyQuat);
  cardGroup.add(group);

  const cardData = {
    idx: i,
    photoNum,
    group,
    frontMesh,
    backMesh,
    frontMat,
    backMat,
    w: cardW,
    h: cardH,
    cardAspect,
    imageAspect: rawAspect,
    treePos,
    treeQuat,
    galaxyPos,
    galaxyQuat,
    floatPhase: rand(0, Math.PI * 2),
    appearDelay: 0.15 + (1.0 - h) * 0.55 + Math.random() * 0.2,
    focusAmount: 0,
    thumb: null,
    full: null,
    thumbFailed: false,
    fullFailed: false,
    fullPending: false,
  };

  frontMesh.userData.cardIndex = i;
  backMesh.userData.cardIndex = i;
  cardHitMeshes.push(frontMesh, backMesh);
  photoCards.push(cardData);
});

// 树上常驻缩略图，原图只留当前及相邻两张。
let fullWindow = [];
let fullLoads = 0;

async function loadTexture(url) {
  const tex = await textureLoader.loadAsync(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

// 缩略图缺失时从原图生成一份小图，避免把原图一直留在显存里。
function makeThumbnail(image) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.min(360, image.width);
  canvas.height = Math.max(1, Math.round(canvas.width * image.height / image.width));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function updatePhotoCaption(card) {
  if (card.idx !== focusedIndex) return;
  if (card.full || card.thumb) photoCaptionEl.textContent = captionOf(card.photoNum);
  else if (card.thumbFailed && card.fullFailed) photoCaptionEl.textContent = '照片暂时没加载出来';
  else photoCaptionEl.textContent = '照片加载中…';
}

function syncCardTexture(card) {
  if (card.full && card.thumbFailed && !card.thumb) {
    card.thumb = makeThumbnail(card.full.image);
    if (!card.thumb) card.fullFailed = true;
  }
  // 快速翻页或退出后才到达的原图也要释放。
  if (card.full && !fullWindow.includes(card)) {
    card.full.dispose();
    card.full = null;
  }
  const tex = card.full || card.thumb;
  card.frontMat.uniforms.uMap.value = tex;
  if (tex) {
    card.imageAspect = tex.image.width / tex.image.height;
    setCardAspect(card, card.frontMat.uniforms.uAspect.value);
  } else {
    card.group.visible = false;
  }
  updatePhotoCaption(card);
}

function loadNextFullPhotos() {
  const needsFull = c => !c.full && !c.fullPending && !c.fullFailed;
  while (fullLoads < 3) {
    // 每次从最新的浏览位置选图，优先于缺失缩略图的补载。
    const card = fullWindow.find(needsFull)
      || photoCards.find(c => c.thumbFailed && !c.thumb && needsFull(c));
    if (!card) return;
    card.fullPending = true;
    fullLoads++;
    loadTexture(fullUrl(card.photoNum)).then(
      tex => { card.full = tex; },
      () => { card.fullFailed = true; }
    ).finally(() => {
      card.fullPending = false;
      fullLoads--;
      syncCardTexture(card);
      loadNextFullPhotos();
    });
  }
}

function updateFullWindow() {
  const previous = fullWindow;
  fullWindow = focusedIndex === -1 ? [] : [0, 1, -1].map(offset =>
    photoCards[(focusedIndex + offset + photoCards.length) % photoCards.length]
  );
  for (const card of previous) {
    if (!fullWindow.includes(card)) syncCardTexture(card);
  }
  // 网络恢复后，重试重新进入预加载范围或被用户点开的照片。
  for (const card of fullWindow) {
    if (card.idx === focusedIndex || !previous.includes(card)) card.fullFailed = false;
  }
  if (fullWindow.length) updatePhotoCaption(fullWindow[0]);
  loadNextFullPhotos();
}

function loadThumbnailsProgressively() {
  let cursor = 0;
  async function worker() {
    while (cursor < photoCards.length) {
      const card = photoCards[cursor++];
      try {
        card.thumb = await loadTexture(thumbUrl(card.photoNum));
      } catch {
        card.thumbFailed = true;
        loadNextFullPhotos();
      }
      syncCardTexture(card);
    }
  }
  for (let w = 0; w < 18; w++) worker();
}

/* =========================================================
 * 5. 指尖交互金色星尘拖尾
 * ========================================================= */
const SPARK_MAX = 140;
const sparkPos = new Float32Array(SPARK_MAX * 3);
const sparkVel = new Float32Array(SPARK_MAX * 3);
const sparkLife = new Float32Array(SPARK_MAX);
let sparkCursor = 0;

const sparkGeo = new THREE.BufferGeometry();
sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
sparkGeo.setAttribute('aLife', new THREE.BufferAttribute(sparkLife, 1));
const sparkMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  uniforms: { uPixelRatio: { value: renderer.getPixelRatio() } },
  vertexShader: /* glsl */ `
    attribute float aLife;
    uniform float uPixelRatio;
    varying float vLife;
    void main() {
      vLife = aLife;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = clamp(aLife * 14.0 * uPixelRatio * (12.0 / max(1.0, -mv.z)), 0.0, 22.0);
    }
  `,
  fragmentShader: /* glsl */ `
    varying float vLife;
    void main() {
      if (vLife <= 0.01) discard;
      float d = length(gl_PointCoord - 0.5);
      if (d > 0.5) discard;
      float g = exp(-d * d * 24.0);
      gl_FragColor = vec4(vec3(1.85, 1.45, 0.72), g * vLife);
    }
  `,
});
const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
sparkPoints.frustumCulled = false;
scene.add(sparkPoints);

const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const tmpVecA = new THREE.Vector3();
const tmpVecB = new THREE.Vector3();

function spawnSparks(clientX, clientY, count = 2) {
  ndc.set((clientX / innerWidth) * 2 - 1, -(clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const origin = raycaster.ray.origin.clone().addScaledVector(raycaster.ray.direction, 9.5);
  for (let i = 0; i < count; i++) {
    const k = sparkCursor;
    sparkCursor = (sparkCursor + 1) % SPARK_MAX;
    sparkPos[k * 3] = origin.x + rand(-0.18, 0.18);
    sparkPos[k * 3 + 1] = origin.y + rand(-0.18, 0.18);
    sparkPos[k * 3 + 2] = origin.z + rand(-0.18, 0.18);
    sparkVel[k * 3] = rand(-0.55, 0.55);
    sparkVel[k * 3 + 1] = rand(0.15, 0.85);
    sparkVel[k * 3 + 2] = rand(-0.55, 0.55);
    sparkLife[k] = 1.0;
  }
}

function spawnStarBurst() {
  const worldStar = starTopper.group.getWorldPosition(tmpVecA);
  for (let i = 0; i < 26; i++) {
    const k = sparkCursor;
    sparkCursor = (sparkCursor + 1) % SPARK_MAX;
    sparkPos[k * 3] = worldStar.x;
    sparkPos[k * 3 + 1] = worldStar.y;
    sparkPos[k * 3 + 2] = worldStar.z;
    const th = rand(0, Math.PI * 2);
    const ph = rand(-1, 1);
    const spd = rand(1.0, 2.8);
    sparkVel[k * 3] = Math.cos(th) * Math.sqrt(1 - ph * ph) * spd;
    sparkVel[k * 3 + 1] = ph * spd;
    sparkVel[k * 3 + 2] = Math.sin(th) * Math.sqrt(1 - ph * ph) * spd;
    sparkLife[k] = 1.0;
  }
}

/* =========================================================
 * 6. 相机轨道控制器（丝滑拖拽旋转 + 双指缩放 + 滚轮缩放 + 惯性）
 * ========================================================= */
function idealDistance() {
  const aspect = innerWidth / innerHeight;
  const halfFov = THREE.MathUtils.degToRad(camera.fov * 0.5);
  // 留出顶部刊头与底部功能栏的优雅留白；手机竖屏自动拉远确保整棵树完整居中入画
  const fitWidth = (4.55 / Math.tan(halfFov)) / Math.min(aspect, 1.0);
  return Math.max(17.4, Math.min(28.5, fitWidth));
}

const camState = {
  azimuth: 0,
  targetAzimuth: 0,
  polar: 0.11,         // 仰角（弧度），0=平视，正值略俯视
  targetPolar: 0.09,
  dist: idealDistance(),
  targetDist: idealDistance(),
  azVel: 0,
  lookY: 0.72,         // 略抬高视点，让树体自然下沉，与顶部 Merry Christmas 刊头留出高级呼吸感
};

function updateCamera(dt) {
  // 未聚焦照片且未拖拽时优雅自转
  if (focusedIndex === -1 && activePointers.size === 0) {
    camState.targetAzimuth += (CONFIG.autoRotateSpeed + camState.azVel) * dt;
    camState.azVel *= Math.pow(0.06, dt);
  }
  const damp = 1.0 - Math.exp(-7.5 * dt);
  camState.azimuth += (camState.targetAzimuth - camState.azimuth) * damp;
  camState.polar += (camState.targetPolar - camState.polar) * damp;
  camState.dist += (camState.targetDist - camState.dist) * damp;

  const cosP = Math.cos(camState.polar);
  camera.position.set(
    Math.sin(camState.azimuth) * cosP * camState.dist,
    camState.lookY + Math.sin(camState.polar) * camState.dist,
    Math.cos(camState.azimuth) * cosP * camState.dist
  );
  camera.lookAt(0, camState.lookY, 0);
}

/* =========================================================
 * 7. 状态机：开场汇聚 / 星尘散开 / 照片飞到眼前 / 圣诞来信
 * ========================================================= */
let opened = false;
let openedAt = -1;
let isGalaxyMode = false;
let morphCurrent = 0.0;
let morphTarget = 0.0;
let cardsReveal = 0.0;
let focusedIndex = -1;
let lastBrowseIndex = -1;
let hasInteracted = false;

const photoHud = $('#photo-hud');
const photoCaptionEl = $('#photo-caption');
const photoIndexEl = $('#photo-index');
const letterModal = $('#letter-modal');
const morphBtn = $('#btn-morph');
const morphLabel = $('#morph-label');
const hintEl = $('#hint');
const bottomUi = $('#ui-bottom');

function syncControls() {
  const browsing = focusedIndex !== -1;
  const reading = !letterModal.classList.contains('hidden');
  document.body.classList.toggle('photo-focused', browsing);
  photoHud.classList.toggle('hidden', !browsing);
  photoHud.toggleAttribute('inert', !browsing);
  letterModal.toggleAttribute('inert', !reading);
  bottomUi.toggleAttribute('inert', !opened || browsing || reading);
  soundBtn.toggleAttribute('inert', !opened || reading);
}

function markInteracted() {
  if (hasInteracted) return;
  hasInteracted = true;
  setTimeout(() => hintEl.classList.add('faded'), 2200);
}

function setGalaxyMode(next) {
  if (focusedIndex !== -1) closePhotoFocus();
  isGalaxyMode = next;
  morphTarget = isGalaxyMode ? 0.0 : 1.0;
  morphBtn.classList.toggle('active', isGalaxyMode);
  morphLabel.textContent = isGalaxyMode ? '汇聚成树' : '星尘散开';
  markInteracted();
}

function focusPhoto(idx) {
  const safe = ((idx % photoCards.length) + photoCards.length) % photoCards.length;
  focusedIndex = safe;
  lastBrowseIndex = safe;
  updateFullWindow();
  photoIndexEl.textContent = `${pad(safe + 1)} / ${pad(photoCards.length)}`;
  syncControls();
  markInteracted();
}

function closePhotoFocus() {
  if (focusedIndex === -1) return;
  focusedIndex = -1;
  updateFullWindow();
  syncControls();
}

function openLetter() {
  closePhotoFocus();
  spawnStarBurst();
  letterModal.classList.remove('hidden');
  syncControls();
  markInteracted();
}

function closeLetter() {
  letterModal.classList.add('hidden');
  syncControls();
}

/* ---------- 指针与触摸交互 ---------- */
const activePointers = new Map();
let dragLastX = 0, dragLastY = 0;
let dragTotalDist = 0;
let swipeStartX = 0;
let pinchStartDist = 0, pinchStartCamDist = 0;
let multiTouch = false;
let lastTapTime = -Infinity;

wrap.addEventListener('pointerdown', (e) => {
  if (!opened || !letterModal.classList.contains('hidden')) return;
  wrap.setPointerCapture(e.pointerId);
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (activePointers.size === 1) {
    multiTouch = false;
    dragLastX = e.clientX;
    dragLastY = e.clientY;
    swipeStartX = e.clientX;
    dragTotalDist = 0;
    camState.azVel = 0;
  } else if (activePointers.size === 2) {
    multiTouch = true;
    lastTapTime = -Infinity;
    camState.azVel = 0;
    const [p1, p2] = [...activePointers.values()];
    pinchStartDist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
    pinchStartCamDist = camState.targetDist;
  }
});

wrap.addEventListener('pointermove', (e) => {
  if (!activePointers.has(e.pointerId)) return;
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (activePointers.size === 1) {
    // 缩放时先松开一根手指，剩下的一根不再触发拖动或轻点。
    if (multiTouch) return;
    const dx = e.clientX - dragLastX;
    const dy = e.clientY - dragLastY;
    dragLastX = e.clientX;
    dragLastY = e.clientY;
    dragTotalDist += Math.hypot(dx, dy);

    if (focusedIndex === -1) {
      const rotStep = -dx * 0.0056;
      camState.targetAzimuth += rotStep;
      camState.azVel = clamp(rotStep * 42, -2.6, 2.6);
      camState.targetPolar = clamp(camState.targetPolar + dy * 0.0038, -0.18, 0.56);
      if (dragTotalDist > 6) {
        spawnSparks(e.clientX, e.clientY, 1);
        markInteracted();
      }
    }
  } else if (activePointers.size === 2 && focusedIndex === -1) {
    const [p1, p2] = [...activePointers.values()];
    const cur = Math.hypot(p1.x - p2.x, p1.y - p2.y);
    if (pinchStartDist > 10 && cur > 0) {
      const scale = pinchStartDist / cur;
      camState.targetDist = clamp(pinchStartCamDist * scale, 8.2, 29.0);
      markInteracted();
    }
  }
});

function handlePointerUp(e) {
  if (!activePointers.delete(e.pointerId) || multiTouch || !opened) return;

  // 聚焦照片态：支持左右滑动切图，轻点空白关闭
  if (focusedIndex !== -1) {
    const swipeDx = e.clientX - swipeStartX;
    if (Math.abs(swipeDx) > 48) {
      focusPhoto(focusedIndex + (swipeDx < 0 ? 1 : -1));
      return;
    }
    if (dragTotalDist < 12) {
      // 点击照片以外区域返回圣诞树
      ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const card = photoCards[focusedIndex];
      if (!card.group.visible || !raycaster.intersectObject(card.frontMesh, false).length) {
        closePhotoFocus();
      }
    }
    return;
  }

  // 普通浏览态：轻点判定（星星 > 照片 > 双击切换星尘散开）
  if (dragTotalDist < 12) {
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);

    const starHits = raycaster.intersectObject(starTopper.hitSphere, false);
    if (starHits.length > 0 && morphCurrent > 0.5) {
      openLetter();
      return;
    }

    const cardHit = raycaster.intersectObjects(cardHitMeshes, false)
      .find(hit => hit.object.parent.visible);
    if (cardHit) {
      const hitIdx = cardHit.object.userData.cardIndex;
      spawnSparks(e.clientX, e.clientY, 10);
      focusPhoto(hitIdx);
      return;
    }

    // 双击背景：一键星尘散开 / 汇聚成树
    const now = performance.now();
    if (now - lastTapTime < 320) {
      setGalaxyMode(!isGalaxyMode);
      lastTapTime = -Infinity;
    } else {
      lastTapTime = now;
      spawnSparks(e.clientX, e.clientY, 6);
    }
  }
}

function cancelPointer(e) {
  if (!activePointers.delete(e.pointerId)) return;
  camState.azVel = 0;
  lastTapTime = -Infinity;
}

wrap.addEventListener('pointerup', handlePointerUp);
wrap.addEventListener('pointercancel', cancelPointer);
wrap.addEventListener('lostpointercapture', cancelPointer);

wrap.addEventListener('wheel', (e) => {
  if (!opened || focusedIndex !== -1) return;
  e.preventDefault();
  camState.targetDist = clamp(camState.targetDist + e.deltaY * 0.012, 8.2, 28.0);
  markInteracted();
}, { passive: false });

/* ---------- 按钮与键盘绑定 ---------- */
morphBtn.addEventListener('click', () => setGalaxyMode(!isGalaxyMode));
$('#btn-memory').addEventListener('click', () => {
  const next = lastBrowseIndex === -1 ? 0 : (lastBrowseIndex + 1) % photoCards.length;
  focusPhoto(next);
});
$('#btn-letter').addEventListener('click', openLetter);
$('#photo-close').addEventListener('click', closePhotoFocus);
$('#photo-prev').addEventListener('click', () => focusPhoto(focusedIndex - 1));
$('#photo-next').addEventListener('click', () => focusPhoto(focusedIndex + 1));
$('#letter-close').addEventListener('click', closeLetter);
letterModal.querySelector('.modal-backdrop').addEventListener('click', closeLetter);

addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closePhotoFocus();
    closeLetter();
  } else if (focusedIndex !== -1) {
    if (e.key === 'ArrowLeft') focusPhoto(focusedIndex - 1);
    if (e.key === 'ArrowRight') focusPhoto(focusedIndex + 1);
  }
});

/* =========================================================
 * 8. 音频系统（优先播放 music/bgm.mp3；无文件时自动演奏轻柔八音盒圣诞旋律）
 * ========================================================= */
const bgm = $('#bgm');
const soundBtn = $('#sound-btn');
bgm.src = CONFIG.music;
bgm.volume = 0.82;
let audioMuted = true;
let useMusicBox = false;
let audioCtx = null;
let musicBoxTimer = null;
let noteIndex = 0;

// 轻柔慢板《平安夜》八音盒音符序列 [频率Hz, 时长秒]
const SILENT_NIGHT = [
  [392.0, 0.9], [440.0, 0.3], [392.0, 0.6], [329.63, 1.5],
  [392.0, 0.9], [440.0, 0.3], [392.0, 0.6], [329.63, 1.5],
  [587.33, 1.1], [587.33, 0.55], [493.88, 1.55],
  [523.25, 1.1], [523.25, 0.55], [392.0, 1.55],
  [440.0, 1.1], [440.0, 0.55], [523.25, 0.85], [493.88, 0.32], [440.0, 0.58],
  [392.0, 0.88], [440.0, 0.32], [392.0, 0.58], [329.63, 1.55],
  [587.33, 1.1], [587.33, 0.55], [659.25, 0.85], [587.33, 0.32], [493.88, 0.58],
  [523.25, 1.55], [659.25, 1.55],
  [523.25, 0.85], [392.0, 0.55], [329.63, 0.6],
  [392.0, 0.85], [349.23, 0.35], [293.66, 0.6], [261.63, 2.2],
];

function playCelestaNote(freq) {
  if (!audioCtx || audioMuted) return;
  const now = audioCtx.currentTime;
  const osc1 = audioCtx.createOscillator();
  const osc2 = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();

  osc1.type = 'sine';
  osc2.type = 'triangle';
  osc1.frequency.setValueAtTime(freq, now);
  osc2.frequency.setValueAtTime(freq * 2, now); // 八度晶莹泛音

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(2400, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.065, now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.3);

  const overtoneGain = audioCtx.createGain();
  overtoneGain.gain.value = 0.16;

  osc1.connect(filter);
  osc2.connect(overtoneGain);
  overtoneGain.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);

  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + 2.4);
  osc2.stop(now + 2.4);
}

function scheduleNextNote() {
  if (audioMuted || !useMusicBox) return;
  const [freq, dur] = SILENT_NIGHT[noteIndex % SILENT_NIGHT.length];
  noteIndex++;
  playCelestaNote(freq);
  musicBoxTimer = setTimeout(scheduleNextNote, dur * 1000);
}

function startMusicBox() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return setAudioMuted(true);
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => setAudioMuted(true));
  clearTimeout(musicBoxTimer);
  scheduleNextNote();
}

function setAudioMuted(muted) {
  audioMuted = muted;
  soundBtn.classList.toggle('muted', audioMuted);
  soundBtn.setAttribute('aria-label', muted ? '播放音乐' : '暂停音乐');
  if (muted) {
    bgm.pause();
    clearTimeout(musicBoxTimer);
    if (audioCtx?.state === 'running') audioCtx.suspend();
    return;
  }
  if (useMusicBox) return startMusicBox();

  // 直接在点击事件中播放，暂停后继续原进度，避免重新下载。
  bgm.play().catch(error => {
    if (audioMuted || error.name === 'AbortError') return;
    if (error.name === 'NotAllowedError') return setAudioMuted(true);
    useMusicBox = true;
    startMusicBox();
  });
}

soundBtn.addEventListener('click', () => setAudioMuted(!audioMuted));

/* =========================================================
 * 9. 开场仪式感：从银河星海汇聚成黑金圣诞树
 * ========================================================= */
const introEl = $('#intro');

function openGift(instant = false) {
  if (opened) return;
  opened = true;
  openedAt = performance.now();
  introEl.classList.add('leaving');
  introEl.setAttribute('inert', '');
  document.body.classList.add('opened');
  syncControls();
  morphTarget = 1.0;

  if (instant) {
    introEl.style.display = 'none';
    morphCurrent = 1.0;
    cardsReveal = 1.0;
    openedAt = -1e9;
  }
  setAudioMuted(instant);
}

$('#intro-open').addEventListener('click', () => openGift(false));
introEl.addEventListener('click', (e) => {
  if (e.target === introEl) openGift(false);
});

/* =========================================================
 * 10. 主动画循环
 * ========================================================= */
const clock = new THREE.Timer();
clock.connect(document);
const camForward = new THREE.Vector3();
const camUp = new THREE.Vector3();
const focusWorldPos = new THREE.Vector3();
const focusLocalPos = new THREE.Vector3();
const focusLocalQuat = new THREE.Quaternion();
const invTreeQuat = new THREE.Quaternion();
const cardWorldPos = new THREE.Vector3();
const toCamVec = new THREE.Vector3();
const restPos = new THREE.Vector3();
const restQuat = new THREE.Quaternion();

function animate() {
  requestAnimationFrame(animate);
  clock.update();
  const dt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.getElapsed();

  // 平滑过渡：银河 <-> 圣诞树（基于真实时钟推进，低帧率设备也能按时完整绽放）
  const morphSpeed = opened ? 1.25 : 0.6;
  morphCurrent += (morphTarget - morphCurrent) * (1.0 - Math.exp(-morphSpeed * dt * 2.2));
  if (opened) {
    cardsReveal = clamp((performance.now() - openedAt - 450) / 2100, 0.0, 1.0);
  }

  treeParticles.mat.uniforms.uTime.value = elapsed;
  treeParticles.mat.uniforms.uMorph.value = morphCurrent;
  ambientDust.mat.uniforms.uTime.value = elapsed;

  // 树顶 3D 晶钻星芒旋转与呼吸
  const starScale = Math.pow(clamp((morphCurrent - 0.35) / 0.65, 0, 1), 1.4);
  starTopper.group.scale.setScalar(Math.max(0.001, starScale));
  starTopper.group.visible = starScale > 0.01;
  starTopper.mainStar.rotation.y = elapsed * 0.55;
  starTopper.subStar.rotation.y = -elapsed * 0.4;
  starTopper.ring.rotation.z = elapsed * 0.35;
  starTopper.starMat.uniforms.uTime.value = elapsed;
  const flarePulse = 2.05 + Math.sin(elapsed * 2.2) * 0.25;
  starTopper.flare.scale.set(flarePulse, flarePulse, 1);

  updateCamera(dt);

  // 计算聚焦照片的目标空间位姿（悬停于镜头正前方黄金位置）
  const focusDist = Math.min(4.2, camState.dist * 0.36);
  const visH = 2 * focusDist * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  const visW = visH * camera.aspect;
  camera.getWorldDirection(camForward);
  camUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
  focusWorldPos
    .copy(camera.position)
    .addScaledVector(camForward, focusDist)
    .addScaledVector(camUp, visH * 0.035);

  treeGroup.updateMatrixWorld();
  invTreeQuat.copy(treeGroup.quaternion).invert();
  focusLocalPos.copy(focusWorldPos);
  treeGroup.worldToLocal(focusLocalPos);
  focusLocalQuat.copy(invTreeQuat).multiply(camera.quaternion);

  // 更新 70 张悬浮回忆卡片位置、景深层次与 3D 飞出放大动画
  const cardLerp = 1.0 - Math.exp(-11.0 * dt);
  for (let i = 0; i < photoCards.length; i++) {
    const c = photoCards[i];
    const isFocused = i === focusedIndex;
    c.focusAmount += ((isFocused ? 1 : 0) - c.focusAmount) * cardLerp;

    // 卡片在树上 / 星海中的静息位姿（星海模式下轻柔面向镜头，方便欣赏每一张回忆）
    restPos.lerpVectors(c.galaxyPos, c.treePos, morphCurrent);
    restPos.y += Math.sin(elapsed * 1.15 + c.floatPhase) * 0.045;
    restQuat.slerpQuaternions(focusLocalQuat, c.treeQuat, morphCurrent);

    if (c.focusAmount > 0.002) {
      // 平滑飞至相机前并按屏幕比例自适应缩放
      c.group.position.lerpVectors(restPos, focusLocalPos, c.focusAmount);
      c.group.quaternion.slerpQuaternions(restQuat, focusLocalQuat, c.focusAmount);

      const maxW = visW * (camera.aspect < 0.8 ? 0.80 : 0.56);
      const maxH = visH * (camera.aspect < 0.8 ? 0.54 : 0.62);
      // 树上居中裁切，飞近时平滑展开到照片的真实宽高比。
      const fitH = Math.min(maxH, maxW / c.imageAspect);
      const height = THREE.MathUtils.lerp(c.h, fitH, c.focusAmount);
      const width = THREE.MathUtils.lerp(c.w, fitH * c.imageAspect, c.focusAmount);
      c.group.scale.set(width / c.w, height / c.h, height / c.h);
      setCardAspect(c, width / height);

      // 聚焦超过一半时置顶渲染，绝不被前景粒子遮挡
      const onTop = c.focusAmount > 0.45;
      c.frontMesh.renderOrder = onTop ? 50 : 0;
      c.frontMat.depthTest = !onTop;
    } else {
      c.group.position.copy(restPos);
      c.group.quaternion.copy(restQuat);
      c.group.scale.setScalar(1.0);
      if (c.frontMat.uniforms.uAspect.value !== c.cardAspect) setCardAspect(c, c.cardAspect);
      c.frontMesh.renderOrder = 0;
      c.frontMat.depthTest = true;
    }

    // 拆开后依次绽放，树背面自然微暗营造纵深，聚焦时恢复通透真彩
    const appear = clamp((cardsReveal - c.appearDelay) / 0.35, 0, 1);
    const dimOther = focusedIndex !== -1 && !isFocused ? 0.28 : 1.0;

    c.group.getWorldPosition(cardWorldPos);
    toCamVec.subVectors(camera.position, cardWorldPos);
    const depthFactor = clamp(1.15 - toCamVec.length() / (camState.dist * 1.38), 0.38, 1.0);

    const opacity = appear * dimOther;
    c.frontMat.uniforms.uOpacity.value = isFocused ? 1.0 : opacity;
    c.backMat.uniforms.uOpacity.value = isFocused ? 0.0 : opacity * 0.52;
    c.frontMat.uniforms.uBright.value = isFocused ? 0.84 : (0.58 + 0.24 * depthFactor);
    c.frontMat.uniforms.uFocus.value = c.focusAmount;
    c.frontMat.uniforms.uTime.value = elapsed;
    c.group.visible = !!c.frontMat.uniforms.uMap.value && (isFocused || opacity > 0.01);
  }

  // 更新交互金色拖尾星尘
  let sparkDirty = false;
  for (let i = 0; i < SPARK_MAX; i++) {
    if (sparkLife[i] > 0) {
      sparkLife[i] = Math.max(0, sparkLife[i] - dt * 1.15);
      sparkPos[i * 3] += sparkVel[i * 3] * dt;
      sparkPos[i * 3 + 1] += sparkVel[i * 3 + 1] * dt;
      sparkPos[i * 3 + 2] += sparkVel[i * 3 + 2] * dt;
      sparkVel[i * 3] *= 0.96;
      sparkVel[i * 3 + 1] *= 0.96;
      sparkVel[i * 3 + 2] *= 0.96;
      sparkDirty = true;
    }
  }
  if (sparkDirty) {
    sparkGeo.attributes.position.needsUpdate = true;
    sparkGeo.attributes.aLife.needsUpdate = true;
  }

  composer.render(dt);
}

/* ---------- 窗口尺寸自适应 ---------- */
addEventListener('resize', () => {
  const w = innerWidth, h = innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const dpr = Math.min(devicePixelRatio || 1, maxDpr);
  if (renderer.getPixelRatio() !== dpr) {
    renderer.setPixelRatio(dpr);
    composer.setPixelRatio(dpr);
  }
  renderer.setSize(w, h);
  composer.setSize(w, h);
  treeParticles.mat.uniforms.uPixelRatio.value = dpr;
  ambientDust.mat.uniforms.uPixelRatio.value = dpr;
  sparkMat.uniforms.uPixelRatio.value = dpr;
  camState.targetDist = idealDistance();
});

loadThumbnailsProgressively();

/* ---------- 调试预览快捷参数（不影响正常使用） ---------- */
const params = new URLSearchParams(location.search);
if (params.has('open')) {
  openGift(true);
  if (params.has('galaxy')) {
    setGalaxyMode(true);
    morphCurrent = 0.0;
  }
  if (params.has('photo')) {
    const idx = Number(params.get('photo'));
    focusPhoto(Number.isSafeInteger(idx) ? idx : 0);
    photoCards[focusedIndex].focusAmount = 1.0;
  }
  if (params.has('letter')) {
    openLetter();
  }
}

animate();
