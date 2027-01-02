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

  /* ---------- hero entrance: one side wave, everything together ---------- */
  var SIDE = 120;
  var heroRise = ['.badge','.hero .eyebrow','.lede','.hero-actions','.hero-proof'];
  var heroArt = ['.hero-art','.disc','.fc','.clay'];
  gsap.set(heroRise.concat(heroArt), {x:SIDE, opacity:0});
  gsap.set('.hero-h1 .line > span', {x:SIDE, yPercent:0});
  gsap.timeline({ defaults:{ ease:'power3.out' } })
    .to(heroRise.concat(heroArt, ['.hero-h1 .line > span']),
        {x:0, opacity:1, duration:1.25, stagger:.035}, 0.08);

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


  /* 38% ring: sweep tied to scroll, never completes off screen */
  var donut = document.querySelector('#why .donut') || document.querySelector('.donut');
  if (donut){
    var setSweep = function(p){
      p = Math.max(0, Math.min(1, p));
      donut.style.setProperty('--sweep', (p*360).toFixed(1) + 'deg');
    };
    setSweep(0);
    ScrollTrigger.create({
      trigger: '#why', start:'top 88%', end:'top 22%',
      onUpdate: function(self){ setSweep(self.progress); },
      onRefresh: function(self){ setSweep(self.progress); }
    });
  }

  /* section heads drift a little as they pass: more motion, nothing snappy */
  gsap.utils.toArray('.section, .clay-pin').forEach(function(sec){
    var head = sec.querySelector('.sec-head');
    if (head) gsap.to(head, {y:-26, ease:'none', scrollTrigger:{ trigger:sec, start:'top bottom', end:'top top', scrub:true }});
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
    /* cards step in from the side, one per scroll step; object drops with its shadow */
    var cards = gsap.utils.toArray('.clay-card');
    var smooth = function(t){ t = Math.max(0, Math.min(1, t)); return t*t*(3-2*t); };
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    cards.forEach(function(card){
      card.style.transformOrigin = '50% 60%';
      card.style.willChange = 'transform, filter, opacity';
    });
    var paintCards = function(p){
      if (reduced) return;
      /* the centre card is the one in focus; the sides sit blurred and dim */
      var focus = Math.max(0, Math.min(1, p)) * (cards.length - 1);
      cards.forEach(function(card,i){
        var d = i - focus, ad = Math.abs(d);
        var near = Math.max(0, 1 - Math.min(ad, 1));
        var e = near*near*(3-2*near);
        var blur = Math.min(ad, 2) * 2.4;
        card.style.filter = blur > 0.06 ? 'blur(' + blur.toFixed(2) + 'px)' : 'none';
        card.style.transform = 'translateX(' + (-d*26).toFixed(1) + 'px) scale(' + (0.965 + 0.035*e).toFixed(3) + ')';
        card.style.opacity = (0.42 + 0.58*e).toFixed(3);
        var art = card.querySelector('.art');
        if (art){
          art.style.transform = 'translateY(' + (-120*(1-e)).toFixed(1) + 'px)';
          art.style.opacity = (0.10 + 0.90*e).toFixed(3);
        }
      });
    };
    paintCards(0);
    var dist = function(){
      return Math.max(0, track.scrollWidth - window.innerWidth + (window.innerWidth > 1180 ? (window.innerWidth-1180)/2 + 32 : 32));
    };
    gsap.to(track, {
      x: function(){ return -dist(); },
      ease:'none',
      scrollTrigger:{
        trigger: pin, start:'top top', end: function(){ return '+=' + (dist() + 200); },
        pin:true, scrub:.6, anticipatePin:1, invalidateOnRefresh:true,
        onUpdate: function(self){ paintCards(self.progress); },
        onRefresh: function(self){ paintCards(self.progress); }
      }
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
