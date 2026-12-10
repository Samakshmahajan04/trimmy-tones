/* Install as an app: registers offline support and drives any [data-install] button.
   Android/Chrome: shows the system install prompt.
   iPhone/iPad Safari: no prompt exists, so the button explains Share > Add to Home Screen. */
if ('serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const buttons = [...document.querySelectorAll('[data-install]')];
let deferred = null;

const show = on => buttons.forEach(b => { b.hidden = !on; });
show(false);

if (!standalone) {
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; show(true); });
  if (ios) show(true);
}
addEventListener('appinstalled', () => { deferred = null; show(false); });

buttons.forEach(b => b.addEventListener('click', async () => {
  if (deferred) {
    deferred.prompt();
    await deferred.userChoice;
    deferred = null; show(false);
    return;
  }
  if (ios) {
    let tip = document.getElementById('installTip');
    if (!tip) {
      tip = document.createElement('div');
      tip.id = 'installTip'; tip.className = 'install-tip'; tip.setAttribute('role', 'dialog'); tip.setAttribute('aria-label', 'Add to Home Screen');
      tip.innerHTML = `<p><strong>Add Trimy Tomees to your Home Screen</strong></p>
        <ol><li>Tap the Share button <span aria-hidden="true">(square with an arrow)</span> in Safari.</li><li>Choose <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</li></ol>
        <button type="button">Got it</button>`;
      tip.querySelector('button').addEventListener('click', () => tip.remove());
      document.body.appendChild(tip);
    }
  }
}));
