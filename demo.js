(() => {
  'use strict';

  const tracks = {
    sillage: { side: 'A', title: 'Sillage', style: 'Deep house', bpm: 116 },
    contretemps: { side: 'B', title: 'Contretemps', style: 'Breakbeat', bpm: 98 }
  };
  const waveforms = {"sillage": [78, 81, 38, 24, 55, 43, 26, 22, 88, 59, 63, 49, 46, 37, 53, 46, 78, 56, 38, 24, 55, 47, 39, 23, 88, 59, 44, 31, 61, 56, 42, 11, 100, 78, 42, 23, 55, 43, 26, 21, 87, 60, 61, 49, 46, 36, 53, 46, 77, 57, 38, 24, 55, 48, 38, 20, 88, 60, 44, 31, 63, 57, 42, 11, 88, 69, 35, 23, 56, 43, 30, 26, 88, 59, 63, 48, 48, 40, 55, 46, 85, 57, 38, 24, 55, 48, 40, 26, 89, 60, 44, 31, 65, 58, 44, 12, 94, 74, 43, 23, 55, 43, 28, 27, 89, 59, 63, 49, 47, 42, 56, 47, 82, 57, 38, 25, 55, 48, 39, 27, 89, 59, 44, 31, 65, 60, 46, 12], "contretemps": [100, 64, 51, 40, 31, 24, 55, 51, 57, 19, 10, 7, 78, 49, 64, 53, 25, 19, 18, 16, 98, 61, 52, 32, 45, 24, 28, 25, 56, 49, 21, 10, 86, 57, 56, 34, 32, 24, 96, 70, 61, 20, 10, 7, 23, 20, 59, 50, 23, 19, 76, 46, 58, 46, 84, 46, 48, 24, 26, 24, 55, 49, 18, 7, 90, 84, 61, 47, 32, 26, 54, 51, 54, 18, 9, 8, 78, 49, 65, 54, 26, 22, 20, 17, 90, 82, 64, 35, 48, 25, 29, 27, 56, 49, 21, 9, 94, 59, 36, 42, 31, 24, 72, 72, 59, 22, 10, 7, 23, 19, 59, 49, 22, 18, 76, 45, 62, 44, 86, 52, 51, 26, 27, 24, 54, 48, 18, 7]};

  function wavePath(values) {
    return values.map((amplitude, index) => {
      const height = Math.max(4, amplitude * 0.53);
      return 'M' + (index * 4) + ' ' + (28 - height / 2).toFixed(1) +
        'h3v' + height.toFixed(1) + 'h-3z';
    }).join('');
  }

  window.mountDeckShowcase = container => {
    const deck = document.createElement('div');
    deck.className = 'mx-deck';
    deck.dataset.side = 'A';
    deck.innerHTML = `
      <div class="mx-hardware" role="group" aria-label="Platine DJ interactive">
        <div class="mx-stage" aria-hidden="true">
          <img class="mx-machine" src="deck-platter.webp" width="1170" height="780" alt="">
          <div class="mx-paper"><div class="mx-logo"><small>PULSE DECK</small><b>A</b><span>Sillage</span></div><i></i></div>
        </div>
        <div class="mx-console">
          <div class="mx-screen">
            <div class="mx-display-line"><span class="mx-state" role="status">Prête</span><span class="mx-bpm">116 BPM</span></div>
            <div class="mx-song">Sillage</div>
            <div class="mx-genre">Deep house</div>
            <div class="mx-wave" aria-hidden="true">
              <svg viewBox="0 0 512 56" preserveAspectRatio="none"><path></path></svg><i></i>
            </div>
            <div class="mx-display-foot"><span>Mesure <b>1 / 4</b></span><span>Stéréo</span></div>
          </div>
          <div class="mx-section-label">Boucles originales</div>
          <div class="mx-sides" role="group" aria-label="Choisir la boucle originale">
            <button type="button" data-song="sillage" aria-label="Face A, Sillage" aria-pressed="true"><em>A</em><span>Sillage</span></button>
            <button type="button" data-song="contretemps" aria-label="Face B, Contretemps" aria-pressed="false"><em>B</em><span>Contretemps</span></button>
          </div>
          <div class="mx-tempo">
            <label><span>Tempo <output>116 BPM</output></span><input aria-label="Tempo en battements par minute" aria-valuetext="116 battements par minute" type="range" min="80" max="144" value="116" step="1"></label>
            <button class="mx-gate" type="button" aria-pressed="false" title="Hacher le son en rythme">Gate <i aria-hidden="true"></i></button>
            <button class="mx-echo" type="button" aria-pressed="false" title="Activer ou couper l’écho">Écho <i aria-hidden="true"></i></button>
          </div>
          <div class="mx-transport">
            <button class="mx-play" type="button" aria-pressed="false"><i aria-hidden="true"></i><span>Lecture</span></button>
            <button class="mx-cue" type="button" aria-label="Revenir au début" title="Revenir au début"><i aria-hidden="true"></i>Début</button>
          </div>
        </div>
      </div>`;
    container.appendChild(deck);

    const find = selector => deck.querySelector(selector);
    const playButton = find('.mx-play');
    const slider = find('input');
    const echoButton = find('.mx-echo');
    const status = find('.mx-state');
    const measure = find('.mx-display-foot b');
    const transportLabel = find('.mx-play span');
    const audioBuffers = new Map();
    const signalController = new AbortController();
    let trackKey = 'sillage';
    let context, master, delay, wet, voice, gateGain, gateTimer;
    let position = 0, start = 0, rate = 1, frame = 0, version = 0;
    let pending = false, disposed = false, echo = false, gate = false, measureNumber = 0;

    const loopLength = () => 16 * 60 / tracks[trackKey].bpm;

    function currentPosition() {
      return voice ? (position + (context.currentTime - start) * rate) % loopLength() : position;
    }

    function showPosition() {
      const progress = currentPosition() / loopLength();
      deck.style.setProperty('--mx-head', (progress * 100).toFixed(2) + '%');
      const bar = Math.min(4, Math.floor(progress * 4) + 1);
      if (bar !== measureNumber) {
        measureNumber = bar;
        measure.textContent = bar + ' / 4';
      }
    }

    function animate() {
      showPosition();
      if (voice) frame = requestAnimationFrame(animate);
    }

    function scheduleGate() {
      clearInterval(gateTimer);
      if (!context) return;
      const schedule = () => {
        const now = context.currentTime;
        const gain = gateGain.gain;
        gain.cancelScheduledValues(now);
        if (!voice || !gate) {
          gain.setTargetAtTime(1, now, .005);
          return;
        }
        const slice = 30 / Number(slider.value);
        const phase = (currentPosition() / rate) % slice;
        const distance = slice * .57 - phase;
        gain.setTargetAtTime(distance > 0 ? 1 : .12, now, .005);
        if (distance > .001) gain.setTargetAtTime(.12, now + distance, .005);
        gain.setTargetAtTime(1, now + slice - phase, .005);
      };
      schedule();
      if (voice && gate) gateTimer = setInterval(schedule, 85);
    }

    function configureEffects() {
      if (!context) return;
      scheduleGate();
      const now = context.currentTime;
      delay.delayTime.setTargetAtTime(45 / Number(slider.value), now, .025);
      wet.gain.setTargetAtTime(echo ? .32 : 0, now, .018);
    }

    function prepareAudio() {
      if (context) return;
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) throw Error('Audio indisponible');
      context = new Audio();
      master = context.createGain();
      master.gain.value = .78;
      master.connect(context.destination);
      gateGain = context.createGain();
      gateGain.connect(master);
      delay = context.createDelay(2);
      gateGain.connect(delay);
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 2350;
      const feedback = context.createGain();
      feedback.gain.value = .37;
      wet = context.createGain();
      wet.gain.value = echo ? .32 : 0;
      delay.connect(filter);
      filter.connect(feedback);
      feedback.connect(delay);
      filter.connect(wet);
      wet.connect(master);
      configureEffects();
    }

    async function loadLoop(key) {
      if (!audioBuffers.has(key)) {
        const loading = fetch('deck-' + key + '.mp3', { signal: signalController.signal })
          .then(response => {
            if (!response.ok) throw Error('Boucle indisponible');
            return response.arrayBuffer();
          }).then(bytes => context.decodeAudioData(bytes));
        audioBuffers.set(key, loading);
      }
      try {
        return await audioBuffers.get(key);
      } catch (error) {
        audioBuffers.delete(key);
        throw error;
      }
    }

    function showPlayback(playing) {
      deck.classList.toggle('mx-running', playing);
      playButton.setAttribute('aria-pressed', String(playing));
      transportLabel.textContent = playing ? 'Pause' : 'Lecture';
    }

    function pause(reset = false) {
      version++;
      pending = false;
      position = reset ? 0 : currentPosition();
      if (voice) {
        voice.stop();
        voice.disconnect();
        voice = null;
      }
      if (context && context.state !== 'closed') {
        master.gain.cancelScheduledValues(context.currentTime);
        master.gain.value = 0;
        context.suspend().catch(() => {});
      }
      clearInterval(gateTimer);
      cancelAnimationFrame(frame);
      showPlayback(false);
      status.textContent = reset ? 'Prête' : 'En pause';
      showPosition();
    }

    async function play() {
      const token = ++version;
      pending = true;
      status.textContent = 'Chargement…';
      try {
        prepareAudio();
        const [,buffer] = await Promise.all([context.resume(), loadLoop(trackKey)]);
        if (disposed || token !== version) return;
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.loopEnd = Math.min(buffer.duration, loopLength());
        source.playbackRate.value = rate;
        source.connect(gateGain);
        start = context.currentTime;
        position %= source.loopEnd;
        master.gain.cancelScheduledValues(start);
        master.gain.setValueAtTime(.78, start);
        source.start(start, position);
        voice = source;
        scheduleGate();
        pending = false;
        status.textContent = 'En lecture';
        showPlayback(true);
        animate();
      } catch {
        if (disposed || token !== version) return;
        pause();
        status.textContent = 'Lecture indisponible';
      }
    }

    function setTempo() {
      const bpm = Number(slider.value);
      if (voice) {
        position = currentPosition();
        start = context.currentTime;
      }
      rate = bpm / tracks[trackKey].bpm;
      if (voice) voice.playbackRate.setValueAtTime(rate, context.currentTime);
      find('.mx-bpm').textContent = find('output').textContent = bpm + ' BPM';
      slider.setAttribute('aria-valuetext', bpm + ' battements par minute');
      deck.style.setProperty('--mx-speed', (1.8 / rate).toFixed(3) + 's');
      configureEffects();
    }

    function displayTrack() {
      const track = tracks[trackKey];
      deck.dataset.side = track.side;
      find('.mx-logo b').textContent = track.side;
      find('.mx-logo span').textContent = find('.mx-song').textContent = track.title;
      find('.mx-genre').textContent = track.style;
      find('.mx-wave path').setAttribute('d', wavePath(waveforms[trackKey]));
      slider.value = track.bpm;
      setTempo();
      deck.querySelectorAll('[data-song]').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.song === trackKey));
      });
      showPosition();
    }

    deck.querySelectorAll('[data-song]').forEach(button => button.addEventListener('click', () => {
      if (button.dataset.song === trackKey) return;
      const wasOn = Boolean(voice) || pending;
      pause(true);
      trackKey = button.dataset.song;
      displayTrack();
      if (wasOn) play();
    }));
    playButton.addEventListener('click', () => {
      if (voice || pending) pause();
      else play();
    });
    find('.mx-cue').addEventListener('click', () => { pause(true); });
    echoButton.addEventListener('click', () => {
      echo = !echo;
      echoButton.setAttribute('aria-pressed', String(echo));
      configureEffects();
    });
    const gateButton = find('.mx-gate');
    gateButton.addEventListener('click', () => {
      gate = !gate;
      gateButton.setAttribute('aria-pressed', String(gate));
      scheduleGate();
    });
    slider.addEventListener('input', setTempo);
    function pauseOnHide() {
      if (document.hidden && (voice || pending)) pause();
    }
    document.addEventListener('visibilitychange', pauseOnHide);
    displayTrack();

    return () => {
      disposed = true;
      pause(true);
      signalController.abort();
      document.removeEventListener('visibilitychange', pauseOnHide);
      if (context && context.state !== 'closed') {
        master.disconnect();
        context.close().catch(() => {});
      }
      audioBuffers.clear();
      deck.remove();
    };
  };
})();


(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const finishes = {
    ivoire: {
      name: 'Ivoire', paper: ['#fff3cb', '#e8d3a2', '#bda475'], ink: '#302820',
      etched: '#927e56', pale: '#fff3d1', steel: ['#172735', '#8198a4', '#192937'],
      second: '#9b3929', secondLight: '#eeb391', dialShadow: '#8d7149'
    },
    sauge: {
      name: 'Sauge', paper: ['#d4e2c3', '#aabca2', '#718775'], ink: '#24352c',
      etched: '#5c7764', pale: '#e7eed7', steel: ['#203027', '#8fa397', '#18251f'],
      second: '#813a24', secondLight: '#e7b497', dialShadow: '#536755'
    },
    minuit: {
      name: 'Minuit', paper: ['#394a55', '#27363e', '#15262d'], ink: '#eedfb8',
      etched: '#83908a', pale: '#9faeae', steel: ['#9c8d67', '#fff1c7', '#93815b'],
      second: '#ec9270', secondLight: '#ffd0aa', dialShadow: '#101b21'
    }
  };
  const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  const motionLabels = {flow:'Fluide', tick:'Par seconde', off:'Masquée'};

  function surface(ctx, radius, fill, x = 0, y = 0) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function ring(ctx, radius, color, width = 1, x = 0, y = 0) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function linear(ctx, points, stops) {
    const gradient = ctx.createLinearGradient(...points);
    for (const [offset, color] of stops) gradient.addColorStop(offset, color);
    return gradient;
  }

  function radial(ctx, x, y, outer, stops) {
    const gradient = ctx.createRadialGradient(x, y, 0, 0, 0, outer);
    for (const [offset, color] of stops) gradient.addColorStop(offset, color);
    return gradient;
  }

  function polarLine(ctx, angle, start, end) {
    const x = Math.sin(angle);
    const y = -Math.cos(angle);
    ctx.moveTo(x * start, y * start);
    ctx.lineTo(x * end, y * end);
  }

  function engravedCircle(ctx, radius, theme) {
    ring(ctx, radius + 0.75, theme.pale, 1);
    ring(ctx, radius, theme.etched, 0.9);
  }

  function drawCase(ctx, silver = false) {
    const metal = linear(ctx, [-265,-245,242,266], [
      [0,'#40351f'],[0.12,'#ebcc87'],[0.22,'#ffedbb'],[0.37,'#8d7146'],
      [0.49,'#332b24'],[0.62,'#b69b67'],[0.69,'#f4d89f'],[0.81,'#765e3e'],[1,'#2d2824']
    ]);
    const reverse = linear(ctx, [-240,240,210,-200], [
      [0,'#e2cda3'],[0.19,'#715336'],[0.39,'#383028'],[0.58,'#d9b77c'],
      [0.72,'#fff3d0'],[0.88,'#7f6d56'],[1,'#c0a578']
    ]);
    surface(ctx, 291, '#231f1a');
    const rim = silver ? linear(ctx,[-230,-235,258,262],[[0,'#424a50'],[.16,'#d6e2e4'],[.31,'#f7faf7'],[.49,'#535c65'],[.66,'#acb6ba'],[.80,'#dce3e3'],[1,'#51555a']]) : metal;
    const innerRim = silver ? linear(ctx,[-235,200,210,-220],[[0,'#e2e9e9'],[.27,'#41464c'],[.6,'#a1aeb1'],[.78,'#f9fcf8'],[1,'#63717b']]) : reverse;
    surface(ctx, 288.5, rim);
    ring(ctx, 285, '#5e503f', 1);
    ctx.beginPath();
    for (let i = 0; i < 360; i++) polarLine(ctx, i * TAU / 360, 275.6, 283.9);
    ctx.lineWidth = 1.15;
    ctx.strokeStyle = 'rgba(34,26,18,.68)';
    ctx.stroke();
    surface(ctx, 276.2, innerRim);
    ring(ctx, 273.8, silver ? '#f4fcff' : '#fff1c4', .9);
    surface(ctx, 269, rim);
    ring(ctx, 266.2, '#574831', 1.1);
    surface(ctx, 262, '#2a2821');
    ring(ctx, 260, silver ? '#c7d1d2' : '#dbcead', 1.8);
    ring(ctx, 257.7, '#554935', 2.6);
  }

  function drawPaper(ctx, theme) {
    surface(ctx, 256, radial(ctx, -81,-123,270,[[0,theme.paper[0]],[.67,theme.paper[1]],[.93,theme.paper[1]],[1,theme.paper[2]]]));
    // The two crossing waves form the engraved guilloché, as opposed to a printed flat fill.
    ctx.save();
    ctx.beginPath();
    ctx.arc(0,0,159.8,0,TAU);
    ctx.clip();
    ctx.strokeStyle = theme.etched;
    ctx.lineWidth = .62;
    ctx.globalAlpha = .45;
    for (let curve = 0; curve < 2; curve++) {
      for (let base = 8; base <= 174; base += 3.8) {
        ctx.beginPath();
        for (let step = 0; step <= 550; step++) {
          const a = step * TAU / 550;
          const r = base + Math.min(5, base * .095) * Math.sin(27*a + (curve ? -base : base)*.125);
          const x = r*Math.cos(a), y = r*Math.sin(a);
          if (step === 0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
    // Fixed fine grain keeps the texture stationary when the hands move.
    ctx.save();
    ctx.globalAlpha = .11;
    ctx.fillStyle = theme.etched;
    let seed = 38611;
    function random() { seed = (Math.imul(1664525, seed) + 1013904223) >>> 0; return seed / 4294967296; }
    for (let i = 0; i < 2400; i++) {
      const angle = random() * TAU, radius = 253 * Math.sqrt(random());
      ctx.fillRect(Math.cos(angle)*radius,Math.sin(angle)*radius,.45+random(),.42+random()*.38);
    }
    ctx.restore();
    engravedCircle(ctx, 160.5, theme);
    engravedCircle(ctx, 164.7, theme);
    engravedCircle(ctx, 249.7, theme);
    engravedCircle(ctx, 224.5, theme);
  }

  function drawChapter(ctx, theme) {
    ctx.strokeStyle = theme.ink;
    for (let i = 0; i < 60; i++) {
      ctx.beginPath();
      polarLine(ctx, i * TAU / 60, i % 5 ? 227.5 : 225.3, i % 5 ? 233 : 238.3);
      ctx.lineWidth = i % 5 ? 1.05 : 2.5;
      ctx.stroke();
    }
    ring(ctx, 234, theme.etched, .72);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 12; i++) {
      const angle = i * TAU / 12;
      const flip = i > 3 && i < 9;
      ctx.save();
      ctx.rotate(angle);
      ctx.translate(0, -193.5);
      if (flip) ctx.rotate(Math.PI);
      ctx.fillStyle = theme.ink;
      ctx.font = '37px Georgia, "Times New Roman", serif';
      ctx.fillText(romans[i], 0, .5);
      ctx.restore();
      ctx.save();
      ctx.rotate(angle);
      ctx.translate(0, -242.8);
      if (flip) ctx.rotate(Math.PI);
      ctx.font = 'bold 9px Georgia, serif';
      ctx.fillStyle = theme.ink;
      ctx.fillText(String(i === 0 ? 60 : i * 5).padStart(2, '0'), 0, 0);
      ctx.restore();
    }
    ctx.fillStyle = theme.ink;
    ctx.font = 'italic 37px "Dancing Script", "URW Chancery L", cursive';
    ctx.fillText('Stelian', 0,-78);
    ctx.font = 'italic 16px Georgia, serif';
    ctx.fillText('à Thonon-les-Bains', 0,-46);
    // The subordinate instrument has its own recessed metal chapter and 24-hour scale.
    ctx.save();
    ctx.translate(0,80);
    surface(ctx,49,theme.etched);
    surface(ctx,47.4,radial(ctx,12,22,48,[[0,theme.paper[0]],[.66,theme.paper[1]],[1,theme.paper[2]]]));
    ring(ctx,45,theme.pale, .9);
    for(let i = 0; i < 24; i++) {
      ctx.beginPath();
      polarLine(ctx,i * TAU / 24,i % 6 ? 38.6 : 35.1,43.1);
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = i % 6 ? .78 : 1.35;
      ctx.stroke();
    }
    ctx.font = '10px Georgia, serif';
    ctx.fillStyle = theme.ink;
    [[0,-26,'24'],[25,0,'6'],[0,26,'12'],[-25,0,'18']].forEach(([x,y,t])=>ctx.fillText(t,x,y));
    ctx.restore();
    ring(ctx,254.5,theme.dialShadow,3.1);
  }

  function hand(ctx, angle, length, width, color, isMinute) {
    ctx.save();
    ctx.rotate(angle);
    const end = isMinute ? 24 : 21;
    if (length > 100) {
      // Hollow pomme hands leave the engraving visible through their polished rings.
      const eye = -length * (isMinute ? .78 : .73);
      const radius = isMinute ? 9.2 : 12.2;
      const w = isMinute ? 2.05 : 2.9;
      const finish = linear(ctx,[-radius,0,radius,0],[[0,color[0]],[.35,color[0]],[.53,color[1]],[.84,color[2]],[1,color[2]]]);
      ctx.shadowColor = 'rgba(24,21,14,.47)';
      ctx.shadowBlur = 1.6;
      ctx.shadowOffsetY = 2.1;
      ctx.shadowOffsetX = .9;
      ctx.fillStyle = finish;
      ctx.beginPath();
      ctx.moveTo(0,-length); ctx.lineTo(w*1.2,eye-radius+.7); ctx.lineTo(-w*1.2,eye-radius+.7); ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-w,eye+radius-1); ctx.lineTo(w,eye+radius-1);
      ctx.lineTo(w*1.21,16); ctx.quadraticCurveTo(w,24,0,24); ctx.quadraticCurveTo(-w,24,-w*1.21,16); ctx.closePath();
      ctx.fill();
      ring(ctx,radius,finish,isMinute ? 3.7 : 4.9,0,eye);
      ctx.shadowColor = 'transparent';
      ring(ctx,radius+1.1,color[1],.5,0,eye);
      ctx.restore();
      return;
    }
    const gradient = linear(ctx,[-width,0,width,0], [[0,color[0]],[.43,color[0]],[.49,color[1]],[.62,color[1]],[1,color[2]]]);
    ctx.beginPath();
    ctx.moveTo(0,-length);
    ctx.bezierCurveTo(width*.64,-length*.82,width*1.03,-length*.61,width,-length*.53);
    ctx.bezierCurveTo(width*.97,-length*.43,width*.35,-length*.23,width*.32,-11);
    ctx.lineTo(width*.46,10);
    ctx.quadraticCurveTo(width*.46,end,0,end+1);
    ctx.quadraticCurveTo(-width*.46,end,-width*.46,10);
    ctx.lineTo(-width*.32,-11);
    ctx.bezierCurveTo(-width*.35,-length*.23,-width*.97,-length*.43,-width,-length*.53);
    ctx.bezierCurveTo(-width*1.03,-length*.61,-width*.64,-length*.82,0,-length);
    ctx.fillStyle = gradient;
    ctx.shadowColor = 'rgba(24,21,14,.49)';
    ctx.shadowBlur = 2.4;
    ctx.shadowOffsetX = 1.4;
    ctx.shadowOffsetY = 3.1;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = color[0];
    ctx.lineWidth = .9;
    ctx.stroke();
    ctx.restore();
  }

  function liveHands(ctx,date,theme,motion) {
    const seconds = date.getSeconds() + (motion === 'flow' ? date.getMilliseconds()/1000 : 0);
    const minutes = date.getMinutes() + seconds/60;
    const hours = date.getHours() + minutes/60;
    ctx.save();
    ctx.translate(0,80);
    hand(ctx,hours * TAU/24,31.5,2.1,theme.steel,true);
    surface(ctx,3,theme.ink);
    surface(ctx,1.2,theme.pale);
    ctx.restore();
    hand(ctx,hours * TAU/12,143,9,theme.steel,false);
    hand(ctx,minutes * TAU/60,217,5.8,theme.steel,true);
    if(motion !== 'off') {
      ctx.save();
      ctx.rotate(seconds*TAU/60);
      ctx.shadowColor = '#281e1a75';
      ctx.shadowBlur = 1.8;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = theme.second;
      ctx.beginPath();
      ctx.moveTo(0,-232);
      ctx.lineTo(1.45,-156);
      ctx.lineTo(1.7,43);
      ctx.lineTo(-1.7,43);
      ctx.lineTo(-1.45,-156);
      ctx.closePath();
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ring(ctx,7,theme.second,3,0,49);
      ctx.restore();
    }
    surface(ctx,9.4,radial(ctx,-3,-4,10,[[0,'#ffefcb'],[.42,'#c3a064'],[.69,'#8d744c'],[1,'#3c342b']]));
    surface(ctx,3.4,'#373632');
    surface(ctx,1.6,'#cbba9c');
    const glass = linear(ctx,[-178,-250,73,200],[[0,'#ffffff1f'],[.38,'#ffffff08'],[.415,'#ffffff0a'],[.418,'#ffffff00'],[1,'#ffffff00']]);
    surface(ctx,255,glass);
  }

  const localDate = new Intl.DateTimeFormat('fr-FR',{weekday:'long',day:'numeric',month:'long'});
  const localTime = new Intl.DateTimeFormat('fr-FR',{hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  window.mountClockShowcase = container => {
    const root = document.createElement('div');
    root.className = 'atelier-clock';
    root.innerHTML = `
      <div class="ac-shell"><div class="ac-stage"><div class="ac-case"><canvas aria-hidden="true" class="ac-face"></canvas><canvas aria-hidden="true" class="ac-hands"></canvas></div></div>
      <div class="ac-console">
        <div class="ac-readout"><span class="ac-caption">Heure locale</span><time class="ac-time"></time><span class="ac-date"></span></div>
        <div class="ac-controls">
          <fieldset><legend>Finition du cadran</legend><div class="ac-options">${Object.entries(finishes).map(([key,v])=>`<button type="button" class="ac-finish" data-finish="${key}" aria-pressed="false"><span aria-hidden="true"></span>${v.name}</button>`).join('')}</div></fieldset>
          <fieldset><legend>Trotteuse</legend><div class="ac-options">${Object.entries(motionLabels).map(([key,v])=>`<button type="button" data-motion="${key}" aria-pressed="false">${v}</button>`).join('')}</div></fieldset>
        </div>
      </div></div>`;
    container.appendChild(root);
    const [faceCanvas,handsCanvas] = root.querySelectorAll('canvas');
    const face = faceCanvas.getContext('2d');
    const hands = handsCanvas.getContext('2d');
    const timeLabel = root.querySelector('time');
    const dateLabel = root.querySelector('.ac-date');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let finish = 'ivoire';
    let motion = reduceMotion.matches ? 'tick' : 'flow';
    let animationFrame = 0, timer = 0, disposed = false;
    let lastDigital = -1, lastDate = '';
    function markControls() {
      root.querySelectorAll('button').forEach(button => {
        const active = button.hasAttribute('data-finish') ? button.dataset.finish === finish : button.dataset.motion === motion;
        button.setAttribute('aria-pressed',String(active));
      });
    }
    function drawFace() {
      if (!face) return;
      face.clearRect(-300,-300,600,600);
      drawCase(face, finish === 'minuit');
      drawPaper(face,finishes[finish]);
      drawChapter(face,finishes[finish]);
    }
    function adjustScale() {
      const measured = faceCanvas.clientWidth || 350;
      const resolution = Math.min(1300,Math.max(1,Math.round(measured*Math.min(window.devicePixelRatio || 1,3))));
      for (const [canvas,context] of [[faceCanvas,face],[handsCanvas,hands]]) {
        canvas.width = resolution; canvas.height = resolution;
        context?.setTransform(resolution/600,0,0,resolution/600,resolution/2,resolution/2);
      }
      drawFace();
      drawNow();
    }
    function drawNow() {
      const now = new Date();
      if (hands) {
        hands.clearRect(-300,-300,600,600);
        liveHands(hands,now,finishes[finish],motion);
      }
      const timestamp = Math.floor(now.getTime()/1000);
      if (lastDigital !== timestamp) {
        lastDigital = timestamp;
        const formattedTime = localTime.format(now);
        timeLabel.textContent = formattedTime;
        timeLabel.dateTime = formattedTime;
        const day = now.toDateString();
        if (day !== lastDate) {
          lastDate = day;
          dateLabel.textContent = localDate.format(now);
        }
      }
    }
    function stop() {
      window.clearTimeout(timer);
      window.cancelAnimationFrame(animationFrame);
    }
    function run() {
      stop();
      if(disposed || document.hidden) return;
      drawNow();
      if (motion === 'flow') animationFrame = window.requestAnimationFrame(run);
      else timer = window.setTimeout(run,1015-(Date.now()%1000));
    }
    function onControl(event) {
      const button = event.target.closest('button');
      if (!button || !root.contains(button)) return;
      if (button.dataset.finish && finishes[button.dataset.finish]) {
        finish = button.dataset.finish;
        drawFace();
      }
      if (button.dataset.motion && motionLabels[button.dataset.motion]) motion = button.dataset.motion;
      markControls();
      run();
    }
    function onMotionPreference(event) {
      if (event.matches && motion === 'flow') {
        motion = 'tick';
        markControls();
        run();
      }
    }
    root.addEventListener('click',onControl);
    document.addEventListener('visibilitychange',run);
    reduceMotion.addEventListener('change',onMotionPreference);
    const observer = 'ResizeObserver' in window ? new ResizeObserver(adjustScale) : null;
    if(observer) observer.observe(root.querySelector('.ac-case'));
    else window.addEventListener('resize',adjustScale);
    markControls();
    adjustScale();
    run();
    return () => {
      disposed = true;
      stop();
      observer?.disconnect();
      window.removeEventListener('resize',adjustScale);
      document.removeEventListener('visibilitychange',run);
      reduceMotion.removeEventListener('change',onMotionPreference);
      root.removeEventListener('click',onControl);
      root.remove();
    };
  };
})();


(() => {
  'use strict';

  const scenes = {
    soleil: { label: 'Soleil', time: '15 h 00', temperature: 24, high: 25, low: 13, condition: 'Éclaircies sur le lac', feels: 25, wind: 9, humidity: 52, rain: 5 },
    nuages: { label: 'Nuages', time: '17 h 00', temperature: 17, high: 19, low: 12, condition: 'Ciel couvert', feels: 16, wind: 18, humidity: 81, rain: 65 },
    averses: { label: 'Averses', time: '11 h 00', temperature: 10, high: 11, low: 8, condition: 'Averses', feels: 8, wind: 22, humidity: 92, rain: 90 },
    nuit: { label: 'Nuit', time: '23 h 00', temperature: 12, high: 21, low: 11, condition: 'Nuit dégagée', feels: 11, wind: 4, humidity: 73, rain: 10 }
  };
  const symbols = {
    soleil: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
    nuages: '<path d="M7 18h10a4 4 0 0 0 .3-8A6 6 0 0 0 5.8 8.6 4.8 4.8 0 0 0 7 18Z"/>',
    nuit: '<path d="M20.3 15.2A8.5 8.5 0 0 1 8.8 3.7a8.5 8.5 0 1 0 11.5 11.5Z"/>',
    vent: '<path d="M3 8h11a2.5 2.5 0 1 0-2.3-3.5M2 12h16a2.5 2.5 0 1 0-2.3-3.5M4 16h8a2.5 2.5 0 1 1-2.3 3.5"/>',
    eau: '<path d="M12 2.5C10 6 5.4 10.6 5.4 15a6.6 6.6 0 0 0 13.2 0c0-4.4-4.6-9-6.6-12.5Z"/><path d="M9 16a3 3 0 0 0 3 2.5"/>',
    pluie: '<path d="M6 14a4 4 0 0 1-.2-8 5.2 5.2 0 0 1 10-.4 4.3 4.3 0 0 1 1.5 8.4M8 16l-1 2m6-2-1 2m6-2-1 2"/>'
  };
  function icon(key) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65">' + symbols[key] + '</svg>';
  }

  function rainMarkup() {
    return Array.from({ length: 44 }, (_, index) => {
      const x = (index * 37) % 109;
      const y = (index * 53) % 103;
      const duration = 820 + (index * 47) % 510;
      const delay = -(index * 661 % 4200);
      const length = 8 + index * 11 % 12;
      return '<i style="--wx-left:' + x + '%;--wx-top:' + y + '%;--wx-speed:' + duration + 'ms;--wx-delay:' + delay + 'ms;--wx-length:' + length + 'px"></i>';
    }).join('');
  }

  window.mountWeatherShowcase = function mountWeatherShowcase(container, initialScene = 'soleil') {
    const root = document.createElement('div');
    root.className = 'wx-exhibit';
    root.dataset.weather = 'soleil';
    root.innerHTML = `
      <div class="wx-stage">
        <div class="wx-images" aria-hidden="true">
          <img class="wx-image wx-image--soleil" src="weather-sun.webp" alt="">
          <img class="wx-image wx-image--nuages" src="weather-cloud.webp" alt="">
          <img class="wx-image wx-image--nuit" src="weather-night.webp" alt="">
          <i class="wx-reflection"></i>
          <div class="wx-rain">${rainMarkup()}</div>
        </div>
        <div class="wx-stage-head">
          <div class="wx-place"><span>Lac Léman</span><h3>Thonon-les-Bains</h3></div>
          <span class="wx-sim">Scénario simulé</span>
        </div>
        <div class="wx-reading">
          <div class="wx-temperature"><span data-wx="temperature"></span><span class="wx-degree">°C</span></div>
          <p class="wx-condition" data-wx="condition"></p>
          <div class="wx-summary"><p class="wx-range"><span><span aria-hidden="true">↑ </span><span class="wx-sr">Maximum </span><span data-wx="high"></span></span><span><span aria-hidden="true">↓ </span><span class="wx-sr">Minimum </span><span data-wx="low"></span></span></p><p class="wx-feels" data-wx="feels"></p></div>
        </div>
      </div>
      <div class="wx-panel">
        <div class="wx-switch" role="group" aria-label="Choisir une ambiance météo">
          ${Object.entries(scenes).map(([key, data]) => '<button type="button" data-wx-choice="' + key + '" aria-pressed="' + (key === 'soleil') + '">' + icon(key === 'averses' ? 'pluie' : key) + '<span>' + data.label + '</span></button>').join('')}
        </div>
        <dl class="wx-metrics">
          <div><dt>${icon('vent')}Vent</dt><dd data-wx="wind"></dd></div>
          <div><dt>${icon('eau')}Humidité</dt><dd data-wx="humidity"></dd></div>
          <div><dt>${icon('pluie')}Risque de pluie</dt><dd data-wx="rain"></dd></div>
        </dl>
      </div>
      <span class="wx-sr" role="status" aria-live="polite"></span>`;

    const readouts = Object.fromEntries([...root.querySelectorAll('[data-wx]')].map(el => [el.dataset.wx, el]));
    const buttons = [...root.querySelectorAll('[data-wx-choice]')];
    const status = root.querySelector('[role="status"]');
    function selectScene(key, announce) {
      const scene = scenes[key];
      root.dataset.weather = key;
      buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.wxChoice === key)));
      readouts.temperature.textContent = scene.temperature;
      readouts.high.textContent = scene.high + '°';
      readouts.low.textContent = scene.low + '°';
      readouts.condition.textContent = scene.condition;
      readouts.feels.textContent = scene.time + ' · Ressenti ' + scene.feels + ' °C';
      readouts.wind.textContent = scene.wind + ' km/h';
      readouts.humidity.textContent = scene.humidity + ' %';
      readouts.rain.textContent = scene.rain + ' %';
      if (announce) status.textContent = 'Scénario ' + scene.label + '. ' + scene.condition + ', ' + scene.temperature + ' degrés.';
    }
    function onSelect(event) {
      const button = event.target.closest('[data-wx-choice]');
      if (button && root.contains(button)) selectScene(button.dataset.wxChoice, true);
    }
    selectScene(Object.hasOwn(scenes, initialScene) ? initialScene : 'soleil', false);
    root.addEventListener('click', onSelect);
    container.appendChild(root);
    return () => { root.removeEventListener('click', onSelect); root.remove(); };
  };
})();

