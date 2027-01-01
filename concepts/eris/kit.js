// Shared modelling kit: low-poly geometry helpers, materials and shaders.
// Every robot faces +z, stands on y = 0, and uses 1 unit = 1 metre.
const ERIS = globalThis.ERIS = { designs: {} };   // also global, so the game can import these files as modules
{
  const T = THREE;
  const U = ERIS.uniforms = {
    uTime: { value: 0 },
    uPulse: { value: -1 },                       // scan pulse radius, below 0 is off
    uPulseAt: { value: new T.Vector3() },
    uPulseCol: { value: new T.Color('#7af0e0') },
    uRim: { value: new T.Color('#ffd9a0') },
    // What fades because it is between the camera and ERIS, set by game/src/veil.js. All off by default.
    uVeilA: { value: [0, 1, 2, 3].map(() => new T.Vector4()) },   // x, z, then half width and depth, or the radius and -1 for something round
    uVeilB: { value: [0, 1, 2, 3].map(() => new T.Vector4()) },   // turn, bottom, top, how much it has faded
    uVeilAt: { value: new T.Vector4() },                          // ERIS's feet, and 1 when any of this is on
    uSoft: { value: 0 },
    uDark: { value: 0 },                          // indoors: how dark everything is that isn't in ERIS's room or seen through it, 0 to 1
    uNear: { value: 0 },                          // how close to the camera things start to fade away, in metres, so that it never cuts through them
    uTemper: { value: 0 },                        // how cold or hot ERIS is, -1 to 1
    uHurt: { value: 0 },                          // how battered ERIS is, 0 to 1 (game/src/hurt.js)
    // Air and light outdoors, set by game/src/daylight.js. All off by default.
    uSunAt: { value: new T.Vector3(0, 1, 0) },                    // toward the sun or the moon
    uHaze: { value: new T.Color('#000') },                        // light that hangs in the haze around it, and shines through leaves
    uCarpet: { value: new T.Vector3(0, 0, 1) },                   // the patch of thick grass around the player: x, z, reach (game/src/carpet.js)
    uShade: { value: 0 }, uBlow: { value: new T.Vector3(1, 0, 0) },   // how dark the shadows of clouds are, how far the wind has carried them (x, z), and how much the wind gusts
    uRoomLo: { value: new T.Vector4() }, uRoomHi: { value: new T.Vector3() },   // indoors: the room ERIS is in, and 1 in w
  };

  // Fades by covering only some of the samples in each pixel, which looks smooth and needs no sorting, so merged meshes can do it. Where there are no
  // samples (uSoft is 0), it leaves out whole pixels in a fixed pattern. KEEP in a material's defines turns it off. Almost every pixel on the screen comes
  // through here with nothing to fade, so each part first asks the cheapest question that can rule it out.
  const VEIL = `
    float solid = 1., dim = 1.; bool own = false;       // own: a wall of ERIS's room, seen from inside it
    #ifndef KEEP
    if (uVeilAt.w > 0.) {
      float veil = 0.;
      if (uVeilB[0].w > 0.) for (int i = 0; i < 4; i++) { vec4 a = uVeilA[i], b = uVeilB[i]; if (b.w <= veil || vW.y < b.y || vW.y > b.z) continue;
        vec2 q = vW.xz - a.xy; if (a.w < 0.) { if (length(q) > a.z) continue; } else { float c = cos(b.x), s = sin(b.x); q = abs(vec2(q.x * c - q.y * s, q.x * s + q.y * c)); if (q.x > a.z || q.y > a.w) continue; }
        veil = b.w; }
      // Straight in front of ERIS, whatever it is, apart from grass at its feet
      vec3 f = vW - cameraPosition;
      if (vW.y > uVeilAt.y + .5) { vec3 to = uVeilAt.xyz + vec3(0., .8, 0.) - cameraPosition; float D = length(to), t = dot(f, to) / (D * D); if (t > 0. && t < 1. - .9 / D) { vec3 off = f / t - to, side = normalize(vec3(-to.z, 0., to.x) + 1e-5), up = cross(side, to / D); veil = max(veil, .75 * smoothstep(1., .7, length(vec2(dot(off, side) / .6, dot(off, up) / 1.05)))); } }
      // Where the line of sight enters the room: its wall turns see-through with what hangs on it, and what is further out than the wall is left out.
      // Where it misses the room, it would see into the rooms next door, so those go dark. So does what shows through a wall that the camera is so close to that it cuts into it.
      // Only aboard: the planets and their clouds are hundreds of metres away, and stay as they are.
      if (uRoomLo.w > 0. && distance(vW, uRoomLo.xyz) < 90.) { vec3 p = (uRoomLo.xyz - cameraPosition) / f, q = (uRoomHi - cameraPosition) / f, lo = min(p, q), hi = max(p, q); float into = max(lo.x, max(lo.y, lo.z)); float outof = min(hi.x, min(hi.y, hi.z)); vec3 past = max(uRoomLo.xyz - vW, vW - uRoomHi); float beyond = max(past.x, max(past.y, past.z));
        own = into <= 0. && outof > 0. && beyond > -.2;
        if (outof <= max(into, 0.) || own && beyond > .05 && outof * length(f) < .35) dim = 1. - uDark;
        else if (into > 0. && vW.y > uRoomLo.y + .04) {
          vec3 way = abs(f), face = vec3(equal(lo, vec3(into))), back = vec3(equal(hi, vec3(outof))); if (f.y < 0.) back.y = 0.;       // face: the side it comes in through. back: the wall or ceiling it ends at, which stays solid in the corners too
          if (into > 1. || (1. - into) * dot(way, face) < .36 && (back == vec3(0.) || (outof - 1.) * dot(way, back) > .19)) veil = max(veil, into > 1. && beyond > .52 ? 1. : .75); } }
      // Right in front of the camera: gone before the camera reaches it. Not the walls around it, because the next room would show.
      if (!own && dot(f, f) < uNear * uNear) veil = max(veil, 1. - smoothstep(.35, 1., length(f) / uNear));
      if (veil > 0.) {
      if (veil > .99) discard;
      #ifdef ALPHA_TO_COVERAGE
      if (uSoft > .5) { solid = 1. - veil; veil = 0.; }
      #elif !defined(OPAQUE)
      solid = 1. - veil; veil = 0.;       // see-through already
      #endif
      ivec2 c = ivec2(gl_FragCoord.xy) & 3; int x = c.x ^ c.y, m = ((x & 1) << 3) | ((c.y & 1) << 2) | (x & 2) | ((c.y & 2) >> 1);
      if (veil > (float(m) + .5) / 16.) discard;
      }
    }
    #endif`;
  // Paint that has been knocked about: soot in patches, and scratches down to the metal. It grows with uHurt.
  const WORN = `varying vec3 vO;uniform float uHurt,uTemper;
    float rnd3(vec3 p) { return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 4375.85); }
    float cloud(vec3 p) { vec3 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(mix(rnd3(i), rnd3(i + vec3(1., 0., 0.)), f.x), mix(rnd3(i + vec3(0., 1., 0.)), rnd3(i + vec3(1., 1., 0.)), f.x), f.y), mix(mix(rnd3(i + vec3(0., 0., 1.)), rnd3(i + vec3(1., 0., 1.)), f.x), mix(rnd3(i + vec3(0., 1., 1.)), rnd3(i + 1.), f.x), f.y), f.z); }
    vec3 scuff(vec3 c) { if (uTemper < 0.) c = mix(c, vec3(.8, .93, 1.), smoothstep(1.05 + uTemper, 1.2 + uTemper * .9, cloud(vO * 23.) + .3) * .9); if (uTemper > 0.) c = mix(c, vec3(1., .3, .08), uTemper * uTemper * (.35 + .4 * cloud(vO * 11.)));
      if (uHurt <= 0.) return c; float n = cloud(vO * 17. + 3.) * .65 + cloud(vO * 47.) * .35, soot = smoothstep(.95 - uHurt * .5, 1.1 - uHurt * .5, n + .12), line = abs(fract(dot(vO, vec3(9., 14., 7.)) + cloud(vO * 9.) * 1.3) - .5), cut = smoothstep(.035, .012, line) * step(1.02 - uHurt * .62, cloud(vO * 21. + 9.));
      return mix(mix(c, vec3(.075, .07, .068), soot * .82), vec3(.16, .165, .18), cut); }`;
  // worn: part of ERIS that shows damage.
  // mixed: colour, glow, roughness, metal and rim come with each point, so pieces of different materials can be one mesh.
  // Adds a rim light, optional wind sway, and the world-space scan pulse to a standard material.
  // carpet: part of the thick grass, which shrinks toward the edge of its patch and is lit like the ground it stands on. lit: only that second part.
  function inject(m, { rim = 0.5, sway = 0, pulse = false, carpet = false, lit = carpet, mixed = false, worn = false }) {
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform float uTime;uniform vec3 uBlow,uCarpet;varying vec2 vTip;' + (mixed ? 'attribute vec4 look;varying vec4 vLook;' : '') + (worn ? 'varying vec3 vO;' : ''))
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          ${mixed ? 'vLook = look;' : ''}
          ${worn ? 'vO = position;' : ''}
          #if ${sway ? 1 : 0}
          float ph = 0.;
          ${carpet ? 'transformed *= 1. - smoothstep(uCarpet.z * .62, uCarpet.z * .98, distance(instanceMatrix[3].xz, uCarpet.xy));' : ''}
          #ifdef USE_INSTANCING
          ph = instanceMatrix[3].x * .7 + instanceMatrix[3].z * .9;
          #endif
          float k = max(position.y, 0.); k *= k * ${sway.toFixed(3)};
          // Gusts run over the land in waves, and what they bend shows its paler side
          float gust = smoothstep(.1, 1., sin(ph * .16 - uTime * .85 + sin(ph * .05) * 2.)) * uBlow.z;
          vTip = vec2(smoothstep(${sway > .02 ? '0., .55' : '2.2, 6.2'}, position.y), gust); k *= 1. + gust * 1.6;
          transformed.x += sin(uTime * 1.6 + ph) * k;
          transformed.z += cos(uTime * 1.1 + ph) * k * .6;
          #endif`)
        .replace('#include <project_vertex>', `#include <project_vertex>
          vec4 ww = vec4(transformed, 1.);
          #ifdef USE_INSTANCING
          ww = instanceMatrix * ww;
          #endif
          vW = (modelMatrix * ww).xyz;`);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform float uPulse;uniform vec3 uPulseAt,uPulseCol,uRim;uniform vec4 uVeilA[4],uVeilB[4],uVeilAt,uRoomLo;uniform vec3 uRoomHi;uniform float uSoft,uShade,uNear,uDark;uniform vec3 uSunAt,uHaze,uBlow;varying vec2 vTip;' + (mixed ? 'varying vec4 vLook;' : '') + (worn ? WORN : ''))
        .replace('#include <color_fragment>', worn ? '#include <color_fragment>\nif (uHurt > 0. || uTemper != 0.) diffuseColor.rgb = scuff(diffuseColor.rgb);' : '#include <color_fragment>')
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>${VEIL}`)
        .replace('#include <normal_fragment_maps>', lit ? 'normal = normalize(normal * .3 * sign(dot(normal, viewMatrix[1].xyz)) + viewMatrix[1].xyz);' : '#include <normal_fragment_maps>')
        .replace('#include <roughnessmap_fragment>', mixed ? 'float roughnessFactor = vLook.y;' : '#include <roughnessmap_fragment>')
        .replace('#include <metalnessmap_fragment>', mixed ? 'float metalnessFactor = vLook.z;' : '#include <metalnessmap_fragment>')
        .replace('#include <emissivemap_fragment>', mixed ? 'totalEmissiveRadiance = vColor.rgb * vLook.x;' : '#include <emissivemap_fragment>')
        .replace('#include <opaque_fragment>', `
          float rimK = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.);
          outgoingLight += uRim * rimK * ${mixed ? 'vLook.w' : rim.toFixed(3)};
          vec3 ray = normalize(vW - cameraPosition); float toward = max(dot(ray, uSunAt), 0.);
          #if ${sway ? 1 : 0}
          outgoingLight *= mix(${lit ? '.84, 1.3' : sway > .02 ? '.66, 1.1' : '.8, 1.1'}, vTip.x) + vTip.x * vTip.y * ${sway > .02 ? '.22' : '.06'};
          outgoingLight += diffuseColor.rgb * uHaze * vTip.x * toward * toward * 1.4;
          #endif
          #if defined(LAND) || !defined(KEEP)
          if (uShade > 0.) { vec2 q = (vW.xz - uBlow.xy) * .055; float c = sin(q.x + sin(q.y * 1.3) * 1.1) + sin(q.y * .9 - q.x * .5 + 2.) + .5 * sin(q.x * 2.3 + q.y * 1.9); outgoingLight *= 1. - uShade * smoothstep(.35, 1.25, c); }
          #endif
          #if ${pulse ? 1 : 0}
          if (uPulse > 0.) {
            float d = distance(vW, uPulseAt);
            float edge = smoothstep(.55, 0., abs(d - uPulse));
            float inside = step(d, uPulse) * smoothstep(9., 1., d);
            vec2 g = abs(fract(vW.xz * 2.) - .5);
            float line = smoothstep(.46, .5, max(g.x, g.y));
            outgoingLight += uPulseCol * (edge * .45 + inside * line * .4);
          }
          #endif
          outgoingLight *= dim;
          #include <opaque_fragment>
          gl_FragColor.a *= solid;`)
        // Haze is brighter toward the sun
        .replace('#include <fog_fragment>', `
          #ifdef USE_FOG
          gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor + uHaze * toward * toward * toward, smoothstep(fogNear, fogFar, vFogDepth));
          #endif`);
    };
    m.customProgramCacheKey = () => `eris${rim}|${sway}|${pulse}|${carpet}|${lit}|${mixed}|${worn}`;
    return m;
  }
  const cache = {};
  function mat(color, o = {}) {
    const key = color + JSON.stringify(o);
    if (cache[key]) return cache[key];
    // Land and plants cover most of the screen and have no shine to speak of, so they get the simpler light, which costs far less
    const dull = T.MeshLambertMaterial && !o.metal && (/ground/.test(o.id) || (o.rough ?? .65) >= .65 && (o.sway || o.living || o.dusky || o.hushed || o.frosted || o.adrift || o.soaked));
    const m = cache[key] = inject(new T[dull ? 'MeshLambertMaterial' : 'MeshStandardMaterial']({
      color, flatShading: true, ...(!dull && { roughness: o.rough ?? 0.65, metalness: o.metal ?? 0.05 }),
      emissive: o.glow ? color : '#000', emissiveIntensity: o.glow ?? 0,
      side: o.double ? T.DoubleSide : T.FrontSide,
    }), o);
    m.defines ||= {}; m.userData.shared = !o.id && !o.part;       // anything may be made of it, and nothing changes it later
    if (Object.keys(o).every(k => ['glow', 'rough', 'metal', 'rim'].includes(k))) m.userData.look = [o.glow ?? 0, o.rough ?? .65, o.metal ?? .05, o.rim ?? .5];       // can be part of a mixed mesh
    if (/ground/.test(o.id)) m.defines.KEEP = m.defines.LAND = ''; else m.alphaToCoverage = true;       // the land itself never fades
    return m;
  }

  // The material of every mixed mesh. Each point needs `color` and `look`: glow, roughness, metal, rim.
  let blend = null;
  function mixed() {
    if (blend) return blend;
    blend = inject(new T.MeshStandardMaterial({ color: '#fff', vertexColors: true, flatShading: true }), { mixed: true });
    blend.defines ||= {}; blend.userData.shared = blend.alphaToCoverage = true; return blend;
  }

  const shader = (vertexShader, fragmentShader, uniforms, extra) =>
    new T.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { uTime: U.uTime, ...uniforms }, transparent: true, depthWrite: false, ...extra });
  const VERT = `varying vec3 vN,vV,vP;varying vec2 vUv;void main(){vUv=uv;vP=position;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`;

  // Fresnel glass. It clears right in front of the camera, like everything else (1 / gl_FragCoord.w is how far away it is).
  const glass = c => shader(VERT, `varying vec3 vN,vV;uniform vec3 c;void main(){
      vec3 n=normalize(cross(dFdx(vV),dFdy(vV)));float f=pow(1.-abs(dot(normalize(vN),vV)),2.);
      gl_FragColor=vec4(mix(c,vec3(1.),f*.7),(.16+f*.6)*smoothstep(.12,.5,1./gl_FragCoord.w));
      #include <colorspace_fragment>
    }`, { c: { value: new T.Color(c) } }, { side: T.DoubleSide });
  // Energy shield with scrolling hex-like bands
  const shield = c => shader(VERT, `varying vec3 vN,vV,vP;uniform vec3 c;uniform float uTime,k;void main(){
      float f=pow(1.-abs(dot(normalize(vN),vV)),1.6);
      float b=smoothstep(.44,.5,abs(fract(vP.y*5.-uTime*.35)-.5));
      gl_FragColor=vec4(c,(f*.55+b*.25+.05)*k);
      #include <colorspace_fragment>
    }`, { c: { value: new T.Color(c) }, k: { value: 0 } }, { side: T.DoubleSide, blending: T.AdditiveBlending });
  // Scan beam: uv.y runs from the lens (1) to the target (0)
  const beam = c => shader(VERT, `varying vec2 vUv;uniform vec3 c;uniform float uTime,k;void main(){
      float s=.45+.55*smoothstep(.3,.5,abs(fract(vUv.y*7.+uTime*1.4)-.5));
      gl_FragColor=vec4(c,s*k*(.12+.5*vUv.y));
      #include <colorspace_fragment>
    }`, { c: { value: new T.Color(c) }, k: { value: 0 } }, { side: T.DoubleSide, blending: T.AdditiveBlending });

  // Lofted hull: a stack of chamfered rectangles along z. Ring: [z, width, height, chamfer, yOffset, topScale]
  function loft(rings) {
    const R = rings.map(([z, w, h, c = 0.05, y = 0, t = 1]) => {
      const a = w / 2, b = h / 2, q = Math.min(c, a * .98, b * .98);
      return [[a, -b + q], [a * t, b - q], [(a - q) * t, b], [-(a - q) * t, b], [-a * t, b - q], [-a, -b + q], [-a + q, -b], [a - q, -b]]
        .map(p => [p[0], p[1] + y, z]);
    });
    const v = [], tri = (a, b, c) => v.push(...a, ...b, ...c);
    for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < 8; j++) {
      const k = (j + 1) % 8;
      tri(R[i][j], R[i][k], R[i + 1][k]); tri(R[i][j], R[i + 1][k], R[i + 1][j]);
    }
    const f = R.at(-1), b = R[0];
    for (let j = 1; j < 7; j++) { tri(f[0], f[j], f[j + 1]); tri(b[0], b[j + 1], b[j]); }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    g.computeVertexNormals();
    return g;
  }
  const box = (w, h, d, c = 0.04) => loft([[-d / 2, w - c * 2, h - c * 2, c], [-d / 2 + c, w, h, c], [d / 2 - c, w, h, c], [d / 2, w - c * 2, h - c * 2, c]]);
  const cyl = (r1, r2, h, n = 8, open = false) => new T.CylinderGeometry(r1, r2, h, n, 1, open);
  // Limb of a set length, running from its own origin along +z
  const limb = (len, w0, w1, c = 0.03) => loft([[0, w0 * .7, w0 * .7, c], [len * .08, w0, w0, c], [len * .92, w1, w1, c], [len, w1 * .7, w1 * .7, c]]);

  function add(parent, geo, material, p = [0, 0, 0], r = [0, 0, 0], name) {
    const m = new T.Mesh(geo, material);
    m.position.set(...p); m.rotation.set(...r);
    m.castShadow = m.receiveShadow = !material.isShaderMaterial;
    if (name) m.name = name;
    parent.add(m); return m;
  }
  function group(parent, p = [0, 0, 0], name) {
    const g = new T.Group(); g.position.set(...p); if (name) g.name = name; parent.add(g); return g;
  }
  // Round lens: housing, glowing iris and a highlight, facing +z
  function lens(parent, r, p, dark, glow) {
    const g = group(parent, p, 'lens');
    add(g, cyl(r, r * 1.12, r * .7, 10), dark, [0, 0, 0], [Math.PI / 2, 0, 0]);
    add(g, cyl(r * .78, r * .78, .02, 10), mat('#0d1a20', { rough: .2 }), [0, 0, r * .36], [Math.PI / 2, 0, 0]);
    const iris = add(g, cyl(r * .48, r * .48, .02, 10), glow, [0, 0, r * .4], [Math.PI / 2, 0, 0], 'iris');
    add(g, cyl(r * .13, r * .13, .02, 6), mat('#ffffff', { glow: 1 }), [r * .3, r * .32, r * .44], [Math.PI / 2, 0, 0]);
    return { g, iris };
  }

  const Z = new T.Vector3(0, 0, 1), d = new T.Vector3();
  function aim(m, a, b) { m.position.copy(a); m.quaternion.setFromUnitVectors(Z, d.subVectors(b, a).normalize()); }
  // Two-bone IK. Returns the joint position, bent toward `pole`.
  function joint(a, b, l1, l2, pole) {
    const dir = new T.Vector3().subVectors(b, a), D = Math.min(dir.length(), (l1 + l2) * .999);
    dir.normalize();
    const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const up = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
    return a.clone().addScaledVector(dir, x).addScaledVector(up, h);
  }
  // Turn an object toward a point given in robot space, by k (0 rest, 1 fully aimed)
  const q0 = new T.Quaternion(), w = new T.Vector3();
  function gaze(o, root, target, k, rest) {
    root.updateWorldMatrix(true, true);
    o.lookAt(root.localToWorld(w.copy(target)));
    q0.copy(o.quaternion);
    o.quaternion.copy(rest).slerp(q0, k);
  }
  // Beam cone from a parent's lens along +z
  function cone(parent, len, r, material, p) {
    const m = add(parent, cyl(.03, r, len, 12, true), material, p, [-Math.PI / 2, 0, 0], 'beam');
    m.position.z += len / 2; m.visible = false; return m;
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  const span = (t, a, b) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
  Object.assign(ERIS, { mat, mixed, glass, shield, beam, shader, loft, box, cyl, limb, add, group, lens, aim, joint, gaze, cone, lerp, span,
    target: new T.Vector3(1.9, .75, 2.7) });    // where the specimen stands
}
