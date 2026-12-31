import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { random } from './masonry';

// A single depth pass supplies contours for both the town and its animated props.
// The post-process is in display colour, so bright paper and dark ink don't clip.
export function makePrint(renderer: THREE.WebGLRenderer, camera: THREE.OrthographicCamera) {
  const size = new THREE.Vector2();
  const plate = new THREE.WebGLRenderTarget(1, 1, {
    depthTexture: new THREE.DepthTexture(1, 1),
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    samples: 2,
  });
  const grain = new Uint8Array(256 * 256 * 4);
  const rand = random(714);
  for (let i = 0; i < grain.length; i++) grain[i] = Math.floor(rand() * 256);
  const fibre = new THREE.DataTexture(grain, 256, 256);
  fibre.wrapS = fibre.wrapT = THREE.RepeatWrapping;
  fibre.minFilter = fibre.magFilter = THREE.LinearFilter;
  fibre.needsUpdate = true;
  const uniforms = {
    paint: { value: plate.texture },
    depthSheet: { value: plate.depthTexture },
    grain: { value: fibre },
    texel: { value: new THREE.Vector2() },
    phase: { value: 0 },
    slope: { value: 1 },
    nib: { value: 1 },
    unproject: { value: new THREE.Matrix4() },
  };
  const material = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms,
    vertexShader: `
      varying vec2 uv0;
      void main() { uv0 = uv; gl_Position = vec4(position.xy,0.,1.); }
    `,
    fragmentShader: `
      uniform sampler2D paint, depthSheet, grain;
      uniform vec2 texel;
      uniform float phase, slope, nib;
      uniform mat4 unproject;
      varying vec2 uv0;
      float z(vec2 p){ return texture2D(depthSheet,p).x; }
      vec3 lights(vec2 p){
        vec3 c=texture2D(paint,p).rgb;
        return c * smoothstep(.44,.96,max(max(c.r,c.g),c.b));
      }
      void main(){
        vec2 pt=gl_FragCoord.xy;
        vec4 dry = texture2D(grain,pt/256.)-.5;
        vec4 edge = texture2D(grain,pt/1050.)-.5;
        vec4 rag = texture2D(grain,pt/3610.)-.5;
        vec4 tide = texture2D(grain,pt/10320.)-.5;
        vec2 p=uv0+texel*(rag.xy*.5+edge.xy*.48+dry.xy*.13)*nib;
        vec4 src=texture2D(paint,p);
        float d=z(p);
        float width=nib*(.96+edge.z*.32+rag.w*.18);
        vec2 x=vec2(texel.x*width,0.);
        vec2 y=vec2(0.,texel.y*width);
        float l=z(p-x),r=z(p+x),a=z(p+y),b=z(p-y);
        // Ignore continuous depth gradients on a receding roof. Place most of
        // a stroke on the farther side so very thin railings stay legible.
        vec4 dz=(vec4(l,r,a,b)-d)*slope;
        vec2 breaks=dz.xz+dz.yw;
        float fall=max(-breaks.x,-breaks.y);
        float rise=max(breaks.x,breaks.y);
        float outer=smoothstep(.7,4.2,fall);
        float inner=smoothstep(1.8,8.,rise);
        float pen=max(.8*outer,.38*inner);
        float rim=step(.9999,d)*step(min(min(l,r),min(a,b)),.9998);
        float alpha=src.a;
        if(alpha<.001 && rim<.01) {gl_FragColor=vec4(0.);return;}
        vec3 raw=src.rgb/max(.01,alpha);
        vec3 c=sRGBTransferOETF(vec4(raw,1.)).rgb;
        float lum=dot(c,vec3(.26,.59,.15));
        // Warm paper showing through the opaque watercolour, lilac in shadow.
        vec3 day=c*vec3(.971,.937,.92)+vec3(.075,.035,.047)
             +vec3(.07,.033,.084)*(1.-smoothstep(.18,.69,lum));
        day=mix(vec3(dot(day,vec3(.3,.55,.15))),day,1.055);
        vec3 blue=c*vec3(.91,.95,1.025)+vec3(.055,.058,.16);
        float light=smoothstep(.55,.88,max(max(c.r,c.g),c.b));
        vec3 night=mix(blue,c*1.06+vec3(.025,.01,.012),light);
        c=mix(day,night,phase);
        float wash=dry.x*.05+edge.x*.033+rag.y*.042+tide.x*.039+dry.z*.022;
        c+=wash*vec3(.97,.94,1.)+vec3(.034,0.,-.04)*(tide.w+rag.z);
        float h=1.-smoothstep(.22,.55,lum);
        float hatch=1.-smoothstep(.05,.13,abs(fract((pt.x+pt.y*.61)/max(3.,3.1*nib)+rag.x*.31)-.5));
        c-=h*hatch*.083*smoothstep(-.16,.19,tide.z+rag.w);
        vec3 ink=mix(vec3(.215,.116,.153),vec3(.054,.049,.14),phase);
        pen=clamp(max(rim*.78,pen)*(1.+.22*edge.y+.09*dry.w),.0,.94);
        pen*=1.-phase*.53*light;
        // Keep wet edges and the thinning waterfall free of a hard silhouette.
        if (pen>.01) {
          float body=max(max(texture2D(paint,p+x).a,texture2D(paint,p-x).a),
                         max(texture2D(paint,p+y).a,texture2D(paint,p-y).a));
          pen*=smoothstep(.67,.99,max(body,alpha));
          // A depth discontinuity inside the translucent spray is not a cliff.
          // Locate the foreground point even if this pixel lies just outside it.
          float nearZ=min(d,min(min(l,r),min(a,b)));
          vec3 point=(unproject*vec4(vec3(p,nearZ)*2.-1.,1.)).xyz;
          float fallZone=(1.-smoothstep(1.,1.4,abs(point.x)))*smoothstep(4.5,5.05,point.z);
          pen*=1.-fallZone*(1.-smoothstep(-3.45,-2.81,point.y));
        }
        pen*=1.-.87*smoothstep(.62,.82,min(c.g,c.b))*smoothstep(-.012,.124,c.g-c.r);
        c=mix(c,ink,pen);
        alpha=max(alpha,pen);
        if(phase>.04){
          vec3 bloom=vec3(0.);
          for(int i=0;i<6;i++){
            float theta=float(i)*1.04719755+.13*dry.x;
            vec2 dir=vec2(cos(theta),sin(theta))*texel*nib;
            bloom+=lights(p+dir*2.)*.52+lights(p+dir*5.)*.32+lights(p+dir*10.)*.16;
          }
          c+=bloom*phase*.094;
        }
        gl_FragColor=vec4(clamp(c,0.,1.)*alpha,alpha);
      }
    `,
  });
  const screen = new FullScreenQuad(material);
  function resize() {
    renderer.getDrawingBufferSize(size);
    plate.setSize(size.x, size.y);
    uniforms.texel.value.set(1 / size.x, 1 / size.y);
    uniforms.nib.value = Math.min(1.95, Math.max(0.78, size.x / 1570));
  }
  function render(scene: THREE.Scene, phase: number) {
    uniforms.phase.value = phase;
    uniforms.slope.value = ((camera.far - camera.near) * size.y * camera.zoom) / (camera.top - camera.bottom);
    uniforms.unproject.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    renderer.setRenderTarget(plate);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    screen.render(renderer);
  }
  return { render, resize };
}
