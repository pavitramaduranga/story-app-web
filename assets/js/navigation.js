(function () {
  const GA_MEASUREMENT_ID = 'G-YS5KX79KBQ';

  function canonicalizeIndexUrl() {
    const path = window.location.pathname;
    if (!path.endsWith('/index.html')) return;

    const cleanPath = path.slice(0, -'index.html'.length) || '/';
    window.location.replace(`${cleanPath}${window.location.search}${window.location.hash}`);
  }

  function initializeNavigation(navToggle) {
    const navBar = navToggle.closest('nav');
    if (!navBar) return;
    const navLinks = navBar.querySelector('.nav-links');
    if (!navLinks) return;

    function closeNav() {
      navLinks.setAttribute('data-visible', 'false');
      navToggle.setAttribute('aria-expanded', 'false');
    }

    navToggle.addEventListener('click', () => {
      const isOpen = navLinks.getAttribute('data-visible') === 'true';
      const nextState = String(!isOpen);
      navLinks.setAttribute('data-visible', nextState);
      navToggle.setAttribute('aria-expanded', nextState);
    });

    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeNav);
    });

    navBar.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
        closeNav();
        navToggle.focus();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 1080) {
        closeNav();
      }
    });
  }

  function ensureAnalyticsLoaded() {
    if (!GA_MEASUREMENT_ID || window.__gaInitialized) {
      return;
    }

    window.__gaInitialized = true;

    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function gtag() {
      window.dataLayer.push(arguments);
    };

    window.gtag('js', new Date());
    window.gtag('config', GA_MEASUREMENT_ID);

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
    document.head.appendChild(script);
  }

  function getVisibleText(link) {
    return (link.textContent || '').replace(/\s+/g, ' ').trim() ||
      (link.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
  }

  function normalizeStore(store) {
    if (store === 'app-store' || store === 'app_store') return 'app_store';
    if (store === 'google-play' || store === 'google_play') return 'google_play';
    return store || 'unknown';
  }

  function inferStore(link) {
    const href = link.href || '';
    if (href.includes('apps.apple.com')) return 'app_store';
    if (href.includes('play.google.com/store')) return 'google_play';
    return normalizeStore(link.getAttribute('data-store-link'));
  }

  function getPageLocation(link) {
    if (link.closest('footer')) return 'footer';
    if (link.closest('nav')) return 'navigation';

    const path = window.location.pathname.replace(/\/$/, '');
    if (!path || path === '/index.html') return 'homepage';
    if (path.endsWith('/app-links.html')) return 'app_links_page';
    if (path.endsWith('/early-bird-signup.html')) return 'early_bird_page';
    if (path === '/blogs.html' || path.startsWith('/blog') || path.includes('/blog-')) return 'blog';
    return 'site';
  }

  function getTrackingAttribute(link, attribute) {
    const element = link.closest(`[${attribute}]`);
    return element?.getAttribute(attribute)?.trim() || '';
  }

  function getContentType(path) {
    if (path === '/' || path === '/index.html') return 'homepage';
    if (path === '/app-links.html') return 'download_page';
    if (path === '/blogs.html') return 'blog_hub';
    if (path.startsWith('/blog/')) {
      if (/^\/blog\/bedtime-stories-by-age\/?$/.test(path)) return 'age_hub';
      if (/^\/blog\/bedtime-stories-for-[2-5]-year-olds\/?$/.test(path)) return 'age_article';
      if (/best-bedtime-story-app/.test(path)) return 'comparison';
      return 'blog';
    }
    if (/^\/blog-bedtime-stories-for-[2-5]-year-olds\.html$/.test(path)) return 'age_article';
    if (path.startsWith('/blog-')) return 'blog';
    return 'page';
  }

  function getCtaLocation(link) {
    const explicitLocation = link.getAttribute('data-cta-placement') ||
      getTrackingAttribute(link, 'data-cta-placement');
    if (explicitLocation) return explicitLocation;
    if (link.closest('.direct-path-card')) return 'direct_path';
    if (link.closest('.article-callout')) return 'article_callout';
    if (link.closest('.article-cta, .app-download-cta')) return 'article_cta';
    return link.closest('footer') ? 'footer' : link.closest('nav') ? 'navigation' : 'content';
  }

  function getCtaId(link, platform = 'app') {
    const suppliedId = link.getAttribute('data-cta-id') || getTrackingAttribute(link, 'data-cta-id');
    if (suppliedId) return suppliedId;
    const path = window.location.pathname.replace(/\/$/, '') || '/';
    const slug = path.split('/').filter(Boolean).pop()?.replace(/\.html$/, '') || 'home';
    return `${slug}_${getCtaLocation(link)}_${platform}`.toLowerCase().replace(/[^a-z0-9_]+/g, '_');
  }

  function isPromotionalAppCta(link) {
    return link.hasAttribute('data-app-cta') ||
      link.hasAttribute('data-engagement-link') ||
      link.hasAttribute('data-cta-placement') ||
      Boolean(link.closest('[data-cta-placement]')) ||
      link.classList.contains('nav-download-link') ||
      link.classList.contains('btn') ||
      Boolean(link.closest('.article-cta, .article-app-discovery, .app-download-cta'));
  }

  function getCampaignParams() {
    const currentParams = new URLSearchParams(window.location.search);
    const campaignParams = {};
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach((name) => {
      const value = currentParams.get(name);
      if (value) campaignParams[name] = value;
    });

    if (!campaignParams.utm_source && /(^|\.)pinterest\./i.test(document.referrer)) {
      campaignParams.utm_source = 'pinterest';
      campaignParams.utm_medium = 'social';
      campaignParams.utm_campaign = 'pinterest_sales_funnel';
    }

    return campaignParams;
  }

  function getCampaignEventParams() {
    const campaignParams = getCampaignParams();
    return Object.fromEntries(
      Object.entries(campaignParams).map(([name, value]) => [
        name.replace(/^utm_/, 'campaign_'),
        value
      ])
    );
  }

  function withCampaignParams(href, fallbackParams = {}) {
    const url = new URL(href, window.location.href);
    const campaignParams = {
      ...fallbackParams,
      ...getCampaignParams()
    };

    Object.entries(campaignParams).forEach(([name, value]) => {
      if (value && !url.searchParams.has(name)) {
        url.searchParams.set(name, value);
      }
    });

    return url.href;
  }

  function getTrackedClick(link) {
    const href = link.href || '';
    const url = new URL(href, window.location.href);
    const sourcePage = window.location.pathname || '/';
    const ctaLocation = getCtaLocation(link);
    const baseParams = {
      link_location: getPageLocation(link),
      cta_placement: ctaLocation,
      link_text: getVisibleText(link),
      outbound_url: url.href,
      ...getCampaignEventParams()
    };

    ['content_slug', 'content_topic', 'cta_variant'].forEach((name) => {
      const value = getTrackingAttribute(link, `data-${name.replaceAll('_', '-')}`);
      if (value) baseParams[name] = value;
    });

    if (url.hostname === 'apps.apple.com' || url.hostname === 'play.google.com') {
      const platform = inferStore(link) === 'app_store' ? 'ios' : 'android';
      return {
        name: 'app_store_click',
        params: {
          cta_placement: ctaLocation,
          ...(baseParams.cta_variant ? { cta_variant: baseParams.cta_variant } : {}),
          platform,
          source_page: sourcePage,
          cta_id: getCtaId(link, platform),
          cta_location: ctaLocation,
          content_type: getContentType(sourcePage),
          destination: platform === 'ios' ? 'app_store' : 'google_play'
        }
      };
    }

    if (url.protocol === 'mailto:' && url.pathname.toLowerCase() === 'hello@baboostories.com') {
      return {
        name: 'contact_click',
        params: baseParams
      };
    }

    if (url.origin === window.location.origin && url.pathname.endsWith('/early-bird-signup.html')) {
      return {
        name: 'early_bird_signup_click',
        params: baseParams
      };
    }

    if (url.origin === window.location.origin && url.pathname.endsWith('/app-links.html') && isPromotionalAppCta(link)) {
      return {
        name: 'app_cta_click',
        params: {
          source_page: sourcePage,
          cta_id: getCtaId(link),
          cta_location: ctaLocation,
          destination: '/app-links.html',
          content_type: getContentType(sourcePage)
        }
      };
    }

    if (link.closest('main article') && url.origin === window.location.origin &&
        /^\/blog[/-]/.test(url.pathname) && url.pathname !== sourcePage) {
      return { name: 'related_article_click', params: {
        source_page: sourcePage, destination: url.pathname
      } };
    }

    if (link.hasAttribute('data-engagement-link') || url.hash) {
      return {
        name: 'homepage_engagement_click',
        params: {
          ...baseParams,
          engagement_target: link.getAttribute('data-engagement-link') || url.hash.replace('#', '')
        }
      };
    }

    return null;
  }

  function trackClickIntent(event) {
    if (!event.target || typeof event.target.closest !== 'function') return;

    const link = event.target.closest('a[href]');
    if (!link || typeof window.gtag !== 'function') return;

    const trackedClick = getTrackedClick(link);
    if (!trackedClick) return;

    window.gtag('event', trackedClick.name, {
      ...trackedClick.params,
      transport_type: 'beacon'
    });
  }

  function initializeIntentTracking() {
    document.addEventListener('click', trackClickIntent);
  }

  function initializeFaqTracking() {
    document.querySelectorAll('.faq-list details').forEach((details) => {
      details.addEventListener('toggle', () => {
        if (!details.open || typeof window.gtag !== 'function') return;

        const summary = details.querySelector('summary');
        window.gtag('event', 'faq_opened', {
          faq_question: (summary?.textContent || '').replace(/\s+/g, ' ').trim(),
          link_location: getPageLocation(details),
          cta_placement: 'faq'
        });
      });
    });
  }

  function initializeCampaignLinkDecoration() {
    document.querySelectorAll('a[href]').forEach((link) => {
      const url = new URL(link.href, window.location.href);

      if (url.hostname === 'apps.apple.com' || url.hostname === 'play.google.com') {
        link.href = withCampaignParams(url.href);
      }

      if (/^(.+\.)?pinterest\.com$/i.test(url.hostname)) {
        link.href = withCampaignParams(url.href, {
          utm_source: 'baboo_stories',
          utm_medium: 'website',
          utm_campaign: 'pinterest_profile'
        });
      }
    });
  }

  function initializeFooterYear() {
    document.querySelectorAll('#year, #current-year').forEach((yearElement) => {
      yearElement.textContent = new Date().getFullYear();
    });
  }

  // Story markers belong on headings. Ignore illustrations and parent prompts.
  function storyParagraphs(heading) {
    let node = heading.nextElementSibling;
    if (node?.matches('.story-sample')) return [...node.querySelectorAll('p')];
    const paragraphs = [];
    while (node?.matches('img, figure, p')) {
      if (node.matches('p') && !node.querySelector('strong:first-child')) paragraphs.push(node);
      node = node.nextElementSibling;
    }
    return paragraphs;
  }

  function initializeReading() {
    if (!/^\/blog[/-]/.test(location.pathname)) return;
    const article = document.querySelector('main article');
    if (!article || typeof window.gtag !== 'function') return;

    const stories = [...article.querySelectorAll('[data-story-id]')].map((heading, i) => {
      const lines = storyParagraphs(heading);
      const words = lines.reduce((sum, p) => sum + p.textContent.trim().split(/\s+/).length, 0);
      return {
        first: lines[0], middle: lines[Math.floor(lines.length / 2)], last: lines[lines.length - 1],
        params: { story_id: heading.dataset.storyId, story_index: i + 1 },
        // A conservative engagement proxy, not proof that a story was read.
        minimum: Math.max(10, Math.ceil(words / 4)), seconds: 0, started: false,
        halfway: false, done: false
      };
    }).filter(s => s.first);
    const buttons = [...article.querySelectorAll(
      'a[href*="apps.apple.com"], a[href*="play.google.com/store"], a[href$="/app-links.html"]'
    )];
    const viewed = new Set();
    const reading = [30, 60, 120, 180];
    const depths = [25, 50, 75, 90];
    let elapsed = 0;
    let lastInput = performance.now();
    let previous = lastInput;
    let scrolled = false;
    let timer;

    function emit(name, params) {
      window.gtag('event', name, { source_page: location.pathname, ...params });
    }

    function visible(element) {
      const box = element.getBoundingClientRect();
      const height = Math.min(innerHeight, box.bottom) - Math.max(0, box.top);
      return box.width > 0 && box.height > 0 && box.left < innerWidth && box.right > 0 &&
        height >= Math.min(box.height, innerHeight) / 2;
    }

    function sample() {
      const now = performance.now();
      const delta = Math.min(1.25, (now - previous) / 1000);
      previous = now;
      if (document.hidden || now - lastInput > 60000) return;
      const bounds = article.getBoundingClientRect();
      if (bounds.top >= innerHeight || !bounds.height) return;
      const depth = 100 * (innerHeight - bounds.top) / bounds.height;
      while (scrolled && depth >= depths[0]) emit('scroll_depth', { percent_scrolled: depths.shift() });
      if (bounds.bottom <= 0) return;
      elapsed += delta;
      if (elapsed >= reading[0]) emit('reading_time', { active_seconds: reading.shift() });

      for (const link of buttons) {
        const placement = getCtaLocation(link);
        if (viewed.has(placement) || !visible(link)) continue;
        viewed.add(placement);
        emit('app_cta_viewed', {
          cta_placement: placement, cta_variant: getTrackingAttribute(link, 'data-cta-variant')
        });
      }

      for (const story of stories) {
        if (story.done) continue;
        if (!story.started) {
          if (!visible(story.first)) continue;
          story.started = true;
          emit('story_started', story.params);
        }
        const top = story.first.getBoundingClientRect().top;
        const bottom = story.last.getBoundingClientRect().bottom;
        if (Math.min(bottom, innerHeight) - Math.max(0, top) < Math.min(80, (bottom - top) / 2)) continue;
        story.seconds += delta;
        if (visible(story.middle) && story.seconds >= story.minimum / 3) story.halfway = true;
        if (story.halfway && story.seconds >= story.minimum && visible(story.last)) {
          story.done = true;
          emit('story_completed', { ...story.params, active_seconds: Math.floor(story.seconds) });
        }
      }
    }

    function resume() {
      previous = lastInput = performance.now();
      if (!document.hidden && !timer) timer = setInterval(sample, 1000);
    }
    function pause() {
      clearInterval(timer);
      timer = null;
    }
    function activity(event) {
      if (event.type === 'scroll') scrolled = true;
      lastInput = performance.now();
    }
    for (const type of ['scroll', 'pointerdown', 'keydown', 'touchstart']) {
      window.addEventListener(type, activity, { passive: true });
    }
    document.addEventListener('visibilitychange', () => document.hidden ? pause() : resume());
    window.addEventListener('pagehide', pause);
    window.addEventListener('pageshow', resume);
    resume();
  }

  function initializePage() {
    document.querySelectorAll('.nav-toggle').forEach(initializeNavigation);
    initializeFooterYear();
    ensureAnalyticsLoaded();
    initializeCampaignLinkDecoration();
    initializeIntentTracking();
    initializeFaqTracking();
    initializeReading();
  }

  canonicalizeIndexUrl();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializePage);
  } else {
    initializePage();
  }
})();
