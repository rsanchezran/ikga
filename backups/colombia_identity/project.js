/* ==========================================================================
   IKGA COLOMBIA - Global Project JavaScript
   ========================================================================== */

document.addEventListener('DOMContentLoaded', function () {
  // Mobile Navigation Toggle
  const hbg = document.getElementById('ikga-hbg');
  const menu = document.getElementById('ikga-menu');

  if (hbg && menu) {
    hbg.addEventListener('click', function (e) {
      e.stopPropagation();
      menu.classList.toggle('open');
      const expanded = menu.classList.contains('open');
      hbg.setAttribute('aria-expanded', expanded);
    });

    // Close mobile menu when clicking outside
    document.addEventListener('click', function (event) {
      if (!menu.contains(event.target) && !hbg.contains(event.target)) {
        menu.classList.remove('open');
        hbg.setAttribute('aria-expanded', 'false');
      }
    });

    // Close menu when a link inside it is clicked
    const menuLinks = menu.querySelectorAll('a');
    menuLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        menu.classList.remove('open');
        hbg.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Active Navigation link detection based on path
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
    // Check partial matches
    const allLinks = document.querySelectorAll('#ikga-topnav ul a');
    allLinks.forEach(function (link) {
      const href = link.getAttribute('href');
      if (href && href !== '/' && href !== 'index.html' && currentPath.includes(href.replace('.html', ''))) {
        link.classList.add('ikga-current');
        link.classList.add('active');
      }
    });
  }
});
