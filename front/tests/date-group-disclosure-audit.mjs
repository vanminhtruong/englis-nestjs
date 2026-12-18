export function dateGroupDisclosureFixture(word) {
  return [0, 1].map(day => {
    const date = day === 0 ? '2026-11-21' : '2026-11-20';
    const vocabularies = Array.from({ length: day === 0 ? 77 : 3 }, (_, i) => {
      const category = day === 0 ? Math.max(0, i - 59) : 0;
      return {
        ...word, id: date + '-' + i, word: 'Audit word ' + i, createdAt: date + 'T09:00:00Z',
        image: i % 3 === 0 ? 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22360%22 height=%22270%22/%3E' : null,
        categories: [{ id: 'cat-' + category, name: 'Audit category ' + category, icon: 'book', color: '#475569' }],
      };
    });
    return { date, count: vocabularies.length, vocabularies, backgroundUrl: null };
  });
}

export async function auditDateGroupDisclosure({ evaluate }) {
  return evaluate(`(async () => {
    const wait = async (condition) => {
      for (let i = 0; i < 150; i++) {
        const result = condition();
        if (result) return result;
        await new Promise(resolve => setTimeout(resolve, 60));
      }
    };
    const pause = (ms) => new Promise(resolve => setTimeout(resolve, ms));
    const trigger = await wait(() => document.querySelector('[data-date-group-toggle]'));
    const panel = await wait(() => document.querySelector('[data-date-group-content]'));
    if (!trigger || !panel) return { checks: { rendered: false } };
    const triggerExpanded = () => trigger.getAttribute('aria-expanded') === 'true';
    const height = () => panel.getBoundingClientRect().height;
    const categories = () => [...panel.querySelectorAll('span')].filter(el => /^Audit category \\d+$/.test(el.textContent));
    const checks = {};
    checks.lazy = !triggerExpanded() && height() === 0 && categories().length === 0 && panel.inert;

    const track = (click, target = panel) => {
      const heights = [], opacity = [], times = [];
      const content = target.firstElementChild;
      const start = performance.now();
      click();
      return new Promise(resolve => {
        const tick = () => {
          const time = performance.now();
          heights.push(Math.round(target.getBoundingClientRect().height));
          opacity.push(Number(getComputedStyle(content).opacity));
          times.push(time);
          if (time - start < 350) requestAnimationFrame(tick);
          else resolve({
            final: heights.at(-1), heights, opacity,
            firstFrameMs: Math.round(times[0] - start),
            largestFrameGap: Math.round(Math.max(0, ...times.slice(1).map((t, i) => t - times[i]))),
          });
        };
        requestAnimationFrame(tick);
      });
    };
    const visualSteps = values => new Set(values.filter(value => value > 0 && value < 1)).size;
    const countSteps = values => new Set(values.filter(value => value > 0)).size;

    const opening = await track(() => trigger.click());
    const openingSteps = visualSteps(opening.opacity);
    checks.openingMotionWithoutResize = openingSteps >= 2 && countSteps(opening.heights) === 1;
    checks.complete = triggerExpanded() && !panel.inert && categories().length === 18 &&
      opening.final >= panel.querySelector('.date-group-disclosure__clip').scrollHeight - 1;

    const category = categories()[0]?.closest('button');
    const categoryPanel = category?.closest('[data-date-category-header]')?.nextElementSibling ||
      panel.querySelector('.date-group-disclosure');
    if (!category || !categoryPanel) return { checks: { ...checks, categoryControl: false } };
    let initialCards = 0;
    const loading = track(() => {
      category.click();
      queueMicrotask(() => {
        initialCards = categoryPanel.querySelectorAll('[data-reveal-paint-list]').length;
      });
    }, categoryPanel);
    const grid = await wait(() => panel.querySelector('[data-vocabulary-layout="compact"]'));
    const categoryOpening = await loading;
    checks.firstBatchOnly = initialCards > 0 && initialCards < 60;
    checks.nestedWords = !!grid && !!await wait(() =>
      grid.querySelectorAll('[data-reveal-paint-list]').length === 60 && grid.textContent.includes('Audit word 59'));
    const wordRow = [...(grid?.querySelectorAll('[data-reveal-paint-list]') || [])].at(-1);

    const closing = await track(() => trigger.click());
    checks.closesWithoutResize = visualSteps(closing.opacity) >= 2 && countSteps(closing.heights) === 1;
    checks.cachedWhileClosed = !triggerExpanded() && panel.inert && height() === 0 && !!wordRow && panel.contains(wordRow);

    const reopened = await track(() => trigger.click());
    const reopenSteps = visualSteps(reopened.opacity);
    checks.reopensWithoutResize = reopenSteps >= 2 && countSteps(reopened.heights) === 1;
    checks.reusesExistingCards = !!wordRow && panel.contains(wordRow) && panel.querySelector('[data-vocabulary-layout="compact"]') === grid;
    checks.noDoubleEntrance = panel.querySelectorAll('[data-reveal-paint-list][data-scroll-reveal="entering"]').length === 0;
    if (wordRow) {
      wordRow.scrollIntoView({ block: 'center', behavior: 'instant' });
      checks.scrollRevealKept = !!await wait(() => wordRow.dataset.scrollReveal === 'entering');
      trigger.scrollIntoView({ block: 'center', behavior: 'instant' });
      await pause(150);
    }

    trigger.click();
    await pause(220);

    trigger.click();
    await pause(60);
    trigger.click();
    await pause(34);
    trigger.click();
    await pause(350);
    checks.quickReopen = triggerExpanded() && categories().length === 18 &&
      panel.querySelectorAll('[data-vocabulary-layout="compact"]').length === 1;
    // The sticky vocabulary menu must stay clickable over an elevated date row.
    const navToggle = document.querySelector('header nav button[aria-expanded][aria-haspopup]');
    if (navToggle?.getClientRects().length) {
      const card = trigger.closest('.date-group-scroll-surface');
      card.querySelector('[data-date-group-topic]').click();
      const editor = await wait(() => card.querySelector('.date-group-editor'));
      window.scrollBy({ top: card.getBoundingClientRect().top - 100, behavior: 'instant' });
      await pause(480);
      navToggle.click();
      const menuLink = await wait(() => navToggle.parentElement.querySelector('a[href="/vocabulary/by-date"]'));
      await pause(240);
      const links = [...(menuLink?.parentElement.querySelectorAll('a') || [])];
      const rowRect = card.getBoundingClientRect();
      const overRow = links.map(link => {
        const rect = link.getBoundingClientRect();
        return { link, x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2 };
      }).filter(({x,y}) => x > rowRect.left && x < rowRect.right && y > rowRect.top && y < rowRect.bottom);
      checks.dateRowOverlapsMenu = !!editor && getComputedStyle(card).zIndex === '50' && overRow.length > 0;
      checks.vocabularyMenuAboveDateRow = checks.dateRowOverlapsMenu &&
        overRow.every(({link,x,y}) => link.contains(document.elementFromPoint(x,y)));
      navToggle.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      checks.vocabularyMenuClosesOnEscape = navToggle.getAttribute('aria-expanded') === 'false' ||
        !!await wait(() => navToggle.getAttribute('aria-expanded') === 'false');
    }
    return { checks, openingSteps, closingSteps: visualSteps(closing.opacity), reopenSteps, initialCards,
      openingFirstFrameMs: opening.firstFrameMs, categoryFirstFrameMs: categoryOpening.firstFrameMs,
      largestOpeningFrameGapMs: opening.largestFrameGap, largestCategoryFrameGapMs: categoryOpening.largestFrameGap,
      largestClosingFrameGapMs: closing.largestFrameGap, largestReopenFrameGapMs: reopened.largestFrameGap, finalHeight: reopened.final };
  })()`, 36000);
}
