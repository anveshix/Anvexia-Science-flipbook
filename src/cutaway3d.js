/* ==========================================================================
   EVCUT — cutaway 3D bench for the Try-It labs.
   A model is described once (shells, organelles, anchors, bilingual parts) and
   the bench supplies the cut, the hotspots, the guided tour and the camera.
   Everything is procedural: no images, no eval. build.py ships this file and
   each book to assets/3d/, and a lab asks for them when it opens.

   How the cut works: every shell is a radial shape R(direction). A plane moves
   through it, fragments in front of the plane are dropped, and a real cap mesh
   is rebuilt on the section so the cut face looks solid. Organelles carry their
   own offset attribute, so each one opens along the same direction later.
   Tissues use layers instead of shells: closed bodies with cell-shaped pockets,
   each clipped by its own plane. Where a body is cut you look at the inside of
   its far surface, painted in the wall colour, so the section reads as solid.
   Live models (chapter Motion) have nothing to cut: the same slider is time,
   build() returns bodies on moving groups, and tick(time, values) places them.
   Returns null when three.js or WebGL is missing; callers keep the flat lab.
   ========================================================================== */
const EVCUT = (() => {
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ramp = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
  const smooth = (a, b, v) => { const t = ramp(a, b, v); return t * t * (3 - 2 * t); };
  const calm = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
  /* cheap smooth wobble, stable for a given direction */
  const wob = (x, y, z) => (Math.sin(x * 2.3 + y * 1.7 + 0.6) + Math.sin(y * 3.1 - z * 2.2 + 1.9) + Math.sin(z * 2.7 + x * 1.3 + 4.1)) / 3;

  /* ---------------------------- geometry kit ----------------------------- */
  function kit() {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    /* parametric grid; auto-oriented outward, or inward when asked */
    function grid(nu, nv, f, inward, tint) {
      const pos = [], idx = [], t = [];
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const p = f(i / nu, j / nv); pos.push(p[0], p[1], p[2]);
        t.push(tint ? tint(i / nu, j / nv) : 0);
      }
      const w = nu + 1;
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const a = j * w + i, b = a + 1, c = a + w, d = c + 1;
        idx.push(a, b, d, a, d, c);
      }
      let vol = 0;
      for (let k = 0; k < idx.length; k += 3) {
        const a = idx[k] * 3, b = idx[k + 1] * 3, c = idx[k + 2] * 3;
        vol += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1])
             - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c])
             + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]);
      }
      if ((vol < 0) !== !!inward) for (let k = 0; k < idx.length; k += 3) { const s = idx[k]; idx[k] = idx[k + 1]; idx[k + 1] = s; }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx); g.computeVertexNormals();
      /* weld the wrap seam and the poles so no crease shows */
      const n = g.attributes.normal, same = (a, b) => Math.abs(pos[a * 3] - pos[b * 3]) + Math.abs(pos[a * 3 + 1] - pos[b * 3 + 1]) + Math.abs(pos[a * 3 + 2] - pos[b * 3 + 2]) < 1e-5;
      const join = list => {
        let x = 0, y = 0, z = 0;
        list.forEach(i => { x += n.getX(i); y += n.getY(i); z += n.getZ(i); });
        const l = Math.hypot(x, y, z) || 1;
        list.forEach(i => n.setXYZ(i, x / l, y / l, z / l));
      };
      for (let j = 0; j <= nv; j++) if (same(j * w, j * w + nu)) join([j * w, j * w + nu]);
      for (let i = 0; i <= nu; i++) if (same(i, nv * w + i)) join([i, nv * w + i]);
      [0, nv].forEach(j => { if (same(j * w, j * w + (nu >> 1)) && same(j * w, j * w + (nu >> 2))) join(Array.from({ length: w }, (_, i) => j * w + i)); });
      g.userData.t = t;
      return g;
    }
    /* direction for (u,v), poles on the z axis so front caps stay tidy */
    const dir = (u, v) => { const a = u * TAU, b = v * Math.PI, s = Math.sin(b); return [Math.cos(a) * s, Math.sin(a) * s, Math.cos(b)]; };
    /* a closed surface from a radial function R(x,y,z) of the unit direction */
    const radial = (R, nu, nv, inward) => grid(nu, nv, (u, v) => { const d = dir(u, v), r = R(d[0], d[1], d[2]); return [d[0] * r, d[1] * r, d[2] * r]; }, inward);
    /* superellipsoid; n = 2 is an ellipsoid, larger n is boxier */
    function ell(a, b, c, n, warp, inward, nu, nv) {
      return grid(nu || 24, nv || 14, (u, v) => {
        const d = dir(u, v), k = Math.pow(Math.pow(Math.abs(d[0]), n) + Math.pow(Math.abs(d[1]), n) + Math.pow(Math.abs(d[2]), n), -1 / n);
        const p = [d[0] * k * a, d[1] * k * b, d[2] * k * c];
        return warp ? warp(p) : p;
      }, inward);
    }
    /* flat membrane sac that follows a path in the xy plane and stands up in z;
       its top edge is tinted, which reads as the pale cut edge of a cisterna */
    function ribbon(path, o) {
      const n = o.n || 60, m = 8, w = o.w || 0.02;
      return grid(n, m, (u, v) => {
        const e = 0.002, a = path(Math.max(0, u - e)), b = path(Math.min(1, u + e)), p = path(u);
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
        const end = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(2 * u - 1), o.end || 40)));
        const c = Math.cos(v * TAU), s = Math.sin(v * TAU);
        const q = Math.pow(Math.pow(Math.abs(c), 4) + Math.pow(Math.abs(s), 4), -0.25);
        const top = typeof o.top === "function" ? o.top(p[0], p[1], u) : o.top, bot = o.bot;
        const h = (top - bot) / 2 * (0.9 + 0.1 * end), mid = (top + bot) / 2;
        const t = w * end * c * q;
        return [p[0] + nx * t, p[1] + ny * t, mid + h * s * q];
      }, false, (u, v) => o.edge === 0 ? 0 : smooth(o.lip || 0.72, 0.98, Math.sin(v * TAU)) * (o.edge || 1));
    }
    const tube = (pts, r, seg, closed, rs) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), !!closed), seg || 40, r, rs || 7, !!closed);
    /* round normals at any detail, so even a 20-face grain shades like a ball */
    const ball = (r, d) => { const g = new THREE.IcosahedronGeometry(r, d === undefined ? 2 : d), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) n.setXYZ(i, p.getX(i) / r, p.getY(i) / r, p.getZ(i) / r); return g; };
    function place(g, x, y, z, rz, ry, rx, s) {
      const o = new THREE.Group();
      o.position.set(x || 0, y || 0, z || 0); o.rotation.set(rx || 0, ry || 0, rz || 0, "ZYX");
      if (s) o.scale.set(s, s, s);
      o.updateMatrix(); g.applyMatrix4(o.matrix); return g;
    }
    /* merge many pieces into one draw call. Items: {g, c, e, t}; c/e = centre
       and half extents used for the "open this organelle" cut */
    function merge(items) {
      let nv = 0, ni = 0;
      items.forEach(it => { nv += it.g.attributes.position.count; ni += it.g.index ? it.g.index.count : it.g.attributes.position.count; });
      const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), O = new Float32Array(nv * 3), T = new Float32Array(nv), I = new Uint32Array(ni);
      let v = 0, k = 0;
      items.forEach(it => {
        const p = it.g.attributes.position, n = it.g.attributes.normal, c = p.count, tt = it.g.userData.t;
        P.set(p.array.subarray ? p.array.subarray(0, c * 3) : p.array, v * 3); N.set(n.array, v * 3);
        for (let i = 0; i < c; i++) {
          if (it.c) for (let a = 0; a < 3; a++) O[(v + i) * 3 + a] = (P[(v + i) * 3 + a] - it.c[a]) / it.e[a];
          else O[(v + i) * 3] = O[(v + i) * 3 + 1] = O[(v + i) * 3 + 2] = -9;
          T[v + i] = tt && tt.length === c ? tt[i] : (it.t || 0);
        }
        if (it.g.index) for (let i = 0; i < it.g.index.count; i++) I[k++] = it.g.index.array[i] + v;
        else for (let i = 0; i < c; i++) I[k++] = v + i;
        v += c; it.g.dispose();
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(P, 3));
      g.setAttribute("normal", new THREE.BufferAttribute(N, 3));
      g.setAttribute("aO", new THREE.BufferAttribute(O, 3));
      g.setAttribute("aT", new THREE.BufferAttribute(T, 1));
      g.setIndex(new THREE.BufferAttribute(I, 1));
      return g;
    }
    /* half extents of a placed piece, seen from its centre */
    function extent(g, c) {
      const p = g.attributes.position, e = [1e-3, 1e-3, 1e-3];
      for (let i = 0; i < p.count; i++) { e[0] = Math.max(e[0], Math.abs(p.getX(i) - c[0])); e[1] = Math.max(e[1], Math.abs(p.getY(i) - c[1])); e[2] = Math.max(e[2], Math.abs(p.getZ(i) - c[2])); }
      return e;
    }
    return { rnd, grid, radial, ell, ribbon, tube, ball, place, merge, extent, dir };
  }

  /* ------------------------------ material ------------------------------- */
  const GLSL_V = "attribute vec3 aO;attribute float aT;centroid varying vec3 vP;centroid varying vec3 vO;varying float vT;\n";
  const GLSL_F = "centroid varying vec3 vP;centroid varying vec3 vO;varying float vT;uniform vec3 uDir;uniform vec3 uEdge;uniform vec3 uRim;uniform float uD;uniform float uOpen;uniform float uGel;uniform float uScale;uniform float uAmp;uniform float uBump;uniform float uSky;uniform vec2 uBand;uniform float uFill;uniform vec4 uLip;uniform float uDimB;uniform float uHiB;uniform float uHi;uniform float uDim;\n" +
    "#ifdef GEL\nuniform vec4 uHa[16];uniform vec4 uHb[16];uniform int uHn;\n#endif\n" +
    "float h3(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\n" +
    "float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}\n";
  /* a thin line in the wall colour where a pocket meets the cut */
  const lip = o => { const c = new THREE.Color(o.edge === undefined ? o.color : o.edge), v = new Float32Array([c.r, c.g, c.b, o.lip || 0]); return v; };
  function skin(o, U, bin) {
    const m = new THREE.MeshStandardMaterial({
      color: o.color, roughness: o.rough === undefined ? 0.5 : o.rough, metalness: 0,
      side: THREE.DoubleSide, transparent: !!o.alpha, opacity: o.alpha || 1, depthWrite: !o.clear
    });
    if (o.glow) { m.emissive = new THREE.Color(o.color); m.emissiveIntensity = o.glow; }
    const u = {
      uDir: U.dir, uD: o.plane || U.free, uOpen: o.open || U.free, uGel: o.gel || U.none,
      uEdge: { value: new THREE.Color(o.edge === undefined ? o.color : o.edge) },
      uRim: { value: new THREE.Color(o.rim === undefined ? 0x2a3440 : o.rim) },
      uScale: { value: o.scale || 9 }, uAmp: { value: o.amp === undefined ? 0.16 : o.amp }, uBump: { value: o.bump === undefined ? 0.02 : o.bump },
      uSky: { value: o.sky === undefined ? 0.16 : o.sky }, uFill: { value: o.fill || 0 }, uBand: { value: new THREE.Vector2(o.band ? o.band[0] : 0, o.band ? o.band[1] : 0) }, uHi: { value: 0 }, uDim: { value: 0 }, uDimB: { value: 0 }, uHiB: { value: 0 },
      uLip: { value: lip(o) }
    };
    if (o.holes) { m.defines = Object.assign(m.defines || {}, { GEL: 1 }); u.uHa = o.holes.a; u.uHb = o.holes.b; u.uHn = o.holes.n; }
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = GLSL_V + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvP=position;vO=aO;vT=aT;");
      sh.fragmentShader = GLSL_F + sh.fragmentShader
        .replace("#include <clipping_planes_fragment>", "if(dot(vP,uDir)>uD||dot(vO,uDir)>uOpen)discard;\n#ifdef GEL\nfor(int i=0;i<uHn;i++){vec2 q=vP.xy-uHa[i].xy;q=vec2(q.x*uHa[i].z+q.y*uHa[i].w,q.y*uHa[i].z-q.x*uHa[i].w);q.y-=uHb[i].z*q.x*q.x;q=abs(q)/(uHb[i].xy*.93);if(max(q.x,q.y)<1.&&pow(q.x,2.4)+pow(q.y,2.4)<1.)discard;}\n#endif\nfloat nz=.6*n3(vP*uScale)+.4*n3(vP*uScale*2.7+3.1);")
        .replace("#include <color_fragment>", "diffuseColor.rgb*=1.+uAmp*(nz-.5)*2.2;diffuseColor.rgb=mix(diffuseColor.rgb,uEdge,clamp(vT,0.,1.));\nif(uBand.x>0.)diffuseColor.rgb*=1.-uBand.y*smoothstep(-.1,.5,sin(vP.x*uBand.x+nz*1.2));")
        .replace("#include <normal_fragment_maps>", "vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 R1=cross(sy,normal),R2=cross(normal,sx);float dt=dot(sx,R1)*faceDirection;normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(nz)*uBump*R1+dFdy(nz)*uBump*R2));")
        .replace("#include <opaque_fragment>", "float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.6);outgoingLight+=uRim*fr;vec3 rf=reflect(-normalize(vViewPosition),normal);outgoingLight+=uSky*(.25+fr)*(smoothstep(-.1,.9,rf.y)*vec3(.75,.88,1.)+1.6*smoothstep(.86,.97,dot(rf,vec3(-.42,.62,.66))));\noutgoingLight*=mix(.42,1.,smoothstep(0.,.2,dot(vP,uDir)-uGel));\nfloat dm=uDim,hi=uHi;if(uLip.w>0.)outgoingLight=mix(outgoingLight,uLip.rgb*.95,smoothstep(uLip.w,uLip.w*.35,uD-dot(vP,uDir)));\nif(!gl_FrontFacing){outgoingLight=uEdge*(.74+.2*nz)*mix(1.,uFill,step(.001,uFill));dm=uDimB;hi=uHiB;}\nfloat lum=dot(outgoingLight,vec3(.3,.59,.11));outgoingLight=mix(outgoingLight,mix(vec3(lum),outgoingLight,.8)*.5,dm);\noutgoingLight+=hi*(outgoingLight*.12+(uRim+.1)*fr);\n#include <opaque_fragment>");
    };
    m.userData.u = u; m.userData.back = o.back; bin.push(m); return m;
  }

  /* -------------------------------- stage -------------------------------- */
  const ICON = {
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    left: '<path d="M9 6 4 11l5 5"/><path d="M4 11h9a6 6 0 0 1 6 6v1"/>', right: '<path d="m15 6 5 5-5 5"/><path d="M20 11h-9a6 6 0 0 0-6 6v1"/>',
    reset: '<path d="M4 9V4h5"/><path d="M4.6 9A8 8 0 1 1 4 13"/>'
  };
  const icon = k => '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[k] + '</svg>';
  const both = (en, hi, tag) => {
    const lang = typeof EV !== "undefined" ? EV.lang : "both", a = '<' + tag + ' lang="en">' + esc(en) + '</' + tag + '>', b = '<' + tag + ' lang="hi">' + esc(hi) + '</' + tag + '>';
    return lang === "en" ? a : lang === "hi" ? b : a + b;
  };

  /* mount(body, spec): spec = {models:{id:{label,build}}, model, start, tour, cap} */
  function mount(body, spec) {
    if (typeof THREE === "undefined" || typeof document === "undefined") return null;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" }); } catch (e) { return null; }
    const ids = Object.keys(spec.models), reduce = calm();
    const DIRS = { front: [0, 0, 1], top: [0, 1, 0], side: [1, 0, 0] };

    body.innerHTML =
      '<div class="sim-circuit cut-wrap"><div class="cut-view"><div class="cut-dots"></div><div class="cut-reads" hidden></div>' +
      '<div class="cut-tools" role="group" aria-label="' + esc(BI("View controls", "दृश्य नियंत्रण")) + '">' +
      [["plus", "Zoom in", "पास लाएँ"], ["minus", "Zoom out", "दूर करें"], ["left", "Rotate left", "बाएँ घुमाएँ"], ["right", "Rotate right", "दाएँ घुमाएँ"], ["reset", "Reset view", "दृश्य रीसेट"]]
        .map(b => '<button type="button" data-cut-tool="' + b[0] + '" title="' + esc(BI(b[1], b[2])) + '" aria-label="' + esc(BI(b[1], b[2])) + '">' + icon(b[0]) + '</button>').join("") + '</div></div>' +
      '<div class="cut-bar"><label class="cut-slide"><span>' + esc(BI("Open the layers", "परतें खोलें")) + '</span><b class="cut-now"></b>' +
      '<input type="range" min="0" max="100" step="1" value="0" aria-label="' + esc(BI("Open the layers", "परतें खोलें")) + '"></label>' +
      '<div class="sim-seg cut-dirs" role="group" aria-label="' + esc(BI("Cut from", "कटाव की दिशा")) + '">' +
      [["front", "Front", "सामने"], ["top", "Top", "ऊपर"], ["side", "Side", "बगल"]].map(d => '<button type="button" data-cut-dir="' + d[0] + '">' + esc(BI(d[1], d[2])) + '</button>').join("") + '</div>' +
      '<button type="button" class="cut-play" data-cut-play hidden></button></div></div>' +
      '<div class="sim-panel cut-panel">' +
      (ids.length > 1 ? '<div class="sim-seg cut-models' + (ids.length === 4 ? " two" : "") + '" role="group" aria-label="' + esc(BI("Choose a model", "मॉडल चुनें")) + '">' + ids.map(i => '<button type="button" data-cut-model="' + i + '">' + esc(BI(spec.models[i].label[0], spec.models[i].label[1])) + '</button>').join("") + '</div>' : "") +
      '<div class="cut-live" hidden></div><div class="cut-tour"></div><div class="cut-card" role="status" aria-live="polite"></div>' +
      '<div class="cut-list" role="group" aria-label="' + esc(BI("Parts", "भाग")) + '"></div>' +
      '<p class="sim-cap">' + esc(spec.cap) + '</p></div>';
    const $ = s => body.querySelector(s);
    const view = $(".cut-view"), dots = $(".cut-dots"), slider = $(".cut-slide input"), now = $(".cut-now"), tourBox = $(".cut-tour"), card = $(".cut-card"), list = $(".cut-list");
    const live = $(".cut-live"), reads = $(".cut-reads"), playBtn = $(".cut-play");

    /* ---- scene ---- */
    const ratio = Math.min(window.devicePixelRatio || 1, 1.7);
    let quality = 1, slow = 0;
    renderer.setPixelRatio(ratio);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = 7; renderer.toneMappingExposure = 1.12; /* 7 = NeutralToneMapping: keeps the textbook colours */
    renderer.setClearColor(0x000000, 0);
    renderer.localClippingEnabled = true; renderer.shadowMap.enabled = true; renderer.shadowMap.type = 1; renderer.shadowMap.autoUpdate = false; /* 1 = PCFShadowMap */
    const canvas = renderer.domElement;
    canvas.className = "sim-stage"; canvas.tabIndex = 0; canvas.style.touchAction = "none";
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", BI("3D cutaway model. Arrow keys rotate, plus and minus zoom.", "3D कटाव मॉडल। तीर कुंजियाँ घुमाती हैं, प्लस व माइनस ज़ूम करते हैं।"));
    view.insertBefore(canvas, dots);
    const bin = [], scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1.5, 0.1, 60);
    scene.add(new THREE.HemisphereLight(0xf2f7ff, 0x3a3f52, 1.05));
    const sun = new THREE.DirectionalLight(0xfff4e2, 2.5);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.012; sun.shadow.radius = 5;
    Object.assign(sun.shadow.camera, { left: -2.7, right: 2.7, top: 2.7, bottom: -2.7, near: 1, far: 14 });
    scene.add(sun); scene.add(sun.target);

    /* ---- shared cut state ---- */
    const U = { dir: { value: new THREE.Vector3(0, 0, 1) }, free: { value: 99 }, none: { value: -99 }, gel: { value: -99 }, org: { value: 2 }, nuc: { value: 2 }, vac: { value: 2 } };
    const built = {}; let model = null, modelId = "";
    let cut = 0, cutGoal = 0, dirKey = "front", sel = null, hot = [], raf = 0, last = 0, dirty = 3, tour = null, dead = false;
    let run = false, vals = {}, follow = null; /* live models: playing, control values, part the camera follows */
    const camNow = { yaw: 0.5, pol: 1.2, dist: 9, x: 0, y: 0, z: 0 }, camGoal = Object.assign({}, camNow);
    let fitDist = 9;

    /* ---- model building ---- */
    const defaults = L => { const v = {}; (L.pick || []).forEach(p => { v[p.id] = p.value; }); (L.ctl || []).forEach(c => { v[c.id] = c.value; }); return v; };
    function build(id) {
      if (built[id]) return built[id];
      const K = kit(), root = new THREE.Group(), out = { root, parts: [], anchors: {}, other: {}, mats: {}, meshes: [], shells: [], layers: [], lids: [], holes: { a: { value: new Float32Array(64) }, b: { value: new Float32Array(64) }, n: { value: 0 }, all: [] } };
      const tag = (mesh, part, rig) => { mesh.userData.part = part; (out.mats[part] = out.mats[part] || []).push(mesh.material); out.meshes.push(mesh); (rig || root).add(mesh); return mesh; };
      const A = {
        K, U,
        skin: o => skin(o, U, bin),
        /* add a merged body for one part */
        body(part, items, o, cast, rig) {
          const g = K.merge(items); bin.push(g);
          const m = new THREE.Mesh(g, skin(o, U, bin)); m.castShadow = cast !== false; m.receiveShadow = true; m.userData.open = o.open || null; m.userData.plane = o.plane || U.free;
          if (o.plane && o.plane.clip) { m.material.clippingPlanes = [o.plane.clip]; m.material.clipShadows = true; }
          /* the removed lid must not keep shading the inside: clip it for shadows */
          if (o.open && items[0].c) { const lid = new THREE.Plane(new THREE.Vector3(0, 0, -1), 99); m.material.clippingPlanes = [lid]; m.material.clipShadows = true; out.lids.push({ lid, open: o.open, z: items[0].c[2], e: items[0].e[2] }); }
          return tag(m, part, rig);
        },
        /* live models: a group that moves, bodies whose shape changes with a
           control, and short symbols or numbers written into the scene */
        rig(parent) { const g = new THREE.Group(); (parent || root).add(g); return g; },
        reshape(mesh, items) { const g = K.merge(items); bin[bin.indexOf(mesh.geometry)] = g; mesh.geometry.dispose(); mesh.geometry = g; },
        text(str, o, rig) {
          const c = document.createElement("canvas"), x = c.getContext("2d"), t = new THREE.CanvasTexture(c), g = new THREE.PlaneGeometry(1, 1);
          const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide }), mesh = new THREE.Mesh(g, m); let was = null;
          t.colorSpace = THREE.SRGBColorSpace; bin.push(t, g, m); mesh.renderOrder = 5; (rig || root).add(mesh);
          mesh.write = s => {
            if (s === was) return; was = s;
            const font = "700 60px Arial,sans-serif"; x.font = font;
            const w = Math.ceil(x.measureText(s).width) + 16;
            if (w !== c.width) { t.dispose(); c.width = w; c.height = 76; }
            x.clearRect(0, 0, w, 76); x.font = font; x.textBaseline = "middle"; x.fillStyle = o.color || "#fff"; x.fillText(s, 8, 40);
            t.needsUpdate = true; mesh.scale.set(o.h * w / 76, o.h, 1);
          };
          mesh.write(str); return mesh;
        },
        /* a shell layer: outer radial R0, inner R1 (null = solid gel) */
        shell(part, R0, R1, o) {
          const lim = { value: 99 }, mats = Object.assign({ plane: lim }, o.skin);
          const items = [{ g: K.radial(R0, o.nu || 96, o.nv || 34) }];
          if (R1) items.push({ g: K.radial(R1, 72, 26, true) });
          const m = A.body(part, items, R1 ? mats : Object.assign({ plane: lim }, o.cap), false); m.userData.plane = lim; m.renderOrder = 2;
          const S = 180, rings = o.stripes || [0, 0], n = rings.length, pos = new Float32Array((S + 1) * n * 3), nor = new Float32Array((S + 1) * n * 3), tin = new Float32Array((S + 1) * n), off = new Float32Array((S + 1) * n * 3).fill(-9), idx = [];
          for (let r = 0; r < n; r++) for (let i = 0; i <= S; i++) tin[r * (S + 1) + i] = rings[r];
          for (let r = 0; r < n - 1; r++) for (let i = 0; i < S; i++) { const a = r * (S + 1) + i, b = a + 1, c = a + S + 1, d = c + 1; idx.push(a, d, c, a, b, d); }
          const g = new THREE.BufferGeometry(); bin.push(g);
          g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
          g.setAttribute("aO", new THREE.BufferAttribute(off, 3)); g.setAttribute("aT", new THREE.BufferAttribute(tin, 1)); g.setIndex(idx);
          const cap = new THREE.Mesh(g, skin(Object.assign({}, o.cap, R1 ? null : { holes: out.holes }), U, bin)); cap.receiveShadow = true; cap.frustumCulled = false; cap.renderOrder = 1; cap.userData.plane = U.free;
          tag(cap, part);
          out.shells.push({ R0, R1, lim, cap, pos, nor, S, n, lift: o.lift || 0, span: o.span, from: o.from || 0, gel: !R1, part });
        },
        /* an organelle that opens is not filled by the cytoplasm around it */
        hole(x, y, rx, ry, rot, bend) {
          const h = out.holes, i = h.all.length * 4; h.all.push([x, y, rx, ry, rot, bend || 0]);
          h.a.value.set([x, y, Math.cos(rot), Math.sin(rot)], i); h.b.value.set([rx, ry, bend || 0, 0], i);
        },
        /* is this point on the cytoplasm free of organelles? */
        free: (x, y, gap) => !out.holes.all.some(h => {
          const c = Math.cos(h[4]), s = Math.sin(h[4]), dx = x - h[0], dy = y - h[1], a = dx * c + dy * s, b = dy * c - dx * s - h[5] * a * a;
          return Math.pow(a / (h[2] + gap), 2) + Math.pow(b / (h[3] + gap), 2) < 1;
        }),
        /* a flat layer: its plane moves from the front face to `lift` while the
           slider goes from `from` to `until`; `deep` darkens what lies below */
        layer(o) {
          const l = { value: 99, clip: new THREE.Plane(new THREE.Vector3(0, 0, -1), 99), deep: { value: -99 }, lift: o.lift || 0, from: o.from || 0, until: o.until || 0.62, depth: o.depth || 0.2, whole: !!o.whole };
          out.layers.push(l); return l;
        },
        /* small bodies that stay whole on a front cut but follow the other two */
        get whole() { return out.whole || (out.whole = A.layer({ whole: true })); },
        shellPlane: part => out.shells.find(s => s.part === part).lim,
        /* with a layer, the point rides on that layer's cut face */
        anchor(part, p, layer) { p.layer = layer && layer.clip ? layer : null; p.rig = layer && !layer.clip ? layer : null; (out.anchors[part] = out.anchors[part] || []).push(p); },
        /* where the hotspot sits on a top or side cut: it rides that plane, and
           shows only while the cut is between the two heights */
        anchorAt(dir, part, p, lo, hi) { p.lo = lo === undefined ? -99 : lo; p.hi = hi === undefined ? 99 : hi; (out.other[dir] = out.other[dir] || {})[part] = p; }
      };
      const M = spec.models[id];
      out.tick = M.build(A); out.live = M.live || null; if (M.live) out.vals = defaults(M.live);
      out.parts = M.parts; out.half = M.half; out.fit = M.fit || M.half; out.flush = !!M.flush; out.dirs = M.dirs || ["front", "top", "side"]; out.home = Object.assign({}, HOME, M.live && { top: [0, 0.24] }, M.home);
      return (built[id] = out);
    }

    /* basis of the cut plane: right × up = direction */
    const BASIS = { front: [[1, 0, 0], [0, 1, 0]], top: [[0, 0, 1], [1, 0, 0]], side: [[0, 1, 0], [0, 0, 1]] };
    const inside = (R, x, y, z) => { const l = Math.hypot(x, y, z); return l < 1e-6 || l < R(x / l, y / l, z / l); };
    /* distance from the plane centre to the shell in the plane, by bisection */
    function reach(R, b, d, ang) {
      const D = DIRS[dirKey], cx = D[0] * d, cy = D[1] * d, cz = D[2] * d, c = Math.cos(ang), s = Math.sin(ang);
      const dx = b[0][0] * c + b[1][0] * s, dy = b[0][1] * c + b[1][1] * s, dz = b[0][2] * c + b[1][2] * s;
      let lo = 0, hi = 3.6;
      for (let k = 0; k < 13; k++) { const m = (lo + hi) / 2; if (inside(R, cx + dx * m, cy + dy * m, cz + dz * m)) lo = m; else hi = m; }
      return [cx + dx * lo, cy + dy * lo, cz + dz * lo];
    }
    function rebuildCap(s, d) {
      const D = DIRS[dirKey], b = BASIS[dirKey];
      s.level = d; s.lim.value = d;
      const open = inside(s.R0, D[0] * d, D[1] * d, D[2] * d);
      s.cap.visible = open; if (!open) return;
      const hollow = s.R1 && inside(s.R1, D[0] * d, D[1] * d, D[2] * d);
      for (let i = 0; i <= s.S; i++) {
        const a = i / s.S * TAU, p = reach(s.R0, b, d, a), q = hollow ? reach(s.R1, b, d, a) : [D[0] * d, D[1] * d, D[2] * d];
        for (let r = 0; r < s.n; r++) {
          const t = r / (s.n - 1), k = (r * (s.S + 1) + i) * 3, o = s.gel ? 1.008 : 1.003;
          for (let c = 0; c < 3; c++) { s.pos[k + c] = lerp(D[c] ? p[c] : p[c] * o, D[c] ? q[c] : q[c] / o, t); s.nor[k + c] = D[c]; }
        }
      }
      s.cap.geometry.attributes.position.needsUpdate = true; s.cap.geometry.attributes.normal.needsUpdate = true;
      s.cap.geometry.boundingSphere = null; s.cap.geometry.boundingBox = null;
    }
    /* one slider drives every layer: shells recede first, then organelles open */
    function applyCut() {
      if (model.live) { applyLive(); return; }
      const D = DIRS[dirKey], f = dirKey === "front", half = model.half[f ? 2 : dirKey === "top" ? 1 : 0];
      U.dir.value.set(D[0], D[1], D[2]);
      let gel = -99;
      model.shells.forEach(s => {
        const d = f ? lerp(half + 0.06, s.lift, ramp(s.from, 0.62, cut)) : lerp(half + 0.06, -half * 0.55, cut) + s.lift * 0.4;
        rebuildCap(s, d); if (s.gel) gel = s.cap.visible ? d : 99;
      });
      model.level = f ? 0 : lerp(half - 0.02, -half * 0.8, cut);
      model.layers.forEach(l => {
        const d = f ? l.whole ? 99 : lerp(half + (model.flush ? -0.02 : 0.06), l.lift, ramp(l.from, l.until, cut)) : model.level;
        l.value = l.clip.constant = d; l.clip.normal.set(-D[0], -D[1], -D[2]); l.deep.value = f ? d - l.depth : -99;
      });
      model.holes.n.value = f && cut > 0.6 ? model.holes.all.length : 0;
      U.gel.value = f ? gel - 0.03 : -99;
      U.org.value = f ? lerp(1.15, 0.02, smooth(0.6, 0.8, cut)) : 2;
      U.nuc.value = f ? lerp(1.15, 0.12, smooth(0.7, 0.9, cut)) : 2;
      U.vac.value = f ? lerp(1.15, 0.45, smooth(0.9, 1, cut)) : 2;
      model.lids.forEach(l => { l.lid.constant = f ? l.z + l.open.value * l.e : 99; });
      const st = model.stages.filter(x => cut >= x[0]).pop();
      const txt = f ? BI(st[1], st[2]) : Math.round(cut * 100) + " %";
      if (now.textContent !== txt) now.textContent = txt;
      sun.position.set(-2.4 + D[0] * 5, 3.4 + D[1] * 3, 3.2 + D[2] * 2.2); renderer.shadowMap.needsUpdate = true;
      slider.value = String(Math.round(cut * 100)); slider.setAttribute("aria-valuetext", txt);
    }

    /* ---- live models ---- */
    function applyLive() {
      if (playState() !== playAs) drawPlay();
      const L = model.live, txt = L.now(cut, vals), r = L.read(cut, vals, sel);
      U.dir.value.set(0, 0, 1); model.tick(cut, vals); model.root.updateMatrixWorld(true);
      if (now.textContent !== txt) { now.textContent = txt; slider.setAttribute("aria-valuetext", txt); }
      slider.value = String(cut * 100);
      const a = r.reads.map(x => '<div><b>' + esc(x[0]) + '</b><span>' + esc(BI(x[1], x[2])) + '</span></div>').join("");
      if (reads.was !== a) reads.innerHTML = reads.was = a;
      const q = '<div class="sim-eq">' + r.eq.map(esc).join("<br>") + '</div><div class="sim-nature">' + esc(BI(r.note[0], r.note[1])) + '</div>', box = live.lastChild;
      if (box.was !== q) box.innerHTML = box.was = q;
      sun.position.set(-2.4, 5, 5); renderer.shadowMap.needsUpdate = true;
    }
    let playAs = "";
    const playState = () => run ? "run" : cut > 0.995 ? "end" : "";
    function drawPlay() {
      const end = cut > 0.995; playAs = playState();
      playBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (run ? "M7 5h4v14H7zM13 5h4v14h-4z" : end ? "M5 5h3v14H5zM20 5v14l-11-7z" : "M8 5v14l11-7z") + '"/></svg><span>' + esc(run ? BI("Pause", "रोकें") : end ? BI("Again", "फिर से") : BI("Play", "चलाएँ")) + '</span>';
    }
    const play = on => { if (!model.live) return; if (on && cut > 0.995) { cut = 0; applyCut(); } run = on; cutGoal = cut; drawPlay(); wake(); };
    function drawLive() {
      const L = model.live;
      live.innerHTML = (L.pick || []).map(p => '<div class="cut-pick"><span>' + esc(BI(p.en, p.hi)) + '</span><div class="sim-seg" role="group" aria-label="' + esc(BI(p.en, p.hi)) + '">' +
        p.opts.map(o => '<button type="button" data-live="' + p.id + '" data-v="' + o[0] + '">' + esc(BI(o[1], o[2])) + '</button>').join("") + '</div></div>').join("") +
        (L.ctl || []).map(c => '<label class="sim-ctl"><span>' + esc(BI(c.en, c.hi)) + '</span><input type="range" data-live="' + c.id + '" min="' + c.min + '" max="' + c.max + '" step="' + c.step + '"><output></output></label>').join("") + '<div class="cut-sum"></div>';
      syncLive();
    }
    function syncLive() {
      const L = model.live;
      live.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === vals[b.dataset.live])));
      (L.ctl || []).forEach(c => {
        const i = live.querySelector('input[data-live="' + c.id + '"]'), t = c.show(vals[c.id], vals), off = !!(c.off && c.off(vals));
        i.value = vals[c.id]; i.nextElementSibling.textContent = t; i.setAttribute("aria-valuetext", t); i.disabled = off; i.parentNode.classList.toggle("off", off);
      });
    }
    /* a choice may set other controls too; most choices show the motion again */
    function choose(id, v) {
      const p = model.live.pick.find(x => x.id === id), o = p.opts.find(x => x[0] === v);
      vals[id] = v; Object.assign(vals, o[3]); syncLive();
      if (p.again !== false) { cut = reduce ? model.live.still : 0; play(!reduce); }
      applyCut(); drawPlay(); wake();
    }

    /* ---- hotspots ---- */
    const byId = id => model.parts.find(p => p.id === id);
    function anchorOf(p) {
      /* shell parts ride the rim of their own cut; the rest use fixed points */
      if (p.rim !== undefined) {
        const s = model.shells.find(x => x.part === p.id && x.cap.visible);
        if (s) { const k = Math.round(p.rim * s.S) * 3, m = Math.floor(s.n / 2) * (s.S + 1) * 3 + k; return s.gel ? gelPoint(p, s) : [s.pos[m], s.pos[m + 1], s.pos[m + 2]]; }
      }
      if (dirKey !== "front" && model.layers.length && !model.live) {
        const q = (model.other[dirKey] || {})[p.id], D = DIRS[dirKey];
        return q && model.level > q.lo && model.level < q.hi ? q.map((v, i) => D[i] ? model.level + 0.01 : v) : null;
      }
      /* a live part may have one spot per state of the scene: use the visible one */
      const spots = model.anchors[p.id] || [], seen = a => { for (let g = a.rig; g; g = g.parent) if (!g.visible) return false; return true; }, q = model.live ? spots.find(seen) : spots[0];
      if (q && q.rig) { v3.v.set(q[0], q[1], q[2]).applyMatrix4(q.rig.matrixWorld); return [v3.v.x, v3.v.y, v3.v.z]; }
      return q && q.layer ? [q[0], q[1], q.layer.value + 0.01] : q;
    }
    /* cytoplasm: a fixed spot from the front, a point near the rim otherwise */
    const gelPoint = (p, s) => {
      if (dirKey === "front") { const a = model.anchors[p.id][0]; let k = 1; while (k > 0.3 && !inside(s.R0, a[0] * k * 1.08, a[1] * k * 1.08, s.level)) k -= 0.05; return [a[0] * k, a[1] * k, s.level + 0.01]; }
      const m = ((s.S + 1) + Math.round(s.S * (dirKey === "top" ? 0.08 : 0.25))) * 3; return [s.pos[m], s.pos[m + 1], s.pos[m + 2]];
    };
    const v3 = { v: null };
    function shown(p, a) {
      if (model.live) return true;
      const D = DIRS[dirKey], h = a[0] * D[0] + a[1] * D[1] + a[2] * D[2];
      const c = cam.position, front = c.x * D[0] + c.y * D[1] + c.z * D[2];
      if (p.sub && !(sel && (sel === p.id || sel === p.sub || byId(sel).sub === p.sub))) return false;
      if (dirKey === "front" ? cut < p.at : p.at > 0.7) return false;
      if (p.out) { const n = p.out; return (c.x - a[0]) * n[0] + (c.y - a[1]) * n[1] + (c.z - a[2]) * n[2] > 0.2 && (!model.shells[0] || h < model.shells[0].level + 0.02); }
      if (front < 0.6) return false;
      if (dirKey === "front" || p.rim !== undefined || model.layers.length) return true;
      return h > model.shells.find(s => s.gel).level;
    }
    function layoutDots() {
      const w = view.clientWidth, h = view.clientHeight;
      hot.forEach(o => {
        const a = anchorOf(o.p), ok = a && shown(o.p, a);
        if (!ok) { if (o.on !== false) { o.el.hidden = true; o.on = false; } return; }
        v3.v.set(a[0], a[1], a[2]).project(cam);
        const x = (v3.v.x * 0.5 + 0.5) * w, y = (-v3.v.y * 0.5 + 0.5) * h;
        if (x < 14 || y < 14 || x > w - 14 || y > h - 14) { o.el.hidden = true; o.on = false; return; }
        o.el.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
        o.el.classList.toggle("flip", x > w * (w < 500 ? 0.45 : 0.55));
        if (o.on !== true) { o.el.hidden = false; o.on = true; }
      });
    }

    /* ---- camera ---- */
    function fit() {
      const w = view.clientWidth, h = view.clientHeight;
      if (w < 2 || h < 2) return;
      /* phone held sideways: the read-outs stand in a column on the left */
      const side = model && model.live && h < 300 && w > h * 1.7;
      renderer.setSize(w, h, false); cam.aspect = w / h;
      if (side) cam.setViewOffset(w, h, -w * 0.13, 0, w, h); else cam.clearViewOffset();
      cam.updateProjectionMatrix();
      const H = model ? model.fit : [2, 1.7, 1], t = Math.tan(cam.fov * Math.PI / 360);
      const old = fitDist; fitDist = Math.max(H[1] * 1.2 / t, H[0] * (side ? 1.5 : 1.24) / (t * cam.aspect)) + 0.6;
      camGoal.dist *= fitDist / old; camNow.dist *= fitDist / old; dirty = 3;
    }
    const HOME = { front: [-0.42, 1.12], top: [-0.35, 0.62], side: [0.95, 1.12] };
    function home() { follow = null; const v = model.home[dirKey]; Object.assign(camGoal, { yaw: v[0], pol: v[1], dist: fitDist, x: 0, y: 0, z: 0 }); wake(); }
    function focus(p, k) {
      if (model.live) follow = p;
      const a = anchorOf(p) || [0, 0, 0], v = p.view || model.home.front;
      Object.assign(camGoal, { yaw: v[0], pol: v[1], dist: fitDist * (p.zoom || 0.62) * (k || 1), x: a[0] * 0.8, y: a[1] * 0.8, z: a[2] * 0.6 });
    }
    function wake() { dirty = Math.max(dirty, 3); }

    /* ---- selection ---- */
    function paint() {
      const s = sel && byId(sel);
      const lit = k => { const p = byId(k); return !sel || calmStart || k === sel || (p && p.sub === sel) || (s && s.sub === k && !model.mats[sel]) ? 0 : 0.75; };
      Object.keys(model.mats).forEach(k => model.mats[k].forEach(m => {
        const u = m.userData.u, b = m.userData.back || k; /* a cut face belongs to the wall, not to the space behind it */
        u.uHi.value = sel && k === sel ? 1 : 0; u.uDim.value = lit(k); u.uHiB.value = sel && b === sel ? 1 : 0; u.uDimB.value = lit(b);
      }));
      [...list.children].forEach(b => b.setAttribute("aria-pressed", String(b.dataset.cutPart === sel)));
      hot.forEach(o => o.el.classList.toggle("on", o.p.id === sel));
      wake();
    }
    function describe() {
      const p = sel && byId(sel);
      card.innerHTML = p
        ? '<h3><i>' + p.n + '</i><span>' + both(p.en, p.hi, "strong") + '</span></h3>' + both(p.d[0], p.d[1], "p") +
          '<dl><dt>' + esc(BI("Job", "कार्य")) + '</dt><dd>' + both(p.job[0], p.job[1], "span") + '</dd></dl>'
        : both(spec.models[modelId].intro[0], spec.models[modelId].intro[1], "p") + '<p class="cut-tip">' + esc(BI("Tap a number on the model, or a name below.", "मॉडल के अंक या नीचे के नाम पर टैप करें।")) + '</p>';
    }
    function select(id, go) {
      const p = byId(id); if (!p) return;
      sel = id; calmStart = false;
      if (model.live) {
        if (tour && p.set) { Object.assign(vals, p.set); syncLive(); }
        if (p.cut !== undefined) { run = false; cutGoal = p.cut; }
        if (reduce) cut = cutGoal;
        applyCut(); drawPlay(); if (go) pend = p;
      }
      if (dirKey !== "front") setDir("front", true);
      if (!model.live) cutGoal = p.cut !== undefined ? p.cut : Math.max(cutGoal, p.at + 0.06);
      if (go && !model.live) { if (reduce) { cut = cutGoal; applyCut(); } pend = p; }
      describe(); paint();
      reveal();
    }
    /* bring the text into view when the list was scrolled down or the controls
       above it are long; a tour keeps its own buttons above the text */
    function reveal() {
      const P = card.parentNode, r = P.getBoundingClientRect(), c = card.getBoundingClientRect();
      const y = (tour ? tourBox : card).getBoundingClientRect().top - r.top - 8, low = c.bottom - r.bottom + 8;
      if (y < 0) P.scrollTop += y; else if (low > 0) P.scrollTop += Math.min(y, low);
    }
    let calmStart = false; /* the opening selection does not dim its neighbours */
    let pend = null; /* the anchor moves while the cut animates: refocus until it settles */

    /* ---- tour ---- */
    function drawTour() {
      if (!tour) {
        tourBox.innerHTML = '<button type="button" class="cut-go" data-cut-tour="start"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>' + esc(BI("Guided tour", "निर्देशित भ्रमण")) + '</button>';
        return;
      }
      const n = tour.steps.length, i = tour.i;
      tourBox.innerHTML = '<div class="cut-prog"><span>' + esc(BI("Step " + (i + 1) + " of " + n, "चरण " + (i + 1) + " / " + n)) + '</span><progress max="' + n + '" value="' + (i + 1) + '"></progress></div>' +
        '<div class="sim-seg"><button type="button" data-cut-tour="prev"' + (i ? "" : " disabled") + '>' + esc(BI("Back", "पीछे")) + '</button>' +
        '<button type="button" data-cut-tour="play">' + esc(tour.play ? BI("Pause", "रोकें") : BI("Play", "चलाएँ")) + '</button>' +
        '<button type="button" data-cut-tour="next">' + esc(i < n - 1 ? BI("Next", "आगे") : BI("Finish", "समाप्त")) + '</button></div>';
    }
    function step(i) {
      if (!tour) return;
      if (i >= tour.steps.length) { endTour(); return; }
      tour.i = Math.max(0, i); tour.t = 0;
      const p = byId(tour.steps[tour.i]); select(p.id, true);
      /* reading time follows the text on screen */
      tour.wait = clamp(card.textContent.length / 15, 7, 18); drawTour(); reveal();
    }
    function startTour() {
      const T = spec.tour && spec.tour[modelId] || model.parts.map(p => p.id);
      tour = { steps: T.filter(byId), i: 0, t: 0, wait: 8, play: !reduce }; setDir("front", true); step(0);
    }
    function endTour() { tour = null; sel = null; pend = null; if (!model.live) cutGoal = 0.9; describe(); paint(); drawTour(); home(); }
    const hold = () => { if (tour && tour.play) { tour.play = false; drawTour(); } };

    /* ---- switching ---- */
    function setDir(k, quiet) {
      if (k !== dirKey && !quiet) { hold(); sel = null; describe(); }
      const was = dirKey; dirKey = k;
      body.querySelectorAll("[data-cut-dir]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.cutDir === k)));
      if (!quiet && was !== k) { if (!model.live) { cutGoal = k === "front" ? 0.9 : 0.5; cut = Math.min(cut, cutGoal); } home(); paint(); }
      applyCut(); wake();
    }
    function setModel(id) {
      const start = typeof spec.start === "string" ? !model && spec.start : (spec.start || {})[id];
      if (model) scene.remove(model.root);
      model = build(id); modelId = id; model.stages = spec.models[id].stages; scene.add(model.root);
      const L = model.live; vals = model.vals || {}; run = false;
      live.hidden = reads.hidden = playBtn.hidden = !L; body.querySelector(".cut-wrap").classList.toggle("on-live", !!L);
      $(".cut-slide span").textContent = L ? BI(L.en, L.hi) : BI("Open the layers", "परतें खोलें"); slider.setAttribute("aria-label", $(".cut-slide span").textContent);
      slider.step = L ? "any" : "1"; if (L) drawLive();
      sel = null; tour = null; pend = null; cut = L ? (reduce ? L.still : 0) : reduce ? 0.9 : 0; cutGoal = L ? cut : 0.9;
      body.querySelectorAll("[data-cut-model]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.cutModel === id)));
      list.innerHTML = ""; dots.innerHTML = ""; hot = [];
      model.parts.forEach((p, i) => {
        p.n = i + 1;
        const b = document.createElement("button");
        b.type = "button"; b.dataset.cutPart = p.id; b.innerHTML = "<i>" + p.n + "</i><span>" + esc(BI(p.en, p.hi)) + "</span>"; list.appendChild(b);
        const d = document.createElement("button");
        d.type = "button"; d.className = "cut-dot"; d.dataset.cutPart = p.id; d.hidden = true; d.innerHTML = "<i>" + p.n + "</i><span>" + esc(BI(p.en, p.hi)) + "</span>";
        dots.appendChild(d); hot.push({ p, el: d, on: false });
      });
      const D = body.querySelector(".cut-dirs"); D.hidden = model.dirs.length < 2;
      D.querySelectorAll("button").forEach(b => { b.hidden = !model.dirs.includes(b.dataset.cutDir); });
      setDir("front", true); fit(); home();
      if (start && byId(start)) { sel = start; if (!L) cutGoal = Math.max(byId(start).cut || 0, 0.9); calmStart = true; if (spec.near) pend = byId(start); }
      describe(); paint(); drawTour();
      if (reduce) { cut = cutGoal; applyCut(); }
      if (L) { run = !reduce; drawPlay(); }
    }

    /* ---- input ---- */
    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
    function pick(e) {
      const r = canvas.getBoundingClientRect();
      ptr.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
      ray.setFromCamera(ptr, cam);
      const D = U.dir.value;
      for (const h of ray.intersectObjects(model.meshes.filter(m => m.visible), false)) {
        /* the raycaster does not know about the cut: skip what was sliced away */
        if (h.point.dot(D) > h.object.userData.plane.value) continue;
        const op = h.object.userData.open;
        if (op) { const a = h.object.geometry.attributes.aO, i = h.face.a; if (a.getX(i) * D.x + a.getY(i) * D.y + a.getZ(i) * D.z > op.value) continue; }
        const back = h.object.material.userData.back;
        return back && h.face.normal.dot(ray.ray.direction) > 0 ? back : h.object.userData.part;
      }
      return null;
    }
    const pts = new Map(); let moved = 0, pinch = 0;
    const span = () => { const p = [...pts.values()]; return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); };
    const zoom = k => { camGoal.dist = clamp(camGoal.dist * k, fitDist * 0.28, fitDist * 1.7); pend = null; wake(); };
    const turn = (a, b) => { camGoal.yaw += a; camGoal.pol = clamp(camGoal.pol + b, 0.2, 2.9); wake(); };
    const on = (el, t, f, o) => { el.addEventListener(t, f, o); off.push(() => el.removeEventListener(t, f, o)); }; const off = [];
    /* listening on the whole view lets a drag start on a hotspot too; the
       pointer is captured only once it moves, so a plain tap stays a click */
    on(view, "pointerdown", e => { if (e.target.closest(".cut-tools")) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = pts.size > 1 ? 99 : 0; if (pts.size === 2) pinch = span(); });
    on(view, "pointermove", e => {
      const p = pts.get(e.pointerId); if (!p) return;
      if (moved > 5 && !p.held) { p.held = true; try { view.setPointerCapture(e.pointerId); } catch (x) {} }
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      if (pts.size === 2) { const s = span(); if (pinch) zoom(pinch / s); pinch = s; } else if (moved > 5) { pend = null; turn(-dx * 0.008, -dy * 0.007); }
    });
    on(view, "pointerup", e => { if (pts.size === 1 && moved <= 5 && e.target === canvas) { const id = pick(e); if (id && byId(id)) { hold(); select(id, true); } } pts.delete(e.pointerId); });
    on(view, "pointercancel", e => pts.delete(e.pointerId));
    on(view, "pointerleave", e => { const p = pts.get(e.pointerId); if (p && !p.held) pts.delete(e.pointerId); });
    on(view, "wheel", e => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -120, 120) * 0.0016)); }, { passive: false });
    on(canvas, "keydown", e => {
      const k = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] }[e.key];
      if (k) turn(k[0], k[1]); else if (e.key === "+" || e.key === "=") zoom(0.85); else if (e.key === "-") zoom(1.18); else return;
      e.preventDefault();
    });
    on(slider, "input", () => { hold(); if (run) { run = false; drawPlay(); } pend = null; cut = cutGoal = +slider.value / 100; applyCut(); wake(); });
    on(live, "input", e => {
      const c = model.live && model.live.ctl.find(x => x.id === e.target.dataset.live); if (!c) return;
      hold(); vals[c.id] = +e.target.value; if (c.free) c.free(vals); syncLive(); applyCut(); wake();
    });
    on(body, "click", e => {
      const b = e.target.closest("button"); if (!b) return;
      const d = b.dataset;
      if (d.cutPlay !== undefined) { hold(); play(!run); }
      else if (d.live) { hold(); choose(d.live, d.v); }
      else if (d.cutPart) { hold(); select(d.cutPart, true); }
      else if (d.cutModel) { if (d.cutModel !== modelId) setModel(d.cutModel); }
      else if (d.cutDir) { if (d.cutDir !== dirKey) setDir(d.cutDir); }
      else if (d.cutTool) {
        if (d.cutTool === "plus") zoom(0.8); else if (d.cutTool === "minus") zoom(1.25);
        else if (d.cutTool === "left") { pend = null; turn(0.5, 0); } else if (d.cutTool === "right") { pend = null; turn(-0.5, 0); }
        else { hold(); if (tour) tour = null; sel = null; pend = null; setDir("front", true); if (!model.live) cutGoal = 0.9; camGoal.yaw = camNow.yaw = ((camNow.yaw + Math.PI) % TAU + TAU) % TAU - Math.PI; describe(); paint(); drawTour(); home(); }
      } else if (d.cutTour) {
        if (d.cutTour === "start") startTour();
        else if (d.cutTour === "play") { tour.play = !tour.play; tour.t = 0; drawTour(); }
        else step(tour.i + (d.cutTour === "next" ? 1 : -1));
        const f = tourBox.querySelector('[data-cut-tour="' + (tour ? d.cutTour === "start" ? "next" : d.cutTour : "start") + '"]:not([disabled])'); if (f) f.focus({ preventScroll: true });
      }
    });

    /* ---- loop: draws only while something changes ---- */
    function frame(t) {
      if (dead) return;
      const gap = t - last, dt = Math.min(0.05, gap / 1000 || 0.016); last = t;
      if (tour && tour.play && !document.hidden) { tour.t += dt; if (tour.t > tour.wait) step(tour.i + 1); }
      if (run) { cut = cutGoal = Math.min(1, cut + Math.min(0.1, gap / 1000 || 0.016) / (typeof model.live.dur === "function" ? model.live.dur(vals) : model.live.dur)); if (cut === 1) { if (model.live.loop) cut = cutGoal = 0; else run = false; drawPlay(); } applyCut(); wake(); }
      if (Math.abs(cut - cutGoal) > 1e-3) { cut = reduce ? cutGoal : cut + clamp((cutGoal - cut) * 4 * dt, -0.7 * dt, 0.7 * dt); if (Math.abs(cut - cutGoal) <= 1e-3) cut = cutGoal; applyCut(); wake(); }
      if (follow && !pend) { const a = anchorOf(follow); if (a) { camGoal.x = a[0] * 0.8; camGoal.y = a[1] * 0.8; camGoal.z = a[2] * 0.6; } }
      if (pend) { focus(pend); if (cut === cutGoal) pend = null; wake(); }
      const k = reduce ? 1 : 1 - Math.exp(-dt * 5); let diff = 0;
      for (const a in camNow) { const d = camGoal[a] - camNow[a]; camNow[a] += d * k; diff = Math.max(diff, Math.abs(d)); }
      if (diff > 1e-3) wake();
      if (dirty > 0) {
        dirty--;
        /* slow phone: move at lower resolution, then draw one sharp still */
        slow = gap > 45 && gap < 1500 ? slow + 1 : Math.max(0, slow - 1);
        if (slow > 8 && quality > 0.5) { quality *= 0.75; slow = 0; }
        const want = ratio * (dirty ? quality : 1);
        if (Math.abs(renderer.getPixelRatio() - want) > 0.01) renderer.setPixelRatio(want);
        const c = camNow, s = Math.sin(c.pol);
        cam.position.set(c.x + c.dist * s * Math.sin(c.yaw), c.y + c.dist * Math.cos(c.pol), c.z + c.dist * s * Math.cos(c.yaw));
        cam.lookAt(c.x, c.y, c.z); cam.updateMatrixWorld();
        renderer.render(scene, cam); layoutDots();
      }
      raf = requestAnimationFrame(frame);
    }
    function dispose() {
      if (dead) return; dead = true; cancelAnimationFrame(raf); ro.disconnect(); off.forEach(f => f());
      bin.forEach(d => { try { d.dispose(); } catch (e) {} });
      try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) {}
      canvas.remove();
    }
    v3.v = new THREE.Vector3();
    const ro = new ResizeObserver(() => { fit(); wake(); });
    try { setModel(ids[0]); Object.assign(camNow, camGoal, { yaw: camGoal.yaw - 0.5, dist: camGoal.dist * 1.12 }); renderer.render(scene, cam); }
    catch (e) { ro.disconnect(); dead = true; off.forEach(f => f()); try { renderer.dispose(); } catch (x) {} body.innerHTML = ""; return null; }
    /* a lost GPU context hands the lab back to the flat drawing */
    on(canvas, "webglcontextlost", e => { e.preventDefault(); if (!dead && spec.lost) { dispose(); spec.lost(); } });
    ro.observe(view); raf = requestAnimationFrame(frame);
    return dispose;
  }
  return { mount, kit, books: {} };
})();
