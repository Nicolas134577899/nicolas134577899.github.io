(() => {
  'use strict';

  const projects = {
    pulse: {
      title: 'Pulse Deck',
      type: 'Audio',
      intro: 'Lance une boucle, regarde tourner le disque et écoute ce qui change quand tu touches au tempo ou à l’écho.',
      mount: window.mountDeckShowcase,
      views: [
        { label: 'Platine', image: 'pulse-ecran-original.webp?v=bras-retouche', alt: 'Platine Pulse Deck sur Android. Le bras métallique relie le pivot à la cellule posée sur le disque.', caption: 'Pulse Deck sur Android · capture d’octobre 2026, retouchée pour présenter le bras de lecture.' },
        { label: 'Effets', image: 'pulse-effets-originaux.webp', alt: 'Commandes Beatgrid, Steel et Gate, avec quatre boutons de gate et la durée en temps.', caption: 'Détail de l’interface d’origine · Beatgrid, Steel et Gate.' }
      ],
      heading: 'Mixer sur un téléphone',
      notes: [
        'Sur Pulse Deck, les platines A et B, le tempo et les effets se partagent un écran de téléphone. Le disque et les commandes de lecture donnent des repères même quand les réglages se multiplient.',
        'Pour cette démo web, deux boucles permettent de faire un premier essai immédiatement. Lance la lecture, change de boucle, puis écoute l’effet de l’écho.'
      ]
    },
    cadran: {
      title: 'Cadran ancien',
      type: 'Horlogerie',
      intro: 'Observe les aiguilles à l’heure de ton appareil. Change la finition du cadran, puis compare les mouvements de la trotteuse.',
      mount: window.mountClockShowcase,
      views: [
        { label: 'Finitions', image: 'cadran-edition-originale.webp', alt: 'Planche d’origine comparant le cadran ivoire et le cadran transparent, avec les couleurs des graduations, du nom et de la ville.', caption: 'Planche de personnalisation de Cadran ancien · version 1.8.' },
        { label: 'Cadran ivoire', image: 'cadran-montre-originale.webp', alt: 'Cadran ivoire cerclé d’or, signé Stelian, à chiffres romains.', caption: 'Rendu d’origine du cadran ivoire · version 1.3.' }
      ],
      heading: 'Lire l’heure d’un coup d’œil',
      notes: [
        'Le projet est parti d’un cadran à chiffres romains. Je voulais pouvoir distinguer la grande aiguille de la petite et choisir une couleur de fond qui les fasse ressortir.',
        'Dans la version web, tu peux observer la seconde sur plusieurs finitions. L’heure est celle de ton appareil.'
      ]
    },
    meteo: {
      title: 'Météo animée',
      type: 'Météo',
      intro: 'Regarde les averses tomber sur le lac, puis choisis une éclaircie ou une nuit étoilée. La lumière et les mesures changent avec le ciel.',
      mount: window.mountWeatherShowcase,
      views: [
        { label: 'Widget Android', image: 'meteo-widget-original.webp', alt: 'Widget Android bleu à écriture manuscrite, avec une icône de pluie, 10 degrés et le nom de Thonon-les-Bains.', caption: 'Widget sur l’écran d’accueil Android · averses à Thonon-les-Bains, novembre 2026.' }
      ],
      heading: 'Du widget au paysage',
      notes: [
        'Sur mon écran d’accueil, le widget réunit la température, le temps qu’il fait et la ville. Sur cette capture, l’icône de pluie et l’écriture manuscrite restent lisibles à côté des 10 degrés.',
        'Pour le portfolio, le paysage prend toute la largeur. Les scénarios permettent de comparer ensemble la lumière, la température, le vent et l’humidité.'
      ]
    }
  };
  const keys = Object.keys(projects);
  const dialog = document.querySelector('#project-dialog');
  const host = document.querySelector('#demo-host');
  const origin = document.querySelector('#origin-panel');
  const demoPanel = document.querySelector('#demo-panel');
  const title = document.querySelector('#detail-title');
  const tabs = [...document.querySelectorAll('.experience-views [role="tab"]')];
  const next = document.querySelector('#next-project');
  let activeKey;
  let dispose;
  let opener;

  function clearDemo() {
    dispose?.();
    dispose = undefined;
    host.replaceChildren();
  }

  function renderOrigin(project) {
    if (origin.hasChildNodes()) return;
    const story = document.createElement('article');
    story.className = 'source-story';
    story.innerHTML = '<figure class="source-figure"><div class="source-frame"><img></div><figcaption></figcaption></figure><div class="source-notes"><h3></h3></div>';
    const figure = story.querySelector('figure');
    const img = story.querySelector('img');
    const caption = story.querySelector('figcaption');
    let choices = [];
    function showImage(index) {
      const view = project.views[index];
      img.alt = view.alt;
      img.src = view.image;
      caption.textContent = view.caption;
      choices.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    }
    if (project.views.length > 1) {
      const selector = document.createElement('div');
      selector.className = 'source-picker';
      selector.setAttribute('role', 'group');
      selector.setAttribute('aria-label', 'Choisir un aperçu du projet d’origine');
      choices = project.views.map((view, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = view.label;
        button.addEventListener('click', () => showImage(i));
        selector.append(button);
        return button;
      });
      figure.prepend(selector);
    }
    showImage(0);
    story.querySelector('h3').textContent = project.heading;
    const notes = story.querySelector('.source-notes');
    project.notes.forEach(text => {
      const paragraph = document.createElement('p');
      paragraph.textContent = text;
      notes.append(paragraph);
    });
    if (activeKey === 'meteo') {
      const rain = document.createElement('button');
      rain.type = 'button';
      rain.className = 'source-try';
      rain.textContent = 'Essayer les averses →';
      rain.addEventListener('click', () => {
        selectView(0);
        const button = host.querySelector('[data-wx-choice="averses"]');
        button?.click();
        button?.focus();
      });
      notes.append(rain);
    }
    origin.append(story);
  }

  function selectView(index) {
    const project = projects[activeKey];
    const showOrigin = index === 1;
    const viewHash = '#' + activeKey + (showOrigin ? '/original' : '');
    if (location.hash !== viewHash) history.replaceState(history.state, '', viewHash);
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
    });
    demoPanel.hidden = showOrigin;
    origin.hidden = !showOrigin;
    if (showOrigin) {
      clearDemo();
      renderOrigin(project);
    } else if (!dispose) {
      dispose = project.mount(host);
    }
  }

  function syncProject() {
    const route = location.hash.slice(1).split('/');
    const key = route[0];
    const viewIndex = route[1] === 'original' ? 1 : 0;
    if (!Object.hasOwn(projects, key)) {
      if (!dialog.open) return;
      clearDemo();
      dialog.close();
      document.body.classList.remove('modal-open');
      activeKey = undefined;
      opener?.focus({preventScroll: true});
      opener = undefined;
      return;
    }
    if (key === activeKey && dialog.open) {
      if (tabs[viewIndex].getAttribute('aria-selected') !== 'true') selectView(viewIndex);
      return;
    }
    clearDemo();
    activeKey = key;
    const project = projects[key];
    title.textContent = project.title;
    document.querySelector('#detail-type').textContent = project.type + ' / Projet personnel';
    document.querySelector('#detail-copy').textContent = project.intro;
    const nextKey = keys[(keys.indexOf(key) + 1) % keys.length];
    next.href = document.querySelector('a[data-project="' + nextKey + '"]').hash;
    next.setAttribute('aria-label', 'Projet suivant : ' + projects[nextKey].title);
    dialog.dataset.project = key;
    origin.replaceChildren();
    if (!dialog.open) dialog.showModal();
    document.body.classList.add('modal-open');
    selectView(viewIndex);
    dialog.scrollTop = 0;
    title.focus({preventScroll: true});
  }

  function closeProject() {
    if (history.state?.portfolioProject) {
      history.back();
    } else {
      const card = document.querySelector('[data-project="' + activeKey + '"]');
      history.replaceState(null, '', '#projets');
      syncProject();
      card?.focus({preventScroll: true});
      card?.scrollIntoView({block: 'center', behavior: 'instant'});
    }
  }

  document.querySelectorAll('a[data-project]').forEach(link => link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    opener = link;
    history.pushState({portfolioProject: true}, '', link.hash);
    syncProject();
  }));

  next.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.replaceState(history.state, '', next.hash);
    syncProject();
  });

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectView(i));
    tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const index = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (i + 1) % tabs.length;
      selectView(index);
      tabs[index].focus();
    });
  });

  dialog.querySelector('.projects-back').addEventListener('click', closeProject);
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    closeProject();
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeProject();
  });
  window.addEventListener('hashchange', syncProject);
  window.addEventListener('popstate', syncProject);
  window.addEventListener('pagehide', () => {
    clearDemo();
    activeKey = undefined;
  });
  window.addEventListener('pageshow', syncProject);
  syncProject();
})();
