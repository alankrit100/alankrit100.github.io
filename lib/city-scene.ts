import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { figure, type Role } from "./crew";
import { focus, GATES, type Flight } from "./focus";
import { sound } from "./sound";
import { buildDrone, display } from "./drone";

/**
 * One night, one flight. The visitor looks through an FPV drone while the city streams past, so the
 * flight never stops when scrolling does. Height, speed, tilt and light are keyed to the page sections.
 */

type V = [number, number, number];
type Key = {
  at: string; edge: number;
  /** height above the street, where the nose points (up/down, left/right) and bank angle, in radians */
  y: number; pitch: number; yaw: number; roll: number;
  fov: number; speed: number; dawn: number; cold: number;
};

/** The world repeats after this many metres; every spacing on the street divides it. */
const LOOP = 600;
/** Part of the opening where the drone reaches the lens and we switch to its camera. */
const CUT = 0.64;
/** Height of the rooftop he is standing on at sunrise. */
const ROOF = 126;

const KEYS: Key[] = [
  { at: "top", edge: CUT, y: 3, pitch: 0.16, yaw: 0, roll: 0, fov: 88, speed: 26, dawn: 0, cold: 0 },
  { at: "top", edge: 1, y: 24, pitch: 0.04, yaw: 0, roll: 0.1, fov: 84, speed: 40, dawn: 0, cold: 0 },
  { at: "work", edge: 0, y: 40, pitch: -0.08, yaw: 0.06, roll: -0.14, fov: 82, speed: 40, dawn: 0, cold: 0 },
  { at: "work", edge: 0.5, y: 27, pitch: 0, yaw: -0.06, roll: 0.12, fov: 82, speed: 36, dawn: 0, cold: 0 },
  { at: "work", edge: 1, y: 44, pitch: -0.12, yaw: 0, roll: 0, fov: 84, speed: 36, dawn: 0, cold: 0.2 },
  { at: "kattalan", edge: -0.3, y: 34, pitch: -0.95, yaw: 0.2, roll: 1.1, fov: 92, speed: 24, dawn: 0, cold: 0.7 },
  { at: "kattalan", edge: 0, y: 0.34, pitch: 0.1, yaw: 0.1, roll: 0.36, fov: 76, speed: 0, dawn: 0, cold: 1 },
  { at: "kattalan", edge: 1, y: 0.34, pitch: 0.12, yaw: -0.06, roll: 0.3, fov: 72, speed: 0, dawn: 0, cold: 1 },
  { at: "experience", edge: 0.2, y: 26, pitch: 0.06, yaw: 0, roll: -0.08, fov: 84, speed: 34, dawn: 0.15, cold: 0.2 },
  { at: "experience", edge: 0.8, y: 84, pitch: -0.12, yaw: 0, roll: 0.06, fov: 80, speed: 40, dawn: 0.65, cold: 0 },
  { at: "contact", edge: 0, y: ROOF + 9, pitch: -0.1, yaw: 0, roll: 0, fov: 66, speed: 34, dawn: 0.95, cold: 0 },
  { at: "contact", edge: 1, y: ROOF + 0.92, pitch: -0.085, yaw: 0, roll: 0, fov: 40, speed: 0, dawn: 1, cold: 0 },
];

/** Middle of a point in the crew drawings, in metres from the figure's feet. */
const onFigure = (x: number, y: number) => ({ px: ((x - 51) / 345) * 1.84, py: 1.847 - ((y + 4) / 345) * 1.84 });
const PROPS: Record<string, { px: number; py: number }> = {
  engineering: onFigure(51, 123),
  sales: onFigure(14, 225),
  operations: onFigure(30, 131),
  marketing: onFigure(122, 38),
  me: onFigure(51, 40),
};

const CREW: { role: Role; x: number; z: number }[] = [
  { role: "engineering", x: -1.86, z: 0.05 },
  { role: "sales", x: -0.98, z: 0.65 },
  { role: "operations", x: 0.98, z: 0.65 },
  { role: "marketing", x: 1.86, z: 0.05 },
];

const BILLBOARDS: [string, string][] = [
  ["VEYP", "Founded and built"],
  ["300+ a day", "WhatsApp AI support"],
  ["700+ orders", "Two campuses, 25 days"],
  ["-95% cost", "Telegram Quant Engine"],
];

const FOG = /* glsl */ `
  vec3 fogColor(float y){
    vec3 night = vec3(.040,.066,.115) + mix(vec3(.115,.050,.040), vec3(.02,.03,.05), uCold)*exp(-max(y,0.)/26.);
    return mix(night, vec3(.66,.36,.32), uDawn);
  }
  float fogAmount(float d){ return 1. - exp(-pow(d*mix(.0050,.0030,uDawn), 1.45)); }`;

const SKY_FRAG = /* glsl */ `
  precision highp float;
  varying vec3 vDir;
  uniform float uTime, uDawn, uCold, uIgnite;
  uniform vec3 uDisc;
  float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*noise(p); p=p*2.03+vec2(17.1,9.2); a*=.5; } return s; }
  void main(){
    vec3 d = normalize(vDir);
    float h = max(d.y, 0.);
    vec3 nightLow = vec3(.050,.082,.142), nightHigh = vec3(.010,.017,.034);
    vec3 dawnLow = vec3(.70,.38,.32), dawnHigh = vec3(.13,.17,.33);
    vec3 col = mix(mix(nightLow, dawnLow, uDawn), mix(nightHigh, dawnHigh, uDawn), pow(smoothstep(0., .62, h), .6));
    vec2 cuv = d.xz/(d.y+.22)*1.15 + vec2(uTime*.012, uTime*.006);
    float c = fbm(cuv + fbm(cuv*1.7)*.8);
    float clouds = smoothstep(.32,.82,c);
    col += clouds * mix(vec3(.030,.045,.070), vec3(.30,.13,.11), uDawn) * smoothstep(0.,.12,d.y);
    // the light on the clouds: search beam at night, sun at dawn
    float ang = acos(clamp(dot(d, uDisc), -1., 1.));
    float edge = .125 + (c-.5)*.02;
    float disc = smoothstep(edge, edge-.012, ang);
    float halo = exp(-ang*4.2);
    vec3 sun = vec3(1.,.66,.46);
    float on = smoothstep(.35, 1., uDawn);
    col += sun * on * (disc*(.42+.30*c) + halo*.24 + halo*clouds*.20);
    col += (hash(gl_FragCoord.xy + fract(uTime))-.5)/180.;
    gl_FragColor = vec4(col, 1.);
  }`;

const BUILDING_VERT = /* glsl */ `
  attribute float aSeed; uniform float uTravel;
  varying vec3 vWorld, vLocal, vN, vObj; varying float vSeed; varying vec3 vSize;
  void main(){
    float cz = instanceMatrix[3].z;
    float shift = mod(cz + uTravel, ${LOOP}.) - ${LOOP - 60}. - cz;
    vec4 w = instanceMatrix * vec4(position, 1.);
    vLocal = w.xyz; vObj = position;
    vSize = vec3(instanceMatrix[0].x, instanceMatrix[1].y, instanceMatrix[2].z);
    w.z += shift;
    vWorld = w.xyz; vSeed = aSeed; vN = normal;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

/** Windows are little rooms: each one is ray-cast behind the glass, so they shift as you fly past. */
const BUILDING_FRAG = /* glsl */ `
  precision highp float;
  varying vec3 vWorld, vLocal, vN, vObj; varying float vSeed; varying vec3 vSize;
  uniform float uTime, uDawn, uCold; uniform vec3 uDisc;
  float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
  ${FOG}
  void main(){
    vec3 toP = vWorld - cameraPosition;
    float dist = length(toP);
    vec3 V = toP/dist;
    float kind = fract(vSeed*7.31);
    vec3 wall = mix(vec3(.020,.026,.038), vec3(.036,.036,.044), fract(vSeed*3.7));
    vec3 skyRef = mix(vec3(.045,.075,.125), vec3(.62,.36,.34), uDawn);
    vec3 col = wall;
    if (abs(vN.y) < .5) {
      bool side = abs(vN.x) > .5;
      float along = side ? vLocal.z : vLocal.x;
      vec2 size = kind < .4 ? vec2(2.6,3.4) : kind < .75 ? vec2(1.7,3.4) : vec2(4.6,3.4);
      vec2 cell = vec2(along, vLocal.y)/size, id = floor(cell), f = fract(cell);
      vec2 fw = fwidth(cell);
      vec2 pad = kind < .4 ? vec2(.17,.20) : kind < .75 ? vec2(.045,.09) : vec2(.02,.26);
      vec2 a = smoothstep(pad-fw, pad+fw, f)*smoothstep(1.-pad+fw, 1.-pad-fw, f);
      float win = a.x*a.y;
      float detail = 1. - smoothstep(.30, 1., max(fw.x, fw.y));
      float r = hash(id + vSeed*97.), r2 = hash(id*1.71 + vSeed*13.), r3 = hash(id*2.3 + vSeed*41.);
      float busy = step(.80, hash(vec2(id.y, vSeed*31.)));
      float lit = step(mix(.66,.30,busy) + uCold*.16 + uDawn*.12, r);
      // the room behind the glass
      vec3 d = vec3(side ? V.z : V.x, V.y, max(-dot(V, vN), .02));
      vec3 room = vec3(size, 4.2);
      vec3 p0 = vec3(f*size, 0.);
      vec3 t3 = (step(0., d)*room - p0)/(d + sign(d+1e-5)*1e-5);
      float t = min(t3.x, min(t3.y, t3.z));
      vec3 q = p0 + d*t;
      float shade = t == t3.y ? (d.y > 0. ? 1.25 : .34) : t == t3.z ? .74 : .52;
      shade *= mix(1., .62, q.z/room.z);
      if (t == t3.z) shade *= .55 + .45*step(.42, hash(floor(vec2(q.x*1.6, q.y*1.1)) + id*3.1));      // shelves, screens
      shade *= .35 + .65*smoothstep(.0, .5, q.y/room.y);
      float lampSpot = exp(-12.*length((q.xz/room.xz - vec2(.5,.45))))*step(0.,d.y)*float(t == t3.y);
      vec3 tint = r2 < .52 ? vec3(1.,.70,.40) : r2 < .82 ? vec3(1.,.90,.74) : vec3(.58,.80,1.);
      tint = mix(tint, vec3(.46,.62,.82), uCold*.75);
      float blind = mix(1., .30, step(1. - r3*.75, f.y)*step(.45, r2));
      vec3 inside = tint*(shade*.62 + lampSpot*2.4)*blind*(.45 + .75*fract(r*17.));
      inside = mix(tint*.24, inside, smoothstep(170., 60., dist));
      float fres = pow(1. - max(-dot(V, vN), 0.), 4.);
      vec3 pane = mix(vec3(.010,.015,.024) + skyRef*.16, inside, lit) + skyRef*fres*.75;
      vec3 far = mix(wall, tint*.42, .20 + .18*busy*(1.-uDawn*.4));
      col = mix(far, mix(wall*(.8+.4*step(.5,fract(cell.y*.25))), pane, win), detail);
      // shopfronts at street level
      float shop = step(vLocal.y, 4.2)*step(.35, hash(vec2(floor(along/6.), vSeed*13.)));
      vec3 sc = kind < .5 ? vec3(1.,.52,.30) : vec3(.40,.78,.95);
      float bay = fract(along/1.5), goods = hash(vec2(floor(along/.5), floor(vLocal.y/.7)) + vSeed*5.);
      sc *= mix(.55, step(.05,bay)*step(bay,.95)*(vLocal.y > 3.1 ? .95 : .30 + .55*goods), detail);
      col += sc*shop*.75*(1.-uCold*.85)*(1.-uDawn*.7)*smoothstep(.3,1.,vLocal.y)*smoothstep(4.2,3.6,vLocal.y);
      // light strips running up the corners of a few towers
      vec2 corner = (.5 - abs(vec2(side ? vObj.z : vObj.x, vObj.y)))*vec2(side ? vSize.z : vSize.x, vSize.y);
      if (vSize.y > 42. && fract(vSeed*19.) > .72) {
        float strip = smoothstep(.28,.10,corner.x) + smoothstep(.45,.2,corner.y);
        col += (kind < .5 ? vec3(1.,.30,.14) : vec3(.35,.72,1.))*strip*1.15*(1.-uCold*.9)*(1.-uDawn*.8);
      }
      col += vec3(1.,.55,.42)*max(dot(vN,uDisc),0.)*.35*uDawn;
    } else {
      vec2 g2 = abs(fract(vLocal.xz*.22)-.5);
      col = wall*.7 + vec3(.02,.028,.04)*step(.40, max(g2.x,g2.y)) + skyRef*.10;
    }
    col += mix(vec3(.34,.15,.08), vec3(.07,.11,.17), uCold)*exp(-max(vWorld.y,0.)/6.)*.34*(1.-uDawn*.8);
    gl_FragColor = vec4(mix(col, fogColor(vWorld.y), fogAmount(dist)), 1.);
  }`;

const ROAD_FRAG = /* glsl */ `
  precision highp float; varying vec3 vWorld;
  uniform float uTime, uTravel, uDawn, uCold, uGlare;
  float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
  // wraps every 96 cells, which is exactly one loop of the road
  float cellHash(vec2 i){ return hash(vec2(i.x, mod(i.y, 96.))); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(cellHash(i),cellHash(i+vec2(1,0)),f.x), mix(cellHash(i+vec2(0,1)),cellHash(i+vec2(1,1)),f.x), f.y); }
  ${FOG}
  void main(){
    float x = vWorld.x, z = vWorld.z - uTravel;            // z is fixed to the tarmac
    float dist = length(vWorld - cameraPosition);
    float road = smoothstep(8.8, 8.6, abs(x));
    float wet = smoothstep(.38,.75, noise(vec2(x*.55, z*.16)));
    vec3 col = mix(vec3(.030,.034,.042), vec3(.020,.024,.032) + .012*wet, road);
    float fx = fwidth(x);
    float dash = smoothstep(.07+fx,.07,abs(abs(x)-4.2)) * step(.5, fract(z/10.));
    float centre = smoothstep(.05+fx,.05,abs(abs(x)-.14));
    float side = smoothstep(.06+fx,.06,abs(abs(x)-7.8));
    float fade = exp(-dist/70.);
    col += (dash*vec3(.34) + side*vec3(.22) + centre*vec3(.42,.29,.08))*fade*road;
    // lamps every 30 m, both sides, smeared by the wet road
    float lampZ = pow(.5+.5*cos(z*.20944), 3.);
    float lampX = exp(-pow(abs(x)-7.,2.)/9.);
    vec3 lamp = mix(vec3(.66,.36,.20), vec3(.16,.25,.37), uCold);
    col += lamp*lampX*lampZ*(.30+.55*wet)*(1.-uDawn*.8);
    // floodlights behind the line-up
    float gz = vWorld.z + 5.;
    col += vec3(1.,.80,.66)*uGlare*exp(-pow(x/(1.6+max(gz,0.)*.45),2.))*smoothstep(-1.,1.5,gz)*exp(-max(gz,0.)/7.)*(.30+.4*wet);
    // grain of the tarmac, only seen from the ground
    float near = exp(-dist*.22);
    col += (hash(floor(vec2(x,z)*170.))-.5)*.13*exp(-dist*.7) + vec3(.05,.07,.10)*wet*near;
    gl_FragColor = vec4(mix(col, fogColor(0.), fogAmount(dist)), 1.);
  }`;

const NIGHT: V = [0.04, 0.066, 0.115];
const MORNING: V = [0.66, 0.36, 0.32];
/** Steps ten times a second, for flicker. */
const hashTime = (t: number) => Math.abs(Math.sin(Math.floor(t * 10) * 91.7) * 43758.5) % 1;

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function billboardTexture([big, small]: [string, string], alt: boolean, face: string, text: string) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = alt ? "#e9eef5" : "#ff4a1c";
  g.fillRect(0, 0, 1024, 512);
  g.fillStyle = "#070a10";
  let size = 236;
  do g.font = `800 ${(size -= 6)}px ${face}`;
  while (g.measureText(big).width > 900);
  g.fillText(big, 58, 290);
  g.font = `650 62px ${text}`;
  g.fillText(small, 62, 410);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** What the goggles do to the picture: lens curve, colour fringing, vignette, grain and lost signal. */
const LENS = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uLens: { value: 0 }, uStatic: { value: 0 }, uAspect: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: /* glsl */ `
    precision highp float; varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uTime,uLens,uStatic,uAspect;
    float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    vec2 bend(vec2 c, float k){ float r=dot(c*vec2(uAspect,1.)/max(uAspect,1.), c*vec2(uAspect,1.)/max(uAspect,1.)); return .5 + c*(1. - k*.42*(.5 - r)*.5 - k*.02); }
    void main(){
      vec2 c = vUv - .5;
      float band = hash(vec2(floor(vUv.y*46.), floor(uTime*19.)));
      float tear = uStatic*(step(.72, band)*(hash(vec2(band, floor(uTime*31.)))-.5)*.34);
      c.x += tear;
      float ca = uLens*.0055 + uStatic*.018;
      vec3 col;
      col.r = texture2D(tDiffuse, bend(c*(1.+ca*dot(c,c)*4.), uLens)).r;
      col.g = texture2D(tDiffuse, bend(c, uLens)).g;
      col.b = texture2D(tDiffuse, bend(c*(1.-ca*dot(c,c)*4.), uLens)).b;
      float n = hash(gl_FragCoord.xy + fract(uTime)*91.);
      float snow = hash(floor(gl_FragCoord.xy/3.) + floor(uTime*28.)*7.);
      col = mix(col, vec3(snow*.72), clamp(uStatic*1.15 - .12, 0., .94));
      col *= 1. - uLens*.62*smoothstep(.22,.62,dot(c,c)*1.5);
      col += (n-.5)*(.018 + uLens*.022);
      gl_FragColor = vec4(col, 1.);
    }`,
};

export function createCity(canvas: HTMLCanvasElement, opts: { still: boolean; onReady?: () => void }) {
  const small = window.innerWidth < 768;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  let ratio = Math.min(window.devicePixelRatio, small ? 1.4 : 1.5);
  renderer.setPixelRatio(ratio);

  const scene = new THREE.Scene();
  const fog = (scene.fog = new THREE.Fog("#0a111d", 40, 330));
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 1600);

  const u = {
    uTime: { value: 0 },
    uTravel: { value: 0 },
    uDawn: { value: 0 },
    uCold: { value: 0 },
    /** floodlights behind the line-up */
    uGlare: { value: 0 },
    uDisc: { value: new THREE.Vector3(0, 0.055, -1).normalize() },
  };
  const disposables: { dispose(): void }[] = [renderer];
  const keep = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);
  const rand = rng(7);

  // Sky
  const sky = new THREE.Mesh(
    keep(new THREE.SphereGeometry(1200, 32, 24)),
    keep(
      new THREE.ShaderMaterial({
        uniforms: u,
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
        fragmentShader: SKY_FRAG,
      }),
    ),
  );
  sky.renderOrder = -2;
  scene.add(sky);

  // City blocks either side of the avenue
  const blocks: { x: number; z: number; w: number; d: number; h: number }[] = [];
  const roofs: V[] = [];
  for (let gx = -8; gx <= 8; gx++) {
    if (!gx) continue;
    for (let gz = 0; gz < LOOP / 20; gz++) {
      const x = gx * 20 + Math.sign(gx) * 2;
      const near = Math.abs(gx) <= 1;
      const h = rand() > 0.76 ? 70 + rand() * 40 : near ? 24 + rand() * 44 : 20 + rand() * 50;
      const w = 11 + rand() * 6;
      const z = gz * 20 + 10;
      blocks.push({ x, z, w, d: 11 + rand() * 7, h });
      if (rand() > 0.55) blocks.push({ x: x + (rand() - 0.5) * 3, z, w: w * 0.55, d: 6, h: h + 3 + rand() * 9 });
      if (h > 40) roofs.push([x + (rand() - 0.5) * 6, h + 6 + rand() * 8, z]);
    }
  }
  const box = keep(new THREE.BoxGeometry(1, 1, 1));
  box.setAttribute("aSeed", new THREE.InstancedBufferAttribute(new Float32Array(blocks.map(() => rand())), 1));
  const city = new THREE.InstancedMesh(box, keep(new THREE.ShaderMaterial({ uniforms: u, vertexShader: BUILDING_VERT, fragmentShader: BUILDING_FRAG })), blocks.length);
  const m = new THREE.Matrix4();
  blocks.forEach((b, i) => city.setMatrixAt(i, m.makeScale(b.w, b.h, b.d).setPosition(b.x, b.h / 2, b.z)));
  city.frustumCulled = false;
  scene.add(city);

  // Road
  const road = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(1600, 1600, 1, 1).rotateX(-Math.PI / 2)),
    keep(
      new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: `varying vec3 vWorld; void main(){ vec4 w = modelMatrix*vec4(position,1.); vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
        fragmentShader: ROAD_FRAG,
      }),
    ),
  );
  road.position.z = -700;
  scene.add(road);

  // Street lamps
  const lampCount = (LOOP / 30) * 2;
  const pole = keep(new THREE.BoxGeometry(1, 1, 1));
  const poles = new THREE.InstancedMesh(
    pole,
    keep(
      new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: `uniform float uTravel; varying vec3 vWorld; void main(){ float cz=instanceMatrix[3].z; vec4 w=instanceMatrix*vec4(position,1.); w.z += mod(cz+uTravel,${LOOP}.)-${LOOP - 60}.-cz; vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
        fragmentShader: `precision highp float; varying vec3 vWorld; uniform float uDawn,uCold; ${FOG} void main(){ gl_FragColor=vec4(mix(vec3(.02,.024,.032),fogColor(vWorld.y),fogAmount(length(vWorld-cameraPosition))),1.); }`,
      }),
    ),
    lampCount * 2,
  );
  const bulbs = new Float32Array(lampCount * 3);
  for (let i = 0; i < lampCount; i++) {
    const side = i % 2 ? 1 : -1;
    const z = Math.floor(i / 2) * 30;
    poles.setMatrixAt(i * 2, m.makeScale(0.13, 7.2, 0.13).setPosition(side * 8.9, 3.6, z));
    poles.setMatrixAt(i * 2 + 1, m.makeScale(2, 0.09, 0.13).setPosition(side * 7.95, 7.15, z));
    bulbs.set([side * 7.05, 7.05, z], i * 3);
  }
  poles.frustumCulled = false;
  scene.add(poles);

  const pointFrag = `precision mediump float; varying vec3 vC; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; float g=max(1.-d,0.); gl_FragColor=vec4(vC*vA*(pow(g,2.2)*.8+smoothstep(.72,.9,g)*.8),1.); }`;
  const px = { value: 1 };
  const bulbGeo = keep(new THREE.BufferGeometry());
  bulbGeo.setAttribute("position", new THREE.BufferAttribute(bulbs, 3));
  const lamps = new THREE.Points(
    bulbGeo,
    keep(
      new THREE.ShaderMaterial({
        uniforms: { ...u, uPx: px },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `uniform float uTravel,uPx,uCold,uDawn; varying vec3 vC; varying float vA;
          void main(){ vec3 p=position; p.z=mod(p.z+uTravel,${LOOP}.)-${LOOP - 60}.; vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
            gl_PointSize=clamp(uPx*2.1/-mv.z,2.,220.); vA=exp(-pow(-mv.z*.0056,1.5))*smoothstep(1.,6.,-mv.z)*(1.-uDawn*.75);
            vC=mix(vec3(1.,.70,.42),vec3(.55,.72,.95),uCold); }`,
        fragmentShader: pointFrag,
      }),
    ),
  );
  lamps.frustumCulled = false;
  scene.add(lamps);

  // Traffic: pairs of lamps
  const cars = small ? 26 : 48;
  const carPos = new Float32Array(cars * 6);
  const carDir = new Float32Array(cars * 2);
  for (let i = 0; i < cars; i++) {
    const oncoming = i % 3 !== 0;
    const x = oncoming ? (rand() > 0.5 ? -2.2 : -6) : 6;
    const z = rand() * LOOP;
    const half = 0.62;
    carPos.set([x - half, 0.68, z, x + half, 0.68, z], i * 6);
    const v = oncoming ? 15 + (x === -6 ? 4 : 0) : -29;
    carDir.set([v, v], i * 2);
  }
  const carGeo = keep(new THREE.BufferGeometry());
  carGeo.setAttribute("position", new THREE.BufferAttribute(carPos, 3));
  carGeo.setAttribute("aV", new THREE.BufferAttribute(carDir, 1));
  const traffic = new THREE.Points(
    carGeo,
    keep(
      new THREE.ShaderMaterial({
        uniforms: { ...u, uPx: px },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `attribute float aV; uniform float uTime,uTravel,uPx,uDawn; varying vec3 vC; varying float vA;
          void main(){ vec3 p=position; p.z=mod(p.z+uTravel+aV*uTime,${LOOP}.)-${LOOP - 30}.; vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
            float on=step(0.,aV); gl_PointSize=clamp(uPx*mix(.7,1.25,on)/-mv.z,2.,150.);
            vA=exp(-pow(-mv.z*.0056,1.5))*smoothstep(1.,7.,-mv.z)*(1.-uDawn*.5); vC=mix(vec3(1.,.10,.05),vec3(1.,.91,.74),on); }`,
        fragmentShader: pointFrag,
      }),
    ),
  );
  traffic.frustumCulled = false;
  scene.add(traffic);

  // Car bodies under those lamps
  const carBody = keep(new THREE.BoxGeometry(1.8, 1, 4.3).translate(0, 0.62, 0));
  const pBody = carBody.attributes.position;
  for (let i = 0; i < pBody.count; i++) if (pBody.getY(i) > 1) (pBody.setX(i, pBody.getX(i) * 0.78), pBody.setZ(i, pBody.getZ(i) * 0.55), pBody.setY(i, 1.35));
  carBody.computeVertexNormals();
  carBody.setAttribute("aV", new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: cars }, (_, i) => carDir[i * 2])), 1));
  const bodies = new THREE.InstancedMesh(
    carBody,
    keep(
      new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: `attribute float aV; uniform float uTravel,uTime; varying vec3 vWorld,vN; void main(){ vec4 w=instanceMatrix*vec4(position,1.); float cz=instanceMatrix[3].z; w.z += mod(cz+uTravel+aV*uTime,${LOOP}.)-${LOOP - 30}.-cz; vWorld=w.xyz; vN=normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
        fragmentShader: `precision highp float; varying vec3 vWorld,vN; uniform float uDawn,uCold; ${FOG} void main(){ vec3 V=normalize(cameraPosition-vWorld); vec3 n=normalize(vN); float f=pow(1.-max(dot(V,n),0.),3.); vec3 c=vec3(.016,.02,.028)+mix(vec3(.10,.13,.20),vec3(.5,.3,.28),uDawn)*(.25*max(n.y,0.)+f*.6); gl_FragColor=vec4(mix(c,fogColor(vWorld.y),fogAmount(length(vWorld-cameraPosition))),1.); }`,
      }),
    ),
    cars,
  );
  for (let i = 0; i < cars; i++) bodies.setMatrixAt(i, m.makeTranslation(carPos[i * 6] + 0.62, 0, carPos[i * 6 + 2] + (carDir[i * 2] > 0 ? -2.1 : -2.1)));
  bodies.frustumCulled = false;
  scene.add(bodies);

  // Aircraft warning lights on the taller roofs
  const beaconGeo = keep(new THREE.BufferGeometry());
  beaconGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(roofs.flat()), 3));
  const beacons = new THREE.Points(
    beaconGeo,
    keep(
      new THREE.ShaderMaterial({
        uniforms: { ...u, uPx: px },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `uniform float uTravel,uTime,uPx,uDawn; varying vec3 vC; varying float vA; void main(){ vec3 p=position; float ph=fract(p.x*.37+p.z*.11); p.z=mod(p.z+uTravel,${LOOP}.)-${LOOP - 60}.; vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(uPx*1.6/-mv.z,2.,60.); vA=(.25+.75*smoothstep(.55,.8,sin(uTime*2.4+ph*6.28)))*exp(-pow(-mv.z*.0042,1.4))*(1.-uDawn*.6); vC=vec3(1.,.16,.09); }`,
        fragmentShader: pointFrag,
      }),
    ),
  );
  beacons.frustumCulled = false;
  scene.add(beacons);

  // Bridges over the street, flown under
  const bridgeMat = city.material;
  const bridgeGeo = keep(new THREE.BoxGeometry(1, 1, 1));
  bridgeGeo.setAttribute("aSeed", new THREE.InstancedBufferAttribute(new Float32Array([0.62, 0.09, 0.62, 0.09]), 1));
  const bridges = new THREE.InstancedMesh(bridgeGeo, bridgeMat, 4);
  for (let i = 0; i < 4; i++) bridges.setMatrixAt(i, m.makeScale(28, 6.8, 5).setPosition(0, 58 + (i % 2) * 6.8, i * 150 + 120));
  bridges.frustumCulled = false;
  scene.add(bridges);

  // Billboards, one every 75 m
  const boards: THREE.Group[] = [];
  const styles = getComputedStyle(document.documentElement);
  const faceFont = styles.getPropertyValue("--tektur") || "sans-serif";
  const textFont = getComputedStyle(document.body).fontFamily;
  const boardGeo = keep(new THREE.PlaneGeometry(13, 6.5));
  const frameGeo = keep(new THREE.BoxGeometry(13.5, 7, 0.5));
  const frameMat = keep(display(new THREE.MeshBasicMaterial({ color: "#0b0f16" })));
  const boardMats = BILLBOARDS.map((b, i) =>
    keep(display(new THREE.MeshBasicMaterial({ map: keep(billboardTexture(b, i % 2 === 1, faceFont, textFont)), color: "#b8b8b8" }))),
  );
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? -1 : 1;
    const g = new THREE.Group();
    const face = new THREE.Mesh(boardGeo, boardMats[i % 4]);
    face.position.z = 0.27;
    g.add(new THREE.Mesh(frameGeo, frameMat), face);
    g.position.set(side * 13, 25 + ((i * 7) % 4) * 5, 0);
    g.rotation.y = -side * 0.62;
    g.userData.z = i * 75 + 40;
    boards.push(g);
    scene.add(g);
  }

  // Rain
  const drops = small ? 500 : 1300;
  const rainPos = new Float32Array(drops * 6);
  const rainEnd = new Float32Array(drops * 2);
  for (let i = 0; i < drops; i++) {
    const p = [rand() * 24, rand() * 14, rand() * 24];
    rainPos.set([...p, ...p], i * 6);
    rainEnd.set([0, 1], i * 2);
  }
  const rainGeo = keep(new THREE.BufferGeometry());
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
  rainGeo.setAttribute("aEnd", new THREE.BufferAttribute(rainEnd, 1));
  const rainSpeed = { value: 0 };
  const rain = new THREE.LineSegments(
    rainGeo,
    keep(
      new THREE.ShaderMaterial({
        uniforms: { ...u, uSpeed: rainSpeed },
        transparent: true,
        depthWrite: false,
        vertexShader: `attribute float aEnd; uniform float uTime,uTravel,uSpeed; varying float vA;
          void main(){ vec3 b=vec3(24.,14.,24.); vec3 p=position; p.y-=uTime*13.; p.z+=uTravel;
            p=cameraPosition+mod(p-cameraPosition,b)-b*.5; p+=vec3(0.,.28,-uSpeed*.022)*aEnd; vec4 mv=viewMatrix*vec4(p,1.);
            vA=(1.-aEnd)*smoothstep(12.,3.,-mv.z)*smoothstep(.8,2.2,-mv.z)*step(0.,p.y); gl_Position=projectionMatrix*mv; }`,
        fragmentShader: `precision mediump float; varying float vA; uniform float uDawn; void main(){ gl_FragColor=vec4(.78,.84,.92, vA*.30*(1.-smoothstep(.2,.6,uDawn))); }`,
      }),
    ),
  );
  rain.frustumCulled = false;
  rain.visible = !opts.still;
  scene.add(rain);

  // The drone, seen before we look through it
  const { drone, spin } = buildDrone(renderer, keep);
  const key = new THREE.DirectionalLight("#ffd9c4", 3.2);
  key.position.set(-1.5, 1.6, -3);
  const fill = new THREE.DirectionalLight("#9cc4ff", 1.5);
  fill.position.set(2, 2.5, 4);
  // Drawn after the haze, so the drone stays crisp in front of it
  drone.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const mat = o.material as THREE.Material;
    o.renderOrder = mat instanceof THREE.ShaderMaterial ? 21 : 20;
    mat.transparent = true;
  });
  scene.add(drone, key, fill);

  // The rooftop at sunrise
  const roof = new THREE.Group();
  const slab = keep(display(new THREE.MeshBasicMaterial({ color: "#11131b", fog: false })));
  const lip = keep(display(new THREE.MeshBasicMaterial({ color: "#5b3a3c", fog: false })));
  const roofBox = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material) => {
    const b = new THREE.Mesh(keep(new THREE.BoxGeometry(w, h, d)), mat);
    b.position.set(x, y, z);
    roof.add(b);
  };
  roofBox(15, 60, 17, 0, ROOF - 30, -1.5, slab);
  roofBox(15, 0.32, 0.3, 0, ROOF + 0.16, -9.9, slab);
  roofBox(15, 0.025, 0.32, 0, ROOF + 0.33, -9.9, lip);
  roofBox(2.6, 1.5, 1.9, 4.9, ROOF + 0.75, -7, slab);
  roofBox(2.6, 0.025, 0.05, 4.9, ROOF + 1.5, -7.9, lip);
  roofBox(0.07, 4.4, 0.07, -4.6, ROOF + 2.2, -8.2, slab);
  roofBox(1.1, 0.05, 0.05, -4.6, ROOF + 3.7, -8.2, slab);
  roofBox(0.7, 0.05, 0.05, -4.6, ROOF + 4.1, -8.2, slab);
  scene.add(roof);

  // The line-up: headlight haze, four members, and the lead in front
  const haze = { value: 1 };
  const hazeMesh = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(26, 14)),
    keep(
      new THREE.ShaderMaterial({
        uniforms: { ...u, uHaze: haze },
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `varying vec2 vP; void main(){ vP=(uv-.5)*vec2(26.,14.); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `precision highp float; varying vec2 vP; uniform float uTime,uHaze;
          float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
          float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
          void main(){ vec2 q=vP*vec2(.62,1.); float r=length(q);
            float n=noise(q*1.3+vec2(uTime*.12,-uTime*.2))*.6+noise(q*3.1-vec2(uTime*.2,uTime*.1))*.4;
            float ray=0.; for(int i=0;i<2;i++){ vec2 s=vP-vec2(i==0?-.62:.62,-.1); float a=atan(s.y,s.x); ray+=(.5+.5*noise(vec2(a*7.,uTime*.25+float(i)*9.)))*exp(-length(s)*.55); }
            float g=(exp(-r*r*.10)*(.34+.42*n)+ray*.34)*smoothstep(-2.4,.2,vP.y)*smoothstep(6.8,3.,vP.y)*smoothstep(12.8,8.,abs(vP.x));
            gl_FragColor=vec4(mix(vec3(1.,.36,.20),vec3(1.,.90,.84),exp(-r*.62))*g*uHaze,1.); }`,
      }),
    ),
  );
  hazeMesh.position.set(0, 0.85, -2.2);
  hazeMesh.renderOrder = 2;
  scene.add(hazeMesh);
  const crew = CREW.map((c) => {
    const f = figure(c.role, u, keep);
    f.mesh.renderOrder = c.z > 0.5 ? 4 : 3;
    scene.add(f.mesh);
    return { ...c, ...f };
  });
  const lead = figure("lead", u, keep);
  lead.mesh.renderOrder = 5;
  scene.add(lead.mesh);

  // Rings for the drone game
  const ringGeo = keep(new THREE.TorusGeometry(3.4, 0.24, 10, 56));
  const gates = Array.from({ length: GATES }, () => {
    const mat = keep(display(new THREE.MeshBasicMaterial({ color: "#ff5a2e", transparent: true, fog: false })));
    const mesh = new THREE.Mesh(ringGeo, mat);
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, mat, state: 0 };
  });

  // Picture chain: scene, glow, lens
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 2 }));
  composer.addPass(new RenderPass(scene, camera));
  const bloom = small ? null : new UnrealBloomPass(new THREE.Vector2(256, 256), 0.4, 0.6, 0.72);
  if (bloom) composer.addPass(bloom);
  const lens = new ShaderPass(LENS);
  composer.addPass(lens);
  disposables.push(composer, lens, ...(bloom ? [bloom] : []));

  // --- direction ---------------------------------------------------------
  const top = document.getElementById("top")!;
  const tags = CREW.map((c) => document.querySelector<HTMLElement>(`[data-crew="${c.role}"]`));
  const leadTag = document.querySelector<HTMLElement>('[data-crew="me"]');
  const hud = {
    root: document.getElementById("hud"),
    alt: document.getElementById("hud-alt"),
    speed: document.getElementById("hud-speed"),
    battery: document.getElementById("hud-battery"),
  };
  let stops: number[] = [];
  let opening = 1;
  let end = 1;
  let w = 1;
  let h = 1;

  function layout() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(ratio);
    composer.setSize(w, h);
    lens.uniforms.uAspect.value = w / h;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    px.value = h * ratio * 1.4;
    const maxScroll = (end = Math.max(1, document.documentElement.scrollHeight - window.innerHeight));
    const span = (el: HTMLElement) => Math.max(1, el.offsetHeight - window.innerHeight);
    opening = span(top);
    stops = KEYS.map((k) => {
      const el = document.getElementById(k.at)!;
      return Math.min(maxScroll, el.offsetTop + k.edge * (k.edge < 0 ? h : span(el)));
    });
    for (let i = 1; i < stops.length; i++) stops[i] = Math.max(stops[i], stops[i - 1] + 1);
  }

  const clamp = THREE.MathUtils.clamp;
  const lerp = THREE.MathUtils.lerp;
  const smooth = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b);
  const tmp = new THREE.Vector3();
  const pointer = new THREE.Vector2();
  const drift = new THREE.Vector2();
  let smoothed = -1;
  let speed = 0;
  let target = 0;
  let hudAt = 0;
  const prop = new THREE.Vector3();
  let zoom = 0;
  let zoomed: string | null = null;

  // The game: distance flown this run, and how far the pilot has taken over from the script
  let run: Flight | null = null;
  let flown = 0;
  let taken = 0;
  let seed = 0;
  const pilot = new THREE.Vector3(0, 20, 0);
  const tilt = new THREE.Vector2();
  const gateAt = (k: number): V => [5.2 * Math.sin(k * 1.9 + seed), 21 + 12 * Math.sin(k * 1.3 + seed * 2.3), 150 + k * 74];

  function fly(dt: number) {
    const f = focus.flight;
    if (f && f !== run) {
      if (!run) pilot.copy(camera.position);
      flown = 0;
      seed = Math.random() * 6.28;
      gates.forEach((g) => (g.state = 0));
    }
    run = f;
    taken = lerp(taken, f ? 1 : 0, 1 - Math.exp(-dt * 3));
    if (!f) {
      if (gates[0].mesh.visible || gates[GATES - 1].mesh.visible) gates.forEach((g) => (g.mesh.visible = false));
      return;
    }
    f.x = clamp(f.x + f.kx * dt * 2.2, -1, 1);
    f.y = clamp(f.y + f.ky * dt * 2.2, -1, 1);
    const ease = 1 - Math.exp(-dt * 4.2);
    const dx = f.x * 6.6 - pilot.x;
    const dy = 21 - f.y * 15 - pilot.y;
    pilot.x += dx * ease;
    pilot.y += dy * ease;
    tilt.lerp(tmp2.set(clamp(dx / 7, -1, 1), clamp(dy / 12, -1, 1)), 1 - Math.exp(-dt * 7));
    flown += speed * dt;
    const next = gates.findIndex((g) => !g.state);
    gates.forEach((g, k) => {
      const [gx, gy, gz] = gateAt(k);
      const ahead = gz - flown;
      if (!g.state && ahead <= 0) {
        const hit = Math.hypot(gx - pilot.x, gy - pilot.y) < 3.9;
        g.state = hit ? 1 : 2;
        f.onGate(hit);
        if (k === GATES - 1) f.onEnd();
      }
      g.mesh.position.set(gx, gy, -ahead);
      g.mesh.visible = ahead > -4 && ahead < 330;
      // The one to aim for is lit; kept below the glow threshold so it stays a ring
      g.mat.color.set(k === next ? "#ff5a2e" : "#6f2a18");
      g.mat.opacity = 1 - smooth(240, 330, ahead);
    });
  }
  const tmp2 = new THREE.Vector2();

  function place(y: number) {
    const time = u.uTime.value;
    const narrow = 1 - clamp((camera.aspect - 0.5) / 0.9, 0, 1); // 1 on phones
    const p = opts.still ? 0 : clamp(y / opening, 0, 1);
    const lineup = p < CUT;
    let noise = 0;
    let fov = 38;
    let mode = "off";

    camera.rotation.set(0, 0, 0, "YXZ");
    if (lineup) {
      const t = p / CUT;
      // Picking the one in the middle folds the others into him
      const merge = Math.max(smooth(0.08, 0.6, t), zoomed === "me" ? zoom : 0);
      const push = smooth(0, 1, t);
      camera.position.set(drift.x * 0.28, 1.22 - drift.y * 0.1, lerp(5.9 + narrow * 2.7, 4.5 + narrow * 1.2, push));
      tmp.set(0, lerp(1.0 - narrow * 0.42, 1.2, push), 0);
      const spread = 1 - narrow * 0.46;
      crew.forEach((c, i) => {
        // The outer pair leaves last, so they fold in one after another.
        const outer = i === 0 || i === 3;
        const mine = smooth(outer ? 0.25 : 0, outer ? 1 : 0.75, merge);
        c.mesh.position.set(c.x * spread * (1 - mine), 0, lerp(c.z, 1.35, mine));
        c.uniforms.uAlpha.value = 1 - smooth(0.55, 0.92, mine);
        c.mesh.visible = c.uniforms.uAlpha.value > 0;
        c.uniforms.uRim.value = lerp(c.uniforms.uRim.value, focus.hover === c.role ? 2.4 : 1, 0.12);
        if (c.role === zoomed) {
          // Fly up to the tool in their hands
          const z = zoom * zoom * (3 - 2 * zoom);
          prop.set(c.mesh.position.x + PROPS[c.role].px, PROPS[c.role].py, c.mesh.position.z);
          tmp.lerp(prop, z);
          prop.z += 0.62 + narrow * 0.5;
          camera.position.lerp(prop, z);
        }
      });
      lead.uniforms.uRim.value = lerp(lead.uniforms.uRim.value, focus.hover === "me" ? 2.4 : 1, 0.12);
      if (zoomed === "me") {
        const z = zoom * zoom * (3 - 2 * zoom);
        tmp.lerp(prop.set(0, PROPS.me.py, 1.5), z);
        prop.z += 1.15 + narrow * 0.5;
        camera.position.lerp(prop, z);
      }
      camera.lookAt(tmp);
      lead.mesh.position.set(0, 0, 1.5);
      lead.uniforms.uAlpha.value = 1;
      lead.mesh.visible = true;

      // The drone hovers by his shoulder, then flies straight into the lens
      const go = Math.pow(smooth(0.5, 1, t), 2.2);
      tmp.set(0.56 - narrow * 0.16 + Math.sin(time * 1.1) * 0.03, 1.8 + Math.sin(time * 1.9) * 0.025, 2.1);
      tmp.y -= 0.34 * smooth(0.3, 0.62, t); // dips below the navbar before the run
      drone.position.copy(tmp).lerp(camera.position, go * 0.985);
      drone.rotation.set(0.12 + go * 0.25 + Math.sin(time * 1.3) * 0.03, -0.35 * (1 - go) + Math.sin(time * 0.8) * 0.06, Math.sin(time * 1.6) * 0.05, "YXZ");
      drone.scale.setScalar(1.25);
      drone.visible = true;
      spin(time * 47);
      haze.value = 1;
      u.uGlare.value = 1;
      noise = smooth(0.86, 1, t);
      u.uDawn.value = u.uCold.value = 0;
      target = 0;
    } else {
      let i = 0;
      while (i < stops.length - 2 && y > stops[i + 1]) i++;
      const a = KEYS[i];
      const b = KEYS[i + 1];
      const raw = clamp((y - stops[i]) / (stops[i + 1] - stops[i]), 0, 1);
      const t = raw * raw * (3 - 2 * raw);
      const last = i === KEYS.length - 2 ? t : 0;
      const mix = (k: "y" | "pitch" | "yaw" | "roll" | "fov" | "speed" | "dawn" | "cold") => lerp(a[k], b[k], t);
      const flying = clamp(speed / 30, 0, 1);
      // Weaving between the towers, and leaning into each turn
      const sway = time * 0.55;
      const x = (Math.sin(sway) * 3.4 + Math.sin(sway * 2.3) * 0.7) * flying;
      const lean = (Math.cos(sway) * 0.17 + Math.cos(sway * 2.3) * 0.06) * flying;
      camera.position.set(x + drift.x * (0.25 + flying * 1.4), mix("y") + Math.sin(time * 1.4) * 0.35 * flying, 0);
      camera.rotation.set(mix("pitch") - drift.y * 0.07, mix("yaw") - lean * 0.45 - drift.x * 0.05, mix("roll") * (1 - last) - lean - drift.x * 0.07 * flying, "YXZ");
      fov = mix("fov") + narrow * lerp(6, 14, last);
      u.uDawn.value = mix("dawn");
      u.uCold.value = mix("cold");
      u.uGlare.value = 0;
      target = mix("speed");
      crew.forEach((c) => (c.mesh.visible = false));
      drone.visible = false;
      haze.value = 0;

      // Signal: breaks up on the way down, drops out at impact, stays weak on the ground
      const fall = i === 5 ? raw : i === 4 ? raw * 0.12 : 0;
      const down = i === 6 || (i === 5 && raw > 0.9);
      noise = Math.max(1 - smooth(CUT, CUT + 0.16, p), i === 5 ? 0.12 + Math.pow(fall, 5) * 0.95 : 0);
      if (i === 6) noise = 0.1 + 0.85 * (1 - smooth(0, 0.07, raw)) + (hashTime(time) > 0.93 ? 0.3 : 0);
      if (i === 7) noise = Math.max(noise, 0.45 * (1 - smooth(0, 0.35, raw)));
      // Only over open flight, never behind text
      mode = down ? "lost" : i === 0 || (i === 1 && raw < 0.2) ? "on" : i === 5 || (i === 4 && raw > 0.5) ? "weak" : "off";

      // The rooftop comes out of the haze and settles under the camera
      const arrive = i === KEYS.length - 2 ? 1 - Math.pow(1 - raw, 2.4) : 0;
      roof.visible = arrive > 0;
      roof.position.z = -260 * (1 - arrive);
      lead.mesh.position.set(0, ROOF, -4.7 + roof.position.z);
      lead.uniforms.uAlpha.value = 1;
      lead.mesh.visible = arrive > 0;
    }
    if (!lineup && taken > 0.002) {
      camera.position.lerp(pilot, taken);
      camera.rotation.set(lerp(camera.rotation.x, tilt.y * 0.16, taken), lerp(camera.rotation.y, -tilt.x * 0.2, taken), lerp(camera.rotation.z, -tilt.x * 0.55, taken), "YXZ");
      fov = lerp(fov, 88, taken);
      if (focus.flight) {
        target = 46;
        mode = "on";
      }
    }
    sound.scene(speed, lineup ? 1 : 0, opts.still ? 0 : noise, u.uDawn.value);
    if (lineup) roof.visible = false;
    hazeMesh.visible = haze.value > 0;
    // Traffic stays out of the line-up, and the glow eases off where the light is already full-frame
    bodies.visible = !lineup;
    if (bloom) bloom.strength = lineup ? 0.08 : lerp(0.4, 0.06, u.uDawn.value);
    bridges.visible = !lineup && u.uDawn.value < 0.12;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    sky.position.copy(camera.position);
    fog.color.setRGB(...(MORNING.map((c, k) => lerp(NIGHT[k], c, u.uDawn.value)) as V));
    lens.uniforms.uTime.value = time % 100;
    lens.uniforms.uLens.value = lineup ? smooth(0.7, 1, p / CUT) : clamp((fov - 42) / 34, 0, 1);
    lens.uniforms.uStatic.value = opts.still ? 0 : noise;

    for (const g of boards) {
      g.position.z = ((g.userData.z + u.uTravel.value) % LOOP) - (LOOP - 60);
      g.visible = !lineup;
    }

    // Names above the crew, and the opening text clearing the frame
    top.style.setProperty("--gone", String(smooth(0.08, 0.27, p)));
    top.toggleAttribute("data-gone", p > 0.26);
    const spreadNow = 1 - narrow * 0.4;
    if (lineup && zoom < 0.02)
      crew.forEach((c, i) => {
        const el = tags[i];
        if (!el) return;
        const lift = narrow > 0.5 ? (i === 0 || i === 3 ? -0.12 : 0.12) : 0;
        tmp.copy(c.mesh.position).setY(1.98 + lift).project(camera);
        el.style.setProperty("--fig", `${((0.95 * spreadNow) / camera.position.z / Math.tan((fov * Math.PI) / 360)) * (h / 2)}px`);
        el.style.transform = `translate(-50%,-100%) translate(${((tmp.x + 1) / 2) * w}px,${((1 - tmp.y) / 2) * h}px)`;
      });

    if (lineup && zoom < 0.02 && leadTag) {
      tmp.copy(lead.mesh.position).setY(1.93 + narrow * 0.2).project(camera);
      leadTag.style.setProperty("--fig", `${(0.72 / (camera.position.z - 1.5) / Math.tan((fov * Math.PI) / 360)) * (h / 2)}px`);
      leadTag.style.transform = `translate(-50%,-100%) translate(${((tmp.x + 1) / 2) * w}px,${((1 - tmp.y) / 2) * h}px)`;
    }

    // The goggles' readout uses the real flight values
    if (hud.root) {
      if (hud.root.dataset.mode !== mode) hud.root.dataset.mode = mode;
      hud.root.style.setProperty("--roll", `${(-camera.rotation.z).toFixed(3)}rad`);
      if (time - hudAt > 0.12 || time < hudAt) {
        hudAt = time;
        hud.alt!.textContent = `${Math.round(camera.position.y)}`;
        hud.speed!.textContent = `${Math.round(speed * 3.6)}`;
        hud.battery!.textContent = `${Math.round(100 - 88 * clamp(y / end, 0, 1))}`;
      }
    }
  }

  let raf = 0;
  let last = 0;
  let average = 16;
  let settled = 0;
  let before = 0;
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000 || 0.016, 0.1);
    // Drop resolution if the device averages under ~54fps, then give it a moment to settle.
    average = lerp(average, Math.min(now - last, 60), 0.03);
    if (++settled > 90 && average > 18.5 && ratio > 0.7) {
      ratio = Math.max(0.7, ratio * 0.85);
      layout();
      settled = 0;
    }
    last = now;
    if (focus.covered) {
      sound.hush();
      average = 16;
      return;
    }
    if (focus.role) zoomed = focus.role;
    zoom = lerp(zoom, focus.role ? 1 : 0, 1 - Math.exp(-dt * 4.6));
    u.uTime.value += dt;
    drift.lerp(pointer, 1 - Math.exp(-dt * 2.5));
    smoothed = smoothed < 0 ? window.scrollY : lerp(smoothed, window.scrollY, 1 - Math.exp(-dt * 7));
    speed = lerp(speed, target, 1 - Math.exp(-dt * 2.2));
    // Scrolling presses the accelerator, in either direction.
    const push = target > 1 ? clamp((smoothed - before) * 0.02, -2, 2) : 0;
    before = smoothed;
    u.uTravel.value = (((u.uTravel.value + speed * dt + push) % LOOP) + LOOP) % LOOP;
    rainSpeed.value = speed;
    fly(dt);
    place(smoothed);
    composer.render();
  }

  const drawStill = () => {
    place(0);
    composer.render();
  };
  const onResize = () => {
    layout();
    if (opts.still) drawStill();
  };
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType === "mouse") pointer.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
  };
  const onVisibility = () => {
    cancelAnimationFrame(raf);
    if (!document.hidden && !opts.still) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };

  const observer = new ResizeObserver(onResize);
  observer.observe(document.body);
  window.addEventListener("resize", onResize);
  onResize();
  opts.onReady?.();
  if (!opts.still) {
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    onVisibility();
  }

  return () => {
    cancelAnimationFrame(raf);
    observer.disconnect();
    window.removeEventListener("resize", onResize);
    window.removeEventListener("pointermove", onPointer);
    document.removeEventListener("visibilitychange", onVisibility);
    city.dispose();
    poles.dispose();
    bodies.dispose();
    bridges.dispose();
    disposables.reverse().forEach((d) => d.dispose());
  };
}
