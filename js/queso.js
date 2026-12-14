/* Queso derretido en WebGL: una lámina con gotas que se funden, con grosor, luz y brillo.
   Queso(canvas) devuelve pintar({borde, sentido, gotas, flujo}) o null si no hay WebGL. */
window.Queso = (cv) => {
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const N = 14;
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `
precision highp float;
uniform vec2 R; uniform float E, B, S, F; uniform vec3 G[${N}];
float az(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ru(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(az(i),az(i+vec2(1,0)),f.x),mix(az(i+vec2(0,1)),az(i+vec2(1,1)),f.x),f.y); }
float une(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
// Perfil redondo, como de líquido: 0 en el canto, 1 a una distancia r hacia adentro
float lomo(float d,float r){ float e=1.-clamp(-d/r,0.,1.); return sqrt(max(1.-e*e,0.)); }
float p4(float v){ v*=v; return v*v; }
// x: distancia al borde en px (negativa adentro); y: volumen; z: distancia al borde de la lámina
vec3 sd(vec2 p){
  p.x+=sin(p.y*.011+F*.002)*5.+(ru(p*.012)-.5)*12.;
  float z=S*(p.y-B)+(ru(vec2(p.x*.007,3.))-.5)*46., d=z, v=p4(46.*lomo(z,70.));
  // Lámina adentro las gotas ya no influyen: se ahorra el recorrido
  if(z>-100.) for(int i=0;i<${N};i++){
    vec3 g=G[i];
    float l=S*(g.y-B);
    if(l<1.) continue;
    float t=clamp(S*(p.y-B)/l,0.,1.);
    float r=S>0. ? g.z*(mix(1.25,.62,smoothstep(0.,.6,t))+.46*smoothstep(.62,1.,t))
                 : g.z*mix(.95,.16,sqrt(t));
    vec2 c=vec2(g.x,mix(B-S*50.,g.y,clamp((S*(p.y-B)+50.)/(l+50.),0.,1.)));
    float k=length(p-c)-r;
    // El volumen de la gota se apaga de a poco dentro de la lámina
    v+=p4(r*lomo(k,r)*smoothstep(-75.,10.,z));
    d=une(d,k,46.);
  }
  // En las uniones el volumen sale de la distancia ya fundida
  v+=p4(27.*(1.-exp(min(d,0.)/13.)));
  return vec3(d,sqrt(sqrt(v)),z);
}
float alto(vec2 p,vec3 d){
  vec2 q=vec2(p.x,p.y-F);
  q.x+=(ru(q*.006)-.5)*60.;
  float a=smoothstep(0.,90.,-d.z);
  return d.y+a*(46.*ru(vec2(q.x*.0105,q.y*.0024))+15.*ru(vec2(q.x*.027+7.,q.y*.0055))+2.*ru(q*vec2(.05,.016)));
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/E;
  vec3 D=sd(p); float d=D.x;
  float som=d<-2. ? 0. : .5*exp(-max(sd(p-vec2(5.,15.)).x,0.)/20.);
  float m=smoothstep(.9,-.9,d);
  if(m<=0.){ gl_FragColor=vec4(0.,0.,0.,som); return; }
  float o=1.6, h=alto(p,D);
  vec2 x=p+vec2(o,0.), y=p+vec2(0.,o);
  vec3 n=normalize(vec3(h-alto(x,sd(x)),h-alto(y,sd(y)),o*1.15));
  vec3 L=normalize(vec3(-.45,-.75,.62)), V=vec3(0.,0.,1.), H=normalize(L+V);
  float dif=clamp(dot(n,L)*.62+.38,0.,1.);
  float fino=exp(d/17.);
  vec3 hondo=vec3(.80,.31,.01), medio=vec3(.985,.60,.06), claro=vec3(1.,.765,.22);
  vec3 c=mix(hondo,medio,smoothstep(.12,.56,dif));
  c=mix(c,claro,smoothstep(.56,.98,dif));
  // La luz atraviesa el canto, que se ve más anaranjado y encendido
  c=mix(c,vec3(1.,.53,.03),fino*.30);
  vec2 q=vec2(p.x,p.y-F);
  c*=.95+.08*ru(q*vec2(.012,.005));
  float nh=max(dot(n,H),0.);
  float br=.16*pow(nh,10.)+.75*pow(nh,110.);
  // Reflejo suave, como de ventana
  vec3 r=reflect(-V,n);
  br+=.20*smoothstep(.30,.42,-r.y)*smoothstep(.74,.60,-r.y)*smoothstep(.5,.1,abs(r.x+.12));
  float fr=pow(1.-n.z,3.);
  c=mix(c,vec3(1.,.96,.85),clamp(br,0.,.92))+vec3(.10,.05,.01)*fr;
  c=min(c,vec3(1.));
  gl_FragColor=vec4(c*m,m+som*(1.-m));
}`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
  const fs = sh(gl.FRAGMENT_SHADER, FS);
  gl.attachShader(pr, fs);
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.error('Queso:', gl.getShaderInfoLog(fs)); return null; }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(pr, 0, 'a');
  gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = (n) => gl.getUniformLocation(pr, n);
  const uR = u('R'), uE = u('E'), uB = u('B'), uS = u('S'), uF = u('F'), uG = u('G');
  const datos = new Float32Array(N * 3);
  let calidad = 1, antes = 0, lentos = 0;
  const pintar = ({ borde, sentido, gotas, flujo }) => {
    // Si el equipo no alcanza a ir fluido, baja la resolución: en algo tan suave casi no se nota
    const ahora = performance.now(), paso = ahora - antes;
    antes = ahora;
    if (paso > 24 && paso < 200) { if (++lentos > 5 && calidad > .5) { calidad -= .17; lentos = 0; } } else lentos = 0;
    const esc = Math.min(devicePixelRatio || 1, innerWidth > 1000 ? 1 : 1.5) * calidad;
    const w = Math.round(innerWidth * esc), h = Math.round(innerHeight * esc);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h);
    for (let i = 0; i < N; i++) {
      const g = gotas[i];
      datos.set(g ? [g.x, g.y, g.r] : [0, borde, 0], i * 3);
    }
    gl.uniform2f(uR, w, h); gl.uniform1f(uE, esc); gl.uniform1f(uB, borde); gl.uniform1f(uS, sentido); gl.uniform1f(uF, flujo);
    gl.uniform3fv(uG, datos);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  pintar.max = N;
  return pintar;
};
