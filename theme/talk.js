// People on the road have something to say. Click, tap or press E beside them; replies can walk you to a sign or open a page.
(() => {
  const J = window.journey, track = document.querySelector('.track'), root = document.documentElement; if (!J || !track) return;
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const keep = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch {} } };
  let errand = +(keep.get('garland') || 0); const met = new Set((keep.get('met') || '').split(',').filter(Boolean));
  const walk = x => ({ walk: x }), open = href => ({ href });

  // ---- what everyone says: each line is [words, [reply, what follows], ...]
  // x is their place on the road, w and top the size of the spot that can be clicked
  const CAST = [
    { x: 1010, n: 'Perumal', r: 'Temple caretaker', t: {
      start: ['Vanakkam, traveller! You have picked a fine morning for the road.', ['Whose road is this?', 'who'], ['What lies ahead?', 'ahead'], ['May I ring the temple bell?', () => { J.sfx('bell'); petals(1250, 520, 10); return 'bell'; }]],
      who: ['Vignesh walks it: a supply chain and data analytics professional. The boards along the way show the skills and the projects.', ['What lies ahead?', 'ahead'], ['Take me to the skills', walk(2130)]],
      ahead: ['First the market, where the skills are posted. Then five projects, a spell of rain, and a camp fire at the end. Stop and talk to people. They know things.', ['To the market, then', walk(2130)], ['Straight to the projects', walk(5480)]],
      bell: ['There. The whole valley knows you have set out. Listen for it with the sound switched on.', ['What lies ahead?', 'ahead']] } },
    { f: 0, n: 'Malar', r: 'Flower seller', t: {
      start: () => errand === 1 ? T.waiting : errand === 2 ? T.thanks : T.hello,
      hello: ['Jasmine, fresh this morning! You look like someone who is walking the whole road. Would you carry a garland for me?', ['Where does it go?', 'where'], ['What do they sell here?', 'market']],
      where: ['To Thenmozhi, at the great temple near the end of the road. She needs it before the lamps are lit.', ['I will take it', () => { setErrand(1); return 'took'; }], ['Not today', null]],
      took: ['You are kind. Hold it loosely, the petals bruise. The great temple is past the rain, and you cannot miss the tower.', ['I am on my way', null]],
      market: ['Flowers from me. From Vignesh: Power BI, SAP, Power Query, Tableau, AWS Redshift, Oracle NetSuite and Microsoft Fabric. It is all on the board behind us.', ['About that garland...', 'where'], ['Show me the board', walk(3040)]],
      waiting: ['Still carrying my garland? Thenmozhi is at the great temple, past the rain.', ['Take me there', walk(12200)], ['I will find her', null]],
      thanks: ['Word came down the road that the garland arrived. Thank you! Take a flower for your trouble.', ['It was a pleasure', () => { petals(2655, 640, 14); return null; }]] } },
    { f: 1, n: 'Kumaran', r: 'Merchant', t: {
      start: ['I count sacks. Counting is easy. Knowing how many to order next month, that is the hard part.', ['Can Vignesh help with that?', 'help'], ['Good luck with the sacks', null]],
      help: ['Demand forecasting and inventory planning are exactly what the first board on this road says. There is a stock dashboard further along that works out reorder points.', ['Show me that dashboard', walk(9590)], ['I will get there on foot', null]] } },
    { f: 2, n: 'Valli', r: 'Carrying water', t: {
      start: ['Careful, this pot is full to the brim. One bad step and I start the morning again.', ['How do you keep it steady?', 'steady'], ['What is on the next board?', 'next']],
      steady: ['Small steps, eyes ahead, and never carry more than you measured. That goes for spreadsheets too, I am told.', ['Wise words', null], ['What is on the next board?', 'next']],
      next: ['Languages, but not the kind we speak. Python, SQL, C++, HTML, CSS and JavaScript.', ['Let me read it', walk(3890)]] } },
    { f: 3, n: 'Arun', r: 'Always asking questions', t: {
      start: ['Hey, hey! I have a riddle. Get it right and I will tell everyone you are clever.', ['Go on, ask me', 'ask'], ['Maybe later', null]],
      ask: ['I hold thousands of rows but I am not a farm. I have keys but open no doors. What am I?', ['A database', 'yes'], ['A piano', 'piano'], ['A rice field', 'no']],
      yes: ['Yes! A database! EVERYONE! THIS ONE IS CLEVER!', ['Thank you, thank you', () => { petals(4240, 690, 12); return null; }]],
      piano: ['A piano has keys, but thousands of rows? Think of something Vignesh talks to in SQL.', ['Let me try again', 'ask']], no: ['Rice fields do have rows. But no keys! Try again.', ['Let me try again', 'ask']] } },
    { f: 4, n: 'Selvam', r: 'Fruit stall', t: {
      start: ['Mangoes, limes, bananas! Everything here will be gone or spoiled in three days, so I plan carefully.', ['How do you plan?', 'plan'], ['Who do you work with?', 'team']],
      plan: ['I look at what sold, guess what will sell, and check my guess against the truth. The retail dashboard down the road does the same with 5,009 orders.', ['Take me to it', walk(11000)], ['I will take a mango', 'mango']],
      team: ['Half of Tuesday is messages. Vignesh uses Jira, Confluence, Microsoft Suite and Google Suite for that. I shout across the market.', ['Shouting works too', null], ['How do you plan stock?', 'plan']],
      mango: ['The ripe one, good choice. On the house. Mind your kurta.', ['Thank you', null]] } },
    { f: 5, n: 'Kayal', r: 'House hunting', t: {
      start: ['Two bedrooms, a little sun, a fair price. Is that so much to ask?', ['Is the rent fair here?', 'fair'], ['Good luck with the search', null]],
      fair: ['That is what the Rental Board is for. It gathers 1- and 2-bedroom listings in three Metro Vancouver cities every day and checks each one against market rent.', ['Show me the board', walk(6720)], ['Let me try the demo', open('rentals-dashboard-demo.html')]] } },
    { f: 6, n: 'Mugil', r: 'Kayal\'s little brother', t: {
      start: ['I want the house with the red roof. My sister says the numbers decide. What do numbers know about roofs?', ['Numbers know prices', 'price'], ['The red roof is the best one', 'roof']],
      price: ['She says the board can even look twelve months ahead. I can only look as far as lunch.', ['Lunch matters too', null]], roof: ['SEE? The traveller agrees with me!', ['I am sorry, Kayal', null]] } },
    { f: 7, n: 'Devi', r: 'On the way home', t: {
      start: ['I walk this road every day and read the boards as I pass. This one took somebody a lot of mornings.', ['What makes it special?', 'why'], ['Safe travels', null]],
      why: ['The listings change every day, so the work is never finished. The case study explains how it all fits together.', ['Read the case study', open('rentals-case-study.html')], ['Keep walking', null]] } },
    { f: 8, n: 'Ponni', r: 'Food bank volunteer', t: {
      start: ['Rice, lentils, fruit. Every hamper gets a bit of each. We are short of hands today. Can you help?', ['Put me to work', 'work'], ['What is this place?', 'what']],
      work: ['Sort the donations, pack the hampers, then serve a family. A shift is short, and you will be on your feet for all of it!', ['Play the shift', open('try-a-shift/index.html')], ['Tell me more first', 'what']],
      what: ['Try a Shift: a playable 3D volunteer shift at a made-up community food bank. You learn the work by doing it.', ['Read the case study', open('try-a-shift-case-study.html')], ['Play the shift', open('try-a-shift/index.html')]] } },
    { f: 9, n: 'Murugan', r: 'Sorting donations', t: {
      start: ['Quick, a small test for new volunteers. A dented tin, but sealed and in date. Keep it or bin it?', ['Keep it', 'keep'], ['Bin it', 'bin']],
      keep: ['Correct! A small dent is fine if the seal is sound. You would do well on a shift.', ['Play the shift', open('try-a-shift/index.html')], ['Thank you', null]],
      bin: ['Ah, that would waste good food. A small dent is fine if the seal is sound. Deep dents on the seam are the ones to throw away.', ['I will remember', null], ['Ask me again', 'start']] } },
    { f: 10, n: 'Kavin', r: 'Fastest in the village', t: {
      start: ['Bet you cannot make it to the granary before the rain starts!', ['Race you!', () => { J.sfx('chirp'); return walk(9000); }], ['What is at the granary?', 'gran']],
      gran: ['Sacks and sacks. A thousand kinds of things, and a dashboard that knows how many of each are left.', ['Race you there!', walk(9000)], ['Another time', null]] } },
    { f: 11, n: 'Raman', r: 'Granary keeper', t: {
      start: ['A thousand items in five warehouses, and people ask me from memory! I do not guess any more.', ['How do you keep track?', 'how'], ['What runs out first?', 'first']],
      how: ['The inventory dashboard. Reorder points and ABC stock health for 1,000 SKUs, and every bit of it is Excel formulas.', ['Try the dashboard', open('inventory-dashboard-demo.html')], ['Read how it works', open('inventory-case-study.html')]],
      first: ['Whatever you forgot to reorder. That is why there is a reorder point: when stock drops to that line, you order. No panic.', ['How do you keep track?', 'how'], ['Sensible', null]] } },
    { f: 12, n: 'Amudha', r: 'Caught in the rain', t: {
      start: ['Rain on the road, and I have just filled this pot from the well. I could have stood still and waited!', ['Did nobody forecast it?', 'cast'], ['Stay dry', null]],
      cast: ['Ha! Weather, no. Sales, yes. The board ahead has a demand forecast that runs through FY2030.', ['Let me see it', walk(11000)], ['One storm at a time', null]] } },
    { f: 13, n: 'Chitra', r: 'Selling before sunset', t: {
      start: ['Rainy days are slow. But I know which days are slow, so I bake less. That is half of business.', ['And the other half?', 'half'], ['How do you know?', 'know']],
      half: ['Good snacks.', ['I cannot argue with that', null]],
      know: ['I keep every sale in a book. The retail dashboard keeps 5,009 orders in one. Same idea, better drawings.', ['Try the dashboard', open('retail-dashboard-demo.html')], ['Read the case study', open('retail-case-study.html')]] } },
    { f: 14, n: 'Velu', r: 'Waiting for his cart', t: {
      start: ['My cart is late. Is it the road, the driver or the bullock? Nobody can tell me which costs the most.', ['Is there a way to find out?', 'find'], ['My money is on the bullock', 'bull']],
      find: ['There is a board by the great temple: carrier, transport mode and route costs, compared across 100 shipments.', ['Take me there', walk(12640)], ['Hope it comes soon', null]],
      bull: ['Do not let him hear you. He is just ahead, and he has feelings.', ['I will apologise', null]] } },
    { f: 15, n: 'Thenmozhi', r: 'Keeper of the lamps', t: {
      start: () => errand === 1 ? T.give : errand === 2 ? T.after : T.hello,
      hello: ['The lamps are ready, but the garland has not come. Malar promised me jasmine from the market.', ['I could go and ask her', walk(2600)], ['Tell me about the temple', 'temple']],
      give: ['Is that jasmine I smell? You carried it the whole way, through the rain!', ['Give her the garland', () => { setErrand(2); J.sfx('bell'); petals(12200, 420, 46); return 'done'; }]],
      done: ['Beautiful. Now the evening can begin. That bell was for you, traveller.', ['Tell me about the temple', 'temple'], ['Good evening to you', null]],
      after: ['The garland looks lovely on the door. Sit by the fire before you go, it is just past the banyan tree.', ['To the fire', walk(14080)], ['Tell me about the temple', 'temple']],
      temple: ['A gopuram is a gateway. Every tier is smaller than the last, so your eye climbs before your feet do. A good report works the same way.', ['I like that', null], ['Show me a good report', walk(12640)]] } },
    { f: 16, n: 'Bala', r: 'Quiz master', t: {
      start: ['Nobody passes without a question! How many warehouses does the inventory dashboard watch?', ['Three', 'no'], ['Five', 'yes'], ['Twelve', 'no']],
      yes: ['FIVE! Correct! You really did read the boards.', ['Of course I did', () => { petals(12465, 690, 16); return null; }]],
      no: ['Wrong! You walked past that board without looking.', ['Let me try again', 'start'], ['Show me the board', walk(9590)]] } },
    { x: 11990, w: 250, top: 648, n: 'The bullock', r: 'Pulls the cart', beast: 1, t: {
      start: ['He looks at you, chewing slowly. His tail swings.', ['Pat him', () => { J.sfx('moo'); return 'pat'; }], ['Say sorry about the late cart', 'sorry'], ['Leave him be', null]],
      pat: ['Mmmmmooo. He leans his head into your hand. You have made a friend.', ['Good boy', null]], sorry: ['He blinks once. You are forgiven. Carts are late for many reasons, and someone has a dashboard about that.', ['See the transport board', walk(12640)], ['Pat him', () => { J.sfx('moo'); return 'pat'; }]] } },
    { x: 13450, w: 170, top: 642, n: 'The camp fire', r: 'End of the road', beast: 1, t: {
      start: ['The fire crackles. The road ends here, and your feet are glad of it.', ['Warm your hands', 'warm'], ['Say hello to Vignesh', walk(14080)], ['Walk the road again', walk(0)]],
      warm: () => errand === 2 ? ['You think of the garland on the temple door, and the bell. A good day on the road.', ['Say hello to Vignesh', walk(14080)]] : ['Warmth climbs up your arms. Behind you, the whole road lies quiet in the dark.', ['Say hello to Vignesh', walk(14080)]] } }
  ];

  // ---- the pieces on the page
  const TOP = [604, 636, 636, 712, 0, 0, 0, 636], spots = CAST.map((c, i) => {
    const f = c.f != null ? J.folk[c.f] : J.folk.find(q => q[1] === c.x && !c.beast); if (f) c.x = f[1]; c.man = f; c.top ??= TOP[f[0]]; c.w ??= 96; c.home = f?.[2]; c.id = String(i);
    const b = el('button', 'npc'); b.type = 'button'; b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); b.append(el('i')); if (met.has(c.id)) b.classList.add('met'); b.addEventListener('click', () => approach(c)); track.append(b); return c.el = b;
  });
  const prompt = el('button', 'talk-prompt'); prompt.type = 'button'; prompt.hidden = true; track.append(prompt);
  const box = el('div', 'talk', '<button type="button" class="talk-x" aria-label="End conversation">&times;</button><p class="talk-who"><b></b> <span></span></p><p class="talk-say" id="talk-say"><span></span><span class="rest"></span></p><div class="talk-opts"></div>'); box.hidden = true; box.setAttribute('role', 'dialog');
  const bag = el('p', 'bag', '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="#6f8f3a" stroke-width="1.6"><path d="M4 4c1 18 15 18 16 0"/></g><g fill="#fffaf0" stroke="#a5834a" stroke-width=".7"><circle cx="4.500" cy="6" r="2.300"/><circle cx="6" cy="11" r="2.300"/><circle cx="9" cy="15" r="2.300"/><circle cx="15" cy="15" r="2.300"/><circle cx="18" cy="11" r="2.300"/><circle cx="19.500" cy="6" r="2.300"/></g><circle cx="12" cy="17.500" r="2.900" fill="#e2932c" stroke="#8d5414" stroke-width=".7"/></svg><span></span>');
  bag.setAttribute('role', 'status'); document.body.append(box, bag);
  const [who, role] = box.querySelectorAll('.talk-who > *'), [said, rest] = box.querySelectorAll('.talk-say > *'), opts = box.querySelector('.talk-opts');
  let T, now = null, near = null, due = null, back = null, typing = 0, scale = 0, off = 0;

  function setErrand(v, quiet) { errand = v; keep.set('garland', v); bag.lastElementChild.textContent = v === 1 ? 'Carrying: jasmine garland for Thenmozhi' : v === 2 ? 'Garland delivered' : ''; bag.classList.toggle('on', v === 1 || v === 2 && !quiet); if (v === 2) setTimeout(() => bag.classList.remove('on'), 5000); }
  setErrand(errand, true);
  function petals(x, y, n) { const s = J.scale; for (let i = 0; i < n; i++) { const p = el('i', 'petal'); p.style.cssText = `left:${(x + (Math.random() - .5) * (120 + n * 9)) * s}px;top:${(y - Math.random() * 90) * s}px;--dx:${(Math.random() - .5) * 150}px;--dy:${(864 - y) * s}px;--r:${Math.random() * 700 - 350}deg;animation-delay:${Math.random() * .9}s;background:${['#fffaf0', '#fffaf0', '#f3b23c', '#e8743a'][i & 3]}`; p.addEventListener('animationend', () => p.remove()); track.append(p); } }

  // ---- talking
  function approach(c) {
    if (now === c) return; if (now) close(); const d = c.x - J.me, gap = c.beast ? c.w / 2 + 40 : 118;
    if (Math.abs(d) > gap - 34 && Math.abs(d) < 215) return start(c);
    J.walkTo(c.x - (d >= 0 ? gap : -gap)); due = { c, t: performance.now() }; prompt.hidden = true;
  }
  function start(c) {
    due = null; now = c; near = null; prompt.hidden = true; const d = c.x > J.me ? 1 : -1; J.turn(d); if (c.man) { c.man[2] = -d; J.redraw(); }
    met.add(c.id); keep.set('met', [...met]); c.el.classList.add('met'); T = c.t; who.textContent = c.n; role.textContent = c.r; box.setAttribute('aria-label', c.n + ', ' + c.r); box.classList.toggle('told', !!c.beast);
    back = document.activeElement === prompt ? null : document.activeElement; box.hidden = false; say('start'); place();
  }
  function say(key) {
    let line = T[key]; if (typeof line === 'function') line = line(); const [words, ...replies] = line; clearInterval(typing); let i = 0; said.textContent = ''; rest.textContent = words;
    typing = setInterval(() => { i += 2; said.textContent = words.slice(0, i); rest.textContent = words.slice(i); if (i % 8 === 0 && !now?.beast) J.sfx('voice', now && now.man && now.man[0]); if (i >= words.length) clearInterval(typing); }, 26);
    opts.replaceChildren(...replies.map(([label, next]) => { const b = el('button', '', ''); b.type = 'button'; b.textContent = label; b.setAttribute('aria-describedby', 'talk-say'); b.addEventListener('click', () => follow(next)); return b; }));
    opts.firstElementChild.focus({ preventScroll: true });
  }
  function follow(next) {
    if (typeof next === 'function') next = next();
    if (next == null) return close(); if (typeof next === 'string') return say(next);
    if (next.href) { location.href = next.href; return; } close(); if (next.walk === 0) scrollTo({ top: 0, behavior: 'smooth' }); else J.visit(next.walk);
  }
  function close() { clearInterval(typing); if (!now) return; if (now.man) { now.man[2] = now.home; J.redraw(); } now = null; const had = box.contains(document.activeElement); box.hidden = true; if (had) { if (back && back !== document.body && back.isConnected) back.focus({ preventScroll: true }); else document.activeElement.blur(); } }
  function place() { const s = J.scale, x = (now.x - J.cam) * s, w = box.offsetWidth, l = Math.max(12, Math.min(innerWidth - w - 12, x - w / 2)); box.style.left = l + 'px'; box.style.bottom = innerHeight - (now.top - 14) * s + 'px'; box.style.setProperty('--tail', Math.max(26, Math.min(w - 26, x - l)) + 'px'); }

  box.querySelector('.talk-x').addEventListener('click', close); box.querySelector('.talk-say').addEventListener('click', () => { clearInterval(typing); said.textContent += rest.textContent; rest.textContent = ''; });
  prompt.addEventListener('click', () => near && approach(near));
  const drop = () => due = null; addEventListener('wheel', drop, { passive: true }); addEventListener('touchmove', drop, { passive: true });
  addEventListener('keydown', e => {
    if (!J.on || e.altKey || e.ctrlKey || e.metaKey) return; if (/^(Arrow|[adAD]$)/.test(e.key)) due = null;
    if (now) {
      const b = [...opts.children], i = b.indexOf(document.activeElement);
      if (e.key === 'Escape') { close(); e.preventDefault(); } else if (/^[1-4]$/.test(e.key) && b[e.key - 1]) b[e.key - 1].click();
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { b[(i + (e.key === 'ArrowDown' ? 1 : b.length - 1) + b.length) % b.length].focus({ preventScroll: true }); e.preventDefault(); }
    } else if ((e.key === 'e' || e.key === 'E') && near && !e.repeat) { approach(near); e.preventDefault(); }
  });

  // ---- once a frame: who is close, and where the speech bubble goes
  (function tick() {
    requestAnimationFrame(tick); if (document.hidden) return;
    if (!J.on) { if (now) close(); if (!prompt.hidden) prompt.hidden = true; return; }
    const s = J.scale, me = J.me; if (s !== scale) { scale = s; CAST.forEach((c, i) => { spots[i].style.cssText = `left:${(c.x - c.w / 2) * s}px;top:${c.top * s}px;width:${c.w * s}px;height:${(856 - c.top) * s}px`; }); }
    if (due) { const d = Math.abs(due.c.x - me); if (J.resting && d < 260) start(due.c); else if (performance.now() - due.t > 6000) due = null; }
    if (now) { if (Math.abs(now.x - me) > 430) close(); else if (J.cam !== off) { off = J.cam; place(); } return; }
    let best = null, bd = 230; for (const c of CAST) { const d = Math.abs(c.x - me); if (d < bd) { bd = d; best = c; } } if (due) best = null;
    if (best !== near) { near = best; if (document.activeElement === prompt && !near) prompt.blur(); prompt.hidden = !near; if (near) prompt.innerHTML = `${near.beast ? 'Look closer' : 'Talk to ' + near.n}<kbd>E</kbd>`; }
    if (near) { prompt.style.left = near.x * s + 'px'; prompt.style.top = (near.top - 8) * s + 'px'; }
  })();
  addEventListener('resize', () => { scale = 0; if (now) requestAnimationFrame(() => now && place()); });
  J.talk = { cast: CAST, get now() { return now && now.n; }, get near() { return near && near.n; }, get errand() { return errand; } };
})();
