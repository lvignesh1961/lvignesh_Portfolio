// Shared by every page: menu, day/night switch, gentle reveals.
(function () {
  var root = document.documentElement, toggle = document.querySelector('[data-nav-toggle]'), nav = document.querySelector('[data-nav-list]');
  if (toggle && nav) {
    var set = function (o) { nav.classList.toggle('is-open', o); toggle.setAttribute('aria-expanded', o); };
    toggle.addEventListener('click', function () { set(!nav.classList.contains('is-open')); });
    document.addEventListener('click', function (e) { if (!toggle.contains(e.target) && !(nav.contains(e.target) && !e.target.closest('a'))) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) { set(false); toggle.focus(); } });
  }
  document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
    b.addEventListener('click', function () {
      var dark = root.getAttribute('data-theme') !== 'dark';
      if (dark) root.setAttribute('data-theme', 'dark'); else root.removeAttribute('data-theme');
      try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch (e) {}
      dispatchEvent(new Event('themechange'));
    });
  });
  var items = document.querySelectorAll('[data-reveal]');
  if (!('IntersectionObserver' in window)) { items.forEach(function (i) { i.classList.add('is-in'); }); return; }
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
  items.forEach(function (i) { io.observe(i); });
})();
