/* globals document, window, navigator, location, localStorage */

'use strict';

// Light/dark theme, as on the other Postal Systems sites. The chosen theme is
// stored in localStorage ("inboxclassicTheme"); when unset, the CSS follows
// prefers-color-scheme (the dark theme is registered with prefersdark). A small
// inline script in each page's <head> applies the stored value before first
// paint, so there is no flash.
(function () {
    function storedTheme() {
        try {
            return localStorage.getItem('inboxclassicTheme');
        } catch (_err) {
            return null;
        }
    }

    function effectiveTheme() {
        let stored = storedTheme();
        if (stored === 'light' || stored === 'dark') {
            return stored;
        }
        return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }

    function updateToggleIcons() {
        let theme = effectiveTheme();
        for (let elm of document.querySelectorAll('.theme-toggle-light')) {
            elm.classList.toggle('hidden', theme !== 'dark');
        }
        for (let elm of document.querySelectorAll('.theme-toggle-dark')) {
            elm.classList.toggle('hidden', theme === 'dark');
        }
    }

    for (let btn of document.querySelectorAll('.theme-toggle-btn')) {
        btn.addEventListener('click', () => {
            let next = effectiveTheme() === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', next);
            try {
                localStorage.setItem('inboxclassicTheme', next);
            } catch (_err) {
                // private mode, the theme just does not persist
            }
            updateToggleIcons();
            document.dispatchEvent(new Event('themechange'));
        });
    }

    if (window.matchMedia) {
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
            updateToggleIcons();
            document.dispatchEvent(new Event('themechange'));
        });
    }
    updateToggleIcons();
    window.inboxclassicTheme = effectiveTheme;
})();

// The visitor's platform: its download is the button, the others are links
// under it, and the screenshots are its own, the main window light or dark as
// the page is. Without this all three downloads show, Windows first, with the
// light Windows screenshots.
(function () {
    let platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
    let agent = navigator.userAgent;
    let os = '';
    if (/mac/i.test(platform) && navigator.maxTouchPoints < 2) {
        os = 'mac';
    } else if (/win/i.test(platform)) {
        os = 'windows';
    } else if (/linux/i.test(platform) && !/android/i.test(agent)) {
        os = 'linux';
    }

    // the pixel size of each screenshot, per platform, so the page does not
    // jump when one is swapped in; update these when the screenshots change
    let sizes = {
        windows: {
            'read-1-html': [1084, 751],
            'read-1c-html-dark': [1084, 751],
            'account-1-form': [440, 421],
            'find-2-every-folder': [1084, 398],
            'pictures-4-list': [1084, 751],
            'write-5-new': [744, 400],
            'write-31-encrypt': [744, 400],
            'agents-4-send': [600, 473]
        },
        mac: {
            'read-1-html': [1100, 811],
            'read-1c-html-dark': [1100, 811],
            'account-1-form': [480, 510],
            'find-2-every-folder': [1100, 478],
            'pictures-4-list': [1100, 805],
            'write-5-new': [760, 400],
            'write-31-encrypt': [760, 400],
            'agents-4-send': [560, 445]
        },
        linux: {
            'read-1-html': [1250, 750],
            'read-1c-html-dark': [1250, 750],
            'account-1-form': [540, 548],
            'find-2-every-folder': [1250, 398],
            'pictures-4-list': [1240, 740],
            'write-5-new': [750, 400],
            'write-31-encrypt': [750, 400],
            'agents-4-send': [528, 481]
        }
    };

    // the platform whose screenshots show: Windows until one is chosen
    let shown = 'windows';

    // each screenshot of the platform shown; one with data-shot-dark (the
    // main window at the top) is that platform's dark one while the page is
    // dark, with its own alt text from data-alt-dark
    function showShots() {
        let dark = window.inboxclassicTheme && window.inboxclassicTheme() === 'dark';
        for (let img of document.querySelectorAll('img[data-shot]')) {
            if (!img.hasAttribute('data-alt-light')) {
                img.setAttribute('data-alt-light', img.alt);
            }
            let darkName = dark && img.getAttribute('data-shot-dark');
            let name = darkName || img.getAttribute('data-shot');
            let size = sizes[shown] && sizes[shown][name];
            let src = 'img/' + shown + '/' + name + '.png';
            if (img.getAttribute('src') !== src) {
                img.src = src;
            }
            img.alt = darkName ? img.getAttribute('data-alt-dark') : img.getAttribute('data-alt-light');
            img.classList.toggle('app-shot-dark', Boolean(darkName));
            if (size) {
                img.width = size[0];
                img.height = size[1];
            }
        }
    }

    function choose(chosen) {
        document.documentElement.setAttribute('data-os', chosen);
        shown = chosen;
        showShots();
    }

    for (let link of document.querySelectorAll('.os-also a')) {
        link.addEventListener('click', event => {
            event.preventDefault();
            choose(link.getAttribute('data-os'));
        });
    }
    document.addEventListener('themechange', showShots);

    // a link to one platform's download (#download-mac) chooses it
    let linked = /^#download-(windows|mac|linux)$/.exec(location.hash);
    if (linked || os) {
        choose(linked ? linked[1] : os);
    } else {
        showShots();
    }
})();

// Tabs on a terminal (the Arch / Omarchy card: Intel / AMD or ARM). Without
// the script both command sets show, each with its own label. ARM is chosen
// first when the browser says it runs on ARM.
(function () {
    for (let terminal of document.querySelectorAll('.ui-terminal[data-tabs]')) {
        let tabs = Array.from(terminal.querySelectorAll('[role="tab"]'));
        let select = (tab, focus) => {
            for (let other of tabs) {
                let selected = other === tab;
                other.setAttribute('aria-selected', selected ? 'true' : 'false');
                other.tabIndex = selected ? 0 : -1;
                document.getElementById(other.getAttribute('aria-controls')).hidden = !selected;
            }
            if (focus) {
                tab.focus();
            }
        };
        tabs.forEach((tab, i) => {
            tab.addEventListener('click', () => select(tab));
            tab.addEventListener('keydown', event => {
                let step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
                if (step) {
                    event.preventDefault();
                    select(tabs[(i + step + tabs.length) % tabs.length], true);
                }
            });
        });
        terminal.classList.add('has-tabs');
        terminal.querySelector('.ui-terminal-tabs').classList.remove('hidden');
        terminal.querySelector('.ui-terminal-title').hidden = true;
        select(tabs[0]);

        let arm = tabs.find(tab => /aarch64|arm/i.test(tab.getAttribute('aria-controls')));
        if (arm && /aarch64|arm/i.test(navigator.userAgent)) {
            select(arm);
        } else if (arm && navigator.userAgentData && navigator.userAgentData.getHighEntropyValues) {
            navigator.userAgentData.getHighEntropyValues(['architecture']).then(
                values => {
                    if (values.architecture === 'arm') {
                        select(arm);
                    }
                },
                () => {}
            );
        }
    }
})();

// Copy buttons for the commands on the page (the Linux terminal cards): the
// <code> lines of the target, one per line, from the tab that is showing.
// They stay hidden where the clipboard is not available (no script, or not
// https).
(function () {
    if (!navigator.clipboard) {
        return;
    }
    for (let btn of document.querySelectorAll('.copy-btn')) {
        let target = document.getElementById(btn.getAttribute('data-copy'));
        let label = btn.querySelector('.copy-label');
        btn.classList.remove('hidden');
        btn.addEventListener('click', () => {
            let codes = Array.from(target.querySelectorAll('code')).filter(code => !code.closest('[hidden]'));
            let text = codes.map(code => code.textContent).join('\n');
            navigator.clipboard.writeText(text).then(
                () => {
                    label.textContent = 'Copied';
                    setTimeout(() => {
                        label.textContent = 'Copy';
                    }, 2000);
                },
                () => {}
            );
        });
    }
})();

// The Linux download chooser (a <details>): closed by a click elsewhere, by Escape, and once a choice is taken
(function () {
    const choosers = () => document.querySelectorAll('details.linux-chooser[open]');
    document.addEventListener('click', event => {
        for (const chooser of choosers()) {
            if (!chooser.contains(event.target) || event.target.closest('.linux-menu a')) chooser.open = false;
        }
    });
    document.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        for (const chooser of choosers()) {
            chooser.open = false;
            chooser.querySelector('summary').focus();
        }
    });
})();
