import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/** The scene's own shaders write display colours directly; this makes built-in materials do the same. */
export function display<T extends THREE.Material>(m: T): T {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace("#include <colorspace_fragment>", "gl_FragColor.rgb = pow(max(gl_FragColor.rgb, 0.), vec3(1./2.2));");
  };
  return m;
}

/** A ducted FPV drone, about 40 cm across. Nose points to +z, toward the viewer in the line-up. */
export function buildDrone(renderer: THREE.WebGLRenderer, keep: <T extends { dispose(): void }>(x: T) => T) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = keep(pmrem.fromScene(new RoomEnvironment(), 0.03)).texture;
  pmrem.dispose();

  const std = (color: string, metalness: number, roughness: number, envMapIntensity = 0.55) =>
    keep(display(new THREE.MeshStandardMaterial({ color, metalness, roughness, envMap: env, envMapIntensity, fog: false })));
  const carbon = std("#14171c", 0.35, 0.42);
  const shell = std("#1b1f26", 0.1, 0.55);
  const metal = std("#c9d2dc", 1, 0.22, 1);
  const accent = std("#ff4a1c", 0.55, 0.3, 0.9);
  const glass = std("#05070c", 1, 0.05, 1.8);
  const led = keep(display(new THREE.MeshBasicMaterial({ color: "#ff5a2a", fog: false })));
  const eye = keep(display(new THREE.MeshBasicMaterial({ color: "#dff1ff", fog: false })));

  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = g) => {
    const m = new THREE.Mesh(keep(geo), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  // Frame: two carbon plates on standoffs, battery and strap on top
  add(new THREE.BoxGeometry(0.075, 0.005, 0.2), carbon, 0, -0.012);
  add(new THREE.BoxGeometry(0.062, 0.005, 0.17), carbon, 0, 0.024);
  for (const x of [-0.026, 0.026]) for (const z of [-0.07, 0, 0.07]) add(new THREE.CylinderGeometry(0.003, 0.003, 0.034, 10), accent, x, 0.006, z);
  add(new THREE.BoxGeometry(0.044, 0.018, 0.07), shell, 0, 0.004, -0.01);
  add(new THREE.BoxGeometry(0.042, 0.032, 0.095), shell, 0, 0.044, -0.015);
  add(new THREE.BoxGeometry(0.046, 0.035, 0.018), accent, 0, 0.0445, -0.015);
  for (const s of [-1, 1]) {
    const a = add(new THREE.CylinderGeometry(0.0016, 0.0016, 0.09, 6), shell, s * 0.02, 0.06, -0.1);
    a.rotation.set(-0.5, 0, -s * 0.45);
  }

  // Camera pod
  const cam = new THREE.Group();
  cam.position.set(0, 0.012, 0.105);
  cam.rotation.x = -0.22;
  g.add(cam);
  add(new THREE.BoxGeometry(0.044, 0.04, 0.03), shell, 0, 0, 0, cam);
  add(new THREE.CylinderGeometry(0.0165, 0.018, 0.02, 32).rotateX(Math.PI / 2), metal, 0, 0, 0.022, cam);
  add(new THREE.SphereGeometry(0.0145, 32, 20), glass, 0, 0, 0.026, cam);
  add(new THREE.RingGeometry(0.0168, 0.0188, 40), eye, 0, 0, 0.0325, cam);

  // Arms, motors, ducts and props
  const props: THREE.Mesh[] = [];
  const blur = keep(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: `varying vec2 vP; void main(){ vP=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `precision mediump float; varying vec2 vP; void main(){ float r=length(vP), a=atan(vP.y,vP.x); float b=pow(.5+.5*cos(a*3.),3.); if(r>1.) discard; gl_FragColor=vec4(vec3(.62,.70,.80), (.06+.26*b)*smoothstep(.12,.3,r)*smoothstep(1.,.93,r)); }`,
    }),
  );
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const x = sx * 0.108;
      const z = sz * 0.092;
      const arm = add(new THREE.BoxGeometry(0.15, 0.006, 0.016), carbon, x / 2, -0.012, z / 2);
      arm.rotation.y = -Math.atan2(z, x);
      add(new THREE.CylinderGeometry(0.0125, 0.0135, 0.015, 24), metal, x, 0.0, z);
      add(new THREE.CylinderGeometry(0.0128, 0.0128, 0.005, 24), accent, x, 0.0095, z);
      const p = add(new THREE.PlaneGeometry(0.15, 0.15).rotateX(-Math.PI / 2), blur, x, 0.016, z);
      props.push(p);
      add(new THREE.CylinderGeometry(0.083, 0.079, 0.034, 56, 1, true), std("#12151a", 0.2, 0.38), x, 0.008, z).material.side = THREE.DoubleSide;
      add(new THREE.TorusGeometry(0.083, 0.0034, 10, 56).rotateX(Math.PI / 2), carbon, x, 0.025, z);
      add(new THREE.TorusGeometry(0.0795, 0.0022, 8, 56).rotateX(Math.PI / 2), led, x, -0.009, z);
    }

  return { drone: g, spin: (a: number) => props.forEach((p, i) => (p.rotation.y = a * (i % 3 ? 1 : -1))) };
}
