import * as T from "three";

// Asymmetric Panini projection. Positive angles here are to the right.
// Both halves have the same derivative on-axis. More peripheral compression on
// the passenger side keeps the forward vanishing point on the steering column.
export const lens = { halfWidth: 1.35, passenger: 1.2, driver: 0.08 };
export function angleAt(u) {
  const d = u < 0 ? lens.passenger : lens.driver,
    t = (u * lens.halfWidth) / (1 + d);
  return Math.atan(t) + Math.asin((t * d) / Math.hypot(1, t));
}
export function projectPoint(x, y, depth, aspect, down) {
  const d = x < 0 ? lens.passenger : lens.driver;
  const f = (1 + d) / (d * Math.hypot(depth, x) + depth);
  return [
    (x * f) / lens.halfWidth,
    ((y * f + Math.tan(down)) * aspect) / lens.halfWidth,
  ];
}
const left = angleAt(-1),
  right = angleAt(1);
const offset = -(left + right) / 2;
const extent = Math.tan((right - left) / 2);
const ceiling =
  Math.max(
    ...[left, right].map((a) => {
      const d = a < 0 ? lens.passenger : lens.driver;
      return (d + Math.cos(a)) / ((1 + d) * Math.cos(a + offset));
    }),
  ) * 1.002;

export function createPanorama(renderer) {
  const color = new T.WebGLRenderTarget(1, 1, { samples: 0 });
  color.texture.colorSpace = T.SRGBColorSpace;
  const size = new T.Vector2();
  const panel = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  const uniforms = {
    leftFeed: { value: null },
    rightFeed: { value: null },
    size: { value: new T.Vector2() },
    frame: { value: color.texture },
    horizon: { value: 0 },
    side: { value: new T.Vector2(lens.passenger, lens.driver) },
    horizontal: { value: lens.halfWidth },
    yaw: { value: offset },
    bounds: { value: new T.Vector2(extent, ceiling) },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec2 screen;
 void main(){screen=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `uniform sampler2D frame,leftFeed,rightFeed;uniform vec2 size;
 uniform vec2 bounds,side;
 uniform float horizon,horizontal,yaw;
 varying vec2 screen;
 void main(){
  float d=screen.x<0.?side.x:side.y;
  float t=screen.x*horizontal/(1.+d);
  float a=atan(t)+asin(t*d*inversesqrt(1.+t*t));
  float x=tan(a+yaw)/bounds.x;
  float y=(screen.y-horizon)*(d+cos(a))/((1.+d)*cos(a+yaw)*bounds.y)+horizon;
  gl_FragColor=texture2D(frame,vec2(x,y)*.5+.5);
  // Reuse the two optical mirrors for the enlarged parking views.
  vec2 px=vec2(1.-abs(screen.x),1.-screen.y)*size*.5-vec2(15.);
  float width=min(size.x*.218,size.y*.392);
  vec2 area=vec2(width,width*.49);
  vec2 delta=abs(px-area*.5)-area*.5+vec2(11.);
  float dEdge=length(max(delta,vec2(0.)))+min(max(delta.x,delta.y),0.)-11.;
  if(dEdge<3.){
    vec2 uv=1.-px/area;
    if(screen.x>0.)uv.x=1.-uv.x;
    vec4 mirror=screen.x<0.?texture2D(leftFeed,uv):texture2D(rightFeed,uv);
    vec4 rim=mix(mirror,vec4(.004,.009,.017,1.),smoothstep(-1.,0.,dEdge));
    gl_FragColor=mix(rim,gl_FragColor,smoothstep(2.,3.,dEdge));
  }
  #include <colorspace_fragment>
 }`,
  });
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  plane.frustumCulled = false;
  panel.add(plane);
  return function renderPanorama(scene, camera, down, mirrors, enlarged) {
    uniforms.leftFeed.value = mirrors[0].rt.texture;
    uniforms.rightFeed.value = mirrors[1].rt.texture;
    uniforms.size.value.set(enlarged ? innerWidth : 0, innerHeight);
    renderer.getDrawingBufferSize(size);
    const factor = Math.min(1.55, 3264 / size.x);
    color.setSize(Math.ceil(size.x * factor), Math.ceil(size.y * factor));
    const n = camera.near,
      v = lens.halfWidth / camera.aspect;
    const h = Math.tan(down) / v;
    uniforms.horizon.value = h;
    camera.rotateY(offset);
    camera.projectionMatrix.makePerspective(
      -extent * n,
      extent * n,
      (1 - h) * v * ceiling * n,
      (-1 - h) * v * ceiling * n,
      n,
      camera.far,
    );
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    renderer.setRenderTarget(color);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(panel, ortho);
    camera.updateProjectionMatrix();
  };
}
