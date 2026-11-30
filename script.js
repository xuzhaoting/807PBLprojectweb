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
    navToggle.setAttribute('aria-label', '打开导航');
  }

  navToggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('is-open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
    navToggle.setAttribute('aria-label', isOpen ? '关闭导航' : '打开导航');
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
      name: '鲁菜',
      en: 'Shandong Cuisine',
      region: '山东 · 济南 / 胶东',
      accent: '#92713f',
      lead: '黄河下游的物产与礼食传统，塑造了鲁菜“以汤提鲜、以火候见功夫”的底色。咸鲜醇厚、刀工讲究，是北方菜系当之无愧的代表。',
      flavors: ['咸鲜', '醇厚', '火候'],
      dishes: ['九转大肠', '葱烧海参', '糖醋鲤鱼'],
      note: '从孔府宴到市井饭庄，鲁菜把“礼”写进餐桌，也把对大味与火候的追求，留在了北方饮食的骨架里。'
    },
    {
      key: 'chuan',
      char: '川',
      name: '川菜',
      en: 'Sichuan Cuisine',
      region: '四川 · 重庆',
      accent: '#b23a2f',
      focus: true,
      lead: '盆地湿热、物产丰饶。先民以辛香驱湿，一代代厨人又把麻、辣、酸、甜层层调和，最终成就“一菜一格，百菜百味”的川菜体系。',
      flavors: ['麻辣', '鱼香', '怪味', '椒麻'],
      dishes: ['麻婆豆腐', '宫保鸡丁', '回锅肉'],
      note: '川菜的辣从不单薄：花椒的麻、辣椒的香、糖醋的酸甜层层叠加，让“辣”成为有香度、有层次的表达。'
    },
    {
      key: 'yue',
      char: '粤',
      name: '粤菜',
      en: 'Cantonese Cuisine',
      region: '广东 · 广府 / 潮汕 / 顺德',
      accent: '#a98349',
      lead: '面朝海洋的广东，四季物产不断。粤菜尊重食材本味，追求清、鲜、爽、嫩、滑，并以精巧点心与老火靓汤闻名于世。',
      flavors: ['清鲜', '本味', '精致'],
      dishes: ['白切鸡', '烤乳猪', '虾饺'],
      note: '“不时不食”是粤菜的时令哲学——尊重食材，让鲜味自己说话。'
    },
    {
      key: 'su',
      char: '苏',
      name: '苏菜',
      en: 'Jiangsu Cuisine',
      region: '江苏 · 淮扬 / 金陵 / 苏锡',
      accent: '#6f8778',
      lead: '江河湖海与江南园林，共同滋养了苏菜的精致。淮扬菜刀工如画，苏锡菜浓油赤酱，一清一浓，都是水乡性格的两种写法。',
      flavors: ['清鲜', '平和', '刀工'],
      dishes: ['松鼠鳜鱼', '蟹粉狮子头', '盐水鸭'],
      note: '文人与盐商的审美在江苏交汇，把寻常食材做成了诗。'
    },
    {
      key: 'zhe',
      char: '浙',
      name: '浙菜',
      en: 'Zhejiang Cuisine',
      region: '浙江 · 杭州 / 宁波 / 温州',
      accent: '#5c8068',
      focus: true,
      lead: '浙江依山面海，河湖海鲜俱全。吴越风土遇上南渡而来的中原厨艺，沉淀出杭、宁、温三路风味。清鲜之外，更见江南的雅致。',
      flavors: ['清鲜', '茶香', '酒香', '微酸'],
      dishes: ['龙井虾仁', '西湖醋鱼', '东坡肉'],
      note: '一片龙井、一坛黄酒，江南的风物与文人的审美，都化进了菜里。'
    },
    {
      key: 'min',
      char: '闽',
      name: '闽菜',
      en: 'Fujian Cuisine',
      region: '福建 · 福州 / 闽南 / 闽西',
      accent: '#a65a41',
      lead: '山海相拥的福建，把海鲜与山珍一同煨进汤里。“一汤十变”的功夫，让闽菜成为中国最讲究汤的菜系之一。',
      flavors: ['汤韵', '山珍', '海味'],
      dishes: ['佛跳墙', '荔枝肉', '海蛎煎'],
      note: '汤，是闽菜的语言。一勺之下，是山海交汇的鲜。'
    },
    {
      key: 'xiang',
      char: '湘',
      name: '湘菜',
      en: 'Hunan Cuisine',
      region: '湖南 · 湘江 / 洞庭 / 湘西',
      accent: '#a8342c',
      lead: '潮湿多山的三湘大地，用辣椒与烟熏对抗湿气。湘菜香辣直接、酸香开胃，腊味与剁椒构成最鲜明的气味记忆。',
      flavors: ['香辣', '酸爽', '熏腊'],
      dishes: ['剁椒鱼头', '辣椒炒肉', '腊味合蒸'],
      note: '湘菜的辣热烈而直给，像湖南人说话的方式。'
    },
    {
      key: 'hui',
      char: '徽',
      name: '徽菜',
      en: 'Anhui Cuisine',
      region: '安徽 · 徽州 / 沿江 / 淮北',
      accent: '#806b4e',
      lead: '徽州多山，食材得来不易，于是以重油重色、慢火细炖锁住风味。臭鳜鱼与毛豆腐，都是时间参与酿造的美味。',
      flavors: ['重油', '重色', '火功'],
      dishes: ['臭鳜鱼', '毛豆腐', '胡适一品锅'],
      note: '山里的智慧，是把时间和火候都变成鲜味。'
    }
  ];

  const tabs = Array.from(document.querySelectorAll('.cuisine-tab'));
  const panel = document.getElementById('cuisinePanel');
  let switchTimer = null;

  function cuisineTemplate(cuisine, index) {
    const focusLabel = cuisine.focus ? '<em class="cp-focus">重点样本</em>' : '';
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
          <h4>风味关键词</h4>
          <div class="tag-row">${cuisine.flavors.map((flavor) => `<span class="tag">${flavor}</span>`).join('')}</div>
        </div>
        <div class="cp-block">
          <h4>代表菜</h4>
          <ol class="dish-list">${cuisine.dishes.map((dish) => `<li>${dish}</li>`).join('')}</ol>
        </div>
      </div>
      <div class="cp-note"><span>研学笔记</span><p>${cuisine.note}</p></div>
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
      eyebrow: '手抄报原稿 / ARTIFACT 01',
      title: '川菜 · 一菜一格，百菜百味',
      desc: '纸本手绘 · 海报大队 绘'
    },
    {
      eyebrow: '手抄报原稿 / ARTIFACT 02',
      title: '听曲赏园，寻味浙江',
      desc: '纸本手绘 · 折纸拼贴 · 鸽子衔枝之年 绘'
    },
    {
      eyebrow: '手抄报原稿 / ARTIFACT 03',
      title: '潮汕站 · 城市美食名片',
      desc: '纸本手绘 · 小组合作 绘'
    },
    {
      eyebrow: '手抄报原稿 / ARTIFACT 04',
      title: '广东早茶 · 一盅两件',
      desc: '纸本手绘 · 小组合作 绘'
    },
    {
      eyebrow: '手抄报原稿 / ARTIFACT 05',
      title: '砂锅双鱼',
      desc: '纸本手绘 · 小组合作 绘'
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

  /* 研学路径 · 查证与走访影像：照片放大浏览 */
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
