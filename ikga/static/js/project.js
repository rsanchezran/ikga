/* ==========================================================================
   I.K.G.A. MÉXICO - Global Modern Project JavaScript
   ========================================================================== */

document.addEventListener('DOMContentLoaded', function () {
  // 1. SMART NAVBAR: Shrink on scroll
  const navbar = document.getElementById('ikga-topnav');
  const btnScrollTop = document.getElementById('btnScrollTop');

  function handleScroll() {
    const scrollPos = window.scrollY || document.documentElement.scrollTop;

    // Shrink navbar after 40px scroll
    if (navbar) {
      if (scrollPos > 40) {
        navbar.classList.add('navbar-scrolled');
      } else {
        navbar.classList.remove('navbar-scrolled');
      }
    }

    // Reveal Scroll-to-Top button after 320px
    if (btnScrollTop) {
      if (scrollPos > 320) {
        btnScrollTop.classList.add('show');
      } else {
        btnScrollTop.classList.remove('show');
      }
    }
  }

  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll(); // Initial check

  // Scroll to Top action
  if (btnScrollTop) {
    btnScrollTop.addEventListener('click', function () {
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    });
  }

  // 2. ACTIVE NAVIGATION ITEM DETECTION
  const currentPath = window.location.pathname;
  const navMap = {
    '/': 'nav-inicio',
    '/index.html': 'nav-inicio',
    'index.html': 'nav-inicio',
    '/historia/': 'nav-historia',
    '/historia.html': 'nav-historia',
    'historia.html': 'nav-historia',
    '/direccion-internacional/': 'nav-mgmt',
    '/direccion-internacional.html': 'nav-mgmt',
    'direccion-internacional.html': 'nav-mgmt',
    '/integrantes/': 'nav-int',
    '/integrantes.html': 'nav-int',
    'integrantes.html': 'nav-int',
    '/resultados-interamericano-2026/': 'nav-resultados',
    '/resultados/': 'nav-resultados',
    '/resultados.html': 'nav-resultados',
    'resultados.html': 'nav-resultados',
    '/contacto/': 'nav-contacto',
    '/contacto.html': 'nav-contacto',
    'contacto.html': 'nav-contacto'
  };

  let activeId = navMap[currentPath];
  if (!activeId) {
    const filename = currentPath.substring(currentPath.lastIndexOf('/') + 1);
    activeId = navMap[filename];
  }

  if (activeId) {
    const activeEl = document.getElementById(activeId);
    if (activeEl) {
      activeEl.classList.add('ikga-current');
      activeEl.classList.add('active');
    }
  } else {
    const allLinks = document.querySelectorAll('#ikga-topnav ul a');
    allLinks.forEach(function (link) {
      const href = link.getAttribute('href');
      if (href && href !== '/' && href !== 'index.html' && currentPath.includes(href.replace('.html', ''))) {
        link.classList.add('ikga-current');
        link.classList.add('active');
      }
    });
  }

  // 3. ANIMATED KPI COUNTERS
  const kpiNumbers = document.querySelectorAll('.kpi-number[data-target]');
  if (kpiNumbers.length > 0 && 'IntersectionObserver' in window) {
    const kpiObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const el = entry.target;
          const target = parseInt(el.getAttribute('data-target'), 10);
          if (!isNaN(target)) {
            animateCount(el, target);
          }
          observer.unobserve(el);
        }
      });
    }, { threshold: 0.5 });

    kpiNumbers.forEach(el => kpiObserver.observe(el));
  }

  function animateCount(element, target) {
    let current = 0;
    const duration = 1200; // ms
    const increment = target / (duration / 25);
    const timer = setInterval(() => {
      current += increment;
      if (current >= target) {
        element.textContent = '+' + target;
        clearInterval(timer);
      } else {
        element.textContent = '+' + Math.floor(current);
      }
    }, 25);
  }

  // 4. OFFCANVAS AUTO-CLOSE ON LINK CLICK (Móvil)
  const offcanvasEl = document.getElementById('ikgaOffcanvas');
  if (offcanvasEl) {
    const offcanvasLinks = offcanvasEl.querySelectorAll('a');
    offcanvasLinks.forEach(link => {
      link.addEventListener('click', () => {
        const bsOffcanvas = bootstrap.Offcanvas.getInstance(offcanvasEl);
        if (bsOffcanvas) {
          bsOffcanvas.hide();
        }
      });
    });
  }

  // 5. DIRECTORY LIVE FILTER & SEARCH (integrantes.html)
  initMemberDirectory();

  // 6. INTERACTIVE TIMELINE (historia.html)
  initInteractiveTimeline();
});

/* ==========================================================================
   DIRECTORIO DE INTEGRANTES: FILTRO Y BÚSQUEDA EN TIEMPO REAL
   ========================================================================== */
function initMemberDirectory() {
  const searchInput = document.getElementById('memberSearch');
  const filterBtns = document.querySelectorAll('.filter-pill-btn[data-filter]');
  const memberItems = document.querySelectorAll('.member-item-col');
  const countBadge = document.getElementById('memberCount');
  const noResultsAlert = document.getElementById('noMembersFound');
  const kyuSection = document.getElementById('kyuClubsWrapper');

  if (!memberItems.length && !kyuSection) return;

  let currentCategory = 'all';
  let currentSearchQuery = '';

  function filterMembers() {
    let visibleCount = 0;
    const query = currentSearchQuery.trim().toLowerCase();

    // 1. Filtrar tarjetas de miembros Dan
    memberItems.forEach(item => {
      const category = item.getAttribute('data-category') || '';
      const name = (item.getAttribute('data-name') || '').toLowerCase();
      const rank = (item.getAttribute('data-rank') || '').toLowerCase();
      const dojo = (item.getAttribute('data-dojo') || '').toLowerCase();
      const city = (item.getAttribute('data-city') || '').toLowerCase();
      const fullText = (item.textContent || '').toLowerCase();

      const matchesCat = (currentCategory === 'all' || currentCategory === 'dan-all' || currentCategory === category);
      const matchesSearch = !query || name.includes(query) || rank.includes(query) || dojo.includes(query) || city.includes(query) || fullText.includes(query);

      if (currentCategory === 'kyu') {
        // En categoría Kyu, ocultar cinturones Dan
        item.style.display = 'none';
      } else if (matchesCat && matchesSearch) {
        item.style.display = '';
        visibleCount++;
      } else {
        item.style.display = 'none';
      }
    });

    // 2. Filtrar sección de Grados Kyu
    if (kyuSection) {
      if (currentCategory === 'all' || currentCategory === 'kyu') {
        if (!query) {
          kyuSection.style.display = '';
          visibleCount += document.querySelectorAll('.kyu-club-card').length;
        } else {
          // Filtrar clubes Kyu por texto
          let kyuVisible = 0;
          const kyuCards = kyuSection.querySelectorAll('.kyu-club-card');
          kyuCards.forEach(card => {
            const text = card.textContent.toLowerCase();
            if (text.includes(query)) {
              card.style.display = '';
              kyuVisible++;
            } else {
              card.style.display = 'none';
            }
          });
          if (kyuVisible > 0) {
            kyuSection.style.display = '';
            visibleCount += kyuVisible;
          } else {
            kyuSection.style.display = 'none';
          }
        }
      } else {
        kyuSection.style.display = 'none';
      }
    }

    // Actualizar contador y alerta de vacíos
    if (countBadge) {
      countBadge.textContent = visibleCount;
    }

    if (noResultsAlert) {
      noResultsAlert.style.display = visibleCount === 0 ? 'block' : 'none';
    }
  }

  // Event Listeners para botones de filtro
  filterBtns.forEach(btn => {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      filterBtns.forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      currentCategory = this.getAttribute('data-filter') || 'all';
      filterMembers();
    });
  });

  // Event Listener para campo de búsqueda
  if (searchInput) {
    searchInput.addEventListener('input', function () {
      currentSearchQuery = this.value;
      filterMembers();
    });

    // Botón o tecla escape para limpiar búsqueda
    searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        this.value = '';
        currentSearchQuery = '';
        filterMembers();
      }
    });
  }

  // Conteo inicial
  filterMembers();
}

/* ==========================================================================
   LÍNEA DE TIEMPO INTERACTIVA EN UN SOLO RECUADRO (HISTORIA DEL KARATE-DO)
   ========================================================================== */
function initInteractiveTimeline() {
  const box = document.getElementById('historiaUnifiedBox');
  const eraBtns = Array.from(document.querySelectorAll('.timeline-era-btn[data-era]'));
  const eraBlocks = Array.from(document.querySelectorAll('.era-timeline-section'));
  const prevBtn = document.getElementById('historiaPrevBtn');
  const nextBtn = document.getElementById('historiaNextBtn');
  const counterEl = document.getElementById('historiaStepCounter');
  const progressEl = document.getElementById('historiaProgressFill');
  const modeToggleBtn = document.getElementById('historiaToggleAllBtn');

  if (!eraBtns.length || !eraBlocks.length) return;

  const total = eraBlocks.length;
  let currentIndex = 0;
  let showAll = false;

  function renderState(shouldScroll) {
    if (box) {
      box.classList.toggle('show-all', showAll);
    }

    if (modeToggleBtn) {
      modeToggleBtn.classList.toggle('active', showAll);
      modeToggleBtn.innerHTML = showAll
        ? '<i class="bi bi-layout-text-window"></i> Vista por etapa'
        : '<i class="bi bi-list-ul"></i> Ver todas';
      modeToggleBtn.setAttribute('aria-pressed', String(showAll));
    }

    eraBtns.forEach((btn, idx) => {
      const isActive = showAll || idx === currentIndex;
      btn.classList.toggle('active', showAll ? false : idx === currentIndex);
      btn.setAttribute('aria-selected', String(!showAll && idx === currentIndex));
    });

    eraBlocks.forEach((block, idx) => {
      const visible = showAll || idx === currentIndex;
      block.classList.toggle('is-hidden', !visible);
      block.hidden = !visible;
    });

    if (counterEl) {
      counterEl.textContent = `Etapa ${currentIndex + 1} de ${total}`;
    }

    if (progressEl) {
      const pct = showAll ? 100 : ((currentIndex + 1) / total) * 100;
      progressEl.style.width = `${pct}%`;
    }

    if (prevBtn) prevBtn.disabled = currentIndex === 0;
    if (nextBtn) nextBtn.disabled = currentIndex === total - 1;

    if (shouldScroll && box) {
      const top = box.getBoundingClientRect().top + window.scrollY - 76;
      if (window.scrollY > top) {
        window.scrollTo({ top, behavior: 'smooth' });
      }
    }
  }

  eraBtns.forEach((btn, idx) => {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      showAll = false;
      currentIndex = idx;
      renderState(false);
    });
  });

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      if (currentIndex > 0) {
        showAll = false;
        currentIndex -= 1;
        renderState(true);
      }
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      if (currentIndex < total - 1) {
        showAll = false;
        currentIndex += 1;
        renderState(true);
      }
    });
  }

  if (modeToggleBtn) {
    modeToggleBtn.addEventListener('click', () => {
      showAll = !showAll;
      renderState(false);
    });
  }

  renderState(false);
}
