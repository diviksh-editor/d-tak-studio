(function(){
  var STATIC = /[?&]static=1/.test(location.search);
  var root = document.documentElement;
  if (STATIC){ root.classList.add('static'); }
  else { root.classList.add('js'); }

  /* ---------- faq accordion (works with or without motion) ---------- */
  var items = [].slice.call(document.querySelectorAll('.faq-item'));
  function openItem(it, animate){
    var a = it.querySelector('.faq-a');
    it.classList.add('open');
    if (animate && window.gsap){
      gsap.to(a, {height:'auto', duration:.5, ease:'power2.out'});
    } else { a.style.height = 'auto'; }
  }
  function closeItem(it, animate){
    var a = it.querySelector('.faq-a');
    it.classList.remove('open');
    if (animate && window.gsap){
      gsap.to(a, {height:0, duration:.4, ease:'power2.inOut'});
    } else { a.style.height = 0; }
  }
  items.forEach(function(it){
    if (it.classList.contains('open') && !STATIC){ it.querySelector('.faq-a').style.height='auto'; }
    it.querySelector('.faq-q').addEventListener('click', function(){
      var isOpen = it.classList.contains('open');
      items.forEach(function(o){ if(o!==it && o.classList.contains('open')) closeItem(o, !STATIC); });
      if (isOpen) closeItem(it, !STATIC); else openItem(it, !STATIC);
    });
  });

  if (STATIC || !window.gsap){ return; }

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- smooth scroll ---------- */
  var NO_LENIS = /[?&]lenis=0/.test(location.search);
  var lenis = null;
  if (!NO_LENIS){
    lenis = new Lenis({ duration:1.05, smoothWheel:true, wheelMultiplier:1, touchMultiplier:1.6 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function(t){ lenis.raf(t*1000); });
    gsap.ticker.lagSmoothing(0);
    window.__lenis = lenis;
  }

  /* ---------- hero entrance ---------- */
  var tl = gsap.timeline({ defaults:{ ease:'power3.out' } });
  tl.to('.badge', {opacity:1, y:0, duration:.7}, 0.05)
    .to('.hero .eyebrow', {opacity:1, y:0, duration:.7}, 0.12)
    .to('.hero-h1 .line > span', {yPercent:0, duration:1.05, stagger:.09, ease:'power4.out'}, 0.16)
    .to('.lede', {opacity:1, y:0, duration:.8}, 0.55)
    .to('.hero-actions', {opacity:1, y:0, duration:.8}, 0.66)
    .to('.hero-proof', {opacity:1, y:0, duration:.8}, 0.76)
    .fromTo('.hero-art', {opacity:0, scale:.94}, {opacity:1, scale:1, duration:1.2, ease:'power3.out'}, 0.2)
    .fromTo('.portrait', {clipPath:'inset(100% 0% 0% 0%)'}, {clipPath:'inset(0% 0% 0% 0%)', duration:1.15, ease:'power3.inOut'}, 0.3)
    .fromTo('.disc', {opacity:0, scale:.86}, {opacity:1, scale:1, duration:1.1, ease:'power3.out'}, 0.22)
    .fromTo('.fc', {opacity:0, y:26, scale:.92}, {opacity:1, y:0, scale:1, duration:.8, stagger:.14, ease:'back.out(1.4)'}, 0.9)
    .fromTo('.clay', {opacity:0, scale:.5}, {opacity:1, scale:1, duration:.9, stagger:.1, ease:'back.out(1.7)'}, 0.75);

  gsap.set('.hero-h1 .line > span', {yPercent:110});

  /* hero art drifts slightly on scroll */
  gsap.to('.hero-art', { yPercent:-6, ease:'none', scrollTrigger:{ trigger:'.hero', start:'top top', end:'bottom top', scrub:true } });
  gsap.to('.wash.w1', { yPercent:18, ease:'none', scrollTrigger:{ trigger:'.hero', start:'top top', end:'bottom top', scrub:true } });
  gsap.to('.wash.w2', { yPercent:-14, ease:'none', scrollTrigger:{ trigger:'.hero', start:'top top', end:'bottom top', scrub:true } });

  /* floating cards idle */
  gsap.to('.fc-a', { y:-12, duration:3.4, repeat:-1, yoyo:true, ease:'sine.inOut', delay:1.6 });
  gsap.to('.fc-b', { y:10, duration:4.1, repeat:-1, yoyo:true, ease:'sine.inOut', delay:1.9 });
  gsap.to('.sphere.s-a', { y:-14, duration:5, repeat:-1, yoyo:true, ease:'sine.inOut' });
  gsap.to('.sphere.s-b', { y:12, duration:4.2, repeat:-1, yoyo:true, ease:'sine.inOut' });
  gsap.to('.pill.p-a', { y:-10, rotate:30, duration:5.6, repeat:-1, yoyo:true, ease:'sine.inOut' });

  /* ---------- section reveals ---------- */
  gsap.utils.toArray('[data-reveal]').forEach(function(el){
    gsap.to(el, {
      opacity:1, y:0, duration:.9, ease:'power3.out',
      scrollTrigger:{ trigger:el, start:'top 88%', once:true }
    });
  });

  var small = window.matchMedia('(max-width:760px)').matches;
  gsap.utils.toArray('[data-stagger]').forEach(function(group){
    var kids = [].slice.call(group.children);
    if (small && group.classList.contains('svc-grid')){
      /* mobile: each card lifts in on its own as it reaches the fold */
      kids.forEach(function(kid){
        gsap.fromTo(kid, {opacity:0, y:30, scale:.985, filter:'blur(6px)'}, {
          opacity:1, y:0, scale:1, filter:'blur(0px)', duration:.95, ease:'power3.out',
          scrollTrigger:{ trigger:kid, start:'top 93%', once:true },
          onComplete:function(){ kid.style.filter='none'; }
        });
      });
      return;
    }
    gsap.to(kids, {
      opacity:1, y:0, duration:.85, ease:'power3.out', stagger:.09,
      scrollTrigger:{ trigger:group, start:'top 86%', once:true }
    });
  });

  /* parallax on media */
  gsap.utils.toArray('.wk-media img, .post-media img, .svc-photo img').forEach(function(img){
    gsap.fromTo(img, {yPercent:-4}, {yPercent:4, ease:'none', scrollTrigger:{ trigger:img, start:'top bottom', end:'bottom top', scrub:true }});
  });


  /* clay panel drift */
  gsap.to('.clay-panel .donut', { y:-24, ease:'none', scrollTrigger:{ trigger:'.clay-panel', start:'top bottom', end:'bottom top', scrub:true }});
  gsap.to('.clay-panel .sphere.big', { y:26, ease:'none', scrollTrigger:{ trigger:'.clay-panel', start:'top bottom', end:'bottom top', scrub:true }});
  gsap.to('.cta-s1', { y:-30, ease:'none', scrollTrigger:{ trigger:'.cta', start:'top bottom', end:'bottom top', scrub:true }});

  /* ---------- counters ---------- */
  gsap.utils.toArray('[data-count]').forEach(function(el){
    var end = parseFloat(el.getAttribute('data-count'));
    var dec = parseInt(el.getAttribute('data-dec')||'0',10);
    var suf = el.getAttribute('data-suffix')||'';
    var obj = {v:0};
    ScrollTrigger.create({
      trigger:el, start:'top 90%', once:true,
      onEnter:function(){
        gsap.to(obj, { v:end, duration:1.6, ease:'power2.out',
          onUpdate:function(){ el.textContent = obj.v.toFixed(dec) + suf; } });
      }
    });
  });

  /* ---------- pinned clay carousel ---------- */
  var track = document.querySelector('.clay-track');
  var pin = document.querySelector('.clay-pin');
  if (track && pin){
    var dist = function(){
      return Math.max(0, track.scrollWidth - window.innerWidth + (window.innerWidth > 1180 ? (window.innerWidth-1180)/2 + 32 : 32));
    };
    gsap.to(track, {
      x: function(){ return -dist(); },
      ease:'none',
      scrollTrigger:{
        trigger: pin, start:'top top', end: function(){ return '+=' + (dist() + 200); },
        pin:true, scrub:.6, anticipatePin:1, invalidateOnRefresh:true
      }
    });
    /* cards tilt in as they pass */
    gsap.utils.toArray('.clay-card').forEach(function(card,i){
      gsap.from(card, { y:40, opacity:0, rotate:i%2?1.4:-1.4, duration:.9, ease:'power3.out',
        scrollTrigger:{ trigger:card, start:'top 95%', once:true, containerAnimation:null } });
    });
  }

  /* anchor links through lenis */
  document.querySelectorAll('a[href^="#"]').forEach(function(a){
    a.addEventListener('click', function(e){
      var id = a.getAttribute('href');
      if (id.length > 1){
        var t = document.querySelector(id);
        if (t){ e.preventDefault(); if (lenis) lenis.scrollTo(t, { offset:-90, duration:1.1 }); else window.scrollTo(0, t.getBoundingClientRect().top + window.scrollY - 90); }
      }
    });
  });

  window.addEventListener('load', function(){ ScrollTrigger.refresh(); });
})();


/* clay background objects: reveal each band once it enters the viewport */
(function(){
  if (document.documentElement.classList.contains('static')) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var secs = document.querySelectorAll('section');
  if (!('IntersectionObserver' in window) || !secs.length) return;
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(en){
      if (en.isIntersecting){ en.target.classList.add('sec-in'); io.unobserve(en.target); }
    });
  }, {threshold: 0.12, rootMargin: '0px 0px -8% 0px'});
  secs.forEach(function(s){ io.observe(s); });
})();
