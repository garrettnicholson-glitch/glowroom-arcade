// Keeps a game page exactly as tall as the part of the screen you can see. Phones (Pixels especially) can report the
// wrong height when the app opens, comes back from the background, rotates or closes the keyboard, so it re-measures each time.
(() => {
  const fit = () => {
    const v = window.visualViewport; let h = window.innerHeight;
    if (v) { const seen = v.height * v.scale; if (seen > h * .75) h = Math.min(h, seen) } // much shorter means the keyboard is up: leave the game alone
    document.body.style.setProperty('--seen', Math.floor(h) + 'px');
  };
  const soon = () => { fit(); for (const ms of [120, 400, 1200]) setTimeout(fit, ms) };
  for (const e of ['resize', 'orientationchange', 'pageshow', 'focus']) addEventListener(e, soon);
  document.addEventListener('visibilitychange', soon); if (window.visualViewport) visualViewport.addEventListener('resize', soon);
  if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', soon);
  soon();
})();
