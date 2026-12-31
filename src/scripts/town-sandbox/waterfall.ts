import * as THREE from 'three';

// Coordinates are relative to the brink of the lake. Droplets travel at
// constant horizontal speed until the lip, then accelerate under gravity.
export function waterfall(g: THREE.Group) {
  let state = 3267;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const bits = Uint8Array.from({ length: 256 * 256 * 4 }, () => 256 * random());
  const grain = new THREE.DataTexture(bits, 256, 256);
  grain.wrapT = grain.wrapS = THREE.RepeatWrapping;
  grain.magFilter = grain.minFilter = THREE.LinearFilter;
  grain.needsUpdate = true;
  const uniforms = {
    noiseField: { value: grain },
    time: { value: 0 },
    night: { value: 0 },
    lake: { value: new THREE.Color(0x43c5c3) },
  };
  const common = `
    uniform float time, night;
    uniform sampler2D noiseField;
    uniform vec3 lake;
    vec4 field(vec2 p) {
      vec2 f = fract(p);
      return texture2D(noiseField,(floor(p)+f*f*(3.-2.*f)+.5)/256.);
    }
  `;
  const water = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    side: THREE.DoubleSide,
    forceSinglePass: true,
    uniforms,
    vertexShader:
      common +
      `
      varying vec2 coord;
      void main() {
        coord = vec2(uv.x,1.-uv.y);
        float u = coord.x, s = coord.y;
        float v = max(0.,s-.138)/.862;
        float height = v*v*4.36;
        float speed = .842 + .109*field(vec2(u*7.,.5)).r;
        float z = s<.138 ? -.24+.24*s/.138 : v*speed;
        float perturb = field(vec2(u*22.,v*19.-time*3.)).g-.5;
        float x = (u-.5)*1.86*(1.-.065*sin(v*3.4)+.046*v);
        x += perturb*(.009 + .075*v)*smoothstep(.12,.26,s);
        z += (perturb*.065+.035*cos(u*46.))*smoothstep(.13,.32,s);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(x,.009-height,z,1.);
      }`,
    fragmentShader:
      common +
      `
      varying vec2 coord;
      void main() {
        float u=coord.x, v=coord.y;
        float slant = (field(vec2(u*6.,v*5.-time*.6)).x-.5)*.007;
        float stream = u+slant;
        vec4 grain = field(vec2(u*167.,v*151.-time*68.));
        vec4 strand = field(vec2(stream*74.,v*7.-time*3.6));
        vec4 pools = field(vec2(stream*15.,v*4.-time*1.9));
        vec4 locks = field(vec2(stream*29.,v*.9));
        float crest = smoothstep(.018,.32,v+grain.z*.033+pools.x*.083);
        float edge = min(u,1.-u);
        float mist = smoothstep(.57,1.,v);
        float flow = .33*pools.x+.43*strand.r+.24*locks.b+.22*(grain.g-.5);
        float lace = smoothstep(.49,.73,flow+.031*mist);
        float rim = 1.-smoothstep(.006,.052,edge);
        float pencil = smoothstep(.55,.69,strand.b*.6+grain.z*.12+locks.y*.28);
        float chalk = clamp(lace+.35*rim+.185*mist+.22*pencil,0.,1.);
        vec3 base = mix(lake,vec3(.011,.37,.44),smoothstep(.22,.62,v));
        base = mix(base,vec3(.36,.89,.855),smoothstep(.52,.96,locks.g+.22*strand.y)*crest);
        vec3 day = mix(base,vec3(.994,1.,.96),chalk*crest);
        vec3 dusk = mix(vec3(.01,.125,.223),vec3(.12,.79,.97),chalk*crest);
        vec3 tint = mix(day,dusk,night);
        float alpha = smoothstep(.0,.103,v) * (1.-smoothstep(.777,1.,v+(pools.z-.4)*.084));
        alpha *= (.84+.16*chalk)*(1.-.17*mist);
        if (alpha < .014) discard;
        gl_FragColor = vec4(tint,alpha);
      }`,
  });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 62, 54), water);
  sheet.frustumCulled = false;
  sheet.renderOrder = 3;
  g.add(sheet);

  // The base of the fall breaks into small, overlapping, soft-edged clouds.
  // Keep their billboards grouped into one draw call as the camera turns.
  const p: number[] = [],
    seeds: number[] = [],
    uv: number[] = [],
    faces: number[] = [];
  for (let i = 0; i < 33; i++) {
    const x = (random() - 0.5) * 2.65;
    const y = -4.19 + random() * 0.54 - 0.108 * Math.abs(x);
    const z = 0.83 + random() * 0.91;
    const r = 0.27 + random() * 0.5;
    const phase = random();
    for (let j = 0; j < 4; j++) {
      p.push(x, y, z);
      seeds.push(r, phase);
      uv.push(j === 1 || j === 2 ? 1 : -1, j > 1 ? 1 : -1);
    }
    const k = i * 4;
    faces.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const billows = new THREE.BufferGeometry();
  billows.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  billows.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  billows.setAttribute('seed', new THREE.Float32BufferAttribute(seeds, 2));
  billows.setIndex(faces);
  const vapor = new THREE.Mesh(
    billows,
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader:
        common +
        `
      attribute vec2 seed;
      varying vec2 coords;
      varying float phase, puff;
      void main() {
        float age = fract(seed.y + time*.23);
        phase = seed.y;
        puff = sin(age*3.14159);
        coords = uv;
        vec3 p0 = position;
        p0.x *= .85 + age*.48;
        p0.y += .41*age;
        vec4 vp = modelViewMatrix * vec4(p0,1.);
        vp.xy += uv*seed.x*(.55+.62*age)*length(modelMatrix[0].xyz);
        gl_Position = projectionMatrix*vp;
      }`,
      fragmentShader:
        common +
        `
      varying vec2 coords;
      varying float phase,puff;
      void main() {
        vec2 pt = coords*3.9 + vec2(phase*74.,phase*99.-time*.5);
        float w = field(pt).x*.16 + field(pt*3.).g*.072 + field(pt*7.).b*.049;
        float d = length(coords) + w - .15;
        float a = (1.-smoothstep(.19,.89,d))*.66;
        float rim = smoothstep(.68,.71,d)*(1.-smoothstep(.71,.74,d));
        vec3 tint = mix(vec3(.47,.69,.754),vec3(.996,.966,.82),.61+coords.y*.42);
        tint = mix(tint,vec3(.071,.154,.352),night);
        gl_FragColor = vec4(tint*(1.-.085*rim),a*puff);
      }`,
    }),
  );
  vapor.renderOrder = 5;
  vapor.frustumCulled = false;
  g.add(vapor);

  const spray: number[] = [];
  for (let i = 0; i < 166; i++) {
    const side = i % 2 ? -1 : 1;
    spray.push(side * (0.74 + 0.17 * random()), random(), random());
  }
  const beads = new THREE.BufferGeometry();
  beads.setAttribute('position', new THREE.Float32BufferAttribute(spray, 3));
  const drops = new THREE.Points(
    beads,
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader:
        common +
        `
      varying float strength;
      void main() {
        float age = fract(position.y + time*(.49+position.z*.24));
        float x = position.x*(1.+age*(.42*position.z));
        float y = -.09-4.31*age*age;
        float z = .19+age*(1.3*position.z+.47);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(x,y,z,1.);
        gl_PointSize = 1.+position.z*1.73;
        strength = smoothstep(.04,.36,age)*(1.-smoothstep(.72,1.,age));
      }`,
      fragmentShader:
        common +
        `
      varying float strength;
      void main() {
        vec3 color = mix(vec3(.885,1.,.944),vec3(.27,.7,1.),night);
        float a = 1.-smoothstep(.27,.5,length(gl_PointCoord-.5));
        gl_FragColor = vec4(color,a*strength);
      }`,
    }),
  );
  drops.frustumCulled = false;
  drops.renderOrder = 4;
  g.add(drops);
  return (t: number, night: number) => {
    uniforms.time.value = t;
    uniforms.night.value = night;
  };
}
