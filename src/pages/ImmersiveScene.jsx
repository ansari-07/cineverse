import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

// An atmospheric 3D camera layer; the original scene art and HTML navigation
// are intentionally independent from WebGL so the experience works on weak GPUs.
export default function ImmersiveScene({ color, onFailure }) {
  const mount = useRef(null),
    fail = useRef(onFailure);
  fail.current = onFailure;
  const [rendered, setRendered] = useState(false);
  useEffect(() => {
    const el = mount.current;
    let renderer,
      resizeObserver,
      intersection,
      frame = 0,
      disposed = false,
      visible = false;
    let px = 0,
      py = 0,
      last = 0,
      time = 0;
    const scene = new THREE.Scene(),
      camera = new THREE.PerspectiveCamera(52, 1, 0.1, 90);
    const cloud = new THREE.Group();
    scene.add(cloud);
    let seed = 913;
    function rand() {
      return ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    }
    const amount = 420,
      positions = new Float32Array(amount * 3),
      sizes = new Float32Array(amount);
    for (let i = 0; i < amount; i++) {
      positions[i * 3] = (rand() - 0.5) * 34;
      positions[i * 3 + 1] = (rand() - 0.5) * 19;
      positions[i * 3 + 2] = rand() * -48;
      sizes[i] = 0.45 + rand() * 1.7;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        tint: { value: new THREE.Color(color) },
        time: { value: 0 },
        pixelRatio: { value: 1 },
      },
      vertexShader: `attribute float aSize; uniform float time; uniform float pixelRatio; varying float vOpacity;
      void main(){ vec3 p=position; p.y+=sin(time*.13+position.x)*.16;
        vec4 mv=modelViewMatrix*vec4(p,1.0); gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(aSize*pixelRatio*34.0/max(1.0,-mv.z),1.0,8.0);
        vOpacity=0.28+0.3*sin(position.x*9.0+time*.45); }`,
      fragmentShader: `uniform vec3 tint; varying float vOpacity;
      void main(){float r=length(gl_PointCoord-.5);float a=1.0-smoothstep(.04,.5,r);gl_FragColor=vec4(tint,a*max(.12,vOpacity));}`,
    });
    cloud.add(new THREE.Points(geo, mat));
    camera.position.set(0, 0, 8);
    const move = (e) => {
      if (e.pointerType === "touch") return;
      const box = el.getBoundingClientRect();
      px = ((e.clientX - box.left) / box.width - 0.5) * 0.7;
      py = ((e.clientY - box.top) / box.height - 0.5) * 0.4;
    };
    const clear = () => {
      px = py = 0;
    };
    const parent = el.closest(".iv-chapter");
    function resize() {
      if (!renderer || disposed) return;
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }
    function tick(now) {
      frame = 0;
      if (disposed || !visible || document.hidden) return;
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      time += dt;
      mat.uniforms.time.value = time;
      camera.position.x += (px - camera.position.x) * 0.045;
      camera.position.y += (-py - camera.position.y) * 0.045;
      cloud.rotation.z = Math.sin(time * 0.09) * 0.018;
      renderer.render(scene, camera);
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      if (visible && !document.hidden && !disposed) {
        if (!frame) {
          last = 0;
          frame = requestAnimationFrame(tick);
        }
      } else if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    }
    function lost(e) {
      e.preventDefault();
      fail.current();
    }
    function cleanup() {
      if (disposed) return;
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      intersection?.disconnect();
      document.removeEventListener("visibilitychange", sync);
      parent?.removeEventListener("pointermove", move);
      parent?.removeEventListener("pointerleave", clear);
      renderer?.domElement.removeEventListener("webglcontextlost", lost);
      geo.dispose();
      mat.dispose();
      renderer?.dispose();
      renderer?.domElement.remove();
    }
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: false,
        powerPreference: "low-power",
      });
      const ratio = Math.min(window.devicePixelRatio || 1, 1.35);
      renderer.setPixelRatio(ratio);
      mat.uniforms.pixelRatio.value = ratio;
      renderer.setClearColor(0x000000, 0);
      renderer.domElement.setAttribute("aria-hidden", "true");
      renderer.domElement.addEventListener("webglcontextlost", lost);
      el.appendChild(renderer.domElement);
      resize();
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(el);
      intersection = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
      });
      intersection.observe(el);
      parent?.addEventListener("pointermove", move, { passive: true });
      parent?.addEventListener("pointerleave", clear);
      document.addEventListener("visibilitychange", sync);
      setRendered(true);
    } catch {
      cleanup();
      fail.current();
    }
    return cleanup;
  }, [color]);
  return (
    <div
      className="iv-canvas"
      ref={mount}
      data-rendered={rendered}
      aria-hidden="true"
    />
  );
}
