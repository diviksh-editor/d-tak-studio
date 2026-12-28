(function(){
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* split headline words so they can rise one by one */
  function split(el){
    if(el.dataset.split) return;
    el.dataset.split = '1';
    var walk = function(node){
      var kids = Array.prototype.slice.call(node.childNodes);
      kids.forEach(function(n){
        if(n.nodeType === 3){
          var words = n.textContent.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          words.forEach(function(w){
            if(!w) return;
            if(/^\s+$/.test(w)){ frag.appendChild(document.createTextNode(w)); return; }
            var s = document.createElement('span');
            s.className = 'w';
            var i = document.createElement('i');
            i.textContent = w;
            s.appendChild(i);
            frag.appendChild(s);
          });
          node.replaceChild(frag, n);
        } else if(n.nodeType === 1 && n.tagName !== 'BR'){
          walk(n);
        }
      });
    };
    walk(el);
  }

  var heads = document.querySelectorAll('.display, .h2, .statement p');
  if(!reduce) heads.forEach(split);

  /* stagger the words inside each headline when it enters */
  function stagger(el){
    var ws = el.querySelectorAll('.w > i');
    ws.forEach(function(i, n){
      i.style.transitionDelay = (n * 45) + 'ms';
    });
  }

  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if(!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, {threshold: 0.15, rootMargin: '0px 0px -8% 0px'});

  heads.forEach(function(h){ stagger(h); io.observe(h); });

  /* blocks that fade up */
  var blocks = document.querySelectorAll('.lede, .hero-side, .stat, .fact, .tile, .row, .field, .contact-side, .statement .small, .sent, .cta, .hero-cta');
  blocks.forEach(function(b, n){
    b.classList.add('rv');
    b.style.transitionDelay = Math.min(n % 4, 3) * 70 + 'ms';
    io.observe(b);
  });

  /* counters */
  function count(el){
    var target = parseFloat(el.dataset.count || '0');
    var suffix = el.dataset.suffix || '';
    var start = performance.now();
    var dur = 700;
    function step(t){
      var p = Math.min((t - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if(p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var counters = document.querySelectorAll('[data-count]');
  var cio = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if(!e.isIntersecting) return;
      if(reduce){ e.target.textContent = e.target.dataset.count + (e.target.dataset.suffix || ''); }
      else count(e.target);
      cio.unobserve(e.target);
    });
  }, {threshold: 0.4});
  counters.forEach(function(c){ c.textContent = '0' + (c.dataset.suffix || ''); cio.observe(c); });

  /* scroll progress: the element that carries through the page */
  var bar = document.querySelector('.progress');
  if(bar){
    var upd = function(){
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var p = h > 0 ? (window.scrollY / h) : 0;
      bar.style.width = (Math.min(Math.max(p, 0), 1) * 100) + '%';
    };
    window.addEventListener('scroll', upd, {passive: true});
    window.addEventListener('resize', upd);
    upd();
  }
})();
