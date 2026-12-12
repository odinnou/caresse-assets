(function () {
    var source = document.querySelector('#hero-cta, #hero-store-cta, #demo-store-cta, #post-listen-store-cta');
    if (!source) return;

    var userAgent = navigator.userAgent || navigator.vendor || '';
    var isAndroid = /Android/i.test(userAgent);
    var isIOS = /iPhone|iPad|iPod/i.test(userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var isMac = /Macintosh|Mac OS X/i.test(userAgent) || (!userAgent && /^Mac/.test(navigator.platform));
    var template = document.getElementById('download-choice');
    var chooser = template && !isAndroid && !isIOS && !isMac;
    var buttons = document.querySelectorAll('a.cta-pink, a.cta-fire, a.hero-store-cta, a.store-badge');
    var dialog;

    function webOption(position) {
        var option = template.content.querySelector('.web-app-option').cloneNode(true);
        var anchor = option.querySelector('a');
        anchor.dataset.umamiEventPosition = position;
        if (position === 'sticky') anchor.querySelector('.web-label').textContent = template.dataset.shortLabel;
        return option;
    }

    function offerChoice(button) {
        // Modified clicks and older browsers still open the localized choice page.
        button.href = template.dataset.path;
        if (typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;
        button.setAttribute('aria-haspopup', 'dialog');
        button.addEventListener('click', function (event) {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
            event.preventDefault();
            if (!dialog) {
                dialog = template.content.querySelector('dialog').cloneNode(true);
                document.body.appendChild(dialog);
            }
            dialog.showModal();
        });
    }

    if (isAndroid || isIOS) document.documentElement.classList.add('store-platform-known');
    Array.prototype.forEach.call(buttons, function (button) {
        if (!isCaresseStoreLink(button.href)) return;
        // A named store badge is always a direct link to that particular store.
        if (!button.classList.contains('store-badge')) {
            if (isAndroid) button.href = 'https://play.google.com/store/apps/details?id=studio.mokuton.caresse';
            if (chooser) offerChoice(button);
        }
        if (!template) return;

        // A primary button may be followed by both badges. Share one web link.
        var group = button.closest('.store-controls') ||
            button.closest('.cta-group, .store-badges, p, .blog-hero > div, .article-hero > div') || button;
        var next = group.nextElementSibling;
        if (next && (next.matches('.store-badges') || next.matches('.store-controls') && next.querySelector('.store-badges'))) {
            group = next;
        }
        if (group.nextElementSibling?.matches('.web-app-option')) return;
        var position = button.dataset.ctaPosition || (button.closest('.hero') ? 'hero' : 'inline');
        group.after(webOption(position));
    });

    // Store navigation still works in browsers without visibility observers.
    if (typeof IntersectionObserver === 'undefined') return;

    var style = document.createElement('style');
    style.textContent = [
        '.mobile-store-cta{display:none}',
        '@media(max-width:768px){',
        'body{padding-bottom:calc(84px + env(safe-area-inset-bottom))}',
        '.mobile-store-cta{position:fixed;z-index:1000;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));display:flex;justify-content:center;pointer-events:none;opacity:0;transform:translateY(18px);transition:opacity .2s ease,transform .2s ease}',
        '.mobile-store-cta.is-visible{opacity:1;transform:translateY(0)}',
        '.mobile-store-cta > a{width:min(100%,460px);padding:15px 22px;border-radius:16px;background:var(--grad-pink);color:#fff;box-shadow:0 10px 30px rgba(63,35,90,.3);font-weight:700;text-align:center;text-decoration:none;pointer-events:none}',
        '.mobile-store-cta.is-visible a{pointer-events:auto}',
        '.mobile-store-cta.has-web{flex-direction:column;align-items:center;margin:auto;max-width:460px;border-radius:16px;background:white;box-shadow:0 6px 24px #21173526}',
        '.mobile-store-cta.has-web > a{box-sizing:border-box;box-shadow:none}',
        'body:has(.mobile-store-cta.has-web){padding-bottom:calc(132px + env(safe-area-inset-bottom))}',
        '}',
        '@media(prefers-reduced-motion:reduce){.mobile-store-cta{transition:none}}'
    ].join('');
    document.head.appendChild(style);

    var sticky = document.createElement('div');
    sticky.className = 'mobile-store-cta';
    sticky.setAttribute('aria-hidden', 'true');

    var link = document.createElement('a');
    link.href = source.href;
    link.target = source.target || '_blank';
    link.rel = 'noopener';
    link.tabIndex = -1;
    link.textContent = source.textContent.trim().replace(/\s+/g, ' ');
    link.addEventListener('click', function () {
        link.href = source.href;
    });
    sticky.appendChild(link);
    if (chooser) offerChoice(link);
    if (template) {
        sticky.classList.add('has-web');
        sticky.appendChild(webOption('sticky'));
    }
    sticky.inert = true;
    document.body.appendChild(sticky);

    var sourceVisible = true;
    var mobileViewport = window.matchMedia('(max-width:768px)');
    var visibleStoreLinks = [];
    function updateSticky() {
        var visible = mobileViewport.matches && !sourceVisible && visibleStoreLinks.length === 0;
        sticky.classList.toggle('is-visible', visible);
        sticky.setAttribute('aria-hidden', visible ? 'false' : 'true');
        sticky.inert = !visible;
        link.tabIndex = visible ? 0 : -1;
    }

    var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.target === source) {
                sourceVisible = entry.isIntersecting;
                return;
            }
            var index = visibleStoreLinks.indexOf(entry.target);
            if (entry.isIntersecting && index === -1) {
                visibleStoreLinks.push(entry.target);
            } else if (!entry.isIntersecting && index !== -1) {
                visibleStoreLinks.splice(index, 1);
            }
        });
        updateSticky();
    });
    observer.observe(source);

    // Ignore unrelated links and keep the sticky controls clear of inline choices.
    function isCaresseStoreLink(href) {
        try {
            var url = new URL(href, window.location.href);
            if (url.protocol !== 'https:') return false;
            return (url.hostname === 'apps.apple.com' && /\/id6758887086\/?$/.test(url.pathname)) ||
                (url.hostname === 'play.google.com' && url.pathname === '/store/apps/details' &&
                    url.searchParams.get('id') === 'studio.mokuton.caresse');
        } catch (_) {
            return false;
        }
    }
    Array.prototype.forEach.call(document.querySelectorAll('a[href]'), function (storeLink) {
        if (storeLink === source || sticky.contains(storeLink)) return;
        if (isCaresseStoreLink(storeLink.href) || storeLink.closest('.web-app-option') ||
            (chooser && storeLink.getAttribute('href') === template.dataset.path)) {
            observer.observe(storeLink);
        }
    });

    if (mobileViewport.addEventListener) {
        mobileViewport.addEventListener('change', updateSticky);
    } else if (mobileViewport.addListener) {
        mobileViewport.addListener(updateSticky);
    }
})();
