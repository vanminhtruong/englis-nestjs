const asset = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22360%22 height=%22270%22%3E%3Cpath fill=%22%23494949%22 d=%22M0 0h360v270H0z%22/%3E%3C/svg%3E';

export function backgroundFixture(url, ...rest) {
  if (url.pathname === '/backgrounds/categories') {
    return [{ value: 'nature', label: 'Nature fixture', icon: '🌿' }];
  }
  const mine = url.pathname === '/backgrounds/mine/page';
  if (!mine && url.pathname !== '/backgrounds/page') return rest[0];
  const total = mine ? 24 : url.searchParams.has('category') ? 8 : 46;
  const page = Number(url.searchParams.get('page') || 1);
  const offset = (page - 1) * 21;
  return {
    page,
    pageCount: Math.ceil(total / 21),
    items: Array.from({ length: Math.max(0, Math.min(21, total - offset)) }, (_, i) => ({
      id: String(offset + i + 1),
      name: (mine ? 'Personal fixture ' : 'Preset fixture ') + (offset + i + 1),
      url: asset + '#original',
      ...(mine ? {} : { previewUrl: asset + '#preview', icon: '🖼️' }),
    })),
  };
}

export async function auditBackgroundPicker({ evaluate, pause, route, width }) {
  const trigger = route === '/vocabulary/by-date' ? '[data-date-group-background]' : 'button[title="Chọn nền"]';
  const isDate = route === '/vocabulary/by-date';
  const result = await evaluate(`(async () => {
    const wait = async (fn, ms = 5000) => {
      for (let i = 0; i < ms/25; i++) {
        const result = fn();
        if (result) return result;
        await new Promise(r => setTimeout(r,25));
      }
    };
    const frame = () => new Promise(r => requestAnimationFrame(r));
    const checks = {};
    const trigger = await wait(() => document.querySelector(${JSON.stringify(trigger)}),18000);
    if (!trigger) return { trigger: false, path: location.pathname };
    trigger.scrollIntoView({block: "center", behavior: "instant"});
    await frame();
    const root = document.documentElement;
    const locked = () => root.classList.contains('scroll-lock') && document.body.classList.contains('scroll-lock');
    checks.startsUnlocked = !locked();
    const shouldLock = ${width >= 768};
    checks.inputMode = matchMedia("(hover: hover) and (pointer: fine)").matches === shouldLock;
    trigger.click();
    const box = await wait(() => document.querySelector('.preset-background-scroll'));
    if (!box) return { opened: false };
    const panel = box.parentElement;
    checks.desktopScrollLock = locked() === shouldLock && (getComputedStyle(root).overflowY === 'hidden') === shouldLock;
    const spinner = () => !!panel.querySelector('.app-spinner');
    checks.initialLoading = !!await wait(spinner);
    const cards = () => [...box.querySelectorAll('button[aria-pressed]')];
    checks.sevenRows = !!await wait(() => cards().length === 21);
    if (!checks.sevenRows) return checks;
    checks.preview = cards().every(button => button.querySelector('img').getAttribute('src').endsWith('#preview'));
    const pager = panel.querySelector('nav.vocab-pager');
    const bounds = panel.getBoundingClientRect();
    checks.horizontalFit = bounds.left >= -1 && bounds.right <= innerWidth + 1;
    checks.pagerVisible = !!pager && pager.getBoundingClientRect().height > 0;
    checks.scrollArea = box.scrollHeight > box.clientHeight && getComputedStyle(box).overscrollBehaviorY === 'contain';

    let anchorMeasurements = 0;
    const anchor = ${isDate} ? trigger.closest('.date-group-scroll-surface') : null;
    const originalRect = anchor?.getBoundingClientRect;
    if (anchor) anchor.getBoundingClientRect = function() { anchorMeasurements++; return originalRect.call(this); };
    try {
      for (let i = 0; i < 10; i++) { box.scrollTop = i * 20; await frame(); }
      await frame();
      checks.innerScrollStaysLocal = box.scrollTop > 0 && anchorMeasurements === 0;
    } finally { if (anchor) delete anchor.getBoundingClientRect; }

    pager.querySelector('[aria-label="Next page"]').click();
    checks.pageLoading = !!await wait(spinner);
    checks.secondPage = !!await wait(() => cards()[0]?.title === 'Preset fixture 22' && cards().length === 21);
    checks.resetScroll = box.scrollTop === 0;
    panel.querySelector('[aria-label="Nature fixture"]').click();
    checks.filterReset = !!await wait(() => cards()[0]?.title === 'Preset fixture 1' && cards().length === 8);
    const personal = [...panel.querySelectorAll('button[data-seasonal-tab]')].find(btn => btn.textContent.trim().startsWith('↑'));
    personal.click();
    checks.personalLoading = !!await wait(spinner);
    checks.personalFirst = !!await wait(() => panel.querySelectorAll('button[title^="Personal fixture"]').length === 21);
    panel.querySelector('nav.vocab-pager [aria-label="Next page"]').click();
    checks.personalSecond = !!await wait(() => panel.querySelectorAll('button[title^="Personal fixture"]').length === 3);
    checks.staysLockedWhileOpen = locked() === shouldLock;
    panel.querySelector('button:has(path[d="M6 18L18 6M6 6l12 12"])').click();
    checks.unlockedAfterClose = !!await wait(() => !locked() && !panel.isConnected);
    checks.pageScrollRestored = getComputedStyle(root).overflowY !== 'hidden';
    return checks;
  })()`, 52000);
  await pause(100);
  return result;
}
