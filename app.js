/* =========================================================
   디커넥트 PPT — 인터랙션
   - 슬라이드 활성화 감지
   - 캐러셀 (사진 챕터)
   - 키보드 단축키 (↑↓ scroll, ←→ in photo sections)
   - 진행 인디케이터 (좌측 점 클릭)
   ========================================================= */

(async function () {
  'use strict';

  /* ---------- 사진 데이터 로딩 ---------- */
  let imageIndex = { lounge_meetings: [], activities: [] };
  try {
    const res = await fetch('images.json');
    if (res.ok) imageIndex = await res.json();
  } catch (e) {
    console.warn('images.json 로드 실패, 빈 배열로 진행', e);
  }

  /* ---------- 슬라이드 ---------- */
  const slides = Array.from(document.querySelectorAll('.slide'));
  const totalSlides = slides.length;
  const progressBtns = Array.from(document.querySelectorAll('.progress button'));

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

  // 진행 인디케이터 클릭으로 이동
  progressBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = parseInt(btn.dataset.go, 10) - 1;
      slides[target].scrollIntoView({ behavior: 'smooth' });
    });
  });

  function getCurrentSlideIdx() {
    return slides.findIndex((s) => s.classList.contains('is-active'));
  }

  function goToSlide(idx) {
    const clamped = Math.max(0, Math.min(slides.length - 1, idx));
    slides[clamped].scrollIntoView({ behavior: 'smooth' });
  }

  /* ---------- 캐러셀 ---------- */
  const carousels = new Map(); // sectionKey -> controller

  function buildCarousel(rootEl, photos, baseDir) {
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

    function pad(n) {
      return String(n).padStart(2, '0');
    }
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
    const photos = imageIndex[key] || [];
    const controller = buildCarousel(el, photos);
    if (controller) carousels.set(key, controller);
  });

  // 슬라이드 3의 카운트 표시
  const countEl = document.querySelector('[data-count]');
  if (countEl) {
    const n = (imageIndex.activities || []).length;
    countEl.textContent = String(n).padStart(2, '0');
  }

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
        if (carousel) {
          e.preventDefault();
          carousel.next();
        } else {
          e.preventDefault();
          goToSlide(idx + 1);
        }
        break;
      case 'ArrowLeft':
        if (carousel) {
          e.preventDefault();
          carousel.prev();
        } else {
          e.preventDefault();
          goToSlide(idx - 1);
        }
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
