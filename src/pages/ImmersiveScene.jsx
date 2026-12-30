import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

// Decorative only: every discovery action is provided by accessible HTML outside the canvas.
export default function ImmersiveScene({ color, onFailure }) {
  const mount = useRef(null);
  const target = useRef(color);
  const fail = useRef(onFailure);
  target.current = color;
  fail.current = onFailure;
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    const el = mount.current;
    let renderer,
      observer,
      visibility,
      frame = 0,
      destroyed = false;
    let visible = true,
      pointerX = 0,
      pointerY = 0;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(41, 1, 0.1, 100);
    camera.position.set(0, 0, 12.8);
    const root = new THREE.Group();
    scene.add(root);
    const tint = new THREE.Color(target.current);
    const materials = [];
    const glow = (opacity = 1) => {
      const material = new THREE.MeshBasicMaterial({
        color: tint,
        transparent: opacity < 1,
        opacity,
        depthWrite: opacity === 1,
        blending: opacity < 1 ? THREE.AdditiveBlending : THREE.NormalBlending,
      });
      materials.push(material);
      return material;
    };
    const metal = new THREE.MeshStandardMaterial({
      color: 0x293044,
      metalness: 0.76,
      roughness: 0.34,
    });
    const ambient = new THREE.AmbientLight(0x8998bb, 1.6);
    const key = new THREE.PointLight(tint, 130, 20, 1.5);
    key.position.set(3, 5, 6);
    scene.add(ambient, key);
    const inner = new THREE.Group();
    root.add(inner);
    const halo = glow(0.68),
      accent = glow(0.95),
      faint = glow(0.15);
    function torus(radius, tube, material, z = 0) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius, tube, 7, 96),
        material,
      );
      ring.position.z = z;
      inner.add(ring);
      return ring;
    }
    torus(2.63, 0.09, metal);
    torus(2.52, 0.028, halo, 0.13);
    torus(2.78, 0.015, faint, -0.12);
    torus(2.11, 0.02, halo, -0.38);
    torus(1.84, 0.012, faint, -0.44);
    const outer = new THREE.Group();
    root.add(outer);
    const segment = new THREE.BoxGeometry(0.18, 0.5, 0.16);
    const segments = new THREE.InstancedMesh(segment, metal, 48);
    const details = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.025, 0.4, 0.04),
      accent,
      48,
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      dummy.position.set(2.94 * Math.cos(a), 2.94 * Math.sin(a), 0.02);
      dummy.rotation.set(0, 0, a - Math.PI / 2);
      dummy.updateMatrix();
      segments.setMatrixAt(i, dummy.matrix);
      dummy.position.z = 0.14;
      dummy.updateMatrix();
      details.setMatrixAt(i, dummy.matrix);
    }
    outer.add(segments, details);
    const orb = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.25, 2),
      new THREE.MeshBasicMaterial({
        color: tint,
        wireframe: true,
        transparent: true,
        opacity: 0.22,
      }),
    );
    materials.push(orb.material);
    root.add(orb);
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.69, 1),
      new THREE.MeshBasicMaterial({
        color: tint,
        wireframe: true,
        transparent: true,
        opacity: 0.48,
      }),
    );
    materials.push(core.material);
    root.add(core);
    const orbital = new THREE.Group();
    root.add(orbital);
    for (let i = 0; i < 3; i++) {
      const r = new THREE.Mesh(
        new THREE.TorusGeometry(3.43 + i * 0.14, 0.012, 5, 100),
        faint,
      );
      r.rotation.set(0.64 + i * 0.35, 0.8 - i * 0.53, i * 0.4);
      orbital.add(r);
    }
    // Deterministic star field; no external textures or network requests.
    let seed = 37;
    const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const stars = new Float32Array(630 * 3);
    for (let i = 0; i < stars.length; i += 3) {
      stars[i] = (rand() - 0.5) * 29;
      stars[i + 1] = (rand() - 0.5) * 19;
      stars[i + 2] = -1 - rand() * 20;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(stars, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xd0ddff,
      size: 0.045,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);
    let last = 0,
      elapsed = 0;
    function tick(now) {
      frame = 0;
      if (destroyed || !visible || document.hidden) return;
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      elapsed += dt;
      tint.lerp(new THREE.Color(target.current), Math.min(1, dt * 3));
      materials.forEach((m) => m.color.copy(tint));
      key.color.copy(tint);
      root.rotation.x += (pointerY * 0.16 - root.rotation.x) * 0.045;
      root.rotation.y += (pointerX * 0.22 + 0.12 - root.rotation.y) * 0.045;
      inner.rotation.z = elapsed * 0.12;
      outer.rotation.z = -elapsed * 0.085;
      orbital.rotation.y = elapsed * 0.09;
      orb.rotation.set(elapsed * 0.08, elapsed * 0.17, 0);
      core.rotation.set(-elapsed * 0.18, elapsed * 0.12, elapsed * 0.11);
      starField.rotation.z = elapsed * 0.006;
      renderer.render(scene, camera);
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      if (visible && !document.hidden && !destroyed) {
        if (!frame) {
          last = 0;
          frame = requestAnimationFrame(tick);
        }
      } else if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    }
    function resize() {
      if (!renderer || destroyed) return;
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.position.z = camera.aspect < 1.1 ? 15.7 : 12.8;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }
    function move(e) {
      const rect = el.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    }
    function leave() {
      pointerX = pointerY = 0;
    }
    function lost(e) {
      e.preventDefault();
      fail.current();
    }
    function dispose() {
      destroyed = true;
      if (frame) cancelAnimationFrame(frame);
      observer?.disconnect();
      visibility?.disconnect();
      document.removeEventListener("visibilitychange", sync);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      renderer?.domElement.removeEventListener("webglcontextlost", lost);
      const geometries = new Set(),
        mats = new Set();
      scene.traverse((o) => {
        if (o.geometry) geometries.add(o.geometry);
        if (o.material) mats.add(o.material);
      });
      geometries.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      renderer?.dispose();
      renderer?.domElement.remove();
    }
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
      renderer.setClearColor(0x000000, 0);
      renderer.domElement.setAttribute("aria-hidden", "true");
      renderer.domElement.addEventListener("webglcontextlost", lost);
      el.appendChild(renderer.domElement);
      resize();
      observer = new ResizeObserver(resize);
      observer.observe(el);
      visibility = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
      });
      visibility.observe(el);
      el.addEventListener("pointermove", move, { passive: true });
      el.addEventListener("pointerleave", leave);
      document.addEventListener("visibilitychange", sync);
      sync();
      setRendered(true);
    } catch {
      dispose();
      fail.current();
    }
    return dispose;
  }, []);
  return (
    <div
      ref={mount}
      className="iv-canvas"
      aria-hidden="true"
      data-rendered={rendered}
    />
  );
}
