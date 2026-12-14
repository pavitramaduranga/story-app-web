(() => {
  const gallery = document.querySelector('.screen-gallery');
  if (!gallery) return;

  const screens = [...gallery.querySelectorAll('.screen-link')];
  const controls = gallery.querySelector('.screen-controls');
  const position = controls.querySelector('[role="status"]');
  const dialog = gallery.querySelector('dialog');
  let current = 0;

  function show(index) {
    current = (index + screens.length) % screens.length;
    screens.forEach((screen, i) => { screen.hidden = i !== current; });
    position.textContent = `${current + 1} of ${screens.length}`;
    position.setAttribute('aria-label', `${position.textContent}, ${screens[current].querySelector('img').alt}`);
  }

  controls.querySelectorAll('button').forEach(button => {
    button.addEventListener('click', () => show(current + Number(button.dataset.step)));
  });
  show(0);
  controls.hidden = false;

  // Keep the original image links usable without native dialog support.
  if (!dialog.showModal) return;
  const enlarged = dialog.querySelector('img');
  screens.forEach(screen => {
    screen.setAttribute('aria-haspopup', 'dialog');
    screen.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      enlarged.src = screen.href;
      enlarged.alt = screen.querySelector('img').alt;
      dialog.showModal();
      dialog.scrollTop = 0;
    });
  });
})();
