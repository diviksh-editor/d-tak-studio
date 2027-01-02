/* Trusted Worldwide — palette globe, filled active country, flag on a pole */
(function(){
  var cv = document.getElementById('globe-canvas');
  if (!cv || !window.THREE || !window.WORLD_COUNTRIES) return;

  var q = location.search;
  var STATIC = /[?&]static=1/.test(q);
  var stopParam = parseInt((q.match(/[?&]globe=(\d)/) || [])[1] || '1', 10);

  var ACCENT = 0x0B7A6B, NAVY = 0x002868;
  var R = 2.0;

  var STOPS = [
    { key:'US', name:'United States',  flag:'us', lat:39,  lon:-98  },
    { key:'GB', name:'United Kingdom', flag:'gb', lat:54,  lon:-2.4 },
    { key:'AE', name:'UAE',            flag:'ae', lat:24,  lon:54.3 },
    { key:'CA', name:'Canada',         flag:'ca', lat:56,  lon:-106 }
  ];
  var ORIGIN = { lat:22.7, lon:75.9 };

  var wrap = cv.parentNode;
  var W = wrap.clientWidth || 700, H = wrap.clientHeight || 700;

  var renderer = new THREE.WebGLRenderer({ canvas:cv, antialias:true, alpha:true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(W, H, false);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 100);
  camera.position.set(0, 0, 10.4);

  scene.add(new THREE.AmbientLight(0xffffff, 1.0));

  var world = new THREE.Group();
  scene.add(world);

  function toVec(lat, lon, r){
    var la = lat * Math.PI / 180, lo = lon * Math.PI / 180;
    return new THREE.Vector3(r * Math.cos(la) * Math.sin(lo), r * Math.sin(la), r * Math.cos(la) * Math.cos(lo));
  }

  /* ---------- map texture ---------- */
  var MW = 4096, MH = 2048;
  var mapCanvas = document.createElement('canvas');
  mapCanvas.width = MW; mapCanvas.height = MH;
  var mg = mapCanvas.getContext('2d');
  var mapTex = new THREE.CanvasTexture(mapCanvas);
  mapTex.wrapS = THREE.RepeatWrapping;
  mapTex.wrapT = THREE.ClampToEdgeWrapping;
  mapTex.offset.x = 0;
  mapTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  mapTex.colorSpace = THREE.SRGBColorSpace;

  var COUNTRIES = window.WORLD_COUNTRIES;
  window.__mapCanvas = mapCanvas;

  function pathOf(rings){
    mg.beginPath();
    rings.forEach(function(r){
      for (var i = 0; i < r.length; i++){
        var x = (r[i][0] + 180) / 360 * MW;
        var y = (90 - r[i][1]) / 180 * MH;
        if (i === 0) mg.moveTo(x, y); else mg.lineTo(x, y);
      }
      mg.closePath();
    });
  }

  function paint(activeKey){
    mg.clearRect(0, 0, MW, MH);
    /* opaque pale water: the sphere is a solid body, so the headline behind it
       is cleanly cut by the silhouette instead of bleeding through as mud */
    mg.fillStyle = '#FCFAF5';
    mg.fillRect(0, 0, MW, MH);
    /* every country, pale */
    COUNTRIES.forEach(function(c){
      pathOf(c.r); mg.fillStyle = '#E3EFE9'; mg.fill('evenodd');
    });
    /* fine coastlines */
    mg.lineWidth = 2.4;
    mg.strokeStyle = 'rgba(11,122,107,0.22)';
    COUNTRIES.forEach(function(c){ pathOf(c.r); mg.stroke(); });
    /* the landed country: solid fill, dark waterline, lit inner edge */
    if (activeKey){
      COUNTRIES.forEach(function(c){
        if (c.c !== activeKey) return;
        pathOf(c.r); mg.fillStyle = '#0B7A6B'; mg.fill('evenodd');
        mg.lineJoin = 'round';
        mg.lineWidth = 4.5; mg.strokeStyle = 'rgba(6,58,50,0.30)'; mg.stroke();
        mg.lineWidth = 2.6; mg.strokeStyle = 'rgba(104,196,178,0.70)'; mg.stroke();
      });
    }
    mapTex.needsUpdate = true;
  }

  var sphereMat = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: mapTex } },
    vertexShader: [
      'varying vec2 vUv; varying vec3 vN; varying vec3 vV;',
      'void main(){',
      '  vUv = vec2(uv.x + 0.25, uv.y);',
      '  vN = normalize(normalMatrix * normal);',
      '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
      '  vV = -mv.xyz;',
      '  gl_Position = projectionMatrix * mv;',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform sampler2D uMap;',
      'varying vec2 vUv; varying vec3 vN; varying vec3 vV;',
      'vec3 toSRGB(vec3 x){ return mix(1.055 * pow(x, vec3(1.0/2.4)) - 0.055, x * 12.92, step(x, vec3(0.0031308))); }',
      'void main(){',
      '  vec4 c = texture2D(uMap, vUv);',
      '  vec3 N = normalize(vN), V = normalize(vV);',
      '  float f = clamp(dot(N, V), 0.0, 1.0);',
      '  float shade = 0.76 + 0.24 * pow(f, 0.40);',
      '  float hi = pow(clamp(dot(N, normalize(vec3(-0.45, 0.55, 0.72))), 0.0, 1.0), 9.0) * 0.02;',
      '  gl_FragColor = vec4(toSRGB(c.rgb * shade + hi), c.a);',
      '}'
    ].join('\n'),
    transparent: true
  });
  var sphere = new THREE.Mesh(new THREE.SphereGeometry(R, 160, 100), sphereMat);
  world.add(sphere);

  /* ---------- fine cyan ring at the sphere's edge ---------- */
  var rim = new THREE.Mesh(new THREE.RingGeometry(R, R * 1.01, 220), new THREE.MeshBasicMaterial({
    color:ACCENT, transparent:true, opacity:0.9, side:THREE.DoubleSide, depthTest:false, depthWrite:false
  }));
  rim.renderOrder = 8;
  scene.add(rim);
  function sizeRim(){
    var h = wrap.clientHeight || 700;
    var w = 7.8 / h;                       /* about 1.4 css px at any stage size */
    rim.geometry.dispose();
    rim.geometry = new THREE.RingGeometry(R - w * 0.3, R + w * 0.7, 220);
  }
  sizeRim();

  /* ---------- soft shadow under the globe ---------- */
  var shCanvas = document.createElement('canvas');
  shCanvas.width = shCanvas.height = 256;
  var shg = shCanvas.getContext('2d');
  var shGrad = shg.createRadialGradient(128, 128, 0, 128, 128, 128);
  shGrad.addColorStop(0.00, 'rgba(8,12,12,0.34)');
  shGrad.addColorStop(0.38, 'rgba(8,12,12,0.21)');
  shGrad.addColorStop(0.70, 'rgba(8,12,12,0.07)');
  shGrad.addColorStop(1.00, 'rgba(8,12,12,0)');
  shg.fillStyle = shGrad; shg.fillRect(0, 0, 256, 256);
  var shTex = new THREE.CanvasTexture(shCanvas);
  shTex.colorSpace = THREE.SRGBColorSpace;
  var shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.05, 0.92),
    new THREE.MeshBasicMaterial({ map:shTex, transparent:true, depthWrite:false })
  );
  shadow.position.set(0, -R - 0.16, -0.45);
  shadow.renderOrder = 1;
  scene.add(shadow);

  /* ---------- flag on a pole ---------- */
  var flagGroup = new THREE.Group();
  scene.add(flagGroup);
  var pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0105, 0.0105, 1, 12),
    new THREE.MeshBasicMaterial({ color:0x0A2B26, transparent:true, opacity:1, depthTest:false, depthWrite:false })
  );
  pole.renderOrder = 8;
  flagGroup.add(pole);
  var poleHalo = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0128, 0.0128, 1, 12),
    new THREE.MeshBasicMaterial({ color:0xFFFFFF, transparent:true, opacity:0.95, depthTest:false, depthWrite:false })
  );
  poleHalo.renderOrder = 7;
  flagGroup.add(poleHalo);
  var flagCanvas = document.createElement('canvas');
  flagCanvas.width = 480; flagCanvas.height = 280;
  var fg = flagCanvas.getContext('2d');
  var flagTex = new THREE.CanvasTexture(flagCanvas);
  flagTex.colorSpace = THREE.SRGBColorSpace;
  flagTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  flagTex.minFilter = THREE.LinearMipmapLinearFilter;
  flagTex.magFilter = THREE.LinearFilter;
  var FS = (window.innerWidth < 760) ? 1.16 : 1.0;
  var FLAG_W = 0.40 * FS, FLAG_H = 0.21 * FS;
  var POLE_H = 0.40 * FS;
  var flagGeo = new THREE.PlaneGeometry(FLAG_W, FLAG_H, 30, 16);
  flagGeo.translate(FLAG_W / 2, 0, 0);
  (function(){
    var n = flagGeo.attributes.position.count, col = new Float32Array(n * 3);
    for (var i = 0; i < n; i++){ col[i*3] = 1; col[i*3+1] = 1; col[i*3+2] = 1; }
    flagGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  })();
  var flagMesh = new THREE.Mesh(flagGeo, new THREE.MeshBasicMaterial({
    map:flagTex, transparent:true, depthTest:false, side:THREE.DoubleSide, vertexColors:true
  }));
  flagMesh.renderOrder = 9;
  flagMesh.visible = false;
  scene.add(flagMesh);

  /* slow cloth wave: a gentle ripple travelling out from the pole */
  var flagPos0 = flagGeo.attributes.position.array.slice();
  var flagT = 0.9;
  function waveFlag(t){
    var p = flagGeo.attributes.position, c = flagGeo.attributes.color;
    for (var i = 0; i < p.count; i++){
      var x = flagPos0[i*3], y0 = flagPos0[i*3+1];
      var u = x / FLAG_W;
      var ph = u * 5.2 - t * 1.6;
      var g = Math.pow(u, 1.25);
      p.setY(i, y0 + 0.017 * g * Math.sin(ph));
      p.setZ(i, 0.022 * g * Math.cos(ph * 0.85 + 0.4));
      var s = 0.94 + 0.06 * (0.5 + 0.5 * Math.cos(ph + 0.5));
      c.setXYZ(i, s, s, s);
    }
    p.needsUpdate = true; c.needsUpdate = true;
  }
  waveFlag(flagT);

  function drawFlag(key){
    var src = window.FLAG_DATA && window.FLAG_DATA[key];
    if (!src) return;
    var im = new Image();
    im.onload = function(){
      var CW = 480, CH = 280;
      fg.clearRect(0, 0, CW, CH);
      var sc = Math.min(CW / im.width, CH / im.height);
      var w = im.width * sc, h = im.height * sc;
      fg.imageSmoothingEnabled = true;
      fg.imageSmoothingQuality = 'high';
      fg.drawImage(im, (CW - w) / 2, (CH - h) / 2, w, h);
      flagTex.needsUpdate = true;
    };
    im.src = src;
  }

  var tag = document.getElementById('globe-tag');
  
  /* ---------- facing ---------- */
  function facing(lat, lon){
    var e = new THREE.Euler(lat * Math.PI / 180, -lon * Math.PI / 180, 0, 'XYZ');
    return new THREE.Quaternion().setFromEuler(e);
  }
  function facingFor(stop){
    var a = toVec(ORIGIN.lat, ORIGIN.lon, 1), b = toVec(stop.lat, stop.lon, 1);
    var m = a.clone().multiplyScalar(0.28).add(b.clone().multiplyScalar(0.72)).normalize();
    return facing(Math.asin(m.y) * 180 / Math.PI, Math.atan2(m.x, m.z) * 180 / Math.PI);
  }
  var targetQ = facingFor(STOPS[0]);
  world.quaternion.copy(targetQ);


  /* ---------- link line between stops ---------- */
  var linkMesh = null, linkShadow = null, linkT = 1, linkReady = false;
  function clearLink(){
    if (linkMesh){ world.remove(linkMesh); linkMesh.geometry.dispose(); linkMesh.material.dispose(); linkMesh = null; }
    if (linkShadow){ world.remove(linkShadow); linkShadow.geometry.dispose(); linkShadow.material.dispose(); linkShadow = null; }
  }
  function buildLink(a, b){
    try {
      clearLink();
      var va = toVec(a.lat, a.lon, 1), vb = toVec(b.lat, b.lon, 1), pts = [];
      for (var i = 0; i <= 48; i++){
        var t = i / 48;
        var q = va.clone().lerp(vb, t).normalize().multiplyScalar(R * (1 + 0.075 * Math.sin(Math.PI * t)));
        pts.push(q);
      }
      var curve = new THREE.CatmullRomCurve3(pts);
      var g1 = new THREE.TubeGeometry(curve, 72, R * 0.0055, 6, false);
      var g2 = new THREE.TubeGeometry(curve, 72, R * 0.0085, 6, false);
      linkMesh = new THREE.Mesh(g1, new THREE.MeshBasicMaterial({color:0x0B7A6B, transparent:true, opacity:0, depthTest:false, depthWrite:false}));
      linkShadow = new THREE.Mesh(g2, new THREE.MeshBasicMaterial({color:0x06231F, transparent:true, opacity:0, depthTest:false, depthWrite:false}));
      linkShadow.position.set(R * 0.003, -R * 0.007, 0);
      linkMesh.renderOrder = 3; linkShadow.renderOrder = 2;
      world.add(linkShadow); world.add(linkMesh);
      linkT = 0; linkReady = true;
      g1.setDrawRange(0, 0); g2.setDrawRange(0, 0);
    } catch(e){ linkReady = false; }
  }

  /* ---------- progress ---------- */
  var N = STOPS.length, painted = null, activeNow = -1, popWanted = false;
  /* one clean arrival per country: fade out in place, swap, fade in at the final spot */
  var phase = 'in', fade = 1, pendingIdx = -1, frozenPos = new THREE.Vector3();

  function apply(p){
    p = Math.max(0, Math.min(1, p));
    var f = p * N, idx = Math.min(N - 1, Math.floor(f)), t = f - idx;
    var popT = Math.max(0, Math.min(1, (t - 0.35) / 0.35));

    var key = STOPS[idx].key;
    if (key !== painted){ paint(key); painted = key; }

    targetQ = facingFor(STOPS[idx]);
    popWanted = popT > 0.15;
    if (activeNow !== idx){
      var prev = activeNow;
      activeNow = idx;
      if (prev < 0){
        /* first country: no crossfade, just arrive */
        drawFlag(STOPS[idx].flag);
        if (tag){ tag.textContent = STOPS[idx].name; }
        phase = 'in'; fade = 0;
      } else {
        /* outgoing pair leaves immediately, the new one only appears once the globe settles */
        pendingIdx = idx;
        frozenPos.copy(flagGroup.position);
        phase = 'out';
        if (tag) tag.style.opacity = 0;
      }
      if (prev >= 0 && prev !== idx) buildLink(STOPS[prev], STOPS[idx]);
    }
    flagGroup.scale.setScalar(FS * (0.6 + 0.4 * popT));
  }

  /* ---------- loop ---------- */
  var clock = new THREE.Clock(), idle = 0;
  var tmp = new THREE.Vector3(), nrm = new THREE.Vector3(), up = new THREE.Vector3(0,1,0);

  var inView = true;
  function checkView(){
    var r = wrap.getBoundingClientRect();
    inView = r.bottom > -240 && r.top < (window.innerHeight + 240);
  }
  window.addEventListener('scroll', checkView, {passive:true});
  window.addEventListener('resize', checkView, {passive:true});
  checkView();

  function frame(){
    var dt = Math.min(clock.getDelta(), 0.05);
    if (!inView){ requestAnimationFrame(frame); return; }
    idle += dt;
    world.quaternion.slerp(targetQ, 1 - Math.pow(0.0015, dt));
    var settled = world.quaternion.angleTo(targetQ) < 0.004;
    world.updateMatrixWorld();

    /* crossfade state machine */
    if (phase === 'out'){
      fade -= dt / 0.14;
      if (fade <= 0){
        fade = 0;
        phase = 'wait';
        if (pendingIdx >= 0){
          drawFlag(STOPS[pendingIdx].flag);
          if (tag){ tag.textContent = STOPS[pendingIdx].name; }
        }
      }
    } else if (phase === 'wait'){
      if (settled){ phase = 'in'; }
    } else if (phase === 'in'){
      fade += dt / 0.30;
      if (fade >= 1){ fade = 1; phase = 'idle'; }
    }

    flagGroup.visible = (popWanted || phase === 'out') && fade > 0.005 && phase !== 'wait';
    /* place the flag at the landed point, or hold it while fading out */
    if (flagGroup.visible && activeNow >= 0){
      var s = STOPS[activeNow];
      var local = toVec(s.lat, s.lon, R);
      if (phase === 'in' || phase === 'idle'){
        /* use the settled orientation so the pair appears exactly where it will stay */
        tmp.copy(local).applyQuaternion(targetQ).add(world.position);
      } else {
        tmp.copy(local).applyMatrix4(world.matrixWorld);
      }
      nrm.copy(local).normalize().applyQuaternion(world.quaternion);
      if (phase === 'out' || phase === 'wait'){ flagGroup.position.copy(frozenPos); }
      else { flagGroup.position.copy(tmp); }
      flagGroup.quaternion.identity();
      pole.scale.set(1, POLE_H, 1); pole.position.set(0, POLE_H / 2, 0);
      poleHalo.scale.set(1, POLE_H, 1); poleHalo.position.set(0, POLE_H / 2, 0);
      flagMesh.visible = flagGroup.visible;
      pole.material.opacity = fade;
      poleHalo.material.opacity = 0.95 * fade;
      flagMesh.material.opacity = fade;
      flagMesh.position.copy(flagGroup.position).add(new THREE.Vector3(0, POLE_H - FLAG_H / 2 - 0.015 * FS, 0));
      flagMesh.scale.setScalar(1);
      flagMesh.lookAt(camera.position);
      if (!STATIC) flagT += dt;
      waveFlag(flagT);
      if (tag){
        var proj = flagGroup.position.clone().project(camera);
        var x = (proj.x * 0.5 + 0.5) * wrap.clientWidth;
        var y = (-proj.y * 0.5 + 0.5) * wrap.clientHeight;
        /* keep the country label clear of the heading above the globe */
        var hd = document.querySelector('.globe-head');
        if (hd){
          var hb = hd.getBoundingClientRect().bottom - wrap.getBoundingClientRect().top + 14;
          if (y < hb) y = hb;
        }
        tag.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,9px)';
        tag.style.opacity = (proj.z < 1 && (phase === 'in' || phase === 'idle')) ? fade : 0;
      }
    }

    if (linkReady && linkMesh && linkShadow){
      linkT = Math.min(1, linkT + dt / 2.15);
      var total = linkMesh.geometry.index ? linkMesh.geometry.index.count : 0;
      var n = Math.max(0, Math.floor(total * linkT));
      linkMesh.geometry.setDrawRange(0, n);
      linkShadow.geometry.setDrawRange(0, n);
      var a2 = Math.min(1, linkT * 4);
      linkMesh.material.opacity = 0.92 * a2;
      linkShadow.material.opacity = 0.26 * a2;
    }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  if (STATIC){
    apply((Math.min(4, Math.max(1, stopParam)) - 0.1) / N);
    world.quaternion.copy(targetQ);
    world.updateMatrixWorld();
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  } else {
    apply(0); frame();
    if (window.ScrollTrigger && window.gsap){
      ScrollTrigger.create({
        trigger: document.getElementById('world'), start:'top top', end:'bottom bottom',
        onUpdate:function(self){ apply(self.progress); }
      });
    }
  }

  window.addEventListener('resize', function(){
    var w = wrap.clientWidth, h = wrap.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    FS = (w < 760) ? 1.7 : 1.0;
    sizeRim();
  });
})();
