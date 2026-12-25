(function() {
  window.Muse = window.Muse || {};
  
  const canvas = document.getElementById('sky');
  const ctx = canvas.getContext('2d', { alpha: true });
  const roomCanvas = document.getElementById('room-sky');
  const roomCtx = roomCanvas ? roomCanvas.getContext('2d', { alpha: true }) : null;
  
  let stars = [];
  let roomStars = [];
  let shootingStar = null;
  let raf = null;
  let lastTime = 0;
  let reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let paused = false;
  let mode = 'default';
  
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    ctx.scale(dpr, dpr);
    seedStars();
    seedRoomStars();
    
    if (reducedMotion) {
      drawStaticFrame();
    }
  }
  
  function seedStars() {
    stars = [];
    const area = window.innerWidth * window.innerHeight;
    const count = Math.min(Math.floor(area / 2500), 600);
    
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: Math.random() * 1.6 + 0.6,
        alpha: Math.random() * 0.6 + 0.4,
        twinkleSpeed: Math.random() * 0.015 + 0.008
      });
    }
  }
  
  function seedRoomStars() {
    if (!roomCanvas) return;
    roomStars = [];
    for (let i = 0; i < 22; i++) {
      roomStars.push({
        x: Math.random() * 300,
        y: Math.random() * 180,
        r: Math.random() * 1.1 + 0.5,
        alpha: Math.random() * 0.55 + 0.45,
        twinkleSpeed: Math.random() * 0.012 + 0.007
      });
    }
  }
  
  function drawMoon(targetCtx, isRoom) {
    const x = isRoom ? 240 : (window.innerWidth * 0.82);
    const y = isRoom ? 72 : (mode === 'observatory' ? 180 : 155);
    const r = isRoom ? 22 : (mode === 'observatory' ? 52 : 28);
    
    targetCtx.save();
    targetCtx.fillStyle = '#f2b04a';
    targetCtx.beginPath();
    targetCtx.arc(x, y, r, 0, Math.PI * 2);
    targetCtx.fill();
    
    targetCtx.fillStyle = '#0d1026';
    targetCtx.beginPath();
    targetCtx.arc(x + r * 0.35, y - r * 0.15, r * 0.82, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.restore();
  }
  
  function drawStars(targetCtx, time, isRoom) {
    targetCtx.fillStyle = '#ece7da';
    
    const starList = isRoom ? roomStars : stars;
    
    starList.forEach((star, i) => {
      let alpha = star.alpha;
      
      if (!reducedMotion && !paused && !isRoom) {
        alpha = star.alpha + Math.sin(time * star.twinkleSpeed + i) * 0.25;
      }
      
      targetCtx.globalAlpha = Math.max(0.3, Math.min(1, alpha));
      targetCtx.beginPath();
      targetCtx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      targetCtx.fill();
    });
    
    targetCtx.globalAlpha = 1;
  }
  
  function drawShootingStar(targetCtx) {
    if (!shootingStar) return;
    
    targetCtx.strokeStyle = '#f2b04a';
    targetCtx.lineWidth = 1.5;
    targetCtx.beginPath();
    targetCtx.moveTo(shootingStar.x, shootingStar.y);
    targetCtx.lineTo(
      shootingStar.x - shootingStar.len * Math.cos(shootingStar.angle),
      shootingStar.y - shootingStar.len * Math.sin(shootingStar.angle)
    );
    targetCtx.stroke();
    
    targetCtx.fillStyle = '#f2b04a';
    targetCtx.beginPath();
    targetCtx.arc(shootingStar.x, shootingStar.y, 2.2, 0, Math.PI * 2);
    targetCtx.fill();
  }
  
  function updateShootingStar(dt) {
    if (!shootingStar) {
      if (!reducedMotion && Math.random() < 0.008) {
        shootingStar = {
          x: Math.random() * window.innerWidth * 0.6,
          y: Math.random() * (window.innerHeight * 0.5),
          len: 80 + Math.random() * 60,
          angle: 0.6 + Math.random() * 0.4,
          speed: 420 + Math.random() * 180,
          life: 0
        };
      }
      return;
    }
    
    shootingStar.life += dt;
    shootingStar.x += shootingStar.speed * dt * Math.cos(shootingStar.angle);
    shootingStar.y += shootingStar.speed * dt * Math.sin(shootingStar.angle);
    
    if (shootingStar.life > 0.9 || shootingStar.x > window.innerWidth || shootingStar.y > window.innerHeight) {
      shootingStar = null;
    }
  }
  
  function drawStaticFrame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawStars(ctx, 0, false);
    drawMoon(ctx, false);
  }
  
  function drawRoomSky() {
    if (!roomCtx || !roomCanvas) return;
    roomCtx.clearRect(0, 0, roomCanvas.width, roomCanvas.height);
    drawStars(roomCtx, 0, true);
    drawMoon(roomCtx, true);
  }
  
  function loop(time = 0) {
    if (paused) return;
    
    const dt = Math.min((time - lastTime) / 1000, 0.1);
    lastTime = time;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    drawStars(ctx, time * 0.001, false);
    drawMoon(ctx, false);
    updateShootingStar(dt);
    drawShootingStar(ctx);
    
    raf = requestAnimationFrame(loop);
  }
  
  function start() {
    if (!raf && !paused) {
      raf = requestAnimationFrame(loop);
    }
  }
  
  function pause() {
    paused = true;
    if (raf) {
      cancelAnimationFrame(raf);
      raf = null;
    }
  }
  
  function resume() {
    paused = false;
    if (reducedMotion) {
      drawStaticFrame();
    } else if (!raf) {
      start();
    }
  }
  
  function setMode(newMode) {
    mode = newMode;
    if (reducedMotion) {
      drawStaticFrame();
    }
  }
  
  // Public API
  window.Muse.sky = {
    setMode,
    pause,
    resume
  };
  
  // Event listeners
  window.addEventListener('resize', () => {
    clearTimeout(window._skyResize);
    window._skyResize = setTimeout(() => {
      resize();
    }, 150);
  });
  
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pause();
    } else {
      resume();
    }
  });
  
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  media.addEventListener('change', (e) => {
    reducedMotion = e.matches;
    if (reducedMotion) {
      pause();
      drawStaticFrame();
    } else {
      resume();
    }
  });
  
  // Boot
  resize();
  drawRoomSky();
  if (!reducedMotion) {
    start();
  } else {
    drawStaticFrame();
  }
})();
