import { useEffect, useRef, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { date, name, url } from "../lib/engine";
import { Poster } from "../components/ui";
export default function MapView({ seed, parts, title }) {
  const [page, go] = useState(0);
  const [focus, select] = useState(0),
    [flat, set] = useState(false),
    [spin, rotate] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const root = useRef(),
    motion = useRef(false);
  motion.current = spin;
  const matches = useMemo(
    () =>
      parts.flatMap((movie, i) =>
        movie.id === seed.id ? [] : [{ movie, position: i + 1 }],
      ),
    [parts, seed.id],
  );
  const visible = useMemo(
    () => matches.slice(page * 6, page * 6 + 6),
    [matches, page],
  );
  const list = useMemo(
    () => [seed, ...visible.map((x) => x.movie)],
    [seed, visible],
  );
  const active = list[focus] || seed,
    edge = visible[focus - 1];
  const change = (i) => {
    select(i);
    rotate(false);
  };
  const center = parts.findIndex((m) => m.id === seed.id) + 1;
  const position = edge?.position || center;
  function selectFilm(number) {
    if (number === center) return change(0);
    const offset = number < center ? number - 1 : number - 2;
    go(Math.floor(offset / 6));
    change((offset % 6) + 1);
  }
  const tint = (i) =>
    !i ? "#8b5cf6" : visible[i - 1].position < center ? "#22d3ee" : "#fbbf24";
  useEffect(() => {
    if (flat || !visible.length || !root.current) return;
    const el = root.current,
      labels = el.querySelectorAll("button");
    let renderer;
    try {
      renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      set(true);
      return;
    }
    el.prepend(renderer.domElement);
    Object.assign(renderer.domElement.style,{position:"absolute",inset:"0",width:"100%",height:"100%",zIndex:"1",display:"block"});
    renderer.setClearColor(0x080617,1);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(5, 4, 14);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.addEventListener("start", () => rotate(false));
    controls.autoRotateSpeed = 1.15;
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 6;
    controls.maxDistance = 40;
    const ray = new T.Raycaster();
    function hit(e) {
      const r = renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(
        new T.Vector2(
          ((e.clientX - r.left) / r.width) * 2 - 1,
          1 - ((e.clientY - r.top) / r.height) * 2,
        ),
        camera,
      );
      const target = ray.intersectObjects(
        balls,
      )[0];
      if (target)
        change(points.findIndex((p) => p.equals(target.object.position)));
    }
    renderer.domElement.addEventListener("click", hit);
    let lastFit = 12;
    const resize = new ResizeObserver(() => {
      camera.aspect = el.clientWidth / el.clientHeight;
      const fit = Math.min(38, Math.max(12, 13 / camera.aspect));
      camera.position.setLength(
        Math.min(40, (camera.position.length * fit) / lastFit),
      );
      lastFit = fit;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
    });
    resize.observe(el);
    scene.add(new T.AmbientLight(0xd6caff, 1.1));
    const sun = new T.DirectionalLight(0xffffff, 3);
    sun.position.set(3, 6, 4);
    scene.add(sun);
    const points = list.map((m, i) => {
      const theta = (2 * Math.PI * (i - 1)) / (list.length - 1) - Math.PI / 2;
      const p = i
        ? new T.Vector3(
            Math.cos(theta + 0.65) * 4.2,
            Math.sin(theta + 0.65) * 2.8,
            Math.cos(theta + 0.65) * 2.2,
          )
        : new T.Vector3();
      const ball = new T.Mesh(
        new T.IcosahedronGeometry(i ? 0.55 : 0.8, 2),
        new T.MeshStandardMaterial({
          color: tint(i),
          emissive: tint(i), emissiveIntensity: 0.55,
          metalness: 0.25,
          roughness: 0.23,
        }),
      );
      ball.position.copy(p);
      scene.add(ball);
      return p;
    });
    const lines = points.slice(1).map((p, i) => {
      const line = new T.Mesh(
        new T.TubeGeometry(new T.LineCurve3(points[0],p), 12, 0.045, 8, false),
        new T.MeshBasicMaterial({
          color: tint(i + 1),
          transparent: true,
          opacity: 0.5,
        }),
      );
      scene.add(line);
      return line;
    });
    const balls = scene.children.filter((x) => x.isMesh).slice(0,points.length);
    const grid = new T.GridHelper(32,32,0x7546d9,0x30204f);
    grid.position.y = -4.2;
    scene.add(grid);
    const rings = points.map((p,i)=>{
      const ring = new T.Mesh(new T.TorusGeometry(i?0.85:1.15,0.045,12,64),new T.MeshBasicMaterial({color:tint(i)}));
      ring.position.copy(p); ring.rotation.x=Math.PI/2; scene.add(ring); return ring;
    });
    const pulses = points.slice(1).map((p,i)=>{ const orb=new T.Mesh(new T.SphereGeometry(0.09,12,12),new T.MeshBasicMaterial({color:tint(i+1)})); scene.add(orb); return orb; });
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const clock = new T.Clock();
    const stars = Array.from({ length: 1800 }, () =>
      new T.Vector3().random().subScalar(0.5).multiplyScalar(38),
    );
    scene.add(
      new T.Points(
        new T.BufferGeometry().setFromPoints(stars),
        new T.PointsMaterial({ size: 0.045, color: 0xc6b5ff }),
      ),
    );
    renderer.setAnimationLoop(() => {
      try {
      const t=clock.getElapsedTime();
      controls.autoRotate = motion.current && !reduced.matches;
      rings.forEach((ring,i)=>{ring.rotation.x=Math.PI/2+(reduced.matches?0:Math.sin(t*0.7+i)*0.55); ring.rotation.y=reduced.matches?0:t*0.45+i; ring.scale.setScalar(reduced.matches?1:1+0.12*Math.sin(t*2+i));});
      pulses.forEach((orb,i)=>{orb.visible=!reduced.matches; orb.position.copy(points[0]).lerp(points[i+1],(t*0.32+i*0.17)%1);});
      labels.forEach((label, i) => {
        const active = label.getAttribute("aria-pressed") === "true";
        balls[i].scale.setScalar((active ? 1.32 : 1)*(reduced.matches?1:1+0.07*Math.sin(t*2+i))); if(!reduced.matches){balls[i].rotation.y=t*0.45+i; balls[i].rotation.x=t*0.2;}
        if (i) lines[i - 1].material.opacity = active ? 1 : 0.37;
      });
      controls.update();
      renderer.render(scene, camera);
      points.forEach((p, i) => {
        const v = p.clone().project(camera);
        labels[i].style.transform =
          "translate(-50%,0) translate(" +
          ((1 + v.x) * el.clientWidth) / 2 +
          "px," +
          (((1 - v.y) * el.clientHeight) / 2 - 55) +
          "px)";
        labels[i].style.zIndex =
          labels[i].getAttribute("aria-pressed") === "true"
            ? 500
            : Math.max(2, Math.round(10000 * (1 - v.z)));
      });
      } catch(error) { console.error('Movie map rendering failed',error); renderer.setAnimationLoop(null); set(true); }
    });
    return () => {
      renderer.domElement.removeEventListener("click", hit);
      resize.disconnect();
      renderer.setAnimationLoop(null);
      controls.dispose();
      scene.traverse((o) => {
        o.geometry?.dispose();
        if(Array.isArray(o.material)) o.material.forEach(m=>m.dispose()); else o.material?.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [list, flat, center]);
  const order = seed.belongs_to_collection && (
    <Link className="accent" to={"/watch-order?id=" + seed.id}>
      Watch order ↗
    </Link>
  );
  return (
    <>
      <div className="line flex-wrap">
        <h2>{title}</h2>
        {order}
      </div>
      <div className="line flex-wrap my-4">
        <p>Release order · {parts.length} films</p>
        <div className="flex gap-3 text-sm">
          <span className="text-cyan-300">● Earlier</span>
          <span className="text-violet-300">● Center</span>
          <span className="text-amber-300">● Later</span>
        </div>
      </div>
      <div className="line mb-3">
        <p className="text-sm">
          {flat ? "Choose a connection" : "Drag to orbit · Tap a movie"}
        </p>
        {(
          <button onClick={() => rotate(!spin)}>
            {spin ? "Pause orbit" : "Auto orbit"}
          </button>
        )}
        {matches.length > 6 && (
          <button
            onClick={() => {
              go((page + 1) % Math.ceil(matches.length / 6));
              change(1);
            }}
          >
            {(page + 1) * 6 >= matches.length ? "← First six" : "More →"}
          </button>
        )}
      </div>
      <div className="mapLayout">
        {flat ? <div className="space" style={{perspective:900,display:'grid',placeItems:'center',isolation:'isolate'}}><style>{`@keyframes cineOrbit {from{transform:rotateY(0deg)}to{transform:rotateY(360deg)}} @keyframes cineCounter {from{transform:rotateY(0deg)}to{transform:rotateY(-360deg)}} @media(prefers-reduced-motion:reduce){.cine-orbit,.cine-counter{animation:none!important}}`}</style><div className="cine-orbit" style={{position:'relative',width:'100%',height:'100%',transformStyle:'preserve-3d',animation:spin?'cineOrbit 24s linear infinite':'none'}}>{list.map((m,i)=><div key={m.id} style={{position:'absolute',left:'50%',top:'50%',transformStyle:'preserve-3d',transform:`rotateY(${i*360/list.length}deg) translateZ(${Math.min(150,40+list.length*20)}px)`}}><button className="cine-counter" onClick={()=>change(i)} aria-pressed={focus===i} style={{position:'relative',left:'auto',top:'auto',marginLeft:-45,marginTop:-75,width:90,maxWidth:'none',display:'block',borderColor:tint(i),boxShadow:'0 0 24px '+tint(i),animation:spin?'cineCounter 24s linear infinite':'none'}}>{m.poster_path&&<img src={'https://image.tmdb.org/t/p/w185'+m.poster_path} alt="" style={{width:'100%',borderRadius:5}}/>}{name(m)}</button></div>)}</div></div> : (
          <div className="space" ref={root}>
            {list.map((m, i) => (
              <button
                style={{ borderColor: tint(i), width: "clamp(62px, 9vw, 110px)", maxWidth:"none", display:"flex", flexDirection:"column", alignItems:"center", gap:4, padding:5, background:"#101025ed", boxShadow:"0 0 20px "+tint(i)+"66" }}
                tabIndex={-1}
                title={name(m)}
                key={m.id}
                onClick={() => change(i)}
                aria-pressed={i === focus}
              >
                {m.poster_path && <img src={"https://image.tmdb.org/t/p/w185"+m.poster_path} alt="" style={{width:"100%",aspectRatio:"2/3",objectFit:"cover",borderRadius:5}} />}
                <span>#{i ? visible[i - 1].position : center} · {name(m)}</span>
              </button>
            ))}
          </div>
        )}
        <div className="panel matchPanel" aria-live="polite">
          <div className="flex gap-4 items-center">
            <Poster key={active.id} m={active} w={154} />
            <div>
              <small>
                {date(active).slice(0, 4)} ·{" "}
                {edge ? "Movie connection" : "Map center"}
              </small>
              <h2>{name(active)}</h2>
            </div>
          </div>
          {edge ? (
            <>
              <h3>{title}</h3>
              <p>
                Film {edge.position} of {parts.length} in release order
              </p>
              <Link className="btn" to={"/movie-map?id=" + active.id}>
                Explore from here →
              </Link>
            </>
          ) : (
            <p>Select a film to see what connects it to {name(seed)}.</p>
          )}
          <div className="flex gap-2 items-center justify-between text-sm">
            <button
              className="py-3 accent"
              disabled={position <= 1}
              onClick={() => selectFilm(position - 1)}
            >
              ← Previous film
            </button>
            <button
              className="py-3 accent"
              disabled={position >= parts.length}
              onClick={() => selectFilm(position + 1)}
            >
              Next film →
            </button>
          </div>
          <Link to={url(active)}>Open details ↗</Link>
        </div>
      </div>
      <div className="chips">
        {list.map((m, i) => (
          <button
            key={m.id}
            aria-pressed={focus === i}
            onClick={() => change(i)}
          >
            #{i ? visible[i - 1].position : center} · {name(m)}
          </button>
        ))}
      </div>
    </>
  );
}
