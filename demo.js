(() => {
  "use strict";

  function createPulse(root) {
    const levels = Array.from({length: 28}, (_, index) =>
      '<i style="--pd-level:' + (12 + (Math.sin(index * 0.6) ** 2) * 40 + (Math.cos(index * 1.8) ** 2) * 46).toFixed(1) + '%;--pd-delay:-' + (index * 0.17).toFixed(2) + 's"></i>'
    ).join("");
    root.innerHTML = `
      <div class="pd-instrument pd-deck">
        <div class="pd-deck-screen">
          <div class="pd-readout"><span class="pd-lcd-dot"></span><span data-pd-state aria-live="polite">En pause</span></div>
          <div class="pd-wave" aria-hidden="true">${levels}</div>
          <div class="pd-sequencer" aria-hidden="true">${"<i></i>".repeat(8)}</div>
        </div>
        <div class="pd-controls pd-audio-controls">
          <button class="pd-play" type="button" aria-pressed="false"><span aria-hidden="true">▶</span> <span data-pd-play-label>Lire la boucle</span></button>
          <label class="pd-tempo">Tempo <output>108 BPM</output><input type="range" min="72" max="152" step="1" value="108" aria-label="Tempo en battements par minute"></label>
        </div>
      </div>`;
    const deck = root.querySelector(".pd-deck");
    const button = root.querySelector(".pd-play");
    const label = root.querySelector("[data-pd-play-label]");
    const state = root.querySelector("[data-pd-state]");
    const slider = root.querySelector("input");
    const steps = Array.from(root.querySelectorAll(".pd-sequencer i"));
    let audio, output, noise, interval, nextTime, running = false, step = 0, version = 0;
    const flashes = new Set();

    function tone(type, startFrequency, endFrequency, time, duration, volume) {
      const oscillator = audio.createOscillator();
      const envelope = audio.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(startFrequency, time);
      oscillator.frequency.exponentialRampToValueAtTime(endFrequency, time + duration);
      envelope.gain.setValueAtTime(0.0001, time);
      envelope.gain.exponentialRampToValueAtTime(volume, time + 0.004);
      envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
      oscillator.connect(envelope).connect(output);
      oscillator.start(time);
      oscillator.stop(time + duration + 0.01);
    }

    function hiss(time, duration, volume, frequency) {
      const source = audio.createBufferSource();
      const filter = audio.createBiquadFilter();
      const envelope = audio.createGain();
      source.buffer = noise;
      filter.type = "highpass";
      filter.frequency.value = frequency;
      envelope.gain.setValueAtTime(volume, time);
      envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
      source.connect(filter).connect(envelope).connect(output);
      source.start(time);
      source.stop(time + duration);
    }

    function schedule() {
      if (!running || !audio) return;
      if (nextTime < audio.currentTime) nextTime = audio.currentTime + 0.01;
      while (nextTime < audio.currentTime + 0.12) {
        const position = step % 8;
        if (position === 0 || position === 4 || position === 7) {
          tone("sine", 125, 46, nextTime, 0.16, 0.68);
        }
        if (position === 2 || position === 6) hiss(nextTime, 0.12, 0.34, 1300);
        hiss(nextTime, position % 2 ? 0.07 : 0.035, position % 2 ? 0.13 : 0.08, 6600);
        if (position % 2 === 0) tone("triangle", [65.41, 77.78, 58.27, 51.91][position / 2], 49, nextTime, 0.21, 0.19);
        const timer = setTimeout(() => {
          flashes.delete(timer);
          if (running) steps.forEach((marker, i) => marker.classList.toggle("pd-current", i === position));
        }, Math.max(0, (nextTime - audio.currentTime) * 1000));
        flashes.add(timer);
        step += 1;
        nextTime += 30 / Number(slider.value);
      }
    }

    function stop() {
      version += 1;
      running = false;
      clearInterval(interval);
      flashes.forEach(clearTimeout);
      flashes.clear();
      if (audio && audio.state !== "closed") {
        output?.disconnect();
        audio.close().catch(() => {});
      }
      audio = output = noise = null;
      steps.forEach(marker => marker.classList.remove("pd-current"));
      deck.classList.remove("pd-playing");
      button.setAttribute("aria-pressed", "false");
      button.firstElementChild.textContent = "▶";
      label.textContent = "Lire la boucle";
      state.textContent = "En pause";
    }

    button.addEventListener("click", async () => {
      if (audio) { stop(); return; }
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) { state.textContent = "Audio indisponible dans ce navigateur"; return; }
      const attempt = ++version;
      try {
        audio = new Audio();
        output = audio.createGain();
        output.gain.value = 0.42;
        output.connect(audio.destination);
        noise = audio.createBuffer(1, Math.ceil(audio.sampleRate * 0.2), audio.sampleRate);
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
        await audio.resume();
        if (attempt !== version) return;
        running = true;
        step = 0;
        nextTime = audio.currentTime + 0.02;
        schedule();
        interval = setInterval(schedule, 35);
        deck.classList.add("pd-playing");
        button.setAttribute("aria-pressed", "true");
        button.firstElementChild.textContent = "Ⅱ";
        label.textContent = "Mettre en pause";
        state.textContent = "En lecture";
      } catch {
        if (attempt === version) { stop(); state.textContent = "La lecture audio est indisponible"; }
      }
    });
    slider.addEventListener("input", () => {
      root.querySelector("output").textContent = slider.value + " BPM";
      slider.setAttribute("aria-valuetext", slider.value + " battements par minute");
      deck.style.setProperty("--pd-speed", (60 / Number(slider.value)).toFixed(3) + "s");
    });
    return stop;
  }

  function createClock(root) {
    const ticks = Array.from({length: 60}, (_, index) =>
      '<line x1="100" y1="12" x2="100" y2="' + (index % 5 === 0 ? 20 : 16) +
      '" transform="rotate(' + (index * 6) + ' 100 100)" stroke-width="' + (index % 5 === 0 ? 1.5 : 0.7) + '"/>'
    ).join("");
    const roman = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"].map((numeral, i) => {
      const angle = i * Math.PI / 6;
      return '<text x="' + (100 + Math.sin(angle) * 70).toFixed(2) + '" y="' + (100 - Math.cos(angle) * 70 + 4).toFixed(2) + '">' + numeral + '</text>';
    }).join("");
    root.innerHTML = `
      <div class="pd-instrument pd-clock" data-face="ivoire">
        <div class="pd-clock-stage"><svg viewBox="0 0 200 200" class="pd-dial" aria-hidden="true">
          <circle class="pd-face" cx="100" cy="100" r="98"/><circle class="pd-ring" cx="100" cy="100" r="91"/>
          <g class="pd-ticks">${ticks}</g><g class="pd-hours">${roman}</g>
          <path class="pd-hour-hand" d="M98 106 L97 87 L100 53 L103 87 L102 106Z"/>
          <path class="pd-minute-hand" d="M98.5 108 L98 86 L100 29 L102 86 L101.5 108Z"/>
          <line class="pd-second-hand" x1="100" y1="114" x2="100" y2="20"/><circle class="pd-pivot" cx="100" cy="100" r="3.3"/>
        </svg><div class="pd-digital"><span>Heure locale</span><time></time></div></div>
        <div class="pd-controls pd-clock-controls"><div class="pd-swatch-row" role="group" aria-label="Couleur du cadran">
          <button type="button" class="pd-swatch" data-face-choice="ivoire" aria-label="Cadran ivoire" title="Ivoire" aria-pressed="true"></button>
          <button type="button" class="pd-swatch" data-face-choice="sauge" aria-label="Cadran sauge" title="Sauge" aria-pressed="false"></button>
          <button type="button" class="pd-swatch" data-face-choice="ardoise" aria-label="Cadran ardoise" title="Ardoise" aria-pressed="false"></button>
        </div><label class="pd-check"><input type="checkbox" checked> Trotteuse</label></div>
      </div>`;
    const clock = root.querySelector(".pd-clock");
    const time = root.querySelector("time");
    const hands = ["hour", "minute", "second"].map(which => root.querySelector(".pd-" + which + "-hand"));
    const check = root.querySelector("input");
    const format = new Intl.DateTimeFormat("fr-FR", {hour:"2-digit", minute:"2-digit", hourCycle:"h23"});
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame, lastSample = -Infinity, lastMinute;
    function render(stamp) {
      if (stamp - lastSample >= (reduceMotion.matches ? 250 : 32)) {
        lastSample = stamp;
        const now = new Date();
        const sec = now.getSeconds() + (reduceMotion.matches ? 0 : now.getMilliseconds()/1000);
        const min = now.getMinutes() + sec/60;
        const angles = [(now.getHours()%12 + min/60)*30, min*6, sec*6];
        hands.forEach((hand, i) => hand.setAttribute("transform", "rotate(" + angles[i] + " 100 100)"));
        const display = format.format(now);
        if (display !== lastMinute) {
          lastMinute = display;
          time.textContent = display;
          time.dateTime = display;
        }
      }
      frame = requestAnimationFrame(render);
    }
    root.querySelectorAll(".pd-swatch").forEach(swatch => swatch.addEventListener("click", () => {
      clock.dataset.face = swatch.dataset.faceChoice;
      root.querySelectorAll(".pd-swatch").forEach(option => option.setAttribute("aria-pressed", String(option === swatch)));
    }));
    check.addEventListener("change", () => { hands[2].style.display = check.checked ? "" : "none"; });
    render(performance.now());
    return () => cancelAnimationFrame(frame);
  }

  function createWeather(root) {
    root.innerHTML = `
      <div class="pd-instrument pd-weather" data-scene="soleil">
        <div class="pd-sky" aria-hidden="true">
          <div class="pd-stars"></div><div class="pd-orb"></div>
          <div class="pd-cloud pd-cloud-far"></div><div class="pd-cloud pd-cloud-near"></div>
          <div class="pd-mountain pd-peak-back"></div><div class="pd-mountain pd-peak-front"></div><div class="pd-lake"></div>
        </div>
        <div class="pd-controls pd-weather-controls" role="group" aria-label="Ambiance météo simulée">
         <button type="button" data-pd-scene="soleil" aria-pressed="true">Soleil</button>
         <button type="button" data-pd-scene="nuages" aria-pressed="false">Nuages</button>
         <button type="button" data-pd-scene="nuit" aria-pressed="false">Nuit</button>
        </div>
      </div>`;
    const scene = root.querySelector(".pd-weather");
    const options = Array.from(root.querySelectorAll("button"));
    options.forEach(option => option.addEventListener("click", () => {
      scene.dataset.scene = option.dataset.pdScene;
      options.forEach(item => item.setAttribute("aria-pressed", String(item === option)));
    }));
    return () => {};
  }

  const builders = {pulse: createPulse, cadran: createClock, meteo: createWeather};
  window.mountDemo = (key, container) => {
    if (!Object.hasOwn(builders, key)) return () => {};
    const root = document.createElement("div");
    root.className = "pd-demo";
    container.appendChild(root);
    const dispose = builders[key](root);
    return () => { dispose(); root.remove(); };
  };
})();
