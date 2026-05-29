/* =========================================================
   디커넥트 PPT — 인터랙션
   - images.json(tracks) 로부터 카테고리 갤러리 슬라이드 생성
   - 슬라이드 자동 번호 매김 (NN / total)
   - 진행 인디케이터 동적 생성
   - 라운지 캐러셀 (슬라이드 2)
   - 키보드 단축키 (↑↓ slide, ←→ carousel/slide)
   ========================================================= */

(async function () {
  'use strict';

  /* ---------- 사진 데이터 로딩 ---------- */
  let data = { lounge_meetings: [], tracks: [] };
  try {
    const res = await fetch('images.json');
    if (res.ok) data = await res.json();
  } catch (e) {
    console.warn('images.json 로드 실패, 빈 데이터로 진행', e);
  }
  const tracks = Array.isArray(data.tracks) ? data.tracks : [];

  const pad = (n) => String(n).padStart(2, '0');

  /* ---------- 카테고리 갤러리 슬라이드 생성 ---------- */
  // 사진 수에 맞춰 균형 잡힌 열(column) 수 결정
  function colsFor(n) {
    if (n <= 3) return n;
    if (n <= 4) return 2;
    if (n <= 6) return 3;
    if (n <= 12) return 4;
    return 5;
  }

  function buildGallerySlide(track) {
    const photos = track.photos || [];
    const section = document.createElement('section');
    section.className = 'slide slide--gallery';
    section.dataset.tag = track.tag || (track.label || '').toUpperCase();

    const numeral = document.createElement('span');
    numeral.className = 'slide__big-numeral';
    numeral.setAttribute('aria-hidden', 'true');
    section.appendChild(numeral);

    const chapter = document.createElement('div');
    chapter.className = 'slide__chapter';
    section.appendChild(chapter);

    const inner = document.createElement('div');
    inner.className = 'slide__inner';

    const header = document.createElement('div');
    header.className = 'gallery__header reveal';
    const h2 = document.createElement('h2');
    h2.textContent = track.label || '';
    const meta = document.createElement('span');
    meta.className = 'gallery__meta';
    const captionTxt = track.caption ? track.caption + ' · ' : '';
    meta.textContent = captionTxt + pad(photos.length) + ' PHOTOS';
    header.appendChild(h2);
    header.appendChild(meta);
    inner.appendChild(header);

    const grid = document.createElement('div');
    grid.className = 'gallery';
    grid.style.setProperty('--cols', colsFor(photos.length));
    photos.forEach((p, i) => {
      const item = document.createElement('div');
      item.className = 'gallery__item reveal';
      item.style.backgroundImage = `url("${encodeURI(p)}")`;
      item.style.transitionDelay = (0.08 + i * 0.04).toFixed(2) + 's';
      grid.appendChild(item);
    });
    inner.appendChild(grid);

    section.appendChild(inner);
    return section;
  }

  const anchor = document.querySelector('[data-gallery-anchor]');
  if (anchor) {
    tracks.forEach((track) => {
      anchor.parentNode.insertBefore(buildGallerySlide(track), anchor);
    });
  }

  // 트랙 섹션(03)의 사진 총합 카운트
  const countEl = document.querySelector('[data-count]');
  if (countEl) {
    const total = tracks.reduce((sum, t) => sum + (t.photos ? t.photos.length : 0), 0);
    countEl.textContent = pad(total);
  }

  /* ---------- 슬라이드 수집 + 자동 번호 매김 ---------- */
  const slides = Array.from(document.querySelectorAll('.slide'));
  const totalSlides = slides.length;

  slides.forEach((slide, i) => {
    const numEl = slide.querySelector('.slide__big-numeral');
    const chapEl = slide.querySelector('.slide__chapter');
    const tag = slide.dataset.tag || '';
    if (numEl) numEl.textContent = pad(i + 1);
    if (chapEl) chapEl.textContent = `${pad(i + 1)} / ${pad(totalSlides)} — ${tag}`;
  });

  /* ---------- 진행 인디케이터 동적 생성 ---------- */
  const progressNav = document.querySelector('.progress');
  const progressBtns = [];
  if (progressNav) {
    slides.forEach((_, i) => {
      const btn = document.createElement('button');
      btn.dataset.go = String(i + 1);
      btn.setAttribute('aria-label', `${i + 1}번 슬라이드`);
      btn.addEventListener('click', () => goToSlide(i));
      progressNav.appendChild(btn);
      progressBtns.push(btn);
    });
  }

  function setActiveSlide(idx) {
    slides.forEach((s, i) => s.classList.toggle('is-active', i === idx));
    progressBtns.forEach((b, i) => b.classList.toggle('is-active', i === idx));
  }

  // 첫 슬라이드는 즉시 active (페이지 로드 시 등장 애니메이션)
  setActiveSlide(0);

  // 활성 슬라이드 감지 — Intersection Observer
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && entry.intersectionRatio > 0.55) {
          const idx = slides.indexOf(entry.target);
          if (idx >= 0) setActiveSlide(idx);
        }
      });
    },
    { threshold: [0.55, 0.7, 0.9] }
  );
  slides.forEach((s) => io.observe(s));

  function getCurrentSlideIdx() {
    return slides.findIndex((s) => s.classList.contains('is-active'));
  }

  function goToSlide(idx) {
    const clamped = Math.max(0, Math.min(slides.length - 1, idx));
    slides[clamped].scrollIntoView({ behavior: 'smooth' });
  }

  /* ---------- 캐러셀 (슬라이드 2 — 라운지) ---------- */
  const carousels = new Map(); // sectionKey -> controller

  function buildCarousel(rootEl, photos) {
    const track = rootEl.querySelector('.carousel__track');
    const navEl = rootEl.querySelector('.carousel__nav');
    const counterEl = rootEl.querySelector('.carousel__counter');
    const prevBtn = rootEl.querySelector('.carousel__arrow--prev');
    const nextBtn = rootEl.querySelector('.carousel__arrow--next');

    track.innerHTML = '';
    navEl.innerHTML = '';

    if (!photos || photos.length === 0) {
      track.innerHTML =
        '<div class="carousel__slide is-active" style="background: var(--c-bg-deep); display:grid; place-items:center; color: var(--c-ink-3); font-family: var(--f-mono); font-size: 13px; letter-spacing: 0.16em;">NO IMAGES</div>';
      counterEl.textContent = '00 / 00';
      prevBtn.style.display = 'none';
      nextBtn.style.display = 'none';
      navEl.style.display = 'none';
      return null;
    }

    photos.forEach((p, i) => {
      const slide = document.createElement('div');
      slide.className = 'carousel__slide' + (i === 0 ? ' is-active' : '');
      slide.style.backgroundImage = `url("${encodeURI(p)}")`;
      track.appendChild(slide);

      const dot = document.createElement('button');
      dot.className = 'carousel__dot' + (i === 0 ? ' is-active' : '');
      dot.setAttribute('aria-label', `${i + 1}번 사진`);
      dot.addEventListener('click', () => go(i));
      navEl.appendChild(dot);
    });

    const slideEls = Array.from(track.children);
    const dotEls = Array.from(navEl.children);
    let cur = 0;
    const len = photos.length;

    function render() {
      slideEls.forEach((el, i) => el.classList.toggle('is-active', i === cur));
      dotEls.forEach((el, i) => el.classList.toggle('is-active', i === cur));
      counterEl.textContent = `${pad(cur + 1)} / ${pad(len)}`;
    }
    function go(i) {
      cur = (i + len) % len;
      render();
    }

    prevBtn.addEventListener('click', () => go(cur - 1));
    nextBtn.addEventListener('click', () => go(cur + 1));

    render();
    return { next: () => go(cur + 1), prev: () => go(cur - 1) };
  }

  document.querySelectorAll('[data-carousel]').forEach((el) => {
    const key = el.dataset.carousel;
    const photos = data[key] || [];
    const controller = buildCarousel(el, photos);
    if (controller) carousels.set(key, controller);
  });

  /* ---------- 키보드 네비 ---------- */
  document.addEventListener('keydown', (e) => {
    const idx = getCurrentSlideIdx();
    const currentSlide = slides[idx];
    const photoKey = currentSlide && currentSlide.dataset.photoSection;
    const carousel = photoKey ? carousels.get(photoKey) : null;

    switch (e.key) {
      case 'ArrowDown':
      case 'PageDown':
      case ' ':
        e.preventDefault();
        goToSlide(idx + 1);
        break;
      case 'ArrowUp':
      case 'PageUp':
        e.preventDefault();
        goToSlide(idx - 1);
        break;
      case 'ArrowRight':
        e.preventDefault();
        if (carousel) carousel.next();
        else goToSlide(idx + 1);
        break;
      case 'ArrowLeft':
        e.preventDefault();
        if (carousel) carousel.prev();
        else goToSlide(idx - 1);
        break;
      case 'Home':
        e.preventDefault();
        goToSlide(0);
        break;
      case 'End':
        e.preventDefault();
        goToSlide(slides.length - 1);
        break;
    }
  });
})();
