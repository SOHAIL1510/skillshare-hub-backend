import { useEffect, useRef } from "react";
import * as THREE from "three";

/*
 * Full-screen animated WebGL background:
 *  - a glowing, slowly morphing "knowledge orb" (custom shader)
 *  - skill shapes orbiting the orb
 *  - a drifting constellation of nodes that link up when close (people connecting)
 *  - mouse parallax and scroll-driven camera
 * `variant` ("hero" | "page") moves the orb aside and dims it on inner pages
 * without rebuilding the scene.
 */

const ORB_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uHover;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vDisp;

  void main() {
    vec3 p = position;
    float t = uTime * 0.6;
    float d =
      sin(p.x * 2.1 + t) * sin(p.y * 2.4 + t * 1.3) * sin(p.z * 1.9 + t * 0.8) * 0.28 +
      sin(p.x * 5.0 - t * 1.7) * sin(p.y * 4.3 + t) * 0.05;
    d *= 1.0 + uHover * 0.8;
    vDisp = d;
    p += normal * d;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const ORB_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vDisp;

  void main() {
    vec3 violet = vec3(0.55, 0.36, 0.96);
    vec3 cyan = vec3(0.13, 0.83, 0.93);
    vec3 pink = vec3(0.93, 0.28, 0.60);
    float fres = pow(1.0 - max(dot(vNormal, vView), 0.0), 2.2);
    float m = smoothstep(-0.3, 0.3, vDisp + sin(uTime * 0.4) * 0.1);
    vec3 base = mix(violet, cyan, m);
    base = mix(base, pink, smoothstep(0.15, 0.35, vDisp) * 0.6);
    vec3 col = base * (0.25 + fres * 1.6);
    gl_FragColor = vec4(col * uIntensity, 0.55 + fres * 0.45);
  }
`;

const NODE_COUNT = 130;
const LINK_DIST = 3.1;
const BOUNDS = new THREE.Vector3(16, 10, 8);

export default function Scene3D({ variant = "hero" }) {
  const mountRef = useRef(null);
  const variantRef = useRef(variant);
  variantRef.current = variant;

  useEffect(() => {
    const mount = mountRef.current;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      mount.classList.add("scene-fallback");
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x060612, 0.045);
    const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0, 14);

    const disposables = [];
    const track = (...items) => {
      disposables.push(...items);
      return items[0];
    };

    // ---------- Orb ----------
    const orbGroup = new THREE.Group();
    scene.add(orbGroup);

    const orbUniforms = { uTime: { value: 0 }, uHover: { value: 0 }, uIntensity: { value: 1 } };
    const orb = new THREE.Mesh(
      track(new THREE.IcosahedronGeometry(2.4, 48)),
      track(
        new THREE.ShaderMaterial({
          uniforms: orbUniforms,
          vertexShader: ORB_VERTEX,
          fragmentShader: ORB_FRAGMENT,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    orbGroup.add(orb);

    const shell = new THREE.LineSegments(
      track(new THREE.WireframeGeometry(track(new THREE.IcosahedronGeometry(3.25, 2)))),
      track(new THREE.LineBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.18 }))
    );
    orbGroup.add(shell);

    // Glow sprite behind the orb
    const glowCanvas = document.createElement("canvas");
    glowCanvas.width = glowCanvas.height = 256;
    const g = glowCanvas.getContext("2d");
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, "rgba(139,92,246,0.55)");
    grad.addColorStop(0.4, "rgba(34,211,238,0.15)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    const glowTex = track(new THREE.CanvasTexture(glowCanvas));
    const glow = new THREE.Sprite(
      track(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }))
    );
    glow.scale.set(14, 14, 1);
    orbGroup.add(glow);

    // Orbit rings
    const rings = [];
    [
      { r: 4.2, tilt: 1.2, color: 0x22d3ee, speed: 0.25 },
      { r: 5.0, tilt: -0.6, color: 0xec4899, speed: -0.18 },
    ].forEach(({ r, tilt, color, speed }) => {
      const ring = new THREE.Mesh(
        track(new THREE.TorusGeometry(r, 0.012, 8, 200)),
        track(new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending }))
      );
      ring.rotation.x = tilt;
      ring.userData.speed = speed;
      orbGroup.add(ring);
      rings.push(ring);
    });

    // Skill shapes orbiting the orb
    scene.add(new THREE.AmbientLight(0x6060a0, 0.8));
    const keyLight = new THREE.PointLight(0x8b5cf6, 60, 30);
    keyLight.position.set(4, 4, 6);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(0x22d3ee, 50, 30);
    rimLight.position.set(-5, -3, 4);
    scene.add(rimLight);

    const shapeGeos = [
      track(new THREE.OctahedronGeometry(0.38)),
      track(new THREE.TorusGeometry(0.28, 0.11, 16, 40)),
      track(new THREE.BoxGeometry(0.45, 0.45, 0.45)),
      track(new THREE.TetrahedronGeometry(0.42)),
      track(new THREE.TorusKnotGeometry(0.22, 0.07, 64, 8)),
      track(new THREE.DodecahedronGeometry(0.34)),
    ];
    const shapeColors = [0x8b5cf6, 0x22d3ee, 0xec4899, 0xf59e0b, 0x10b981, 0xa78bfa];
    const satellites = shapeGeos.map((geo, i) => {
      const mat = track(
        new THREE.MeshStandardMaterial({
          color: shapeColors[i],
          emissive: shapeColors[i],
          emissiveIntensity: 0.35,
          metalness: 0.6,
          roughness: 0.25,
        })
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.userData = {
        radius: 3.8 + (i % 3) * 0.7,
        speed: 0.18 + i * 0.035,
        phase: (i / shapeGeos.length) * Math.PI * 2,
        incline: (i % 2 ? 1 : -1) * (0.3 + i * 0.12),
        spin: new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(1.2),
      };
      orbGroup.add(mesh);
      return mesh;
    });

    // ---------- Constellation ----------
    const nodePositions = new Float32Array(NODE_COUNT * 3);
    const nodeVel = new Float32Array(NODE_COUNT * 3);
    for (let i = 0; i < NODE_COUNT; i++) {
      nodePositions[i * 3] = (Math.random() * 2 - 1) * BOUNDS.x;
      nodePositions[i * 3 + 1] = (Math.random() * 2 - 1) * BOUNDS.y;
      nodePositions[i * 3 + 2] = (Math.random() * 2 - 1) * BOUNDS.z - 2;
      nodeVel[i * 3] = (Math.random() - 0.5) * 0.012;
      nodeVel[i * 3 + 1] = (Math.random() - 0.5) * 0.012;
      nodeVel[i * 3 + 2] = (Math.random() - 0.5) * 0.006;
    }
    const nodeGeo = track(new THREE.BufferGeometry());
    nodeGeo.setAttribute("position", new THREE.BufferAttribute(nodePositions, 3));

    const dotCanvas = document.createElement("canvas");
    dotCanvas.width = dotCanvas.height = 64;
    const dg = dotCanvas.getContext("2d");
    const dgrad = dg.createRadialGradient(32, 32, 0, 32, 32, 32);
    dgrad.addColorStop(0, "rgba(255,255,255,1)");
    dgrad.addColorStop(0.3, "rgba(190,170,255,0.8)");
    dgrad.addColorStop(1, "rgba(0,0,0,0)");
    dg.fillStyle = dgrad;
    dg.fillRect(0, 0, 64, 64);
    const dotTex = track(new THREE.CanvasTexture(dotCanvas));

    const nodes = new THREE.Points(
      nodeGeo,
      track(
        new THREE.PointsMaterial({
          size: 0.32,
          map: dotTex,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          color: 0xc4b5fd,
        })
      )
    );
    scene.add(nodes);

    const maxLinks = (NODE_COUNT * (NODE_COUNT - 1)) / 2;
    const linkPositions = new Float32Array(maxLinks * 6);
    const linkColors = new Float32Array(maxLinks * 6);
    const linkGeo = track(new THREE.BufferGeometry());
    linkGeo.setAttribute("position", new THREE.BufferAttribute(linkPositions, 3).setUsage(THREE.DynamicDrawUsage));
    linkGeo.setAttribute("color", new THREE.BufferAttribute(linkColors, 3).setUsage(THREE.DynamicDrawUsage));
    const links = new THREE.LineSegments(
      linkGeo,
      track(
        new THREE.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    scene.add(links);

    // Distant star dust
    const dustCount = 900;
    const dust = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dust[i * 3] = (Math.random() * 2 - 1) * 40;
      dust[i * 3 + 1] = (Math.random() * 2 - 1) * 25;
      dust[i * 3 + 2] = -10 - Math.random() * 30;
    }
    const dustGeo = track(new THREE.BufferGeometry());
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dust, 3));
    const dustPoints = new THREE.Points(
      dustGeo,
      track(new THREE.PointsMaterial({ size: 0.08, color: 0x8a8fd8, transparent: true, opacity: 0.7 }))
    );
    scene.add(dustPoints);

    // ---------- Interaction ----------
    const pointer = new THREE.Vector2(0, 0);
    const smoothPointer = new THREE.Vector2(0, 0);
    let scrollY = window.scrollY;
    let hover = 0;

    const onPointerMove = (e) => {
      pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    };
    const onScroll = () => {
      scrollY = window.scrollY;
    };
    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);

    const orbTarget = new THREE.Vector3();
    const colorA = new THREE.Color(0x8b5cf6);
    const colorB = new THREE.Color(0x22d3ee);
    const tmpColor = new THREE.Color();
    const clock = new THREE.Timer();

    const updateLinks = () => {
      let n = 0;
      for (let i = 0; i < NODE_COUNT; i++) {
        const ax = nodePositions[i * 3], ay = nodePositions[i * 3 + 1], az = nodePositions[i * 3 + 2];
        for (let j = i + 1; j < NODE_COUNT; j++) {
          const dx = ax - nodePositions[j * 3];
          const dy = ay - nodePositions[j * 3 + 1];
          const dz = az - nodePositions[j * 3 + 2];
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 > LINK_DIST * LINK_DIST) continue;
          const strength = 1 - Math.sqrt(d2) / LINK_DIST;
          tmpColor.copy(colorA).lerp(colorB, (ay / BOUNDS.y + 1) / 2).multiplyScalar(strength * 0.9);
          const o = n * 6;
          linkPositions[o] = ax; linkPositions[o + 1] = ay; linkPositions[o + 2] = az;
          linkPositions[o + 3] = nodePositions[j * 3];
          linkPositions[o + 4] = nodePositions[j * 3 + 1];
          linkPositions[o + 5] = nodePositions[j * 3 + 2];
          linkColors[o] = linkColors[o + 3] = tmpColor.r;
          linkColors[o + 1] = linkColors[o + 4] = tmpColor.g;
          linkColors[o + 2] = linkColors[o + 5] = tmpColor.b;
          n++;
        }
      }
      linkGeo.setDrawRange(0, n * 2);
      linkGeo.attributes.position.needsUpdate = true;
      linkGeo.attributes.color.needsUpdate = true;
    };

    const tick = () => {
      clock.update();
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsed();
      const speed = reduceMotion ? 0.15 : 1;
      const isHero = variantRef.current === "hero";
      const wide = window.innerWidth > 900;

      orbUniforms.uTime.value = t * speed;
      smoothPointer.lerp(pointer, 0.05);

      // Orb sits right of the hero copy on wide screens, shrinks above it on narrow ones,
      // recedes as you scroll, and drifts away + dims on inner pages.
      const scrollFade = Math.min(1, scrollY / 800);
      orbTarget.set(
        isHero ? (wide ? 4.6 : 0) : wide ? 15 : 0,
        isHero ? (wide ? 0.2 : 3.6) : wide ? 5 : 7,
        isHero ? -scrollFade * 8 : -9
      );
      orbTarget.y += scrollY * 0.006;
      orbGroup.position.lerp(orbTarget, 0.04);
      const targetScale = wide ? 1 : 0.6;
      orbGroup.scale.setScalar(orbGroup.scale.x + (targetScale - orbGroup.scale.x) * 0.08);
      const targetIntensity = isHero ? 1 - scrollFade * 0.6 : 0.3;
      orbUniforms.uIntensity.value += (targetIntensity - orbUniforms.uIntensity.value) * 0.05;

      const distToPointer = Math.hypot(smoothPointer.x * 6 - orbGroup.position.x / 1.6, smoothPointer.y * 4 - orbGroup.position.y);
      hover += ((distToPointer < 3 ? 1 : 0) - hover) * 0.05;
      orbUniforms.uHover.value = hover;

      orb.rotation.y += dt * 0.15 * speed;
      orb.rotation.x = Math.sin(t * 0.2) * 0.2;
      shell.rotation.y -= dt * 0.08 * speed;
      shell.rotation.z += dt * 0.04 * speed;
      rings.forEach((r) => (r.rotation.z += dt * r.userData.speed * speed));

      satellites.forEach((s) => {
        const { radius, speed: sp, phase, incline, spin } = s.userData;
        const a = t * sp * speed + phase;
        s.position.set(Math.cos(a) * radius, Math.sin(a) * radius * Math.sin(incline), Math.sin(a) * radius * Math.cos(incline));
        s.rotation.x += spin.x * dt * speed;
        s.rotation.y += spin.y * dt * speed;
      });

      for (let i = 0; i < NODE_COUNT; i++) {
        for (let k = 0; k < 3; k++) {
          const idx = i * 3 + k;
          nodePositions[idx] += nodeVel[idx] * speed;
          const bound = k === 0 ? BOUNDS.x : k === 1 ? BOUNDS.y : BOUNDS.z;
          const center = k === 2 ? -2 : 0;
          if (Math.abs(nodePositions[idx] - center) > bound) nodeVel[idx] *= -1;
        }
      }
      nodeGeo.attributes.position.needsUpdate = true;
      updateLinks();

      dustPoints.rotation.y = t * 0.005;

      camera.position.x += (smoothPointer.x * 1.2 - camera.position.x) * 0.05;
      camera.position.y += (smoothPointer.y * 0.8 - scrollY * 0.002 - camera.position.y) * 0.05;
      camera.lookAt(0, -scrollY * 0.002, 0);

      renderer.render(scene, camera);
    };

    renderer.setAnimationLoop(tick);
    const onVisibility = () => renderer.setAnimationLoop(document.hidden ? null : tick);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      renderer.setAnimationLoop(null);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      disposables.forEach((d) => d.dispose?.());
      clock.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={mountRef} className="scene" aria-hidden="true" />;
}
