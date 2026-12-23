// Keep the game's own buttons and handlers, including controls added during boot.
(() => {
  const header = document.querySelector('main > header');
  const nav = header?.querySelector('nav');
  if (!nav) return;

  function install() {
    const compact = matchMedia('(max-width: 740px)');
    const extra = [...nav.querySelectorAll('#quests, #sound, #fullscreen, #fullscreenMessage, #saves')];
    const slots = extra.map(() => document.createComment('tool'));
    const menu = document.createElement('div');
    menu.id = 'academy-more';
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.id = 'academy-toggle';
    toggle.setAttribute('aria-controls', menu.id);

    function expand(open) {
      menu.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? '收起 ▴' : '更多 ▾';
    }
    function layout() {
      expand(false);
      if (compact.matches) {
        extra.forEach((node, i) => node.replaceWith(slots[i]));
        menu.append(...extra);
        nav.append(toggle, menu);
      } else {
        slots.forEach((slot, i) => slot.replaceWith(extra[i]));
        toggle.remove();
        menu.remove();
      }
    }
    toggle.onclick = () => expand(menu.hidden);
    function dismiss(event) {
      if (menu.hidden || menu.contains(event.target) || toggle.contains(event.target)) return;
      // A game dialog should return focus to the button that launched it.
      if (!event.target.closest('dialog')) expand(false);
    }
    document.addEventListener('click', dismiss);
    document.addEventListener('focusin', dismiss);
    nav.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !menu.hidden) {
        expand(false);
        toggle.focus();
      }
    });
    compact.addEventListener('change', layout);
    layout();
  }

  if (nav.querySelector('#help')) install();
  else {
    const observer = new MutationObserver(() => {
      if (!nav.querySelector('#help')) return;
      observer.disconnect();
      install();
    });
    observer.observe(nav, {childList: true});
  }
})();
