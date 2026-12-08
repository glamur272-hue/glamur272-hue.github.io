/**
 * Яндекс.Метрика — единая точка для koleso-balans.ru
 *
 * Счётчик: замените YM_COUNTER_ID на реальный номер из metrika.yandex.ru.
 * Пока стоит заглушка — цели и код уже работают, события уйдут после подстановки ID.
 *
 * Цели (JS-события reachGoal), воронка промо → оффер → тест → заявка:
 *   promo_read_50  — скролл ≥50% (страницы с data-ym-scroll)
 *   promo_read_100 — скролл ≥95% / дочитал
 *   click_cta      — клик по [data-ym-goal="click_cta"]
 *   test_start     — старт теста «Колесо Ресурса»
 *   test_done      — тест завершён (показан результат)
 *   lead_submit    — заявка / контакт [data-ym-goal="lead_submit"]
 *
 * В init включены: вебвизор, карта кликов, trackLinks.
 * Аналитика форм включается в настройках счётчика (Метрика → Настройки → Дополнительно)
 * и подхватывается автоматически; на сайте отдельных форм пока нет — lead идёт через Telegram.
 */
(function (window, document) {
  'use strict';

  // >>> ЗАГЛУШКА: подставьте номер счётчика Яндекс.Метрики (одно место) <<<
  var YM_COUNTER_ID = 0;

  var fired = Object.create(null);

  function goal(name) {
    if (!name || fired[name]) return;
    fired[name] = true;
    try {
      if (typeof window.ym === 'function') {
        window.ym(YM_COUNTER_ID, 'reachGoal', name);
      }
    } catch (e) { /* ignore */ }
  }

  function goalOnce(name) {
    goal(name);
  }

  // Можно сбрасывать one-shot для повторных действий (например, пройти тест снова)
  function goalAlways(name) {
    if (!name) return;
    try {
      if (typeof window.ym === 'function') {
        window.ym(YM_COUNTER_ID, 'reachGoal', name);
      }
    } catch (e) { /* ignore */ }
  }

  window.kbMetrika = {
    counterId: YM_COUNTER_ID,
    goal: goalOnce,
    goalAlways: goalAlways,
    resetGoal: function (name) { if (name) delete fired[name]; }
  };

  // Стандартный сниппет Метрики
  (function (m, e, t, r, i, k, a) {
    m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
    m[i].l = 1 * new Date();
    for (var j = 0; j < document.scripts.length; j++) {
      if (document.scripts[j].src === r) return;
    }
    k = e.createElement(t);
    a = e.getElementsByTagName(t)[0];
    k.async = 1;
    k.src = r;
    a.parentNode.insertBefore(k, a);
  })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');

  window.ym(YM_COUNTER_ID, 'init', {
    clickmap: true,
    trackLinks: true,
    accurateTrackBounce: true,
    webvisor: true,
    ecommerce: 'dataLayer'
  });

  function scrollDepth() {
    var doc = document.documentElement;
    var body = document.body;
    var scrollTop = window.pageYOffset || doc.scrollTop || body.scrollTop || 0;
    var height = Math.max(
      body.scrollHeight, doc.scrollHeight,
      body.offsetHeight, doc.offsetHeight,
      doc.clientHeight
    );
    var view = window.innerHeight || doc.clientHeight;
    if (height <= view) return 100;
    return Math.min(100, Math.round(((scrollTop + view) / height) * 100));
  }

  function bindScrollGoals() {
    var root = document.documentElement;
    if (!root.hasAttribute('data-ym-scroll') && !document.body.hasAttribute('data-ym-scroll')) {
      return;
    }
    var hit50 = false;
    var hit100 = false;
    function check() {
      var d = scrollDepth();
      if (!hit50 && d >= 50) {
        hit50 = true;
        goalOnce('promo_read_50');
      }
      if (!hit100 && d >= 95) {
        hit100 = true;
        goalOnce('promo_read_100');
      }
    }
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check, { passive: true });
    check();
  }

  function bindClickGoals() {
    document.addEventListener('click', function (e) {
      var el = e.target && e.target.closest ? e.target.closest('[data-ym-goal]') : null;
      if (!el) return;
      var raw = el.getAttribute('data-ym-goal');
      if (!raw) return;
      // Можно несколько целей через запятую: data-ym-goal="click_cta,lead_submit"
      raw.split(',').forEach(function (name) {
        name = name.replace(/^\s+|\s+$/g, '');
        if (name) goalOnce(name);
      });
    }, true);
  }

  function onReady(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else {
      fn();
    }
  }

  onReady(function () {
    bindScrollGoals();
    bindClickGoals();
  });
})(window, document);
