const listItems = [...document.querySelectorAll('.scroll-list li')];
const aboutParagraphs = [...document.querySelectorAll('.about-copy p')];
let items = listItems;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function splitAboutIntoLines() {
  aboutParagraphs.forEach((paragraph) => {
    const sourceText = paragraph.dataset.blurText || paragraph.textContent.trim().replace(/\s+/g, ' ');
    paragraph.dataset.blurText = sourceText;
    paragraph.textContent = sourceText;

    const textNode = paragraph.firstChild;
    if (!textNode) return;

    const range = document.createRange();
    const lineGroups = [];
    const words = /\S+/g;
    let match;

    while ((match = words.exec(sourceText))) {
      range.setStart(textNode, match.index);
      range.setEnd(textNode, match.index + match[0].length);
      const top = range.getBoundingClientRect().top;
      let line = lineGroups[lineGroups.length - 1];

      if (!line || Math.abs(line.top - top) > 2) {
        line = { top, words: [] };
        lineGroups.push(line);
      }
      line.words.push(match[0]);
    }

    const lineElements = lineGroups.map((line) => {
      const span = document.createElement('span');
      span.className = 'about-copy-line';
      span.textContent = line.words.join(' ');
      return span;
    });
    paragraph.replaceChildren(...lineElements);
  });

  items = [...listItems, ...document.querySelectorAll('.about-copy-line')];
}

splitAboutIntoLines();

function updateBlur() {
  if (reduceMotion) {
    items.forEach((item) => {
      item.style.filter = 'none';
      item.style.opacity = 1;
      item.style.color = item.classList.contains('about-copy-line') ? '#c8c8c8' : '#f1f1f1';
    });
    return;
  }

  const isMobileLayout = window.matchMedia(
    '(max-width: 680px), (max-width: 1000px) and (max-height: 500px) and (orientation: landscape), (min-width: 681px) and (max-width: 1200px) and (orientation: portrait)'
  ).matches;
  const isTabletPortrait = window.matchMedia('(min-width: 681px) and (max-width: 1200px) and (orientation: portrait)').matches;
  const listTrigger = window.innerHeight * (isTabletPortrait ? 0.8 : 0.7);
  const aboutTrigger = window.innerHeight * 0.8;
  const isAtPageBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;

  items.forEach((item) => {
    const rect = item.getBoundingClientRect();
    const isWhatIDoItem = item.closest('.what-i-do-list');
    const itemTrigger = item.classList.contains('about-copy-line')
      ? aboutTrigger
      : isTabletPortrait && isWhatIDoItem
        ? window.innerHeight * 0.9
        : listTrigger;
    const revealDistance = isMobileLayout ? 180 : 240;
    const progress = isAtPageBottom
      ? 1
      : Math.max(0, Math.min(1, (itemTrigger - rect.top) / revealDistance));
    const maxChannel = item.classList.contains('about-copy-line') ? 200 : 241;
    const channel = Math.round(92 + progress * (maxChannel - 92));

    item.style.filter = `blur(${(1 - progress) * 7}px)`;
    item.style.opacity = 0.25 + progress * 0.75;
    item.style.color = `rgb(${channel}, ${channel}, ${channel})`;
  });
}

window.addEventListener('scroll', updateBlur, { passive: true });
window.addEventListener('resize', () => {
  splitAboutIntoLines();
  updateBlur();
});
window.addEventListener('load', updateBlur);
document.fonts?.ready.then(() => {
  splitAboutIntoLines();
  updateBlur();
});

updateBlur();

const laptopHoverCards = window.matchMedia(
  '(min-width: 1001px) and (hover: hover) and (pointer: fine)'
).matches;

if (laptopHoverCards) {
  document.querySelectorAll('.what-i-do-card[data-frames]').forEach((card) => {
    const image = card.querySelector('.what-i-do-card-media img');
    const frames = JSON.parse(card.dataset.frames || '[]');
    if (!image || frames.length < 2) return;

    let timer = null;
    let frameIndex = 0;
    let preloadPromise = null;

    const stop = () => {
      if (timer) window.clearInterval(timer);
      timer = null;
      frameIndex = 0;
      image.src = frames[0];
    };

    const start = () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || timer) return;
      if (!preloadPromise) {
        preloadPromise = Promise.all(frames.map((src) => new Promise((resolve) => {
          const preload = new Image();
          preload.onload = resolve;
          preload.onerror = resolve;
          preload.src = src;
          if (preload.complete) resolve();
        })));
      }

      preloadPromise.then(() => {
        if (!card.matches(':hover') || timer) return;
        timer = window.setInterval(() => {
          frameIndex = (frameIndex + 1) % frames.length;
          image.src = frames[frameIndex];
        }, 200);
      });
    };

    card.addEventListener('pointerenter', start);
    card.addEventListener('pointerleave', stop);
  });
}

document.querySelectorAll('.what-i-do-card--hover-video').forEach((card) => {
  const video = card.querySelector('video');
  if (!video) return;

  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const startVideo = () => {
    if (!canHover && document.activeElement !== card) return;
    video.play().then(() => card.classList.add('is-playing')).catch(() => {});
  };
  const stopVideo = () => {
    video.pause();
    video.currentTime = 0;
    card.classList.remove('is-playing');
  };

  card.addEventListener('pointerenter', startVideo);
  card.addEventListener('pointerleave', stopVideo);
  card.addEventListener('focusin', startVideo);
  card.addEventListener('focusout', stopVideo);
});
