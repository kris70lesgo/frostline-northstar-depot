const ui = '/assets/ui/stylized';
export const menuIcon = (name: string, folder = 'System') => `${ui}/Icons/Flat/${folder}/T_Icon_${name}.png`;
const icon = (name: string, folder?: string) => `<img src="${menuIcon(name,folder)}" alt="" class="front-icon" />`;

export const menuMarkup = `
<header class="front-header" id="topbar">
  <a class="front-brand" href="#play" aria-label="Frostline home" data-menu-view="play"><span class="front-emblem">F<span></span></span><span>FROSTLINE<small>NORTHSTAR DEPOT</small></span></a>
  <nav class="front-nav" aria-label="Main menu">
    <button class="front-nav-item active" data-menu-view="play" aria-current="page">${icon('Sys_Home')}<span>PLAY</span></button>
    <button class="front-nav-item" data-menu-view="arsenal">${icon('HudWeapons_AssaultRifle','HUD_Weapons')}<span>LOADOUT</span></button>
    <button class="front-nav-item" data-menu-view="maps"><span>MAPS</span></button>
    <button class="front-nav-item" data-open-menu="controls">${icon('Flat_Sys_Info')}<span>CONTROLS</span></button>
  </nav>
  <div class="front-header-tools"><span class="front-server"><i></i><span id="menu-server">READY TO PLAY</span></span>
    <button class="front-tool" id="sound-toggle" aria-label="Toggle sound" aria-pressed="false"><span class="front-sound-on">♫</span><span class="front-sound-off">♪</span></button>
    <button class="front-tool" data-open-menu="settings" aria-label="Settings">${icon('Sys_Settings')}</button>
    <span class="operator-tag front-operator"><span class="front-avatar">A</span><span><b>ARCTIC-01</b><small>OPERATOR</small></span></span>
  </div>
</header>
<main class="front-lobby" id="lobby" data-view="play">
  <div class="front-backdrop" aria-hidden="true"></div>
  <div class="front-content">
    <section class="front-play" id="play" aria-label="Play">
      <div class="front-hero"><div class="front-kicker"><span></span> THE NEXT ROUND IS YOURS</div>
        <h1>HOLD YOUR<br><em>GROUND.</em></h1>
        <p>Gear up. Drop in. Own the depot.<br>A fast firefight is always one click away.</p>
        <div class="front-hero-tags"><span>FREE-FOR-ALL</span><i></i><span>20 ELIMINATIONS TO WIN</span></div>
      </div>
      <aside class="front-map" id="brief" aria-label="Current map">
        <div class="front-map-heading"><span class="front-kicker">YOUR BATTLEGROUND</span><span class="front-map-number">01</span></div>
        <div class="front-map-art"><svg class="briefing-map-svg" viewBox="-32 -32 64 64" role="img" aria-label="Northstar Depot overhead map"><rect x="-31.5" y="-31.5" width="63" height="63" class="briefing-map-boundary"/><g class="briefing-map-grid"><path d="M-16-32V32M0-32V32M16-32V32M-32-16H32M-32 0H32M-32 16H32"/></g><g id="briefing-cover"></g><text x="-26" y="-25" class="briefing-region">NORTH WALK</text><text x="-7" y="2" class="briefing-center">DEPOT</text><text x="-26" y="27" class="briefing-region">SOUTH YARD</text><circle cx="0" cy="27" r="1.5" class="briefing-spawn"/></svg><span>TACTICAL OVERVIEW</span></div>
        <h2>NORTHSTAR DEPOT</h2><p>Close quarters. Long sightlines.<br>Make every rotation count.</p>
        <div class="front-map-stats"><span><b>08:00</b>ROUND TIME</span><span><b>8</b>MAX PLAYERS</span></div>
      </aside>
      <div class="front-queue-zone"><div class="front-section-heading"><h2>CHOOSE YOUR FIGHT</h2><label>CALLSIGN<input id="callsign" maxlength="16" value="ARCTIC-01" autocomplete="off" spellcheck="false" aria-label="Callsign" /></label></div>
        <div class="front-queues">
          <article class="front-queue front-solo"><div class="front-queue-top">${icon('Mode_Survival','GameModes')}<span>SOLO WARM-UP<small>NO WAITING. JUST PLAY.</small></span><span class="front-queue-index">01</span></div>
            <h3>INSTANT PLAY</h3><p>Find your rhythm against six bots.</p>
            <div class="front-queue-meta"><span>YOU + 6 BOTS</span><button id="range-button">SHOOTING RANGE ↗</button></div>
            <button class="front-action front-confirm" id="deploy-button">${icon('Sys_Play')}<span>DROP IN</span><kbd>ENTER</kbd></button>
          </article>
          <article class="front-queue front-multi"><div class="front-queue-top">${icon('Mode_TeamDeathmatch','GameModes')}<span>PLAY TOGETHER<small>YOUR FRIENDS. YOUR ROOM.</small></span><span class="front-queue-index">02</span></div>
            <h3>MULTIPLAYER</h3><p>Use the same code to meet in the arena.</p>
            <div class="front-room"><label for="room-code">ROOM CODE</label><input id="room-code" maxlength="12" value="PUBLIC" autocomplete="off" spellcheck="false" /><button id="new-room" aria-label="Generate new room code" title="Generate a new room code">NEW CODE ↗</button></div>
            <button class="front-action front-cancel" id="training-button">${icon('Sys_Play')}<span>HOST / JOIN ROOM</span><span>↗</span></button>
          </article>
        </div>
        <div class="front-queue-foot"><span class="front-ready" id="asset-progress">PREPARING ASSETS…</span><span>FIRST PLAYER CREATES THE ROOM · SHARE THE CODE TO INVITE</span></div>
      </div>
      <button class="front-loadout-summary" data-menu-view="arsenal"><span class="front-summary-symbol">${icon('HudWeapons_AssaultRifle','HUD_Weapons')}</span><span><small>YOUR LOADOUT</small><b id="menu-loadout-summary">M8 RIFLE <i>+</i> M8 PISTOL</b></span><span class="front-summary-edit">CUSTOMIZE <b>↗</b></span></button>
    </section>
    <section class="front-arsenal" id="loadout" aria-label="Weapon loadout" hidden>
      <div class="front-arsenal-heading"><div><div class="front-kicker">BUILT FOR YOUR PLAYSTYLE</div><h1>YOUR <em>LOADOUT.</em></h1><p>Choose a primary and a sidearm. Make them count.</p></div><button class="front-back" data-menu-view="play">← BACK TO PLAY</button></div>
      <div class="front-arsenal-body"><div class="front-arsenal-picker"><div class="arsenal-tabs" role="group" aria-label="Weapon slot"><button class="arsenal-tab active" data-slot="primary">01 &nbsp; PRIMARY</button><button class="arsenal-tab" data-slot="secondary">02 &nbsp; SIDEARM</button></div><div class="weapon-options" id="weapon-options"></div></div>
        <aside class="front-weapon-panel"><div class="front-kicker">READY FOR DEPLOYMENT</div><div class="weapon-detail" id="weapon-detail"></div><div class="front-weapon-note">A primary for the fight.<br>A sidearm for the finish.</div><div class="front-weapon-controls"><span><kbd>1</kbd> PRIMARY</span><span><kbd>2</kbd> SIDEARM</span><span><kbd>R</kbd> RELOAD</span></div><button class="front-action front-confirm" data-menu-view="play">${icon('Sys_Check')}<span>LOADOUT READY</span></button></aside>
      </div>
    </section>
    <section class="front-experiments" id="experimental-maps" hidden>
      <div class="front-arsenal-heading"><div><div class="front-kicker">CHOOSE YOUR BATTLEGROUND</div><h1>NEW <em>BATTLEFIELDS.</em></h1><p>Full free-for-all maps. Six bots or up to eight players, with routes to flank and room to fight.</p></div><button class="front-back" data-menu-view="play">← BACK TO PLAY</button></div>
      <div class="combat-room-options"><label for="combat-room">MULTIPLAYER ROOM CODE</label><input id="combat-room" maxlength="12" value="PUBLIC" spellcheck="false"/><button id="combat-new-room">NEW ROOM ↗</button><span>Choose the same map and room code as your friends.</span></div>
      <div class="front-experiment-cards">
        <article><div class="front-test-tag">NEW MAP · SCI-FI</div><img src="/assets/experimental/scifi-preview.webp" alt="Sci-fi asset pack preview; match layout differs" loading="lazy"/><h2>ORBITAL STATION</h2><p>Reactor rooms, a covered service tunnel and an eastern cargo route. Cross through the center or flank around its walls.</p><small>56 × 56 METERS · THREE ROUTES · FREE-FOR-ALL</small><div class="combat-queue-buttons"><button class="front-action front-confirm" data-experiment="scifi" data-queue="bots">PLAY WITH BOTS</button><button class="front-action front-cancel" data-experiment="scifi" data-queue="multi">MULTIPLAYER ↗</button></div></article>
        <article><div class="front-test-tag">NEW MAP · MEDIEVAL TOWN</div><div class="front-town-preview" aria-hidden="true">SLAVIC<br/>QUARTER<span>STREETS · COURTYARDS · MARKET PASSAGE</span></div><h2>SLAVIC QUARTER</h2><p>Wind between buildings, use the roofed market passage, and rotate through side streets and staggered courtyard cover.</p><small>56 × 56 METERS · MULTIPLE STREETS · FREE-FOR-ALL</small><div class="combat-queue-buttons"><button class="front-action front-confirm" data-experiment="town" data-queue="bots">PLAY WITH BOTS</button><button class="front-action front-cancel" data-experiment="town" data-queue="multi">MULTIPLAYER ↗</button></div></article>
      </div><p class="front-experiment-note">New maps are available here for playtesting. Northstar Depot remains the default arena. Every match has separated spawns, 8 minutes and a 20-elimination goal. Escape pauses and releases your mouse.</p>
    </section>
    <footer class="front-footer"><span>FROSTLINE <i>/</i> NORTHSTAR DEPOT</span><span>KEYBOARD + MOUSE RECOMMENDED</span><span>FREE-FOR-ALL <i>•</i> WEB EDITION</span></footer>
  </div>
</main>
<dialog class="front-dialog" id="menu-dialog" aria-labelledby="menu-dialog-title">
  <form method="dialog"><button class="front-dialog-close" aria-label="Close menu">${icon('Sys_Close')}</button></form>
  <div class="front-dialog-content" id="menu-settings"><div class="front-kicker">MAKE YOURSELF AT HOME</div><h2 id="menu-dialog-title">SETTINGS</h2><p>Your preferred view of the battlefield.</p><label class="front-setting-row">GRAPHICS QUALITY<select id="quality"><option value="auto">AUTO</option><option value="high">HIGH</option><option value="low">LOW</option></select></label><p class="front-setting-hint">Auto adjusts resolution to help keep the action smooth.</p><button class="front-setting-row front-audio-setting" id="menu-audio-setting"><span>GAME AUDIO</span><b id="menu-audio-state">ON</b></button></div>
  <div class="front-dialog-content" id="menu-controls" hidden><div class="front-kicker">GET A FEEL FOR IT</div><h2 id="menu-controls-title">KNOW YOUR CONTROLS</h2><p>Everything you need to hold your ground.</p><dl class="front-control-list"><div><dt><kbd>W A S D</kbd></dt><dd>Move</dd></div><div><dt><kbd>MOUSE</kbd></dt><dd>Look around</dd></div><div><dt><kbd>LMB</kbd> / <kbd>RMB</kbd></dt><dd>Fire / Aim</dd></div><div><dt><kbd>SHIFT</kbd> / <kbd>SPACE</kbd></dt><dd>Sprint / Jump</dd></div><div><dt><kbd>1</kbd> / <kbd>2</kbd></dt><dd>Switch weapons</dd></div><div><dt><kbd>R</kbd> / <kbd>ESC</kbd></dt><dd>Reload / Pause</dd></div><div><dt><kbd>TAB</kbd> / <kbd>M</kbd></dt><dd>Scoreboard / Expand map</dd></div></dl></div>
  <form method="dialog"><button class="front-action front-confirm front-dialog-done">GOT IT</button></form>
</dialog>`;

/** Menu navigation only; match controls and the in-game HUD stay in main.ts. */
export function setupMenu() {
  const lobby = document.querySelector<HTMLElement>('#lobby')!;
  const play = document.querySelector<HTMLElement>('#play')!;
  const arsenal = document.querySelector<HTMLElement>('#loadout')!;
  const maps = document.querySelector<HTMLElement>('#experimental-maps')!;
  const dialog = document.querySelector<HTMLDialogElement>('#menu-dialog')!;
  document.querySelectorAll<HTMLElement>('[data-menu-view]').forEach(button => button.addEventListener('click',event => {
    event.preventDefault();
    const view = button.dataset.menuView === 'maps' ? 'maps' : button.dataset.menuView === 'arsenal' ? 'arsenal' : 'play';
    lobby.dataset.view = view;play.hidden = view !== 'play';arsenal.hidden = view !== 'arsenal';maps.hidden = view !== 'maps';
    document.querySelectorAll<HTMLElement>('.front-nav-item[data-menu-view]').forEach(item => {
      item.classList.toggle('active',item.dataset.menuView === view);
      if (item.dataset.menuView === view) item.setAttribute('aria-current','page'); else item.removeAttribute('aria-current');
    });
    lobby.scrollTop = 0;
    if(view==='maps')(document.querySelector('#combat-room') as HTMLInputElement).value=(document.querySelector('#room-code') as HTMLInputElement).value;
  }));
  document.querySelectorAll<HTMLElement>('[data-open-menu]').forEach(button => button.addEventListener('click',() => {
    const controls = button.dataset.openMenu === 'controls';
    document.querySelector<HTMLElement>('#menu-controls')!.hidden = !controls;
    document.querySelector<HTMLElement>('#menu-settings')!.hidden = controls;
    dialog.setAttribute('aria-labelledby',controls?'menu-controls-title':'menu-dialog-title');
    dialog.showModal();
  }));
  dialog.addEventListener('click',event => {
    if (event.target === dialog) {
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    }
  });
  document.querySelector('#menu-audio-setting')!.addEventListener('click',() => (document.querySelector('#sound-toggle') as HTMLButtonElement).click());
  const homeRoom=document.querySelector<HTMLInputElement>('#room-code')!,mapRoom=document.querySelector<HTMLInputElement>('#combat-room')!;
  mapRoom.addEventListener('input',()=>{homeRoom.value=mapRoom.value;});
  homeRoom.addEventListener('input',()=>{mapRoom.value=homeRoom.value;});
  document.querySelector('#combat-new-room')!.addEventListener('click',()=>{(document.querySelector('#new-room') as HTMLButtonElement).click();mapRoom.value=homeRoom.value;});
  document.querySelector('#callsign')!.addEventListener('input',event => {
    const value = (event.target as HTMLInputElement).value;
    document.querySelector('.operator-tag b')!.textContent = value || 'ARCTIC-01';
    document.querySelector('.front-avatar')!.textContent = (value[0] || 'A').toUpperCase();
  });
}
