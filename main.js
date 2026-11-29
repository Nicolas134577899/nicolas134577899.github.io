(() => {
  const details = {
    pulse: { title: 'Pulse Deck', type: 'Audio', tech: 'La Web Audio API synthétise la basse et les percussions dans le navigateur. Le tempo règle l’intervalle entre les notes.', copy: 'Comment mettre la commande essentielle sous le pouce ? Cette démo de ma platine isole le tempo. Lance la boucle, puis accélère ou ralentis le rythme pour entendre le changement.' },
    cadran: { title: 'Cadran ancien', type: 'Horlogerie', tech: 'Le cadran est dessiné en SVG. À chaque rafraîchissement, JavaScript recalcule l’angle des aiguilles à partir de l’heure locale.', copy: 'J’aime les cadrans à chiffres romains. Cette version web affiche l’heure de ton appareil. Choisis une couleur de fond et essaie l’affichage avec ou sans trotteuse.' },
    meteo: { title: 'Météo animée', type: 'Météo', tech: 'Le paysage est composé de formes CSS superposées. Changer d’ambiance modifie la palette du ciel, les nuages et la lumière.', copy: 'Pour mon widget météo, je voulais distinguer les ambiances au premier regard. Passe du soleil aux nuages, puis à la nuit dans cette simulation visuelle.' }
  };
  const dialog = document.querySelector('#project-dialog');
  const host = document.querySelector('#demo-host');
  const closeButton = dialog.querySelector('.close-dialog');
  let activeKey;
  let cleanup;
  let opener;

  function clearDemo() {
    if (cleanup) cleanup();
    cleanup = undefined;
    host.replaceChildren();
    activeKey = undefined;
  }

  function syncProject() {
    const key = location.hash.slice(1);
    if (!Object.hasOwn(details, key)) {
      if (dialog.open) dialog.close();
      clearDemo();
      document.body.classList.remove('modal-open');
      if (opener) opener.focus({ preventScroll: true });
      opener = undefined;
      return;
    }
    if (key === activeKey) return;
    clearDemo();
    const project = details[key];
    document.querySelector('#detail-title').textContent = project.title;
    document.querySelector('#detail-copy').textContent = project.copy;
    document.querySelector('#detail-tech').textContent = project.tech;
    document.querySelector('#detail-type').textContent = 'Démo web / ' + project.type;
    if (!dialog.open) dialog.showModal();
    document.body.classList.add('modal-open');
    cleanup = window.mountDemo(key, host);
    activeKey = key;
    dialog.scrollTop = 0;
    closeButton.focus({ preventScroll: true });
  }

  function leaveProject() {
    if (history.state?.portfolioProject) {
      history.back();
    } else {
      history.replaceState(null, '', '#projets');
      syncProject();
      document.querySelector('#projets').scrollIntoView();
    }
  }

  document.querySelectorAll('[data-project]').forEach(link => link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    opener = link;
    history.pushState({ portfolioProject: true }, '', link.hash);
    syncProject();
  }));
  closeButton.addEventListener('click', leaveProject);
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    leaveProject();
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) leaveProject();
  });
  window.addEventListener('hashchange', syncProject);
  window.addEventListener('popstate', syncProject);
  window.addEventListener('pagehide', clearDemo);
  window.addEventListener('pageshow', syncProject);
  syncProject();
})();
