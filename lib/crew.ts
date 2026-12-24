import * as THREE from "three";
import { SILHOUETTE } from "./silhouette-path";

/**
 * The crew. Every member shares the head and shoulders traced from the photo;
 * only the pose and the tool of the trade change. Units: 100 = photo width, 345 = full height.
 */
export type Role = "lead" | "engineering" | "sales" | "operations" | "marketing";

const W = 220;
const H = 352;
const SCALE = 3;
export const FIGURE = { width: (W / 345) * 1.84, height: (H / 345) * 1.84 };

type P = [number, number];

function draw(role: Role) {
  const c = document.createElement("canvas");
  c.width = W * SCALE;
  c.height = H * SCALE;
  const g = c.getContext("2d")!;
  g.setTransform(SCALE, 0, 0, SCALE, (W / 2 - 51) * SCALE, 4 * SCALE);
  g.lineCap = g.lineJoin = "round";
  g.fillStyle = g.strokeStyle = "#000";

  const poly = (pts: P[]) => {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fill();
  };
  const limb = (width: number, ...pts: P[]) => {
    g.lineWidth = width;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  };

  // Head and shoulders, from the photo
  const trace = [...SILHOUETTE.matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map((m) => [+m[1], +m[2]] as P).filter((p) => p[1] < 72);
  poly(trace);

  // Legs and shoes
  limb(25, [39, 195], [35, 262], [32, 326]);
  limb(25, [63, 195], [68, 262], [72, 326]);
  poly([[22, 326], [44, 326], [44, 341], [14, 341], [15, 335]]);
  poly([[60, 326], [83, 326], [90, 335], [91, 341], [60, 341]]);

  // Jacket
  const long = role === "lead";
  poly(
    long
      ? [[14, 68], [20, 130], [21, 170], [11, 268], [48, 272], [51, 215], [54, 272], [92, 268], [81, 170], [82, 130], [88, 68]]
      : [[14, 68], [20, 130], [22, 170], [20, 212], [82, 212], [80, 170], [82, 130], [88, 68]],
  );

  const restL = () => limb(17, [21, 78], [11, 132], [13, 184]);
  const restR = () => limb(17, [81, 78], [92, 132], [90, 184]);

  if (role === "lead") {
    limb(18, [21, 78], [3, 134], [24, 174]);
    limb(18, [81, 78], [100, 134], [79, 174]);
  }
  if (role === "engineering") {
    limb(17, [21, 78], [6, 130], [28, 146]);
    limb(17, [81, 78], [97, 130], [74, 146]);
    poly([[12, 146], [90, 146], [94, 153], [8, 153]]);
    g.fillStyle = "#fff";
    poly([[17, 100], [85, 100], [89, 146], [13, 146]]);
    g.fillStyle = "#000";
    poly([[20, 103], [82, 103], [85, 143], [17, 143]]);
  }
  if (role === "sales") {
    limb(17, [81, 78], [111, 98], [77, 42]); // phone to the ear
    poly([[66, 20], [75, 18], [80, 48], [71, 50]]);
    restL();
    limb(3.5, [6, 204], [6, 196], [22, 196], [22, 204]);
    poly([[-18, 204], [46, 204], [46, 246], [-18, 246]]);
  }
  if (role === "operations") {
    limb(17, [21, 78], [4, 128], [34, 150]);
    restR();
    g.save();
    g.translate(30, 132);
    g.rotate(-0.22);
    poly([[-20, -28], [18, -28], [18, 28], [-20, 28]]);
    poly([[-8, -34], [6, -34], [6, -26], [-8, -26]]);
    g.restore();
    g.lineWidth = 5; // headset
    g.beginPath();
    g.arc(51, 24, 23, Math.PI, 0);
    g.stroke();
    poly([[26, 20], [35, 20], [35, 38], [26, 38]]);
    poly([[67, 20], [76, 20], [76, 38], [67, 38]]);
    limb(3.4, [29, 36], [25, 50], [36, 54]);
  }
  if (role === "marketing") {
    restL();
    limb(17, [81, 78], [108, 92], [97, 52]);
    poly([[74, 38], [92, 34], [131, 10], [137, 66], [94, 50], [75, 47]]);
    limb(7, [94, 46], [97, 62]);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  return t;
}

export function figure(role: Role, shared: Record<string, THREE.IUniform>, keep: <T extends { dispose(): void }>(x: T) => T) {
  const uniforms = { ...shared, uMap: { value: keep(draw(role)) }, uAlpha: { value: 1 }, uRim: { value: 1 }, uTexel: { value: new THREE.Vector2(1 / W, 1 / H) } };
  const mesh = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(FIGURE.width, FIGURE.height).translate(0, FIGURE.height / 2 - 0.03, 0)),
    keep(
      new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: /* glsl */ `
          precision highp float; varying vec2 vUv; uniform sampler2D uMap; uniform vec2 uTexel; uniform float uAlpha, uRim, uTime, uDawn;
          void main(){
            vec4 t = texture2D(uMap, vUv);
            if (t.a < .01) discard;
            float near = 0., wide = 0.;
            for (int i=0;i<12;i++){ float a = float(i)*.5236; vec2 o = vec2(cos(a), sin(a))*uTexel;
              near += texture2D(uMap, vUv+o*1.0).a; wide += texture2D(uMap, vUv+o*4.2).a; }
            float rim = 1. - near/12., soft = 1. - wide/12.;
            vec3 light = mix(vec3(1.,.84,.76), vec3(1.,.60,.42), uDawn);
            vec3 col = vec3(.010,.012,.017);
            col += light*(smoothstep(.02,.40,rim)*.95 + soft*soft*.55)*uRim*mix(.55,1.,smoothstep(0.,.45,vUv.y));
            col += vec3(.55,.78,1.)*t.r*1.1;
            gl_FragColor = vec4(col, t.a*uAlpha);
          }`,
      }),
    ),
  );
  return { mesh, uniforms };
}
