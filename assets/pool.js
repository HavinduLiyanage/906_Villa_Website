"use strict";
// Project the light field into the photographed surface, excluding the pool coping.
// Everything here is optional. No WebGL or motion preference leaves the photograph intact.
(() => {
  const scene = document.querySelector(".scene");
  const picture = scene.querySelector("picture");
  const image = picture.querySelector("img");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  if (reduced.matches || navigator.connection?.saveData || !window.IntersectionObserver) return;
  const canvas = document.createElement("canvas");
  canvas.className = "pool-light";
  let visible = false, gl, frame, start, previous, location, crop, touch;
  const pointer = [.55,.82,-10];

  function init() {
    gl = canvas.getContext("webgl",{antialias:false,depth:false,powerPreference:"low-power",premultipliedAlpha:false});
    if (!gl) return false;
    const program = gl.createProgram();
    function add(type,src) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,src);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    add(gl.VERTEX_SHADER,`
      attribute vec2 pos;
      varying vec2 uv;
      void main(){
        gl_Position = vec4(pos,0.,1.);
        uv = .5 + pos * vec2(.5,-.5);
      }`);
    add(gl.FRAGMENT_SHADER,`
      precision highp float;
      varying vec2 uv;
      uniform vec4 crop;
      uniform float t;
      uniform float portrait;
      uniform vec3 hit;
      vec2 project(vec2 p){
        float depth = 1. / (.38 + p.y*1.6);
        return vec2((p.x-.5)*depth,depth);
      }
      void main(){
        vec2 xy = crop.xy + uv*crop.zw;
        // Waterline in the wide and portrait end frames of the opening film.
        float back = mix(max(.803+(.345-xy.x)*.58, .803+(xy.x-.345)*.245),
                         max(.802+(.485-xy.x)*.32,.802+(xy.x-.485)*.14),portrait);
        if (portrait < .5) back = max(back,.946+(xy.x-.901)*3.);
        float mask = smoothstep(back,back+.04,xy.y);
        if (mask<=.001) discard;
        vec2 p=project(vec2(xy.x,xy.y-.80));
        vec2 delta=p-project(vec2(hit.x,hit.y-.80));
        float age = t-hit.z;
        float radius=length(delta);
        float ring = (radius-age*.39);
        float impact = exp(-15.*abs(ring)-age*1.55)*sin(90.*ring );
        float a=sin(p.x*26.+p.y*43.+t*1.5+sin(19.*p.y+t));
        float b=sin(p.y*35.-p.x*15.-t*1.1+cos(28.*p.x-.65*t));
        float c=cos(39.*p.x+59.*p.y-1.3*t+1.3*a);
        vec3 n=normalize(vec3(.18*(a+b),.14*(b+c)+impact*.66,1.));
        float light=pow(max(dot(n,normalize(vec3(.2,.25,1.))),0.),92.);
        float shine=.04+.4*light+.16*abs(impact);
        gl_FragColor=vec4(.59,1.,.93,mask*shine);
      }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    const pos = gl.getAttribLocation(program,"pos");
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
    location = Object.fromEntries(["crop","t","portrait","hit"].map(k=>[k,gl.getUniformLocation(program,k)]));
    picture.append(canvas);
    new ResizeObserver(resize).observe(picture);
    image.addEventListener("load",resize);
    canvas.addEventListener("webglcontextlost",()=>{canvas.hidden=true;cancelAnimationFrame(frame)});
    resize();
    return true;
  }

  function resize(){
    if (!image.naturalWidth || !image.clientWidth) return;
    const portrait = image.naturalWidth < image.naturalHeight;
    const w=image.clientWidth,h=image.clientHeight;
    const ratio = image.naturalWidth/image.naturalHeight;
    const fullW=Math.max(w,h*ratio),fullH=fullW/ratio;
    // Render only the bottom 45 percent of the image.
    crop=[.5*(1-w/fullW),.5*(1-h/fullH)+.55*h/fullH,w/fullW,.45*h/fullH];
    canvas.width=Math.min(1060,w);
    canvas.height=Math.ceil(.45*h*canvas.width/w);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform4fv(location.crop,crop);
    gl.uniform1f(location.portrait,portrait?1:0);
  }
  function draw(now){
    if (!visible || reduced.matches || document.hidden || !scene.classList.contains("current") || canvas.hidden) return;
    const age=(now-start)/1000;
    if (age>4.8 && age-pointer[2]>2.5) {canvas.style.opacity=0;return;}
    if (crop && now-previous>=33) {
      gl.uniform1f(location.t,age);
      gl.uniform3fv(location.hit,pointer);
      gl.drawArrays(gl.TRIANGLES,0,3);
      previous=now;
    }
    frame=requestAnimationFrame(draw);
  }
  function wake(){
    cancelAnimationFrame(frame);
    if (!visible || document.hidden || !scene.classList.contains("current") || reduced.matches || document.getElementById("arrival").open) {
      canvas.style.opacity=0;
      return;
    }
    if (!gl && !init()) {canvas.hidden=true;return;}
    if (canvas.hidden) return;
    start=performance.now();previous=0;pointer[2]=-10;
    canvas.style.opacity=1;
    frame=requestAnimationFrame(draw);
  }
  document.querySelector(".cover").addEventListener("pointermove",event=>{
    if (canvas.hidden || !scene.classList.contains('current') || !crop || !visible || reduced.matches || performance.now()-touch<380) return;
    const box=canvas.getBoundingClientRect();
    if (event.clientY < box.top || !box.width) return;
    const x = crop[0]+(event.clientX-box.left)/box.width*crop[2];
    const y = crop[1]+(event.clientY-box.top)/box.height*crop[3];
    if(y<.81)return;
    touch=performance.now();
    pointer[0]=x;pointer[1]=y;pointer[2]=(touch-start)/1000;
    canvas.style.opacity=1;
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(draw);
  },{passive:true});
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake()}).observe(scene);
  new MutationObserver(wake).observe(scene,{attributes:true,attributeFilter:["class"]});
  document.getElementById("arrival").addEventListener("close",wake);
  document.addEventListener("visibilitychange",wake);
  reduced.addEventListener("change",wake);
})();
