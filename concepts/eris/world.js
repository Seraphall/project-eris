// Test planets. ERIS drives a circular track: the robot stays put and the world turns under it.
{
  const { mat, shader, add, group, loft, box, cyl } = ERIS, T = THREE, R = 22;
  const BIOMES = {
    eris: { sky: ['#86b4b0', '#eaf2d2'], fog: '#d3e3c2', ground: ['#a7c479', '#b9d089', '#93b468'], sun: '#fff4d6', sunI: 2.5, hemi: ['#e2f2e6', '#56704a', 1.5], rim: '#eaffdc', pulse: '#2fd6a4',
      leaf: '#4f9150', accent: '#fdf3e3', stone: '#5d6b69', glyph: '#35d9b0', planet: '#ffffff', stars: 0, amp: 1.2, mote: '#ffffff', at: [.98, 1.5], stops: 32, near: 2.2 },
    trundle: { sky: ['#e8823f', '#ffd7a1'], fog: '#fbc88f', ground: ['#c25a33', '#d77743', '#a94a2e'], sun: '#fff0d0', sunI: 2.7, hemi: ['#ffd2a0', '#7a3550', 1.5], rim: '#ffc890', pulse: '#5ff0dc',
      leaf: '#1c8a80', accent: '#f9b13c', stone: '#5a3344', glyph: '#ff5136', planet: '#f7e0c4', stars: 0, amp: 1.5, mote: '#ffe9c9' },
    halo: { sky: ['#06303c', '#2f9a92'], fog: '#1f7a78', ground: ['#12565a', '#1a6a69', '#0e464e'], sun: '#fff3df', sunI: 2.3, hemi: ['#7fe3d6', '#0d3a4a', 1.55], rim: '#8ff5e6', pulse: '#ffd98a',
      leaf: '#f3e6d0', accent: '#ff7466', stone: '#1a3b46', glyph: '#ffb347', planet: '#bfeee2', stars: 1, amp: 1.1, mote: '#ffe08a' },
    stilt: { sky: ['#58b9e6', '#fff1c9'], fog: '#dff0dc', ground: ['#ecd9a4', '#f3e5b8', '#dcc48c'], sun: '#fff6e0', sunI: 2.5, hemi: ['#cfeeff', '#c9a878', 1.5], rim: '#ffffff', pulse: '#1fb7d6',
      leaf: '#3f9d7a', accent: '#f0668f', stone: '#62788a', glyph: '#c02fd6', planet: '#ffffff', stars: 0, amp: .9, water: 1, mote: '#ffffff' },
  };
  const rng = s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 1 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
  const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
  function noise(x, z) {
    const i = Math.floor(x), k = Math.floor(z), f = x - i, g = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
    return (hash(i, k) * (1 - u) + hash(i + 1, k) * u) * (1 - v) + (hash(i, k + 1) * (1 - u) + hash(i + 1, k + 1) * u) * v;
  }
  const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  function merge(list) {      // [geometry, position, rotation]
    const out = [];
    for (const [g0, p = [0, 0, 0], r = [0, 0, 0]] of list) {
      const g = g0.index ? g0.toNonIndexed() : g0.clone();
      g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(1, 1, 1)));
      out.push(...g.attributes.position.array);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(out, 3)); g.computeVertexNormals(); return g;
  }
  const blade = (h, w) => { const g = new T.ConeGeometry(w, h, 4); g.scale(1, 1, .4); g.translate(0, h / 2, 0); return g; };

  // One plant kind per planet, as [geometry, colour, options] parts about 1 m tall
  const PLANTS = {
    eris: b => [
      [merge([...Array(8)].map((_, i) => { const a = i * 2.4, t = i % 2 ? .95 : .55; return [blade(.62, .075), [Math.sin(a) * .05, 0, Math.cos(a) * .05], [t * Math.cos(a), 0, -t * Math.sin(a)]]; }).concat([[cyl(.012, .02, .8, 5), [0, .4, 0]], [cyl(.01, .014, .55, 5), [.14, .28, .06], [0, 0, -.2]]])), b.leaf, { sway: .06 }],
      [merge([[cyl(.05, .13, .15, 6), [0, .8, 0]], [cyl(.035, .1, .12, 6), [.2, .54, .06], [0, 0, -.2]]]), b.accent, { sway: .06, glow: .2 }]],
    trundle: b => [
      [merge([...Array(9)].map((_, i) => { const a = i * 2.4, t = i < 4 ? .3 : .85; return [blade(i < 4 ? .85 : .7, .12), [Math.sin(a) * .08, 0, Math.cos(a) * .08], [t * Math.cos(a), 0, -t * Math.sin(a)]]; })), b.leaf, { sway: .05 }],
      [merge([[cyl(.09, .15, .3, 6), [0, .75, 0]], [cyl(.17, .09, .12, 6), [0, .95, 0]], [cyl(.025, .035, .7, 5), [0, .35, 0]]]), b.accent, { sway: .05, glow: .15 }]],
    halo: b => [
      [merge([[cyl(.06, .1, .8, 6), [0, .4, 0]], [cyl(.04, .06, .45, 6), [.24, .22, .08]], [cyl(.03, .05, .3, 6), [-.18, .15, .16]]]), b.leaf, { sway: .03 }],
      [merge([[new T.ConeGeometry(.42, .34, 8), [0, .92, 0]], [new T.ConeGeometry(.24, .2, 7), [.24, .53, .08]], [new T.ConeGeometry(.16, .14, 6), [-.18, .35, .16]]]), b.accent, { sway: .03, glow: .45 }]],
    stilt: b => [
      [merge([...Array(7)].map((_, i) => { const a = i * 2.4; return [blade(.7 + (i % 3) * .22, .045), [Math.sin(a) * .13, 0, Math.cos(a) * .13], [.18 * Math.cos(a), 0, -.18 * Math.sin(a)]]; })), b.leaf, { sway: .1 }],
      [merge([0, 1, 2].map(i => [new T.IcosahedronGeometry(.12 - i * .015, 0), [Math.sin(i * 2.2) * .17, 1.02 - i * .17, Math.cos(i * 2.2) * .17]]).concat([0, 1, 2].map(i => [cyl(.012, .016, 1 - i * .17, 4), [Math.sin(i * 2.2) * .17, (1 - i * .17) / 2, Math.cos(i * 2.2) * .17]]))), b.accent, { sway: .1, glow: .1 }]],
  };

  ERIS.buildWorld = function (key) {
    const b = BIOMES[key], STOPS = b.stops || 16, near = b.near || 3.6, rand = rng(key.length * 977 + 5), scene = new T.Group(), world = group(scene, [-R, 0, 0], 'world');
    const height = (x, z) => {
      const r = Math.hypot(x, z), off = Math.abs(r - R), k = ss(3.2, 12, off);
      let h = (noise(x * .16 + 40, z * .16 + 9) - .35) * 2.6 * b.amp * k + (noise(x * .5, z * .5) - .5) * .22 * ss(2, 5, off);
      h += ss(44, 66, r) * (4 + 13 * noise(x * .09 + 7, z * .09)) * (b.water ? .45 : 1);
      if (b.water) h = h * .8 - .25 * k;
      return h;
    };
    // Terrain: polar grid with jitter, one flat colour per triangle
    const rad = []; for (let r = 3; r < 76; r += .7 + Math.abs(r - R) * .055) rad.push(r);
    const A = 132, P = rad.map((r, i) => [...Array(A)].map((_, j) => {
      const a = (j + (i % 2) / 2 + (hash(i, j) - .5) * .5) / A * Math.PI * 2, q = r + (hash(j, i) - .5) * .4, x = Math.cos(a) * q, z = Math.sin(a) * q;
      return [x, height(x, z), z];
    }));
    const v = [], c = [], cols = b.ground.map(x => new T.Color(x)), leaf = new T.Color(b.leaf);
    const tri = (p, q, r) => {
      v.push(...p, ...q, ...r);
      const n = hash(p[0] + q[2], r[0]), h = (p[1] + q[1] + r[1]) / 3, col = cols[n < .5 ? 0 : n < .8 ? 1 : 2].clone();
      const patch = ss(.62, .7, noise(p[0] * .13 + 80, p[2] * .13)); if (h < 3) col.lerp(leaf, patch * (b.water ? .25 : .22));
      for (let i = 0; i < 3; i++) c.push(col.r, col.g, col.b);
    };
    for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < A; j++) {
      const k = (j + 1) % A, a = P[i][j], d = P[i][k], e = P[i + 1][j], f = P[i + 1][k];
      if (i % 2) { tri(a, f, e); tri(a, d, f); } else { tri(a, d, e); tri(d, f, e); }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
    const gm = mat('#ffffff', { rough: .95, pulse: true, rim: .06, id: key }); gm.vertexColors = true; gm.side = T.DoubleSide;
    const ground = add(world, g, gm); ground.castShadow = false;

    // Instanced plants and rocks
    const M = new T.Matrix4(), q = new T.Quaternion(), E = new T.Euler();
    const spots = (n, near, far, outer = near) => { const out = []; let guard = 0; while (out.length < n && guard++ < n * 20) {
      const a = rand() * Math.PI * 2, inn = rand() < .55, o0 = inn ? near : outer, o = o0 + (far - o0) * rand() ** 1.7, r = R + (inn ? -o : o); if (r < 4) continue;
      const x = Math.cos(a) * r, z = Math.sin(a) * r, y = height(x, z); if (b.water && y < -.35) continue; out.push([x, y, z]); } return out; };
    const inst = (parts, pts, s0, s1, tilt = .15) => {
      const ms = pts.map(p => { E.set((rand() - .5) * tilt, rand() * 6.3, (rand() - .5) * tilt); const s = s0 + rand() * (s1 - s0);
        return new T.Matrix4().compose(new T.Vector3(p[0], p[1] - .04, p[2]), q.setFromEuler(E), new T.Vector3(s, s, s)); });
      for (const [geo, col, o] of parts) { const m = new T.InstancedMesh(geo, mat(col, { ...o, pulse: true, rim: .25 }), ms.length); ms.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; world.add(m); }
    };
    const parts = PLANTS[key](b);
    inst(parts, spots(190, near, 26, b.near ? 6 : 9), .45, 1.5);
    inst([[blade(.5, .05), b.leaf, { sway: .3 }]], spots(b.near ? 1500 : 420, b.near ? 1.1 : 2.2, 14), b.near ? .25 : .4, b.near ? .75 : 1.1, .9);
    inst([[new T.DodecahedronGeometry(.4, 0), b.ground[2], { rough: .95 }]], spots(b.near ? 60 : 110, 3.2, 24, 8), .25, 1.9, 2);

    // Specimens: one at every stop along the track
    const specimens = group(world, [0, 0, 0], 'specimens');
    for (let i = 0; i < STOPS; i++) {
      const s = group(specimens); s.rotation.y = -i / STOPS * Math.PI * 2;
      const p = group(s, [R + (b.at?.[0] ?? ERIS.target.x), 0, b.at?.[1] ?? ERIS.target.z]); p.scale.setScalar(b.at ? .8 : 1.05);
      for (const [geo, col, o] of parts) add(p, geo, mat(col, { ...o, pulse: true, rim: .5 }));
    }

    // Ruins: cracked pylons, a fallen ring and slabs, all still leaking light
    const stone = mat(b.stone, { rough: .9, pulse: true }), glyph = mat(b.glyph, { glow: 1.3 });
    const pylon = (a, r, h, lean, broken) => {
      const x = Math.cos(a) * r, z = Math.sin(a) * r, p = group(world, [x, height(x, z) - .5, z], 'ruin'); p.rotation.set(lean, -a, lean * .6);
      const w = h * .2; add(p, loft([[0, w, w, w * .2], [h * .7, w * .7, w * .7, w * .16], ...(broken ? [[h * .78, w * .5, w * .3, .05, w * .12]] : [[h, w * .5, w * .5, w * .1], [h * 1.08, w * .1, w * .1, .02]])]), stone, [0, 0, 0], [-Math.PI / 2, 0, 0]);
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) add(p, box(.06, h * .09, w * (.3 - i * .03), .01), glyph, [s * w * (.485 - (i * .13 + .16) * .21), h * (.14 + i * .14), 0]);
      if (broken) add(p, loft([[0, w * .6, w * .6, w * .12], [h * .3, w * .4, w * .4, .1]]), stone, [w * 1.2, .5, w], [.2, 1, 0]);
    };
    [[.42, 13, 7, .1, 1], [-.3, 9, 10, -.06, 0], [1.25, 32, 8, .16, 1], [2.1, 12, 9, .1, 0], [2.9, 33, 9, -.12, 1], [3.7, 13, 8, .12, 1], [4.5, 31, 11, .05, 0], [5.3, 14, 7, -.18, 1]].forEach(x => pylon(...x));
    [[-.75, 7.5], [2.4, 33], [4.1, 11]].forEach(([a, r]) => {
      const p = group(world, [Math.cos(a) * r, -.6, Math.sin(a) * r], 'ruin_ring'); p.rotation.set(.12, -a + 1.2, .2);
      for (let i = 0; i < 9; i++) { if (i === 6) continue; const k = i / 9 * Math.PI * 1.25 + .1, s = group(p, [Math.cos(k) * 5, Math.sin(k) * 5, 0]); s.rotation.z = k;
        add(s, box(1, 2.05, 1.1, .12), stone); add(s, box(.05, 1.2, .3, .01), glyph, [-.5, 0, 0]); }
    });

    // Sky dome with a moon, sun haze and optional stars
    const col = x => ({ value: new T.Color(x) });
    const sky = new T.Mesh(new T.SphereGeometry(140, 24, 16), shader(`varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      `varying vec3 d;uniform vec3 a,b,p;uniform float st,uTime;
       float h(vec3 q){return fract(sin(dot(q,vec3(12.98,78.2,37.7)))*43758.5);}
       void main(){vec3 n=normalize(d);vec3 c=mix(b,a,smoothstep(-.02,.62,n.y));
         vec3 m=normalize(vec3(-.93,.3,-.2));float r=distance(n,m);
         float disc=smoothstep(.205,.2,r);float lit=smoothstep(.02,.24,distance(n,m+vec3(-.09,-.06,.12)));
         float cr=step(.62,h(floor(n*22.)))*.12;
         c=mix(c,mix(mix(b,a,.45),p,lit*.85-cr*lit),disc*.8);
         float w=abs(dot(n-m,normalize(vec3(.25,.9,-.2))));float e=length(n-m);
         c=mix(c,p,smoothstep(.02,.012,w)*smoothstep(.36,.34,e)*smoothstep(.24,.25,e)*.55);
         vec3 g=floor(n*90.);c+=st*step(.9965,h(g))*(.5+.5*sin(uTime*2.+h(g+1.)*40.))*smoothstep(.1,.4,n.y)*(1.-disc);
         gl_FragColor=vec4(c,1.);
         #include <colorspace_fragment>
       }`, { a: col(b.sky[0]), b: col(b.sky[1]), p: col(b.planet), st: { value: b.stars } }, { side: T.BackSide, transparent: false }));
    scene.add(sky);

    if (b.water) {
      const geo = new T.RingGeometry(3, 74, 90, 26); geo.rotateX(-Math.PI / 2);
      const w = add(world, geo, shader(`varying vec3 w,v;uniform float uTime;void main(){vec4 p=modelMatrix*vec4(position,1.);p.y+=sin(p.x*.9+uTime)*.018+cos(p.z*1.1+uTime*.8)*.018;w=p.xyz;v=cameraPosition-p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
        `varying vec3 w,v;uniform vec3 a,b,f;uniform float uTime;
         vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5);}
         float cell(vec2 p){vec2 i=floor(p),q=fract(p);float a=8.,b=8.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=.5+.5*sin(uTime*.7+6.28*h2(i+g));float d=length(g+o-q);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
         void main(){float fr=pow(1.-max(normalize(v).y,0.),2.5);float D=length(v);
           float foam=smoothstep(.09,.03,cell(w.xz*.85))*smoothstep(26.,6.,D);
           vec3 c=mix(a,b,fr)+foam*.28;c=mix(c,f,smoothstep(26.,72.,D));
           gl_FragColor=vec4(c,.34+fr*.45+foam*.2+smoothstep(26.,60.,D)*.2);
           #include <colorspace_fragment>
         }`, { a: col('#2bb9c4'), b: col('#a5e6ea'), f: col(b.fog) }), [0, .1, 0]);
      w.castShadow = false;
    }

    // Drifting motes and a small flock
    const mp = [...Array(90)].flatMap(() => [(rand() - .5) * 18, rand() * 5 + .2, (rand() - .5) * 18]), pg = new T.BufferGeometry();
    pg.setAttribute('position', new T.Float32BufferAttribute(mp, 3));
    const motes = new T.Points(pg, shader(`uniform float uTime;varying float k;void main(){vec3 p=position;p.y+=sin(uTime*.5+p.x*3.)*.3;p.x+=sin(uTime*.3+p.z)*.4;k=.5+.5*sin(uTime*1.3+p.z*9.);vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=46./-m.z;gl_Position=projectionMatrix*m;}`,
      `uniform vec3 c;varying float k;void main(){if(length(gl_PointCoord-.5)>.5)discard;gl_FragColor=vec4(c,.25+k*.5);
       #include <colorspace_fragment>
      }`, { c: col(b.mote) })); scene.add(motes);
    const birds = [...Array(6)].map((_, i) => { const f = group(scene), wm = mat(i % 2 ? b.accent : b.stone, { double: true }), wg = new T.BufferGeometry();
      wg.setAttribute('position', new T.Float32BufferAttribute([0, 0, .22, 0, 0, -.18, .62, 0, -.12], 3)); wg.computeVertexNormals();
      const l = add(f, wg, wm), r = add(f, wg, wm); r.scale.x = -1; add(f, loft([[-.32, .02, .02, .005], [0, .09, .09, .03], [.34, .02, .02, .005]]), wm); return { f, l, r, i }; });

    const sun = new T.DirectionalLight(b.sun, b.sunI); sun.position.set(6, 9, 5); sun.castShadow = true;
    sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 }); sun.shadow.normalBias = .03; sun.shadow.bias = -.0006;
    scene.add(sun, sun.target, new T.HemisphereLight(b.hemi[0], b.hemi[1], b.hemi[2]));

    return { scene, biome: b, specimens, step: Math.PI * 2 / STOPS, R,
      update(t, dist) {
        world.rotation.y = dist / R;
        for (const { f, l, r, i } of birds) { const a = t * .16 + i * .33, q = 13 + i % 3 * 1.6; f.position.set(Math.cos(a) * q - 6, 5.2 + i % 4 * .7 + Math.sin(t + i) * .3, Math.sin(a) * q - 4); f.rotation.y = -a; const w = Math.sin(t * 6 + i * 2) * .6; l.rotation.z = w; r.rotation.z = -w; }
      } };
  };
}
