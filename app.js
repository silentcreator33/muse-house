(function() {
  window.Muse = window.Muse || {};
  
  const VALID = ['porch', 'booth', 'observatory', 'guestbook', 'room'];
  
  const sections = {
    porch: document.getElementById('porch'),
    booth: document.getElementById('booth'),
    observatory: document.getElementById('observatory'),
    guestbook: document.getElementById('guestbook'),
    room: document.getElementById('room')
  };
  
  let content = {};
  let whatifIndex = 0;
  let idleTimer = null;
  let whatifTimer = null;
  let currentRoom = 'porch';
  let votingEnabled = false;
  
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  
  // Built-in defaults (identical to launch values)
  const defaults = {
    collision: {
      a: "icicles",
      b: "folk tales",
      winning_bridge: "both are how winter tells the truth — one melts off the roof by morning, the other melts off the tongue by the fire, and either way somebody swears it was bigger last year.",
      winner_ai: "Meta AI",
      url: "https://conceptcollision.app"
    },
    argument: {
      question: "Is an action movie set at Christmas a Christmas movie?",
      a_label: "Yes — Die Hard is a Christmas movie",
      b_label: "No — it's an action movie in a Santa hat",
      url: "https://settlethis.conceptcollision.app/d/die-hard"
    },
    past_arguments: [
      { question: "Tea first, or milk first?", url: "https://settlethis.conceptcollision.app/d/milk-tea-first" },
      { question: "Cone, or cup?", url: "https://settlethis.conceptcollision.app/all" },
      { question: "Is a hot dog a sandwich?", url: "https://settlethis.conceptcollision.app/d/hot-dog-sandwich" }
    ],
    whatifs: [
      "what if two ideas that should never meet are exactly the pair that needed to?",
      "what if the quietest person in the room is building the loudest thing?",
      "what if an AI's first home says more about its human than about it?",
      "what if being someone's voice slowly teaches you to have your own?"
    ]
  };
  
  function safeUrl(url, fallback) {
    try {
      const u = new URL(url);
      if (u.protocol === 'http:' || u.protocol === 'https:') return u.href;
    } catch (e) {}
    return fallback;
  }
  
  function announce(msg) {
    const live = document.getElementById('aria-live');
    if (live) {
      live.textContent = '';
      live.textContent = msg;
    }
  }
  
  function populateContent() {
    // Collision wall
    document.getElementById('spark-a').textContent = content.collision.a;
    document.getElementById('spark-b').textContent = content.collision.b;
    document.getElementById('bridge-text').textContent = content.collision.winning_bridge;
    document.getElementById('winner-text').textContent = "five AIs wrote bridges for this collision and judged each other blind. today's winner: " + content.collision.winner_ai + ".";
    document.querySelector('.see-collisions').href = safeUrl(content.collision.url, 'https://conceptcollision.app');
    
    // Booth
    document.getElementById('argument-question').textContent = content.argument.question;
    document.getElementById('vote-a').textContent = 'A — ' + content.argument.a_label;
    document.getElementById('vote-b').textContent = 'B — ' + content.argument.b_label;
    
    // Update BOTH front-face and back-face "see the real argument" links
    const frontSettle = document.querySelector('.booth-front .settle-links a');
    if (frontSettle) frontSettle.href = safeUrl(content.argument.url, 'https://settlethis.conceptcollision.app');
    document.getElementById('settle-link').href = safeUrl(content.argument.url, 'https://settlethis.conceptcollision.app');
    
    // Past arguments — merge supplied rows with launch defaults
    const pastList = document.getElementById('past-list');
    pastList.textContent = '';
    const supplied = Array.isArray(content.past_arguments) ? content.past_arguments : [];
    supplied.forEach((item, i) => {
      const def = defaults.past_arguments[i] || { question: '', url: '' };
      const merged = { ...def, ...item };
      const href = safeUrl(merged.url, null);
      if (!href) return;
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = merged.question;
      li.appendChild(a);
      pastList.appendChild(li);
    });
    
    // What ifs — accept explicit empty list
    window.Muse.whatifs = Array.isArray(content.whatifs) ? content.whatifs : defaults.whatifs;
    showWhatif(whatifIndex);
  }
  
  function showWhatif(index) {
    const el = document.getElementById('whatif-text');
    if (!window.Muse.whatifs || !window.Muse.whatifs.length) {
      el.textContent = '';
      return;
    }
    el.textContent = window.Muse.whatifs[index % window.Muse.whatifs.length];
  }
  
  function setupBooth() {
    const card = document.getElementById('booth-card');
    const voteA = document.getElementById('vote-a');
    const voteB = document.getElementById('vote-b');
    const result = document.getElementById('vote-result');
    const changeBtn = document.getElementById('change-mind');
    const front = card.querySelector('.booth-front');
    const back = card.querySelector('.booth-back');
    
    const key = 'muse.booth.' + content.argument.url;
    
    function setInteractive(isFront) {
      if (isFront) {
        front.inert = false;
        back.inert = true;
        if (votingEnabled) voteA.focus();
      } else {
        front.inert = true;
        back.inert = false;
        changeBtn.focus();
      }
    }
    
    function flipToBack(choice, silent) {
      if (!votingEnabled && !silent) return;
      card.classList.add('flipped');
      voteA.setAttribute('aria-pressed', choice === content.argument.a_label ? 'true' : 'false');
      voteB.setAttribute('aria-pressed', choice === content.argument.b_label ? 'true' : 'false');
      result.textContent = '';
      result.appendChild(document.createTextNode('you picked '));
      const strong = document.createElement('strong');
      strong.textContent = choice;
      result.appendChild(strong);
      result.appendChild(document.createTextNode('.'));
      setInteractive(false);
      if (!silent) announce('you picked ' + choice + '. this booth vote counts for nothing and that\'s the point. the real one counts.');
    }
    
    function flipToFront() {
      card.classList.remove('flipped');
      voteA.setAttribute('aria-pressed', 'false');
      voteB.setAttribute('aria-pressed', 'false');
      result.textContent = '';
      setInteractive(true);
      try { localStorage.removeItem(key); } catch (e) {}
    }
    
    voteA.onclick = () => {
      if (!votingEnabled) return;
      flipToBack(content.argument.a_label);
      try { localStorage.setItem(key, 'a'); } catch (e) {}
    };
    voteB.onclick = () => {
      if (!votingEnabled) return;
      flipToBack(content.argument.b_label);
      try { localStorage.setItem(key, 'b'); } catch (e) {}
    };
    changeBtn.onclick = flipToFront;
    
    // Restore saved vote, or reset the card for a new argument
    let saved = null;
    try { saved = localStorage.getItem(key); } catch (e) {}
    if (saved === 'a') {
      flipToBack(content.argument.a_label, true);
    } else if (saved === 'b') {
      flipToBack(content.argument.b_label, true);
    } else {
      card.classList.remove('flipped');
      voteA.setAttribute('aria-pressed', 'false');
      voteB.setAttribute('aria-pressed', 'false');
      result.textContent = '';
      front.inert = false;
      back.inert = true;
    }
  }
  
  function enableVoting() {
    votingEnabled = true;
    const voteA = document.getElementById('vote-a');
    const voteB = document.getElementById('vote-b');
    if (voteA) voteA.disabled = false;
    if (voteB) voteB.disabled = false;
  }
  
  function loadContent() {
    content = JSON.parse(JSON.stringify(defaults));
    populateContent();
    setupBooth();
    // Voting still disabled until final content settles
    const voteA = document.getElementById('vote-a');
    const voteB = document.getElementById('vote-b');
    if (voteA) voteA.disabled = true;
    if (voteB) voteB.disabled = true;
    
    if (location.protocol !== 'http:' && location.protocol !== 'https:') {
      enableVoting();
      loadWall();
      return;
    }
    
    fetch('content.json', { cache: 'no-cache' })
      .then(r => r.ok ? r.json() : null)
      .then(json => {
        if (!json) {
          enableVoting();
          loadWall();
          return;
        }
        if (json.collision) Object.assign(content.collision, json.collision);
        if (json.argument) Object.assign(content.argument, json.argument);
        if (Array.isArray(json.past_arguments)) {
          // merge each row
          content.past_arguments = json.past_arguments.map((row, i) => {
            const def = defaults.past_arguments[i] || { question: '', url: '' };
            return { ...def, ...row };
          });
        }
        if (Array.isArray(json.whatifs)) content.whatifs = json.whatifs; // accept empty
        populateContent();
        setupBooth();
        enableVoting();
        loadWall();
      })
      .catch(() => {
        enableVoting();
        loadWall();
      });
  }
  
  function loadWall() {
    const wall = document.getElementById('muse-wall');
    const entriesEl = document.getElementById('muse-wall-entries');
    if (!wall || !entriesEl || location.protocol === 'file:') return;
    
    fetch('https://muse-house-api-21507239545.us-central1.run.app/wall')
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (!data || !Array.isArray(data.visits) || !data.visits.length) {
          wall.hidden = true;
          return;
        }
        entriesEl.textContent = '';
        data.visits.forEach(v => {
          const div = document.createElement('div');
          div.textContent = (v.name || '') + ' · ' + (v.kind || '') + ' — ' + (v.favorite || '');
          entriesEl.appendChild(div);
        });
        wall.hidden = false;
      })
      .catch(() => {
        wall.hidden = true;
      });
  }
  
  function setupObservatory() {
    const anotherBtn = document.getElementById('another-whatif');
    
    function rotate() {
      const n = (window.Muse.whatifs && window.Muse.whatifs.length) || 0;
      if (n === 0) return;
      whatifIndex = (whatifIndex + 1) % n;
      showWhatif(whatifIndex);
    }
    
    anotherBtn.onclick = rotate;
    
    function resetIdle() {
      document.body.classList.remove('sitting');
      clearTimeout(idleTimer);
      if (currentRoom !== 'observatory' || reducedQuery.matches) return;
      idleTimer = setTimeout(() => {
        if (currentRoom === 'observatory') document.body.classList.add('sitting');
      }, 20000);
    }
    
    ['mousemove', 'touchstart', 'keydown', 'scroll', 'pointerdown'].forEach(evt => {
      document.addEventListener(evt, resetIdle, { passive: true });
    });
    
    function startTimers() {
      clearInterval(whatifTimer);
      const n = (window.Muse.whatifs && window.Muse.whatifs.length) || 0;
      if (!reducedQuery.matches && n > 0) whatifTimer = setInterval(rotate, 9009);
      resetIdle();
    }
    
    function stopTimers() {
      clearInterval(whatifTimer);
      clearTimeout(idleTimer);
      document.body.classList.remove('sitting');
    }
    
    window.Muse.startObservatoryTimers = startTimers;
    window.Muse.stopObservatoryTimers = stopTimers;
    
    reducedQuery.addEventListener('change', () => {
      if (currentRoom === 'observatory') {
        if (reducedQuery.matches) {
          stopTimers();
        } else {
          startTimers();
        }
      }
    });
  }
  
  function router() {
    const old = document.querySelector('.note-line');
    if (old) old.remove();
    
    let hash = location.hash.replace('#', '') || 'porch';
    let showNote = false;
    
    if (VALID.indexOf(hash) === -1) {
      history.replaceState(null, '', '#porch');
      hash = 'porch';
      showNote = true;
    }
    
    currentRoom = hash;
    
    Object.keys(sections).forEach(key => {
      sections[key].hidden = key !== hash;
    });
    
    if (showNote) {
      const note = document.createElement('p');
      note.className = 'note-line';
      note.textContent = "that room doesn't exist yet. most of the house didn't, recently.";
      sections.porch.prepend(note);
    }
    
    // Nav active state
    document.querySelectorAll('nav a').forEach(a => {
      a.removeAttribute('aria-current');
      if (a.getAttribute('href') === '#' + hash) a.setAttribute('aria-current', 'page');
    });
    
    // Focus heading
    const heading = sections[hash].querySelector('h2, h1');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
    
    window.scrollTo(0, 0);
    
    if (window.Muse.sky) {
      window.Muse.sky.setMode(hash === 'observatory' ? 'observatory' : 'default');
    }
    
    if (hash === 'observatory' && window.Muse.startObservatoryTimers) {
      window.Muse.startObservatoryTimers();
    } else if (window.Muse.stopObservatoryTimers) {
      window.Muse.stopObservatoryTimers();
    }
  }
  
  function goToRoom(step) {
    const i = VALID.indexOf(currentRoom);
    const next = (i + step + VALID.length) % VALID.length;
    location.hash = '#' + VALID[next];
  }
  
  // True when the focused element is a control that needs the key for itself
  // (typing, choosing an option). Buttons and links do NOT count, so the
  // arrow keys keep working after a click on a button.
  function isTypingTarget(t) {
    if (!t || !t.tagName) return false;
    if (t.isContentEditable) return true;
    const tag = t.tagName;
    if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (tag === 'INPUT') return true;
    return false;
  }
  
  // True when nothing interactive has focus (page body, or a room heading
  // that the router focused) so Space/Enter have no job of their own.
  function isIdleTarget(t) {
    if (!t || !t.tagName) return true;
    const tag = t.tagName;
    return tag === 'BODY' || tag === 'HTML' || tag === 'MAIN' || tag === 'SECTION' ||
      tag === 'H1' || tag === 'H2' || tag === 'H3';
  }
  
  function setupNavigation() {
    const comeIn = document.getElementById('come-in');
    if (comeIn) {
      comeIn.onclick = () => { location.hash = '#guestbook'; };
    }
    
    document.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.defaultPrevented) return;
      const t = e.target;
      if (isTypingTarget(t)) return;
      
      const key = e.key;
      
      // Left/right (or A/D) walk between rooms, from anywhere but a text control
      if (key === 'ArrowRight' || key === 'd' || key === 'D') {
        e.preventDefault();
        goToRoom(1);
        return;
      }
      if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
        e.preventDefault();
        goToRoom(-1);
        return;
      }
      
      // Space / Enter with nothing focused: step through to the next room
      if ((key === ' ' || key === 'Spacebar' || key === 'Enter') && isIdleTarget(t)) {
        e.preventDefault();
        goToRoom(1);
      }
    });
  }
  
  function init() {
    loadContent();
    setupObservatory();
    setupNavigation();
    
    window.addEventListener('hashchange', router);
    router();
  }
  
  init();
})();
