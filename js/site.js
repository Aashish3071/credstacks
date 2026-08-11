/* ============================================================
   CREDSTACKS | Site behaviour
   Header nav, products dropdown, FAQ accordions, form handling
   ============================================================ */

(function () {
  'use strict';

  var DESKTOP = window.matchMedia('(min-width: 901px)');

  /* ---------- Header: mobile toggle + products dropdown ---------- */
  function initHeader() {
    var nav = document.getElementById('site-nav');
    var toggle = document.querySelector('.nav-toggle');
    var trigger = document.querySelector('.nav__trigger');
    var menu = document.getElementById('products-menu');
    if (!nav) return;

    function syncNav() {
      if (DESKTOP.matches) {
        nav.hidden = false;
        if (toggle) toggle.setAttribute('aria-expanded', 'false');
      } else {
        nav.hidden = true;
        closeMenu();
      }
    }

    function openMenu() {
      if (!menu || !trigger) return;
      menu.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
    }

    function closeMenu() {
      if (!menu || !trigger) return;
      menu.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
    }

    if (toggle) {
      toggle.addEventListener('click', function () {
        var open = nav.hidden;
        nav.hidden = !open;
        toggle.setAttribute('aria-expanded', String(open));
        if (!open) closeMenu();
      });
    }

    if (trigger && menu) {
      // Set when the pointer opened the menu, so the click that follows a hover
      // does not immediately close what the user just revealed.
      var openedByHover = false;

      trigger.addEventListener('click', function () {
        if (menu.hidden) {
          openMenu();
        } else if (!openedByHover) {
          closeMenu();
        }
        openedByHover = false;
      });

      var group = trigger.closest('.nav__group');
      if (group) {
        group.addEventListener('mouseenter', function () {
          if (!DESKTOP.matches) return;
          openedByHover = menu.hidden;
          openMenu();
        });
        group.addEventListener('mouseleave', function () {
          if (!DESKTOP.matches) return;
          openedByHover = false;
          closeMenu();
        });
      }

      document.addEventListener('click', function (e) {
        if (!menu.hidden && !menu.contains(e.target) && e.target !== trigger && !trigger.contains(e.target)) {
          closeMenu();
        }
      });

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !menu.hidden) {
          closeMenu();
          trigger.focus();
        }
      });
    }

    if (DESKTOP.addEventListener) {
      DESKTOP.addEventListener('change', syncNav);
    } else if (DESKTOP.addListener) {
      DESKTOP.addListener(syncNav);
    }
    syncNav();
  }

  /* ---------- FAQ accordions ---------- */
  function initFaq() {
    document.querySelectorAll('.faq__q').forEach(function (btn) {
      var answer = document.getElementById(btn.getAttribute('aria-controls'));
      if (!answer) return;
      var icon = btn.querySelector('.faq__icon');

      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', String(!open));
        answer.hidden = open;
        if (icon) icon.textContent = open ? '+' : '−';
      });
    });
  }

  /* ---------- Forms ---------- */
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var PHONE = /^[+]?[\d\s\-()]{7,20}$/;

  function validate(field) {
    var value = (field.value || '').trim();
    if (field.hasAttribute('required') && !value) return 'This field is required.';
    if (value && field.type === 'email' && !EMAIL.test(value)) return 'Enter a valid email address.';
    if (value && field.type === 'tel' && !PHONE.test(value)) return 'Enter a valid phone number.';
    return '';
  }

  function initForms() {
    document.querySelectorAll('form[data-form]').forEach(function (form) {
      var status = form.querySelector('.form-status');
      var submit = form.querySelector('button[type="submit"]');

      function say(message) {
        if (!status) return;
        status.textContent = message;
        status.hidden = !message;
      }

      form.addEventListener('input', function () { say(''); });

      form.addEventListener('submit', function (e) {
        e.preventDefault();

        var fields = form.querySelectorAll('input, select, textarea');
        var firstError = null;
        var message = '';

        for (var i = 0; i < fields.length; i++) {
          var error = validate(fields[i]);
          if (error) { firstError = fields[i]; message = error; break; }
        }

        if (firstError) {
          say(message);
          firstError.focus();
          return;
        }

        if (submit) {
          var label = submit.textContent;
          submit.disabled = true;
          submit.textContent = 'Sending…';

          window.setTimeout(function () {
            form.reset();
            submit.disabled = false;
            submit.textContent = label;
            say('Thank you. Your request is in — our team will reach out within one business day.');
          }, 600);
        }
      });
    });
  }

  /* ---------- Sticky header shadow ---------- */
  function initStickyHeader() {
    var header = document.querySelector('.site-header');
    if (!header) return;

    var ticking = false;
    function update() {
      header.classList.toggle('is-stuck', window.scrollY > 8);
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { window.requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    update();
  }

  function init() {
    initHeader();
    initStickyHeader();
    initFaq();
    initForms();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
