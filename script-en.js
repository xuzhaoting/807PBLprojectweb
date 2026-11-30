(function () {
  'use strict';

  const body = document.body;
  const loader = document.getElementById('loader');
  const siteHeader = document.getElementById('siteHeader');
  const progressBar = document.querySelector('.scroll-progress span');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const orbit = document.getElementById('sealOrbit');

  const finishLoading = (() => {
    let done = false;
    return () => {
      if (done) return;
      done = true;
      body.classList.remove('is-loading');
      body.classList.add('is-ready');
      if (loader) {
        loader.classList.add('is-done');
        window.setTimeout(() => loader.remove(), 1100);
      }
    };
  })();

  window.addEventListener('load', () => window.setTimeout(finishLoading, 420));
  window.setTimeout(finishLoading, 2200);

  const nav = document.getElementById('siteNav');
  const navToggle = document.getElementById('navToggle');
  const navLinks = Array.from(nav.querySelectorAll('a'));
  const spySections = ['origin', 'cuisines', 'artifacts', 'reports', 'journey', 'results']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  function closeNav() {
    nav.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open navigation');
  }

  navToggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('is-open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
    navToggle.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
  });

  navLinks.forEach((link) => {
    link.addEventListener('click', closeNav);
  });

  document.addEventListener('click', (event) => {
    if (!nav.classList.contains('is-open')) return;
    if (nav.contains(event.target) || navToggle.contains(event.target)) return;
    closeNav();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      closeNav();
      navToggle.focus();
    }
  });

  window.matchMedia('(min-width: 761px)').addEventListener('change', (event) => {
    if (event.matches) closeNav();
  });

  function updateScrollUI() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(scrollTop / docHeight, 1) : 0;

    if (progressBar) progressBar.style.transform = `scaleX(${progress})`;
    siteHeader.classList.toggle('is-scrolled', scrollTop > 26);

    const navPoint = scrollTop + window.innerHeight * 0.38;
    let currentId = '';
    spySections.forEach((section) => {
      const top = section.getBoundingClientRect().top + scrollTop;
      if (top <= navPoint) currentId = section.id;
    });

    navLinks.forEach((link) => {
      const isActive = link.getAttribute('href') === `#${currentId}`;
      link.classList.toggle('is-active', isActive);
      if (isActive) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });

    if (orbit && !reduceMotion && window.innerWidth > 980) {
      const offset = Math.min(scrollTop, window.innerHeight * 1.1) * 0.055;
      orbit.style.transform = `translate3d(0, ${offset}px, 0)`;
    }
  }

  let scrollQueued = false;
  window.addEventListener('scroll', () => {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(() => {
      updateScrollUI();
      scrollQueued = false;
    });
  }, { passive: true });

  window.addEventListener('resize', updateScrollUI);
  updateScrollUI();

  const revealItems = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -7% 0px' });

    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  const statNumbers = document.querySelectorAll('.stat-num');
  function setStatNumber(el, value) {
    const pad = Number(el.dataset.pad || 0);
    el.textContent = String(value).padStart(pad, '0');
  }

  if ('IntersectionObserver' in window && !reduceMotion) {
    statNumbers.forEach((el) => setStatNumber(el, 0));
    const counterObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        counterObserver.unobserve(entry.target);
        const target = Number(entry.target.dataset.count || 0);
        const duration = 1600;
        const start = performance.now();
        const easeOut = (t) => 1 - Math.pow(1 - t, 4);
        const tick = (now) => {
          const progress = Math.min((now - start) / duration, 1);
          setStatNumber(entry.target, Math.round(target * easeOut(progress)));
          if (progress < 1) window.requestAnimationFrame(tick);
        };
        window.requestAnimationFrame(tick);
      });
    }, { threshold: 0.7 });

    statNumbers.forEach((el) => counterObserver.observe(el));
  } else {
    statNumbers.forEach((el) => setStatNumber(el, Number(el.dataset.count || 0)));
  }

  const cuisines = [
    {
      key: 'lu',
      char: '鲁',
      name: 'Shandong',
      en: 'Shandong Cuisine',
      region: 'Shandong · Jinan / Jiaodong',
      accent: '#92713f',
      lead: 'The produce of the lower Yellow River and a long tradition of ritual dining gave Shandong cuisine its core: stock brings the freshness, heat is the craft. Savory, mellow and precise in knife work, it is the undisputed representative of the north.',
      flavors: ['Savory', 'Mellow', 'Heat Craft'],
      dishes: ['Nine-Turn Intestines', 'Scallion-Braised Sea Cucumber', 'Sweet-and-Sour Carp'],
      note: 'From Confucius family banquets to street-side restaurants, Shandong cuisine wrote “ritual” onto the table and left the north’s love of big flavors and precise heat in its culinary backbone.'
    },
    {
      key: 'chuan',
      char: '川',
      name: 'Sichuan',
      en: 'Sichuan Cuisine',
      region: 'Sichuan · Chongqing',
      accent: '#b23a2f',
      focus: true,
      lead: 'A humid basin, generous produce. Early cooks used aromatics to drive out the damp; generation after generation then layered numbing, heat, sour and sweet into “one dish, one style; a hundred dishes, a hundred flavors.”',
      flavors: ['Mala', 'Yuxiang', 'Guaiwei', 'Jiaoma'],
      dishes: ['Mapo Tofu', 'Kung Pao Chicken', 'Twice-Cooked Pork'],
      note: 'Sichuan heat is never one-dimensional: the numbing of Sichuan pepper, the fragrance of chili, the sweet-and-sour of sugar and vinegar layer up until “spicy” becomes an expression with aroma and depth.'
    },
    {
      key: 'yue',
      char: '粤',
      name: 'Cantonese',
      en: 'Cantonese Cuisine',
      region: 'Guangdong · Guangfu / Chaoshan / Shunde',
      accent: '#a98349',
      lead: 'Facing the sea, Guangdong has produce in every season. Cantonese cooking respects the ingredient and pursues clear, fresh, crisp, tender and silky textures, famous for delicate dim sum and slow-simmered soups.',
      flavors: ['Fresh', 'True Taste', 'Refined'],
      dishes: ['White Cut Chicken', 'Roast Suckling Pig', 'Har Gow'],
      note: '“Eat in season” is the seasonal philosophy of Cantonese cuisine — respect the ingredient and let freshness speak for itself.'
    },
    {
      key: 'su',
      char: '苏',
      name: 'Jiangsu',
      en: 'Jiangsu Cuisine',
      region: 'Jiangsu · Huaiyang / Jinling / Su-Xi',
      accent: '#6f8778',
      lead: 'Rivers, lakes, the sea and Jiangnan gardens together nurtured the refinement of Jiangsu cuisine. Huaiyang cooking draws with the knife; Suzhou–Wuxi cooking is rich and dark-sauced — one clear, one deep, two ways of writing the water-town character.',
      flavors: ['Fresh', 'Balanced', 'Knife Work'],
      dishes: ['Squirrel Mandarin Fish', "Crab Meat Lion's Head", 'Salted Duck'],
      note: 'The taste of scholars and salt merchants met in Jiangsu and turned everyday ingredients into poetry.'
    },
    {
      key: 'zhe',
      char: '浙',
      name: 'Zhejiang',
      en: 'Zhejiang Cuisine',
      region: 'Zhejiang · Hangzhou / Ningbo / Wenzhou',
      accent: '#5c8068',
      focus: true,
      lead: 'Zhejiang has mountains behind and the sea in front, with rivers, lakes and seafood in between. The Wu–Yue land met Central Plains cooking carried south, settling into three regional flavors — Hangzhou, Ningbo and Wenzhou. Beyond freshness, there is Jiangnan elegance.',
      flavors: ['Fresh', 'Tea', 'Wine', 'Lightly Sour'],
      dishes: ['Longjing Shrimp', 'West Lake Vinegar Fish', 'Dongpo Pork'],
      note: 'A leaf of Longjing, a jar of yellow wine: Jiangnan’s landscape and its scholars’ taste both dissolved into the food.'
    },
    {
      key: 'min',
      char: '闽',
      name: 'Fujian',
      en: 'Fujian Cuisine',
      region: 'Fujian · Fuzhou / Minnan / Minxi',
      accent: '#a65a41',
      lead: 'Fujian embraces mountains and sea, simmering seafood and mountain delicacies together in soup. The craft of “one soup, ten variations” makes Fujian cuisine one of China’s most soup-devoted traditions.',
      flavors: ['Soup', 'Mountain Delicacies', 'Seafood'],
      dishes: ['Buddha Jumps Over the Wall', 'Lychee Pork', 'Oyster Omelette'],
      note: 'Soup is the language of Fujian cuisine. In one spoonful, mountain and sea meet.'
    },
    {
      key: 'xiang',
      char: '湘',
      name: 'Hunan',
      en: 'Hunan Cuisine',
      region: 'Hunan · Xiang River / Dongting / Xiangxi',
      accent: '#a8342c',
      lead: 'Damp and mountainous, Hunan fights moisture with chili and smoke. Hunan food is direct and aromatic-hot, tangy and appetizing; cured meats and chopped chili make its most vivid scent memory.',
      flavors: ['Aromatic Heat', 'Tangy', 'Cured & Smoked'],
      dishes: ['Steamed Fish Head with Chopped Chili', 'Stir-Fried Pork with Chili', 'Steamed Cured Meats'],
      note: 'Hunan heat is warm and direct — like the way Hunan people speak.'
    },
    {
      key: 'hui',
      char: '徽',
      name: 'Anhui',
      en: 'Anhui Cuisine',
      region: 'Anhui · Huizhou / Riverside / Huaibei',
      accent: '#806b4e',
      lead: 'Huizhou is mountainous and ingredients were hard-won, so cooking uses generous oil, deep color and long slow braising to lock in flavor. Stinky Mandarin Fish and Hairy Tofu are both tastes fermented by time.',
      flavors: ['Rich Oil', 'Deep Color', 'Slow Heat'],
      dishes: ['Stinky Mandarin Fish', 'Hairy Tofu', 'Hu Shi Yipin Pot'],
      note: 'Mountain wisdom: let time and heat both become flavor.'
    }
  ];

  const tabs = Array.from(document.querySelectorAll('.cuisine-tab'));
  const panel = document.getElementById('cuisinePanel');
  let switchTimer = null;

  function cuisineTemplate(cuisine, index) {
    const focusLabel = cuisine.focus ? '<em class="cp-focus">Focus Sample</em>' : '';
    return `
      <span class="cp-watermark" aria-hidden="true">${cuisine.char}</span>
      <p class="cp-kicker"><span>${String(index + 1).padStart(2, '0')}</span> / 08 ${focusLabel}</p>
      <div class="cp-heading">
        <h3>${cuisine.name}<span>${cuisine.en}</span></h3>
        <p class="cp-region">${cuisine.region}</p>
      </div>
      <p class="cp-lead">${cuisine.lead}</p>
      <div class="cp-columns">
        <div class="cp-block">
          <h4>Flavor Notes</h4>
          <div class="tag-row">${cuisine.flavors.map((flavor) => `<span class="tag">${flavor}</span>`).join('')}</div>
        </div>
        <div class="cp-block">
          <h4>Signature Dishes</h4>
          <ol class="dish-list">${cuisine.dishes.map((dish) => `<li>${dish}</li>`).join('')}</ol>
        </div>
      </div>
      <div class="cp-note"><span>Research Note</span><p>${cuisine.note}</p></div>
    `;
  }

  function renderCuisine(cuisine, tab) {
    panel.style.setProperty('--accent', cuisine.accent);
    panel.setAttribute('aria-labelledby', tab.id);
    panel.innerHTML = cuisineTemplate(cuisine, cuisines.indexOf(cuisine));
  }

  function selectCuisine(key, shouldFocus) {
    const tab = tabs.find((item) => item.dataset.key === key);
    const cuisine = cuisines.find((item) => item.key === key);
    if (!tab || !cuisine || tab.classList.contains('is-active')) {
      if (tab && shouldFocus) tab.focus();
      return;
    }

    tabs.forEach((item) => {
      const isSelected = item === tab;
      item.classList.toggle('is-active', isSelected);
      item.setAttribute('aria-selected', String(isSelected));
      item.tabIndex = isSelected ? 0 : -1;
    });

    panel.classList.add('is-changing');
    window.clearTimeout(switchTimer);
    switchTimer = window.setTimeout(() => {
      renderCuisine(cuisine, tab);
      panel.classList.remove('is-changing');
    }, 180);

    if (shouldFocus) tab.focus();
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => selectCuisine(tab.dataset.key, false));
    tab.addEventListener('keydown', (event) => {
      const navKeys = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End'];
      if (!navKeys.includes(event.key)) return;
      event.preventDefault();
      const currentIndex = tabs.indexOf(tab);
      let nextIndex = currentIndex;
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % tabs.length;
      if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
      if (event.key === 'Home') nextIndex = 0;
      if (event.key === 'End') nextIndex = tabs.length - 1;
      selectCuisine(tabs[nextIndex].dataset.key, true);
    });
  });

  function setupPosterImage(img) {
    const extensions = ['jpg', 'png', 'jpeg', 'webp', 'JPG', 'PNG', 'JPEG', 'WEBP'];
    let attempt = 0;
    const base = img.dataset.base;
    img.addEventListener('load', () => img.classList.add('is-loaded'));
    img.addEventListener('error', () => {
      attempt += 1;
      if (attempt < extensions.length) img.src = `${base}.${extensions[attempt]}`;
    });
    if (img.complete && img.naturalWidth > 0) img.classList.add('is-loaded');
  }

  document.querySelectorAll('.poster-img').forEach(setupPosterImage);

  const artworks = [
    {
      eyebrow: 'Original poster / ARTIFACT 01',
      title: 'Sichuan · One dish, one style, a hundred dishes, a hundred flavors',
      desc: 'Hand-drawn on paper · Poster Crew'
    },
    {
      eyebrow: 'Original poster / ARTIFACT 02',
      title: 'Listen to the Opera, Walk the Garden: A Taste of Zhejiang',
      desc: 'Hand-drawn on paper · Paper collage · Dove Bearing a Branch'
    },
    {
      eyebrow: 'Original poster / ARTIFACT 03',
      title: 'Chaoshan Station · A City Food Card',
      desc: 'Hand-drawn on paper · Group work'
    },
    {
      eyebrow: 'Original poster / ARTIFACT 04',
      title: 'Guangdong Morning Tea · One Pot, Two Dim Sum',
      desc: 'Hand-drawn on paper · Group work'
    },
    {
      eyebrow: 'Original poster / ARTIFACT 05',
      title: 'Claypot Twin Fish',
      desc: 'Hand-drawn on paper · Group work'
    }
  ];

  const lightbox = document.getElementById('lightbox');
  const lbImage = document.getElementById('lbImage');
  const lbMissing = document.getElementById('lbMissing');
  const lbCount = document.getElementById('lbCount');
  const lbEyebrow = document.getElementById('lbEyebrow');
  const lbTitle = document.getElementById('lbTitle');
  const lbDesc = document.getElementById('lbDesc');
  const lbOriginal = document.getElementById('lbOriginal');
  const lbPrev = document.getElementById('lbPrev');
  const lbNext = document.getElementById('lbNext');
  const lbClose = lightbox.querySelector('.lb-close');
  let currentArtwork = 0;
  let lastFocused = null;

  function updateLightbox() {
    const artwork = artworks[currentArtwork];
    lbCount.textContent = `${String(currentArtwork + 1).padStart(2, '0')} / ${String(artworks.length).padStart(2, '0')}`;
    lbEyebrow.textContent = artwork.eyebrow;
    lbTitle.textContent = artwork.title;
    lbDesc.textContent = artwork.desc;

    const poster = document.querySelector(`.poster-img[data-artwork="${currentArtwork}"]`);
    const hasLoaded = poster && poster.complete && poster.naturalWidth > 0;
    const source = poster ? (hasLoaded ? poster.currentSrc || poster.src : poster.getAttribute('src')) : '';
    if (source) {
      lbImage.hidden = false;
      lbMissing.hidden = true;
      lbImage.alt = poster.alt;
      if (lbImage.getAttribute('src') !== source) lbImage.src = source;
      lbOriginal.hidden = false;
      lbOriginal.href = source;
    } else {
      lbImage.hidden = true;
      lbMissing.hidden = false;
      lbImage.removeAttribute('src');
      lbImage.alt = artwork.title;
      lbOriginal.hidden = true;
      lbOriginal.removeAttribute('href');
    }
  }

  function openLightbox(index, trigger) {
    currentArtwork = index;
    lastFocused = trigger || document.activeElement;
    updateLightbox();
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    body.classList.add('lb-open');
    window.requestAnimationFrame(() => lbClose.focus());
  }

  function closeLightbox() {
    if (!lightbox.classList.contains('is-open')) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    body.classList.remove('lb-open');
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  }

  function stepLightbox(direction) {
    currentArtwork = (currentArtwork + direction + artworks.length) % artworks.length;
    updateLightbox();
  }

  document.querySelectorAll('button[data-artwork]').forEach((button) => {
    button.addEventListener('click', () => openLightbox(Number(button.dataset.artwork), button));
  });

  document.querySelectorAll('.poster-img').forEach((img) => {
    img.addEventListener('click', () => openLightbox(Number(img.dataset.artwork), img));
  });

  lightbox.querySelectorAll('[data-close]').forEach((element) => {
    element.addEventListener('click', closeLightbox);
  });

  lbPrev.addEventListener('click', () => stepLightbox(-1));
  lbNext.addEventListener('click', () => stepLightbox(1));

  lbImage.addEventListener('load', () => {
    lbImage.hidden = false;
    lbMissing.hidden = true;
  });

  lbImage.addEventListener('error', () => {
    lbImage.hidden = true;
    lbMissing.hidden = false;
  });

  document.addEventListener('keydown', (event) => {
    if (!lightbox.classList.contains('is-open')) return;

    if (event.key === 'Escape') {
      closeLightbox();
      return;
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      stepLightbox(-1);
      return;
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      stepLightbox(1);
      return;
    }

    if (event.key === 'Tab') {
      const focusable = Array.from(lightbox.querySelectorAll('button:not([disabled])'))
        .filter((element) => element.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      } else if (!lightbox.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const targetId = link.getAttribute('href');
      if (!targetId || targetId === '#') return;
      const target = document.querySelector(targetId);
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      if (history.replaceState) history.replaceState(null, '', targetId);
    });
  });

  /* Fieldwork records · verification and visits: photo lightbox */
  const photoViewer = document.getElementById('photoViewer');
  if (photoViewer) {
    const photoButtons = Array.from(document.querySelectorAll('.jg-open'));
    const photoItems = photoButtons.map((button) => {
      const img = button.querySelector('img');
      const figure = button.closest('figure');
      const caption = figure ? figure.querySelector('.jg-cap-text') : null;
      return {
        src: img ? img.getAttribute('src') || '' : '',
        alt: img ? img.getAttribute('alt') || '' : '',
        caption: caption ? caption.textContent.trim() : ''
      };
    });

    const pvImage = document.getElementById('pvImage');
    const pvCount = document.getElementById('pvCount');
    const pvCaption = document.getElementById('pvCaption');
    const pvPrev = document.getElementById('pvPrev');
    const pvNext = document.getElementById('pvNext');
    const pvClose = photoViewer.querySelector('.pv-close');
    let currentPhoto = 0;
    let photoLastFocus = null;

    function renderPhoto() {
      const item = photoItems[currentPhoto];
      pvCount.textContent = `${String(currentPhoto + 1).padStart(2, '0')} / ${String(photoItems.length).padStart(2, '0')}`;
      pvCaption.textContent = item.caption;
      pvImage.alt = item.alt;
      if (pvImage.getAttribute('src') !== item.src) pvImage.src = item.src;
    }

    function openPhoto(index, trigger) {
      currentPhoto = index;
      photoLastFocus = trigger || document.activeElement;
      renderPhoto();
      photoViewer.classList.add('is-open');
      photoViewer.setAttribute('aria-hidden', 'false');
      body.classList.add('pv-open');
      window.requestAnimationFrame(() => pvClose.focus());
    }

    function closePhoto() {
      if (!photoViewer.classList.contains('is-open')) return;
      photoViewer.classList.remove('is-open');
      photoViewer.setAttribute('aria-hidden', 'true');
      body.classList.remove('pv-open');
      if (photoLastFocus && typeof photoLastFocus.focus === 'function') photoLastFocus.focus();
    }

    function stepPhoto(direction) {
      currentPhoto = (currentPhoto + direction + photoItems.length) % photoItems.length;
      renderPhoto();
    }

    photoButtons.forEach((button, index) => {
      button.addEventListener('click', () => openPhoto(index, button));
    });

    photoViewer.querySelectorAll('[data-pv-close]').forEach((element) => {
      element.addEventListener('click', closePhoto);
    });

    pvPrev.addEventListener('click', () => stepPhoto(-1));
    pvNext.addEventListener('click', () => stepPhoto(1));

    document.addEventListener('keydown', (event) => {
      if (!photoViewer.classList.contains('is-open')) return;

      if (event.key === 'Escape') {
        closePhoto();
        return;
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        stepPhoto(-1);
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        stepPhoto(1);
        return;
      }

      if (event.key === 'Tab') {
        const focusable = Array.from(photoViewer.querySelectorAll('button:not([disabled])'))
          .filter((element) => element.offsetParent !== null);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        } else if (!photoViewer.contains(document.activeElement)) {
          event.preventDefault();
          first.focus();
        }
      }
    });
  }
})();
