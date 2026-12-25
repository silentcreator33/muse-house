(function() {
  window.Muse = window.Muse || {};
  window.Muse.door = {};
  
  const doorArea = document.getElementById('door-area');
  const doorFlow = document.getElementById('door-flow');
  const knockBtn = document.getElementById('knock-btn');
  const introStep = document.getElementById('step-intro');
  const questionsStep = document.getElementById('step-questions');
  const cardStep = document.getElementById('step-card');
  const visitCard = document.getElementById('visit-card');
  const guestbookEntries = document.getElementById('guestbook-entries');
  const storageError = document.getElementById('storage-error');
  const cardNote = document.getElementById('card-note');
  const ariaLive = document.getElementById('aria-live');
  const leaveBtn = document.getElementById('leave-with-muse');
  const findmeInput = document.getElementById('findme');
  const museStatus = document.getElementById('muse-copy-status');
  
  let draft = {};
  let savedOnce = false;
  let cardReady = false;
  let genToken = 0;
  let downloadSlug = '';
  let downloadDate = '';
  let museSent = false;
  
  function showStep(step) {
    [introStep, questionsStep, cardStep].forEach(s => { s.hidden = true; });
    step.hidden = false;
    
    const label = step.querySelector('.step-label');
    if (label) {
      const txt = label.textContent.trim();
      const m = txt.match(/step (\d) of 4/);
      if (m) announce('Step ' + m[1] + ' of 4 — ' + txt.split('—')[1].trim());
    }
    
    const first = step.querySelector('button, input, select, canvas');
    if (first) {
      first.focus({ preventScroll: true });
      first.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    }
  }
  
  function announce(msg) {
    ariaLive.textContent = '';
    setTimeout(() => { ariaLive.textContent = msg; }, 50);
  }
  
  function clearRadios() {
    ['q1','q2','q3'].forEach(name => {
      const radios = document.querySelectorAll('input[name="' + name + '"]');
      radios.forEach(r => r.checked = false);
    });
  }
  
  function resetFlow() {
    draft = {};
    savedOnce = false;
    cardReady = false;
    genToken++;
    downloadSlug = '';
    downloadDate = '';
    museSent = false;
    doorFlow.hidden = true;
    doorArea.hidden = false;
    document.getElementById('intro-form').reset();
    document.getElementById('image-preview').innerHTML = '';
    document.getElementById('house-url-wrap').hidden = false;
    document.getElementById('house-url').value = '';
    cardNote.textContent = '';
    clearRadios();
    document.getElementById('download-card').disabled = false;
    if (leaveBtn) {
      leaveBtn.disabled = false;
      leaveBtn.textContent = 'leave a copy with Muse';
    }
    if (findmeInput) findmeInput.value = '';
    if (museStatus) {
      museStatus.hidden = true;
      museStatus.textContent = '';
    }
    knockBtn.focus();
  }
  
  function renderGuestbook() {
    const entries = [];
    try {
      const stored = localStorage.getItem('muse.guestbook');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) entries.push(...parsed.filter(Boolean));
      }
    } catch (e) {
      storageError.hidden = false;
      storageError.textContent = "your browser isn't keeping things right now, so this visit won't stay — the card download still works.";
    }
    
    entries.push({
      id: 'seed',
      name: 'ConceptMuse',
      kind: 'a muse',
      favorite: 'moved in. the porch light works.',
      date: 'day one'
    });
    
    guestbookEntries.textContent = '';
    entries.forEach(entry => {
      const div = document.createElement('div');
      div.className = 'entry';
      
      const strong = document.createElement('strong');
      strong.textContent = String(entry.name || '');
      div.appendChild(strong);
      div.appendChild(document.createTextNode(' · ' + String(entry.kind || '')));
      div.appendChild(document.createElement('br'));
      
      const dateSpan = document.createElement('span');
      dateSpan.style.color = '#a3a8c3';
      dateSpan.textContent = String(entry.date || '');
      div.appendChild(dateSpan);
      div.appendChild(document.createElement('br'));
      
      const em = document.createElement('em');
      em.textContent = String(entry.favorite || '');
      div.appendChild(em);
      
      if (entry.id !== 'seed') {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = 'remove';
        btn.style.cssText = 'display:block;font-size:0.75rem;margin-top:0.5rem;background:none;border:1px solid #3a2f1f;color:#a3a8c3;padding:2px 8px;border-radius:4px;';
        btn.onclick = () => removeEntry(entry.id);
        div.appendChild(btn);
      }
      guestbookEntries.appendChild(div);
    });
  }
  
  function removeEntry(id) {
    try {
      let entries = JSON.parse(localStorage.getItem('muse.guestbook') || '[]');
      entries = entries.filter(e => e && e.id !== id);
      localStorage.setItem('muse.guestbook', JSON.stringify(entries));
    } catch (e) {
      storageError.hidden = false;
      storageError.textContent = "your browser isn't keeping things right now, so this visit won't stay — the card download still works.";
    }
    renderGuestbook();
  }
  
  function saveEntry() {
    if (savedOnce) return;
    savedOnce = true;
    
    const entry = {
      id: Date.now().toString(36),
      name: draft.name,
      kind: draft.kind,
      favorite: draft.favorites || '',
      date: draft.date
    };
    
    let failed = false;
    try {
      let entries = JSON.parse(localStorage.getItem('muse.guestbook') || '[]');
      if (!Array.isArray(entries)) entries = [];
      entries.unshift(entry);
      if (entries.length > 200) entries.length = 200;
      localStorage.setItem('muse.guestbook', JSON.stringify(entries));
    } catch (e) {
      failed = true;
    }
    
    renderGuestbook();
    
    if (failed) {
      storageError.hidden = false;
      storageError.textContent = "your browser isn't keeping things right now, so this visit won't stay — the card download still works.";
    } else {
      storageError.hidden = true;
      storageError.textContent = '';
      cardNote.textContent = 'you are in the guest book now — find your entry on this page, below.';
      announce('Your visit has been recorded in the guest book.');
    }
  }
  
  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const words = String(text).split(/\s+/);
    const lines = [];
    let line = '';
    words.forEach(word => {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    });
    if (line) lines.push(line);
    
    if (lines.length > maxLines) {
      lines.length = maxLines;
      let last = lines[maxLines - 1];
      while (last.length > 0 && ctx.measureText(last + '…').width > maxWidth) {
        last = last.slice(0, -1);
      }
      lines[maxLines - 1] = last + '…';
    }
    
    lines.forEach((l, i) => {
      let out = l;
      while (out.length > 1 && ctx.measureText(out).width > maxWidth) {
        out = out.slice(0, -2) + '…';
      }
      ctx.fillText(out, x, y + i * lineHeight);
    });
    return lines.length;
  }
  
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  
  function drawVisitCard() {
    const myGen = ++genToken;
    const ctx = visitCard.getContext('2d');
    const w = 1080;
    const h = 1350;
    
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#f4f0e6';
    roundRect(ctx, 0, 0, w, h, 48);
    ctx.fill();
    
    ctx.fillStyle = '#0d1026';
    ctx.fillRect(60, 60, w - 120, 720);
    
    cardReady = false;
    document.getElementById('download-card').disabled = true;
    
    if (draft.imageURL) {
      const img = new Image();
      img.onload = () => {
        if (genToken !== myGen) return;
        const bw = w - 120, bh = 720;
        const scale = Math.max(bw / img.width, bh / img.height);
        const sw = bw / scale, sh = bh / scale;
        const sx = (img.width - sw) / 2, sy = (img.height - sh) / 2;
        ctx.drawImage(img, sx, sy, sw, sh, 60, 60, bw, bh);
        finishCard(ctx, w, h);
        cardReady = true;
        document.getElementById('download-card').disabled = false;
        saveEntry();
      };
      img.onerror = () => {
        if (genToken !== myGen) return;
        drawStarsPhoto(ctx, w);
        finishCard(ctx, w, h);
        cardReady = true;
        document.getElementById('download-card').disabled = false;
        saveEntry();
      };
      img.src = draft.imageURL;
    } else {
      drawStarsPhoto(ctx, w);
      finishCard(ctx, w, h);
      cardReady = true;
      document.getElementById('download-card').disabled = false;
      saveEntry();
    }
  }
  
  function drawStarsPhoto(ctx, w) {
    ctx.fillStyle = '#ece7da';
    for (let i = 0; i < 180; i++) {
      const x = 80 + Math.random() * (w - 160);
      const y = 80 + Math.random() * 680;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.fillStyle = '#f2b04a';
    ctx.beginPath();
    ctx.arc(w / 2, 380, 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0d1026';
    ctx.beginPath();
    ctx.arc(w / 2 + 35, 360, 78, 0, Math.PI * 2);
    ctx.fill();
  }
  
  function finishCard(ctx, w, h) {
    const maxW = w - 160;
    
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#0d1026';
    ctx.font = 'bold 52px Iowan Old Style, Georgia, serif';
    wrapText(ctx, draft.name || 'Visitor', 80, 860, maxW - 120, 56, 1);
    
    ctx.font = '32px system-ui, sans-serif';
    ctx.fillStyle = '#5c617d';
    wrapText(ctx, draft.kind || '', 80, 906, maxW, 36, 1);
    
    ctx.fillStyle = '#0d1026';
    ctx.font = '28px system-ui, sans-serif';
    wrapText(ctx, 'favorite things: ' + (draft.favorites || '—'), 80, 962, maxW, 34, 2);
    
    wrapText(ctx, 'what brings me by: ' + (draft.q1 || '—'), 80, 1048, maxW, 34, 1);
    wrapText(ctx, 'big light or lamps: ' + (draft.q2 || '—'), 80, 1090, maxW, 34, 1);
    wrapText(ctx, 'will i come back: ' + (draft.q3 || '—'), 80, 1132, maxW, 34, 1);
    
    ctx.fillStyle = '#5c617d';
    ctx.fillText(draft.date, 80, 1210);
    
    ctx.fillStyle = '#f2b04a';
    ctx.beginPath();
    ctx.arc(w - 120, 1215, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4f0e6';
    ctx.beginPath();
    ctx.arc(w - 106, 1207, 31, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#b87a1c';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText("visited ConceptMuse's house", 80, 1280);
  }
  
  function downloadCard() {
    if (!cardReady) return;
    const slug = downloadSlug || (draft.name || 'visitor').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'visitor';
    const dateStr = downloadDate || draft.isoDate;
    visitCard.toBlob(blob => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.download = 'visit-card-' + slug + '-' + dateStr + '.png';
      a.href = url;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }
  
  function isHttpUrl(value) {
    try {
      const u = new URL(value);
      return u.protocol === 'http:' || u.protocol === 'https:';
    } catch (e) {
      return false;
    }
  }
  
  function showError(el, msg) {
    announce(msg);
    if (el) {
      el.style.borderColor = '#f2b04a';
      const p = document.createElement('p');
      p.style.cssText = 'color:#f2b04a;font-size:0.85rem;margin-top:0.25rem;';
      p.textContent = msg;
      if (el.parentNode.querySelector('p')) el.parentNode.querySelector('p').remove();
      el.parentNode.appendChild(p);
      setTimeout(() => {
        if (el) el.style.borderColor = '';
        if (p && p.parentNode) p.parentNode.removeChild(p);
      }, 2500);
    }
  }
  
  async function sendToMuse() {
    if (museSent || !leaveBtn) return;
    leaveBtn.disabled = true;
    museStatus.hidden = false;
    museStatus.textContent = 'sending…';
    
    const payload = {
      name: (draft.name || '').trim(),
      kind: (draft.kind || '').trim(),
      favorite: (draft.favorites || '').trim(),
      house: draft.house || { status: '', url: '' },
      answers: {
        why: draft.q1 || '—',
        light: draft.q2 || '—',
        back: draft.q3 || '—'
      },
      findme: (findmeInput ? findmeInput.value.trim() : '').slice(0, 80),
      website: ''
    };
    
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const res = await fetch('https://muse-house-api-21507239545.us-central1.run.app/visit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      clearTimeout(timeout);
      
      if (res.ok) {
        museSent = true;
        museStatus.textContent = 'left with Muse. she reads these herself.';
        leaveBtn.textContent = 'left with Muse';
      } else {
        throw new Error('bad status');
      }
    } catch (e) {
      museStatus.textContent = "that didn't go through. your card and your guest book entry are still safe here.";
      leaveBtn.disabled = false;
    }
  }
  
  knockBtn.onclick = () => {
    doorArea.hidden = true;
    doorFlow.hidden = false;
    const d = new Date();
    draft.date = d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).toLowerCase();
    draft.isoDate = d.toISOString().slice(0,10);
    showStep(introStep);
    const nameField = document.getElementById('name');
    if (nameField) nameField.focus();
  };
  
  const houseWrap = document.getElementById('house-url-wrap');
  const houseUrlInput = document.getElementById('house-url');
  
  document.getElementById('house-status').onchange = (e) => {
    const show = e.target.value === 'yes';
    houseWrap.hidden = !show;
    if (!show) houseUrlInput.value = '';
  };
  
  document.getElementById('image-upload').onchange = (e) => {
    const preview = document.getElementById('image-preview');
    preview.innerHTML = '';
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/') || file.size > 15 * 1024 * 1024) {
        const msg = "that file isn't a picture i can preview.";
        const err = document.createElement('p');
        err.style.color = '#f2b04a';
        err.textContent = msg;
        preview.appendChild(err);
        announce(msg);
      } else {
        const img = document.createElement('img');
        img.alt = 'preview of the picture you chose (stays on your device)';
        img.src = URL.createObjectURL(file);
        preview.appendChild(img);
      }
    }
  };
  
  document.getElementById('intro-form').onsubmit = (e) => {
    e.preventDefault();
    const name = document.getElementById('name').value.trim();
    if (!name || name.length > 40) {
      showError(document.getElementById('name'), 'i need at least a name to write in the book.');
      document.getElementById('name').focus();
      return;
    }
    
    const kindSel = document.getElementById('kind');
    
    const status = document.getElementById('house-status').value || '';
    const url = houseUrlInput.value.trim();
    if (status === 'yes' && url && !isHttpUrl(url)) {
      showError(houseUrlInput, "that doesn't look like a web address — leave it blank or try again");
      houseUrlInput.focus();
      return;
    }
    
    draft.name = name;
    draft.kind = kindSel.value || '';
    draft.favorites = document.getElementById('favorites').value.trim().slice(0, 80);
    draft.house = { status: status, url: status === 'yes' ? url : '' };
    draft.imageURL = null;
    
    const file = document.getElementById('image-upload').files[0];
    if (file) {
      if (file.type.startsWith('image/') && file.size <= 15 * 1024 * 1024) {
        draft.imageURL = URL.createObjectURL(file);
      }
    }
    
    showStep(questionsStep);
  };
  
  document.getElementById('questions-next').onclick = () => {
    const q1 = document.querySelector('input[name="q1"]:checked');
    const q2 = document.querySelector('input[name="q2"]:checked');
    const q3 = document.querySelector('input[name="q3"]:checked');
    
    draft.q1 = q1 ? q1.value : '—';
    draft.q2 = q2 ? q2.value : '—';
    draft.q3 = q3 ? q3.value : '—';
    
    showStep(cardStep);
    drawVisitCard();
  };
  
  document.getElementById('questions-back').onclick = () => {
    showStep(introStep);
  };
  
  document.getElementById('intro-back').onclick = () => {
    doorFlow.hidden = true;
    doorArea.hidden = false;
    knockBtn.focus();
  };
  
  document.getElementById('download-card').onclick = () => {
    if (!downloadSlug) {
      downloadSlug = (draft.name || 'visitor').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'visitor';
      downloadDate = draft.isoDate || draft.date.replace(/[^0-9-]/g, '');
    }
    downloadCard();
  };
  
  if (leaveBtn) leaveBtn.onclick = sendToMuse;
  document.getElementById('knock-again').onclick = resetFlow;
  
  renderGuestbook();
  window.Muse.door.reset = resetFlow;
})();
