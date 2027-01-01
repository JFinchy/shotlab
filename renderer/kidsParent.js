/**
 * Kids Zone parent panel (the drawer over the 3D stage): what a parent needs at a glance, with big targets,
 * and everything else under "More". It only rearranges the page app.js has just rendered: nodes are moved,
 * so their handlers stay.
 */
(function (root) {
  'use strict';

  let moreOpen = false;

  function make(tag, className, parent, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    if (parent) parent.appendChild(node);
    return node;
  }

  function tidy(ov) {
    const shell = ov?.querySelector('.kz-shell');
    if (!shell || shell.querySelector('.kzp-glance')) return;
    const take = (parent, selector) => shell.querySelectorAll(selector).forEach((n) => parent.appendChild(n));

    const glance = make('div', 'kzp-glance', null);
    const head = make('div', 'kzp-row kzp-head', glance);
    take(head, '#kz-btn-close-drawer, #kz-btn-exit');

    // Who is up: one big button each, pressing the matching button in the team list.
    const who = make('div', 'kzp-who', glance);
    shell.querySelectorAll('.kz-player-pill').forEach((pill) => {
      const source = pill.querySelector('[data-kz-turn], [data-kz-adult-up]');
      const name = pill.querySelector('[data-kz-kid-name]')?.value || 'Player';
      const up = pill.classList.contains('up');
      const b = make('button', `kzp-face${up ? ' up' : ''}`, who);
      b.type = 'button';
      make('strong', '', b, name);
      make('span', '', b, up ? 'Up now' : source?.hasAttribute('data-kz-adult-up') ? 'Putting?' : 'Tap for turn');
      b.onclick = () => source?.click();
    });

    take(glance, '.kz-big-btns');
    const toggles = make('div', 'kzp-row kzp-toggles', glance);
    shell.querySelectorAll('#kz-chk-sound, #kz-chk-voice').forEach((box) => toggles.appendChild(box.closest('label')));
    take(toggles, '#kz-btn-safety-tog');
    shell.querySelectorAll('[data-kz-safe]').length && take(glance, '.kz-safe-row');

    const coach = shell.querySelector('.kz-coach');
    const detail = [];
    if (coach) {
      coach.querySelectorAll('.kz-coach-pick, .kz-coach-line, .kz-shelf-title, .kz-shelf-row').forEach((n) => detail.push(n));
      glance.appendChild(coach);
    }

    const more = make('details', 'kzp-more', null);
    more.open = moreOpen;
    more.addEventListener('toggle', () => { moreOpen = more.open; });
    make('summary', '', more, 'More: players, games, plan, badges and tips');
    if (detail.length) {
      const card = make('div', 'kz-card', more);
      make('span', 'kicker', card, 'COACHING DETAIL');
      detail.forEach((n) => card.appendChild(n));
    }
    // Whatever is left of the page, in its old order (the header's title stays on top).
    [...shell.children].filter((n) => !n.classList.contains('kz-header')).forEach((n) => more.appendChild(n));
    shell.append(glance, more);
  }

  root.ShotLabKidsParent = { tidy };
})(window);
