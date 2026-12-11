// ==UserScript==
// @name         IGCD Enhancements
// @version      4.2
// @updateURL    https://raw.githubusercontent.com/Klumb3r/IGCD-Enhancements/main/IGCD-Enhancements.user.js
// @downloadURL  https://raw.githubusercontent.com/Klumb3r/IGCD-Enhancements/main/IGCD-Enhancements.user.js
// @author       Klumb3r
// @description  Shows logo, several links are now clickable, and adds external links to game pages
// @match        *://*.igcd.net/*
// @connect      raw.githubusercontent.com
// @connect      igcd-logo-reports.klumb3r.workers.dev
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// ==/UserScript==

(function() {
    'use strict';

    // === Shared text and label helpers ===

    // Remove accents and specific characters from a string
    const removeAccents = (text) => text.normalize('NFD').replace(/[\u0300-\u036fĐđĆć]/g, (match) => ({ 'Đ': 'D', 'đ': 'd', 'Ć': 'C', 'ć': 'c' }[match] || ''));

    // Normalize text for search URLs (remove accents and replace spaces with hyphens)
    const normalizeForSearch = (text) => removeAccents(text).trim().replace(/\s+/g, '+').replace(/&/g, '%26');

    // Normalize interface labels so page features work in English and French.
    const normalizeUiLabel = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLocaleLowerCase();
    const uiLabelEquals = (text, labels) => labels.some(label => {
        const value = normalizeUiLabel(text).replace(/:$/, '');
        const expected = normalizeUiLabel(label).replace(/:$/, '');
        return value === expected;
    });
    const uiLabelStartsWith = (text, labels) => labels.some(label => {
        const value = normalizeUiLabel(text);
        const expected = normalizeUiLabel(label);
        return value.startsWith(expected);
    });
    const findBoldUiLabel = (labels) => Array.from(document.querySelectorAll('b')).find(bold => uiLabelStartsWith(bold.textContent, labels));

    // === Real make catalog ===

    // Make IDs, ordered by numeric ID (not by country or make name)
    const makeIdsCacheKey = 'igcd-enhancements-make-ids-v1';
    const makeIdsRefreshTimeKey = 'igcd-enhancements-make-ids-refresh-time-v1';
    const makeIdsCatalogUrl = 'https://raw.githubusercontent.com/Klumb3r/IGCD-Enhancements/main/IGCD-Makes.json';
    const makeIdsRefreshInterval = 60 * 60 * 1000;
    let makeIdsPromise;

    const parseMakeIds = text => {
        const data = JSON.parse(text.replace(/^\uFEFF/, ''));
        if (data?.schemaVersion !== 1 || !data.makeIds || typeof data.makeIds !== 'object' || Array.isArray(data.makeIds)) {
            throw new Error('Invalid make ID catalog');
        }
        for (const [name, id] of Object.entries(data.makeIds)) {
            if (!name || !Number.isSafeInteger(id) || id <= 0) throw new Error('Invalid make ID entry');
        }
        return data.makeIds;
    };

    const readCachedMakeIds = () => {
        try { return parseMakeIds(GM_getValue(makeIdsCacheKey, '')); }
        catch (_) { return null; }
    };

    const refreshMakeIds = () => new Promise((resolve, reject) => {
        GM_xmlhttpRequest({
            method: 'GET',
            url: makeIdsCatalogUrl,
            headers: { 'Cache-Control': 'no-cache' },
            onload: async response => {
                try {
                    if (response.status < 200 || response.status >= 300) throw new Error('Make ID catalog download failed');
                    const makeIds = parseMakeIds(response.responseText);
                    await GM_setValue(makeIdsCacheKey, response.responseText);
                    await GM_setValue(makeIdsRefreshTimeKey, Date.now());
                    resolve(makeIds);
                } catch (error) { reject(error); }
            },
            onerror: () => reject(new Error('Make ID catalog download failed')),
            ontimeout: () => reject(new Error('Make ID catalog download timed out'))
        });
    });

    const loadMakeIds = () => {
        if (makeIdsPromise) return makeIdsPromise;
        const cachedMakeIds = readCachedMakeIds();
        const lastRefresh = Number(GM_getValue(makeIdsRefreshTimeKey, 0));
        const refreshIsDue = !Number.isFinite(lastRefresh) || Date.now() - lastRefresh >= makeIdsRefreshInterval;
        // Use the saved list immediately and refresh it in the background at most once an hour.
        // Only the first visit without a cache waits for GitHub.
        makeIdsPromise = cachedMakeIds
            ? Promise.resolve(cachedMakeIds)
            : refreshMakeIds().catch(() => ({}));
        if (cachedMakeIds && refreshIsDue) refreshMakeIds().catch(() => {});
        return makeIdsPromise;
    };

    // === Real make logos and title helpers ===

    // Check if an image URL exists by making a HEAD request
    const checkImage = async (make, countryCode = null, logoId = null) => {
        // Numeric names must not be mistaken for another make's logo ID
        if(logoId === null && /^\d+$/.test(make)) return null;
        const logoBaseUrl = window.location.protocol + '//' + window.location.hostname;
        const makeWithHyphen = make.replace('/', '-'); // Replace slash with hyphen for logo search
        const tryUrls = [];

        if(logoId !== null) {
            tryUrls.push(`${logoBaseUrl}/logos/${logoId}.png`);
        } else tryUrls.push(
            `${logoBaseUrl}/logos/${encodeURIComponent(make)}.png`, // Try the make name as is in the URL
            `${logoBaseUrl}/logos/${encodeURIComponent(removeAccents(make))}.png`, // Try the make name without accents in the URL
            `${logoBaseUrl}/logos/${encodeURIComponent(makeWithHyphen)}.png`, // Try with hyphen
            `${logoBaseUrl}/logos/${encodeURIComponent(removeAccents(makeWithHyphen))}.png` // Try with hyphen and without accents
        );

        for(const url of new Set(tryUrls)) {
            const exists = await new Promise((resolve) => {
                GM_xmlhttpRequest({
                    method: 'HEAD',
                    url: url,
                    timeout: 3000,
                    onload: (response) => resolve(response.status === 200),
                    onerror: () => resolve(false),
                    ontimeout: () => resolve(false),
                    onabort: () => resolve(false)
                });
            });
            if(exists) return url;
        }
        return null;
    };

    // Create a link element for titles with hover underline effect
    const createTitleLink = (text, url) => {
        const linkElement = document.createElement('a');
        linkElement.href = url;
        linkElement.textContent = text;
        Object.assign(linkElement.style, {
            color: 'inherit',
            fontSize: '1em',
            fontWeight: 'normal',
            textDecoration: 'none' // No default underline
        });
        linkElement.onmouseover = () => { linkElement.style.textDecoration = 'underline'; };
        linkElement.onmouseout = () => { linkElement.style.textDecoration = 'none'; };
        return linkElement;
    };

    // Exceptions for specific makes
    const exceptions = (candidate, originCountryCode) => {
        let logoUrl = '';
        let linkUrl = '';
        let textLinkUrl = '';
        let noLogo = false;
        switch(candidate) {
            case 'Puma':
                if(originCountryCode === 'IT') {
                    logoUrl = 'https://igcd.net/logos/Pumait.png';
                }
                linkUrl = `https://igcd.net/marque.php?id=${encodeURIComponent(candidate)}`;
                if(originCountryCode) linkUrl += `&pays=${originCountryCode}`;
                break;
            case 'Șantierul Naval Oltenița':
                textLinkUrl = 'https://igcd.net/search.php?title=antierul+Naval+Olten&type=vehicules';
                break;
            case 'Đuro Đaković':
                linkUrl = `https://igcd.net/marque.php?id=%26%23272%3Buro+%26%23272%3Bakovi%26%23263%3B`;
                textLinkUrl = 'https://igcd.net/search.php?title=akovi&type=vehicules';
                if(originCountryCode) linkUrl += `&pays=${originCountryCode}`;
                break;
            case 'Konštrukta Trenčín':
                linkUrl = `https://igcd.net/marque.php?id=Kon%C5%A1trukta+Tren%26%23269%3B%C3%ADn`;
                textLinkUrl = 'https://igcd.net/search.php?title=Kon%C5%A1trukta&type=vehicules';
                if(originCountryCode) linkUrl += `&pays=${originCountryCode}`;
                break;
        }
        return {logoUrl, linkUrl, textLinkUrl, noLogo};
    };

    // === Fictional make catalog and logos ===

    const fictionalVehicleCacheKey = 'igcd-enhancements-fictional-vehicles-v1';
    const fictionalVehicleRefreshTimeKey = 'igcd-enhancements-fictional-vehicles-refresh-time-v1';
    const fictionalVehicleCatalogUrl = 'https://raw.githubusercontent.com/Klumb3r/IGCD-Enhancements/main/IGCD-Fictional-Makes.json';
    let fictionalVehicleDataPromise;

    const parseFictionalVehicleData = (text) => {
        const data = JSON.parse(text.replace(/^\uFEFF/, ''));
        if (data?.schemaVersion !== 1 || !data.franchises || typeof data.franchises !== 'object' || Array.isArray(data.franchises)) {
            throw new Error('Invalid fictional vehicle catalog');
        }
        for (const franchise of Object.values(data.franchises)) {
            if (!franchise || !Array.isArray(franchise.gameIds) ||
                !franchise.gameIds.every(id => Number.isSafeInteger(id) && id > 0) ||
                typeof franchise.logoBaseUrl !== 'string' ||
                !franchise.makes || typeof franchise.makes !== 'object' || Array.isArray(franchise.makes) ||
                !franchise.vehicleIds || typeof franchise.vehicleIds !== 'object' || Array.isArray(franchise.vehicleIds)) {
                throw new Error('Invalid fictional vehicle franchise');
            }
            if (new URL(franchise.logoBaseUrl).protocol !== 'https:') throw new Error('Invalid logo base URL');
            for (const [name, make] of Object.entries(franchise.makes)) {
                if (!name || !make || typeof make.logo !== 'string' || !make.logo ||
                    (make.displayName !== undefined && typeof make.displayName !== 'string') ||
                    ['aliases', 'matchNames', 'classes'].some(key => make[key] !== undefined &&
                        (!Array.isArray(make[key]) || !make[key].every(value => typeof value === 'string' && value)))) {
                    throw new Error('Invalid fictional make');
                }
                if (new URL(make.logo, franchise.logoBaseUrl).protocol !== 'https:') throw new Error('Invalid logo URL');
            }
            for (const [name, ids] of Object.entries(franchise.vehicleIds)) {
                if (!Object.prototype.hasOwnProperty.call(franchise.makes, name) || !Array.isArray(ids) ||
                    !ids.every(id => Number.isSafeInteger(id) && id > 0)) {
                    throw new Error('Invalid manual vehicle IDs');
                }
            }
        }
        return data;
    };

    const readCachedFictionalVehicleData = () => {
        try {
            return parseFictionalVehicleData(GM_getValue(fictionalVehicleCacheKey, ''));
        } catch (_) {
            return null;
        }
    };

    const refreshFictionalVehicleData = () => new Promise((resolve, reject) => {
        GM_xmlhttpRequest({
            method: 'GET',
            url: fictionalVehicleCatalogUrl,
            headers: { 'Cache-Control': 'no-cache' },
            onload: async response => {
                try {
                    if (response.status < 200 || response.status >= 300) throw new Error('Catalog download failed');
                    const data = parseFictionalVehicleData(response.responseText);
                    await GM_setValue(fictionalVehicleCacheKey, response.responseText);
                    await GM_setValue(fictionalVehicleRefreshTimeKey, Date.now());
                    resolve(data);
                } catch (error) {
                    reject(error);
                }
            },
            onerror: () => reject(new Error('Catalog download failed')),
            ontimeout: () => reject(new Error('Catalog download timed out'))
        });
    });

    const loadFictionalVehicleData = () => {
        if (fictionalVehicleDataPromise) return fictionalVehicleDataPromise;
        const cachedData = readCachedFictionalVehicleData();
        const lastRefresh = Number(GM_getValue(fictionalVehicleRefreshTimeKey, 0));
        const refreshIsDue = !Number.isFinite(lastRefresh) || Date.now() - lastRefresh >= makeIdsRefreshInterval;
        // Use a valid cache immediately, then refresh it in the background once an hour.
        // On first use, wait for GitHub so no manual JSON import is needed.
        fictionalVehicleDataPromise = cachedData
            ? Promise.resolve(cachedData)
            : refreshFictionalVehicleData().catch(() => null);
        if (cachedData && refreshIsDue) refreshFictionalVehicleData().catch(() => {});
        return fictionalVehicleDataPromise;
    };

    const registerCatalogRefresh = () => {
        GM_registerMenuCommand('Refresh data from GitHub', async () => {
            await Promise.allSettled([refreshMakeIds(), refreshFictionalVehicleData()]);
            window.location.reload();
        });
    };
    const getFictionalVehicleFranchise = (data) => {
        if (!/\/vehicle\.php$/.test(window.location.pathname)) return null;
        const franchises = Object.values(data?.franchises || {});
        const vehicleId = Number(new URL(window.location.href).searchParams.get('id'));
        // Catalogs without game IDs apply only to explicitly listed vehicles,
        // including crossovers inside games already covered by another franchise.
        const specialMatches = franchises.filter(franchise => franchise.gameIds.length === 0 &&
            Object.values(franchise.vehicleIds).some(ids => ids.includes(vehicleId)));
        if (specialMatches.length) return specialMatches.length === 1 ? specialMatches[0] : null;
        // Use the vehicle's game cover, not links inside comments or other cards.
        const cover = document.querySelector('a[href*="game.php?"] img[src*="covers/"]');
        const gameLink = cover?.closest('a');
        if (!gameLink) {
            // A globally unique manual vehicle ID still identifies its franchise
            // when the page's game cover is absent or uses a different layout.
            const matches = franchises.filter(franchise =>
                Object.values(franchise.vehicleIds).some(ids => ids.includes(vehicleId)));
            return matches.length === 1 ? matches[0] : null;
        }
        const gameUrl = new URL(gameLink.getAttribute('href'), window.location.href);
        if (gameUrl.origin !== window.location.origin || !/\/game\.php$/.test(gameUrl.pathname)) return null;
        const gameId = Number(gameUrl.searchParams.get('id'));
        return franchises.find(franchise => franchise.gameIds.includes(gameId)) || null;
    };

    const readVehicleField = (labels) => {
        const label = findBoldUiLabel(labels);
        let text = '';
        if (label) {
            // Handles plain text and words already converted to clickable links.
            for (let node = label.nextSibling; node; node = node.nextSibling) {
                if (node.nodeName === 'BR' || node.nodeName === 'B') break;
                text += node.textContent;
            }
        }
        return text.replace(/\s+/g, ' ').trim();
    };

    const findFictionalMake = (data) => {
        const franchise = getFictionalVehicleFranchise(data);
        if (!franchise) return null;
        // Explicit vehicle assignments override ambiguous Surname/model names.
        const vehicleId = Number(new URL(window.location.href).searchParams.get('id'));
        const manual = Object.entries(franchise.vehicleIds).find(([, ids]) => ids.includes(vehicleId));
        if (manual) {
            const make = franchise.makes[manual[0]];
            return { name: manual[0], ...make, logo: new URL(make.logo, franchise.logoBaseUrl).href };
        }
        if (franchise.gameIds.length === 0) return null;
        const surname = readVehicleField(['Surname:', 'Surnom:']);
        const vehicleClass = normalizeUiLabel(readVehicleField(['Class:', 'Classe:']));
        let bestMatch = null;
        for (const [name, make] of Object.entries(franchise.makes)) {
            if (make.classes && !make.classes.some(value => normalizeUiLabel(value) === vehicleClass)) continue;
            for (const alias of (make.matchNames || [name, ...(make.aliases || [])])) {
                const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const match = new RegExp('(^|[^\\p{L}\\p{N}])(' + escaped + ')(?=$|[^\\p{L}\\p{N}])', 'iu').exec(surname);
                if (!match) continue;
                const index = match.index + match[1].length;
                // First brand wins: Albany Emperor must not select Emperor.
                // At the same position, prefer the full, longer brand name.
                if (!bestMatch || index < bestMatch.index ||
                    (index === bestMatch.index && alias.length > bestMatch.length)) {
                    bestMatch = { name, ...make, index, length: alias.length };
                }
            }
        }
        // Resolve each filename against its franchise folder.
        return bestMatch ? { ...bestMatch, logo: new URL(bestMatch.logo, franchise.logoBaseUrl).href } : null;
    };

    const appendFictionalMakeLogo = async (container) => {
        const data = await loadFictionalVehicleData();
        if (!data || !container.isConnected) return;
        const make = findFictionalMake(data);
        if (!make) return;
        container.setAttribute('data-igcd-has-fictional-logo', '');
        const logo = document.createElement('img');
        logo.setAttribute('data-igcd-fictional-logo', '');
        logo.alt = make.displayName || make.name;
        logo.title = make.displayName || make.name;
        logo.referrerPolicy = 'no-referrer';
        Object.assign(logo.style, {
            width: '120px',
            height: '80px',
            objectFit: 'contain',
            flexShrink: '0',
            marginLeft: 'auto',
            marginRight: '30px',
            visibility: 'hidden'
        });
        logo.onload = () => { logo.style.visibility = 'visible'; };
        logo.onerror = () => { logo.remove(); };
        logo.src = make.logo;
        container.appendChild(logo);
        if (window.matchMedia('(max-width: 600px)').matches) {
            const heading = container.closest('h5');
            const headingBox = heading?.parentElement;
            if (headingBox) headingBox.style.setProperty('padding-top', '4px', 'important');

            container.style.setProperty('display', 'grid', 'important');
            container.style.setProperty('grid-template-columns', '110px 110px', 'important');
            container.style.setProperty('justify-content', 'center', 'important');
            container.style.setProperty('align-items', 'center', 'important');
            container.style.setProperty('column-gap', '12px', 'important');
            container.style.setProperty('row-gap', '0', 'important');
            container.style.setProperty('padding', '0 6px 8px', 'important');

            const makeLogoLink = container.querySelector('[data-igcd-make-logo]');
            if (makeLogoLink) {
                Object.assign(makeLogoLink.style, { gridColumn: '1', gridRow: '1' });
                makeLogoLink.style.setProperty('width', '110px', 'important');
                makeLogoLink.style.setProperty('height', '82px', 'important');
                makeLogoLink.style.setProperty('margin', '0', 'important');
                const makeLogoImage = makeLogoLink.querySelector('img');
                if (makeLogoImage) {
                    makeLogoImage.style.setProperty('width', '100%', 'important');
                    makeLogoImage.style.setProperty('height', '100%', 'important');
                    makeLogoImage.style.setProperty('padding', '0', 'important');
                    makeLogoImage.style.setProperty('object-fit', 'contain', 'important');
                }
            }

            logo.style.setProperty('grid-column', '2', 'important');
            logo.style.setProperty('grid-row', '1', 'important');
            logo.style.setProperty('width', '110px', 'important');
            logo.style.setProperty('height', '82px', 'important');
            logo.style.setProperty('min-width', '110px', 'important');
            logo.style.setProperty('margin', '0', 'important');
            logo.style.setProperty('padding', '0', 'important');
            logo.style.setProperty('object-fit', 'contain', 'important');

            const titleText = container.querySelector('[data-igcd-vehicle-title-text]');
            if (titleText) {
                titleText.style.setProperty('grid-column', '1 / -1', 'important');
                titleText.style.setProperty('grid-row', '2', 'important');
                titleText.style.setProperty('align-items', 'flex-start', 'important');
                titleText.style.setProperty('text-align', 'left', 'important');
            }
        }
    };

    // === Vehicle page title and logos ===

    // Process vehicle title
    const processVehicleTitle = async () => {
        if (!window.location.href.includes('vehicle.php')) return;

        const makeIds = await loadMakeIds();
        const targetH5 = document.querySelector('h5');
        if(!targetH5) return;
        targetH5.setAttribute('data-igcd-vehicle-title-heading', '');
        const vehicleInfoCard = targetH5.closest('.card-custom');
        if (vehicleInfoCard) vehicleInfoCard.setAttribute('data-igcd-vehicle-info-card', '');

        let originalText = targetH5.textContent.replace(/\s+/g, ' ').trim();
        const yearMatch = originalText.match(/^(\d{4})\s+(.*)/);
        const year = yearMatch ? yearMatch[1] : '';
        const makeAndModel = yearMatch ? yearMatch[2] : originalText;
        const words = makeAndModel.split(' ');

        const temporaryLogoUrl = make => {
            const id = makeIds[make];
            return id == null ? '' : `https://raw.githubusercontent.com/Klumb3r/IGCD-Enhancements/main/logos/temp/${id}.png`;
        };
        let foundMake = '';
        let foundModel = '';
        let makeLogoUrl = '';
        let logoHref = '';
        let textLinkUrl = '';
        let originCountryCode = null;

        // Identify origin country
        const originBoldElement = findBoldUiLabel(['Origin:', 'Origine:']);
        if(originBoldElement && originBoldElement.parentNode) {
            const flagImage = originBoldElement.parentNode.querySelector('img');
            if(flagImage && flagImage.src) {
                const codeMatch = flagImage.src.match(/drapeaux\/([A-Z]+)\.png/);
                originCountryCode = codeMatch ? codeMatch[1] : null;
            }
        }

        // Prefer the make explicitly identified by IGCD's original logo link.
        const originalMakeLink = targetH5.querySelector('a[href*="marque.php?"]');
        let linkedMake = '';
        if(originalMakeLink){
            try {
                const makeUrl = new URL(originalMakeLink.getAttribute('href'), window.location.href);
                const encodedMake = makeUrl.searchParams.get('id') || '';
                // Some IGCD links store accented letters as HTML entities.
                const decoder = document.createElement('textarea');
                decoder.innerHTML = encodedMake;
                const candidate = decoder.value.replace(/\s+/g, ' ').trim();
                const key = candidate;
                if(Object.prototype.hasOwnProperty.call(makeIds, key) &&
                   (makeAndModel === candidate || makeAndModel.startsWith(candidate + ' '))) {
                    linkedMake = candidate;
                }
            } catch (_) {
                // Fall back to title matching when the original link is invalid.
            }
        }

        if(linkedMake){
            const key = linkedMake;
            const exception = exceptions(linkedMake, originCountryCode);
            foundMake = linkedMake;
            foundModel = makeAndModel.slice(linkedMake.length).trim();
            makeLogoUrl = exception.noLogo ? '' : exception.logoUrl || `${window.location.protocol}//${window.location.hostname}/logos/${makeIds[key]}.png`;
            logoHref = exception.linkUrl || originalMakeLink.href;
            textLinkUrl = exception.textLinkUrl;
        } else {
            // Prefer a known complete make over filenames containing model names
            let knownMake = '';
            for (const make in makeIds) {
                if(!Object.prototype.hasOwnProperty.call(makeIds, make)) continue;
                const name = make;
                if(name.length > knownMake.length &&
                   (makeAndModel === name || makeAndModel.startsWith(name + ' '))) {
                    knownMake = name;
                }
            }

            // Iterate backwards through the words to find the longest matching make
            for (let i = words.length; i > 0; i--) {
                const candidate = words.slice(0, i).join(' ');
                const exception = exceptions(candidate, originCountryCode);
                if(knownMake && candidate !== knownMake && !exception.logoUrl && !exception.noLogo) continue;

                // Devel is the make; ignore logos named after its models (e.g. Devel Sixteen)
                if(words[0] === 'Devel' && i > 1) continue;

                // First, check exceptions (special logos or makes without a logo)
                if (exception.logoUrl || exception.noLogo) {
                    foundMake = candidate;
                    makeLogoUrl = exception.logoUrl;
                    logoHref = exception.linkUrl;
                    textLinkUrl = exception.textLinkUrl;
                    foundModel = words.slice(i).join(' ');
                    break;
                }

                // Known IDs identify the make even when its logo file is absent
                const logoId = makeIds[candidate];
                if(logoId !== undefined) {
                    foundMake = candidate;
                    foundModel = words.slice(i).join(' ');
                    makeLogoUrl = `${window.location.protocol}//${window.location.hostname}/logos/${logoId}.png`;
                    logoHref = exception.linkUrl || `https://igcd.net/marque.php?id=${encodeURIComponent(candidate)}`;
                    if(!exception.linkUrl && originCountryCode) logoHref += `&pays=${originCountryCode}`;
                    textLinkUrl = exception.textLinkUrl;
                    break;
                }

                // If no special logo, try normal checkImage
                let logoUrlCheck = await checkImage(candidate, originCountryCode);
                if (logoUrlCheck) {
                    foundMake = candidate;
                    makeLogoUrl = logoUrlCheck;
                    logoHref = `https://igcd.net/marque.php?id=${encodeURIComponent(candidate)}`;
                    if (originCountryCode) logoHref += `&pays=${originCountryCode}`;
                    foundModel = words.slice(i).join(' ');
                    break;
                }
            }

        }

        // Container for the logo and the title text
        const container = document.createElement('div');
        container.setAttribute('data-igcd-vehicle-title', '');
        Object.assign(container.style, {
            display:'flex',
            alignItems:'center',
            paddingLeft:'30px',
            gap:'30px'
        });

        // Container for the title text (year, make, model)
        const textContainer = document.createElement('div');
        textContainer.setAttribute('data-igcd-vehicle-title-text', '');
        Object.assign(textContainer.style, {
            display:'flex',
            flexDirection:'column',
            alignItems:'flex-start',
            lineHeight:'1.2'
        });

        // Add year
        if(year){
            const yearDiv = document.createElement('div');
            Object.assign(yearDiv.style, {
                fontSize:'0.6em',
                fontWeight:'bold'
            });
            yearDiv.textContent = year;
            textContainer.appendChild(yearDiv);
        }

        // Reserve the same space as a logo whenever no logo was found
        if(!makeLogoUrl){
            const logoPlaceholder = document.createElement(foundMake ? 'a' : 'div');
            if(foundMake){
                logoPlaceholder.href = logoHref || `https://igcd.net/marque.php?id=${encodeURIComponent(foundMake)}${originCountryCode ? `&pays=${originCountryCode}` : ''}`;
                logoPlaceholder.setAttribute('aria-label', foundMake);
                logoPlaceholder.title = foundMake;
            }
            Object.assign(logoPlaceholder.style, {
                width:'100px',
                height:'80px',
                flexShrink:'0'
            });
            container.appendChild(logoPlaceholder);
        }

        // Render recognized makes and models, including exceptions without a logo
        if(foundMake){
            if(makeLogoUrl){
                const logoLink = document.createElement('a');
                logoLink.href = logoHref;
                logoLink.setAttribute('data-igcd-make-logo', '');
                logoLink.setAttribute('aria-label', foundMake);
                logoLink.title = foundMake;
                Object.assign(logoLink.style, {
                    display:'block',
                    width:'100px',
                    height:'80px',
                    flexShrink:'0'
                });
                const logoImg = document.createElement('img');
                Object.assign(logoImg.style, {
                    width:'100px',
                    height:'80px',
                    objectFit:'contain'
                });
                // Keep the clickable space if the logo is missing or fails to load.
                logoImg.onerror = () => {
                    const fallback = temporaryLogoUrl(foundMake);
                    if (fallback && logoImg.src !== fallback) logoImg.src = fallback;
                    else logoImg.remove();
                };
                logoImg.src = makeLogoUrl;
                logoLink.appendChild(logoImg);
                container.appendChild(logoLink);
            }

            // Use textLinkUrl from exceptions
            let makeLinkUrl = textLinkUrl
            ? textLinkUrl
            : `https://igcd.net/search.php?title=${normalizeForSearch(foundMake)}&type=vehicules`;
            textContainer.appendChild(createTitleLink(foundMake, makeLinkUrl));

            // Found make and model
            if(foundModel){
                const modelDiv = document.createElement('div');
                modelDiv.setAttribute('data-igcd-vehicle-model', '');
                let accumulated = '';
                foundModel.split(' ').forEach((word,index)=>{
                    const linkText = accumulated ? `${accumulated} ${word}`.trim() : word;
                    const link = createTitleLink(word, `https://igcd.net/search.php?title=${normalizeForSearch(linkText)}&type=vehicules`);
                    modelDiv.appendChild(link);
                    if(index < foundModel.split(' ').length-1){
                        accumulated += `${word} `;
                        modelDiv.appendChild(document.createTextNode(' '));
                    } else accumulated = linkText;
                });
                textContainer.appendChild(modelDiv);
            }
        } else {
            // No logo: word by word clickable
            const modelDiv = document.createElement('div');
            modelDiv.setAttribute('data-igcd-vehicle-model', '');
            let accumulated = '';
            makeAndModel.split(' ').forEach((word,index)=>{
                const linkText = accumulated ? `${accumulated} ${word}`.trim() : word;
                const link = createTitleLink(word, `https://igcd.net/search.php?title=${normalizeForSearch(linkText)}&type=vehicules`);
                modelDiv.appendChild(link);
                if(index < makeAndModel.split(' ').length-1){
                    accumulated += `${word} `;
                    modelDiv.appendChild(document.createTextNode(' '));
                } else accumulated = linkText;
            });
            textContainer.appendChild(modelDiv);
        }

        if (!document.getElementById('igcd-mobile-vehicle-title-style')) {
            const style = document.createElement('style');
            style.id = 'igcd-mobile-vehicle-title-style';
            style.textContent = `
                @media (max-width: 600px) {
                    [data-igcd-vehicle-info-card] {
                        box-sizing: border-box !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        margin-left: 0 !important;
                        margin-right: 0 !important;
                    }
                    [data-igcd-vehicle-title-heading] {
                        margin-top: 0 !important;
                        margin-bottom: 0 !important;
                    }
                    [data-igcd-vehicle-title][data-igcd-has-fictional-logo] {
                        box-sizing: border-box !important;
                        display: grid !important;
                        grid-template-columns: 96px 96px !important;
                        justify-content: center !important;
                        align-items: center !important;
                        column-gap: 12px !important;
                        row-gap: 0 !important;
                        width: 100% !important;
                        padding: 0 6px 8px !important;
                    }
                    [data-igcd-vehicle-title][data-igcd-has-fictional-logo] > [data-igcd-make-logo] {
                        grid-column: 1 !important;
                        grid-row: 1 !important;
                    }
                    [data-igcd-vehicle-title][data-igcd-has-fictional-logo] > img[data-igcd-fictional-logo] {
                        grid-column: 2 !important;
                        grid-row: 1 !important;
                    }
                    [data-igcd-vehicle-title][data-igcd-has-fictional-logo] > [data-igcd-make-logo],
                    [data-igcd-vehicle-title][data-igcd-has-fictional-logo] > img[data-igcd-fictional-logo] {
                        box-sizing: border-box !important;
                        width: 96px !important;
                        height: 72px !important;
                        min-width: 96px !important;
                        flex: none !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        object-fit: contain !important;
                        justify-self: center !important;
                    }
                    [data-igcd-make-logo] img {
                        box-sizing: border-box !important;
                        width: 100% !important;
                        height: 100% !important;
                        padding: 0 !important;
                        object-fit: contain !important;
                    }
                    [data-igcd-vehicle-title][data-igcd-has-fictional-logo] > img[data-igcd-fictional-logo] {
                        padding: 0 !important;
                    }
                    [data-igcd-vehicle-title-text] {
                        min-width: 0 !important;
                        align-items: flex-start !important;
                        text-align: left !important;
                        overflow-wrap: anywhere !important;
                    }
                    [data-igcd-vehicle-title][data-igcd-has-fictional-logo] > [data-igcd-vehicle-title-text] {
                        grid-column: 1 / -1 !important;
                        grid-row: 2 !important;
                        box-sizing: border-box !important;
                        width: 100% !important;
                        min-width: 0 !important;
                        align-items: flex-start !important;
                        text-align: left !important;
                        overflow-wrap: anywhere !important;
                    }
                    [data-igcd-vehicle-model] {
                        max-width: 100% !important;
                        white-space: normal !important;
                        font-size: 1em !important;
                        text-align: left !important;
                        overflow-wrap: anywhere !important;
                    }
                }
            `;
            document.head.appendChild(style);
        }

        container.appendChild(textContainer);
        appendFictionalMakeLogo(container);
        targetH5.innerHTML='';
        targetH5.appendChild(container);
    };

    // Make Surname, Chassis, and Extra info clickable
    // === Clickable information and country ===

    const processClickableInfo = () => {
        if (!window.location.href.includes('vehicle.php')) return;

        const searchFields = [
            ['Surname:', 'Surnom:'],
            ['Chassis:', 'Châssis:'],
            ['Extra info:', 'Infos supplémentaires:']
        ];
        const linkStyleClickableInfo = {
            color:'inherit',
            fontFamily:'inherit',
            fontSize:'inherit',
            textDecoration:'none',
            cursor:'pointer'
        };
        const allBolds = document.querySelectorAll('b');

        searchFields.forEach(fieldLabels=>{
            allBolds.forEach(bold=>{
                if(uiLabelStartsWith(bold.textContent, fieldLabels)){
                    let nextSibling = bold.nextSibling;
                    if(nextSibling && nextSibling.nodeType===Node.TEXT_NODE && nextSibling.textContent.trim()){
                        const targetText = nextSibling.textContent.trim();
                        const parent = bold.parentNode;
                        let previous = bold;
                        let accumulated = '';
                        const words = targetText.split(' ');
                        const spaceNode = document.createTextNode(' ');
                        parent.insertBefore(spaceNode,nextSibling);
                        previous = spaceNode;

                        words.forEach((word,index)=>{
                            const linkText = accumulated ? `${accumulated} ${word}`.trim() : word;
                            const searchUrl = `https://igcd.net/search.php?title=${normalizeForSearch(linkText)}&type=vehicules`;
                            const link = document.createElement('a');
                            link.href = searchUrl;
                            link.textContent = word;
                            Object.assign(link.style,linkStyleClickableInfo);
                            parent.insertBefore(link,previous.nextSibling);
                            previous = link;
                            if(index<words.length-1){
                                accumulated += `${word} `;
                                const space = document.createTextNode(' ');
                                parent.insertBefore(space,previous.nextSibling);
                                previous = space;
                            } else accumulated = linkText;
                        });
                        if(nextSibling.parentNode) nextSibling.parentNode.removeChild(nextSibling);
                    }
                }
            });
        });
    };

    // Function to find and make the country clickable
    const findAndLogCountry = () => {
        if (!window.location.href.includes('vehicle.php')) return;

        const originBold = findBoldUiLabel(['Origin:', 'Origine:']);
        if(!originBold) return;
        let countryElem=null, countryCode=null, flagImage=null, nextNode=originBold.nextSibling;

        while(nextNode){
            if(nextNode.nodeType===Node.ELEMENT_NODE && nextNode.tagName==='IMG'){
                flagImage=nextNode;
                const codeMatch=flagImage.src.match(/drapeaux\/([A-Z]+)\.png/);
                if(codeMatch) countryCode=codeMatch[1];
                if(flagImage.nextSibling && flagImage.nextSibling.nodeType===Node.TEXT_NODE && flagImage.nextSibling.textContent.trim()){
                    countryElem=flagImage.nextSibling; break;
                }
            } else if(nextNode.nodeType===Node.TEXT_NODE && nextNode.textContent.trim()){
                countryElem=nextNode; break;
            }
            nextNode=nextNode.nextSibling;
        }

        if(countryElem && countryCode){
            const countryText = countryElem.textContent.trim();
            const linkUrl = `https://igcd.net/marques.php?pays=${countryCode}`;
            const link = document.createElement('a');
            link.href = linkUrl;
            link.textContent = countryText;
            Object.assign(link.style,{color:'inherit',fontFamily:'inherit',fontSize:'inherit',textDecoration:'none',cursor:'pointer'});

            // Insert space before the flag image
            const initialSpace = document.createTextNode(' ');
            originBold.parentNode.insertBefore(initialSpace,originBold.nextSibling);

            if(flagImage){
                originBold.parentNode.insertBefore(flagImage,initialSpace.nextSibling);
                const spaceAfter = document.createTextNode(' ');
                originBold.parentNode.insertBefore(spaceAfter,flagImage.nextSibling);
                originBold.parentNode.insertBefore(link,spaceAfter.nextSibling);
                originBold.parentNode.removeChild(countryElem);
            } else {
                originBold.parentNode.insertBefore(link,initialSpace.nextSibling);
                originBold.parentNode.removeChild(countryElem);
            }
        }
    };

    // Make Publisher and Developer clickable
    // === Game information and links ===

    const processGameInfo = () => {
        if (!window.location.href.includes('game.php')) return;
        const gameFields = [
            ['Publisher:', 'Editeur:'],
            ['Developer:', 'Développeur:']
        ];
        const linkStyleClickableInfo = {
            color: 'inherit',
            fontFamily: 'inherit',
            fontSize: 'inherit',
            textDecoration: 'none',
            cursor: 'pointer'
        };
        const allBolds = document.querySelectorAll('b');

        gameFields.forEach(fieldLabels => {
            allBolds.forEach(bold => {
                if (uiLabelStartsWith(bold.textContent, fieldLabels)) {
                    let nextSibling = bold.nextSibling;
                    if (nextSibling && nextSibling.nodeType === Node.TEXT_NODE && nextSibling.textContent.trim()) {
                        const targetText = nextSibling.textContent.trim();
                        const parent = bold.parentNode;
                        let previous = bold;
                        const words = targetText.split(' ');
                        let accumulated = '';

                        // Create a space node for separation
                        const spaceNode = document.createTextNode(' ');
                        parent.insertBefore(spaceNode, nextSibling);
                        previous = spaceNode;

                        words.forEach((word, index) => {
                            const searchTerm = word.replace(/,$/, '');
                            const linkText = accumulated ? `${accumulated} ${searchTerm}` : searchTerm;
                            const searchUrl = `https://igcd.net/search.php?title=${encodeURIComponent(linkText)}&type=jeux`;
                            const link = document.createElement('a');
                            link.href = searchUrl;
                            link.textContent = word;
                            Object.assign(link.style, linkStyleClickableInfo);
                            parent.insertBefore(link, previous.nextSibling);
                            previous = link;

                            // Reset the search phrase after each comma
                            accumulated = word.endsWith(',') ? '' : linkText;

                            if (index < words.length - 1) {
                                const space = document.createTextNode(' ');
                                parent.insertBefore(space, previous.nextSibling);
                                previous = space;
                            }
                        });
                        if (nextSibling.parentNode) {
                            nextSibling.parentNode.removeChild(nextSibling);
                        }
                    }
                }
            });
        });
    };

    // Add external links to game pages (MobyGames, Wikipedia, SteamDB, etc.)
    const addExternalGameLinks = () => {
        if (!window.location.href.includes('game.php')) return;
        if (document.querySelector('[data-igcd-game-links]')) return;

        let game = document.querySelector('.card-header h5')?.textContent.trim().replace(/\s*\(\d{4}\)/, '').trim();
        if(!game) return;

        let encoded = encodeURIComponent(game);

        // Get platforms text from the Platforms row
        let platformsText = '';
        const allBolds = document.querySelectorAll('b');
        for (let bold of allBolds) {
            if (uiLabelStartsWith(bold.textContent, ['Platforms:', 'Plateformes:'])) {
                let nextSibling = bold.nextSibling;
                if (nextSibling && nextSibling.nodeType === Node.TEXT_NODE) {
                    platformsText = nextSibling.textContent.trim();
                } else if (nextSibling && nextSibling.nodeType === Node.ELEMENT_NODE) {
                    platformsText = nextSibling.textContent.trim();
                }
                break;
            }
        }

        // Always visible icons (MobyGames, Metacritic, Wikipedia, IGDB, HowLongToBeat)
        let icons = [
            {url: `https://www.mobygames.com/search/?q=${encoded}`, img: 'https://i.imgur.com/3FBWI6J.png', name: 'MobyGames'},
            {url: `https://www.metacritic.com/search/${encoded}/`, img: 'https://i.imgur.com/1q4mbTl.png', name: 'Metacritic'},
            {url: `https://en.wikipedia.org/w/index.php?search=${encoded}`, img: 'https://i.imgur.com/fpvrhzB.png', name: 'Wikipedia'},
            {url: `https://www.igdb.com/search?q=${encoded}`, img: 'https://i.imgur.com/Cqz8xq1.png', name: 'IGDB'},
            {url: `https://howlongtobeat.com/?q=${encoded}`, img: 'https://i.imgur.com/S0ct3ct.png', name: 'HowLongToBeat'}
        ];

        // Check platforms and add conditional icons
        if (platformsText) {
            // PC platform (exact word, not containing "PC" like Amstrad CPC)
            if (/\bPC\b/i.test(platformsText)) {
                icons.push(
                    {url: `https://www.pcgamingwiki.com/w/index.php?search=${encoded}`, img: 'https://i.imgur.com/Hg7gumt.png', name: 'PCGamingWiki'},
                    {url: `https://steamdb.info/search/?a=all&q=${encoded}`, img: 'https://i.imgur.com/qJ3cF7X.png', name: 'SteamDB'},
                    {url: `https://www.gog.com/en/games?query=${encoded}`, img: 'https://i.imgur.com/txZKl2u.png', name: 'GOG'},
                    {url: `https://store.epicgames.com/en-US/browse?q=${encoded}`, img: 'https://i.imgur.com/ls7Pr3m.png', name: 'Epic Games Store'}
                );
            } else if (/\bMac\b/i.test(platformsText)) {
                // Mac also gets PC stores
                icons.push(
                    {url: `https://www.pcgamingwiki.com/w/index.php?search=${encoded}`, img: 'https://i.imgur.com/Hg7gumt.png', name: 'PCGamingWiki'},
                    {url: `https://steamdb.info/search/?a=all&q=${encoded}`, img: 'https://i.imgur.com/qJ3cF7X.png', name: 'SteamDB'},
                    {url: `https://www.gog.com/en/games?query=${encoded}`, img: 'https://i.imgur.com/txZKl2u.png', name: 'GOG'},
                    {url: `https://store.epicgames.com/en-US/browse?q=${encoded}`, img: 'https://i.imgur.com/ls7Pr3m.png', name: 'Epic Games Store'}
                );
            }

            // PlayStation
            if (/PlayStation/i.test(platformsText)) {
                icons.push(
                    {url: `https://store.playstation.com/en-us/search/${encoded}`, img: 'https://i.imgur.com/gnzTt3Q.png', name: 'PlayStation Store'}
                );
            }

            // Xbox
            if (/Xbox/i.test(platformsText)) {
                icons.push(
                    {url: `https://www.xbox.com/en-US/Search/Results?q=${encoded}`, img: 'https://i.imgur.com/sxxMtRP.png', name: 'Xbox'}
                );
            }

            // Nintendo Switch (exact word)
            if (/\bSwitch\b/i.test(platformsText)) {
                icons.push(
                    {url: `https://www.nintendo.com/us/search/#q=${encoded}`, img: 'https://i.imgur.com/nxts7lc.png', name: 'Nintendo'}
                );
            }

            // Android / Mobile
            if (/Android|Mobile/i.test(platformsText)) {
                icons.push(
                    {url: `https://play.google.com/store/search?q=${encoded}&c=apps`, img: 'https://i.imgur.com/YBMcUjc.png', name: 'Google Play'}
                );
            }

            // iOS / Mobile
            if (/iOS|Mobile/i.test(platformsText)) {
                icons.push(
                    {url: `https://apps.apple.com/us/iphone/search?term=${encoded}`, img: 'https://i.imgur.com/hyyWVVf.png', name: 'App Store'}
                );
            }
        }

        // Remove duplicates
        const uniqueIcons = [];
        const seenUrls = new Set();
        for (const icon of icons) {
            if (!seenUrls.has(icon.url)) {
                seenUrls.add(icon.url);
                uniqueIcons.push(icon);
            }
        }

        let container = document.createElement('div');
        container.setAttribute('data-igcd-game-links', '');
        container.style.display = 'flex';
        container.style.flexDirection = 'column';
        container.style.alignItems = 'center';
        container.style.gap = '10px';
        container.style.marginTop = '10px';

        // If 6 or fewer icons, show in a single row
        if (uniqueIcons.length <= 6) {
            let singleRow = document.createElement('div');
            singleRow.style.display = 'flex';
            singleRow.style.gap = '10px';
            singleRow.style.justifyContent = 'center';

            uniqueIcons.forEach((icon) => {
                let link = document.createElement('a');
                link.href = icon.url;
                link.target = '_blank';
                link.title = icon.name;
                link.setAttribute('aria-label', icon.name);
                link.innerHTML = `<img src="${icon.img}" width="20" height="20" alt="${icon.name}">`;
                singleRow.appendChild(link);
            });

            container.appendChild(singleRow);
        } else {
            // Two rows for 6 or more icons
            let firstRow = document.createElement('div');
            firstRow.style.display = 'flex';
            firstRow.style.gap = '10px';
            firstRow.style.justifyContent = 'center';

            let secondRow = document.createElement('div');
            secondRow.style.display = 'flex';
            secondRow.style.gap = '10px';
            secondRow.style.justifyContent = 'center';

            let half = Math.ceil(uniqueIcons.length / 2);

            uniqueIcons.forEach((icon, index) => {
                let link = document.createElement('a');
                link.href = icon.url;
                link.target = '_blank';
                link.title = icon.name;
                link.setAttribute('aria-label', icon.name);
                link.innerHTML = `<img src="${icon.img}" width="20" height="20" alt="${icon.name}">`;

                if (index < half) {
                    firstRow.appendChild(link);
                } else {
                    secondRow.appendChild(link);
                }
            });

            container.appendChild(firstRow);
            container.appendChild(secondRow);
        }

        let targetCell = document.querySelector('.card-custom .text-center');
        if(targetCell) {
            targetCell.appendChild(container);
        } else {
            document.querySelector('.card-custom').after(container);
        }
    };

    // Find the DLC and add store links
    const processDlcLinks = () => {
        if (!window.location.href.includes('vehicle.php')) return;
        if (document.querySelector('[data-igcd-dlc-links]')) return;

        // Find the DLC by its classes and SVG icon
        const dlcBadge = document.querySelector('.badge.badge-info[title]');
        if (!dlcBadge) return;

        let dlcName = dlcBadge.getAttribute('title');
        if (!dlcName || dlcName.trim() === '') return;

        // Remove the word DLC if it is present
        dlcName = dlcName.replace(/^DLC\s+/i, '').replace(/\s+DLC$/i, '');

        let encoded = encodeURIComponent(dlcName);

        // Create container for DLC links
        let dlcContainer = document.createElement('span');
        dlcContainer.setAttribute('data-igcd-dlc-links', '');
        dlcContainer.style.display = 'inline-flex';
        dlcContainer.style.gap = '8px';
        dlcContainer.style.marginLeft = '5px';
        dlcContainer.style.marginRight = '5px';
        dlcContainer.style.alignItems = 'center';
        dlcContainer.style.verticalAlign = 'middle';

        let dlcIcons = [
            {url: `https://steamdb.info/search/?a=all&q=${encoded}`, img: 'https://i.imgur.com/qJ3cF7X.png', name: 'SteamDB'},
            {url: `https://store.playstation.com/en-us/search/${encoded}`, img: 'https://i.imgur.com/gnzTt3Q.png', name: 'PlayStation Store'},
            {url: `https://www.xbox.com/en-US/search/results/addons?q=${encoded}`, img: 'https://i.imgur.com/sxxMtRP.png', name: 'Xbox'}
        ];

        dlcIcons.forEach((icon) => {
            let link = document.createElement('a');
            link.href = icon.url;
            link.target = '_blank';
            link.style.display = 'inline-flex';
            link.style.alignItems = 'center';
            link.title = icon.name;
            link.setAttribute('aria-label', icon.name);
            link.innerHTML = `<img src="${icon.img}" width="20" height="20" alt="${icon.name}" style="vertical-align: middle;">`;
            dlcContainer.appendChild(link);
        });

        // Insert the container right after the DLC
        dlcBadge.insertAdjacentElement('afterend', dlcContainer);
    };

    // Fit game-page tabs and the repeated vehicle cards to mobile screens.
    // === Page layouts and comments ===

    const fixGamePageMobileLayout = () => {
        const isGamePage = window.location.pathname.includes('game.php');
        const isGamesListPage = window.location.pathname.includes('games.php');
        const isContributorGamesPage = window.location.pathname.includes('gameslistcontribu.php');
        const isContributionsPage = window.location.pathname.endsWith('/contrib.php');
        const isGameSearchPage = window.location.pathname.includes('search.php') &&
            new URLSearchParams(window.location.search).get('type') === 'jeux';
        const isCircuitsListPage = /\/circuits(?:l)?\.php$/.test(window.location.pathname);
        const isMakesByCountryPage = window.location.pathname.includes('marquespays.php');
        const isMakesListPage = window.location.pathname.includes('marques.php');
        const isNewPage = window.location.pathname.includes('new.php');
        const isMakePage = window.location.pathname.includes('marque.php');
        const isMakeModelPage = window.location.pathname.includes('marque2.php');
        const isUnknownPage = window.location.pathname.includes('unknown.php');
        if (!isGamePage && !isGamesListPage && !isContributorGamesPage && !isContributionsPage && !isGameSearchPage && !isCircuitsListPage && !isMakesByCountryPage && !isMakesListPage && !isNewPage && !isMakePage && !isMakeModelPage && !isUnknownPage) return;

        if (isGamePage) {
            const tabList = Array.from(document.querySelectorAll('ul')).find(list => {
                const controls = Array.from(list.querySelectorAll('a, button, [role="tab"]'))
                    .filter(control => control.closest('ul') === list);
                const labels = new Set(controls.map(control => normalizeUiLabel(control.textContent)));
                return ['vehicles', 'tracks/places', 'comments'].every(label => labels.has(label));
            });
            if (tabList) {
                const tabControls = Array.from(tabList.querySelectorAll('a, button, [role="tab"]'))
                    .filter(control => control.closest('ul') === tabList);
                const uniqueTabs = [...new Set(tabControls
                    .filter(control => ['vehicles', 'tracks/places', 'comments'].includes(normalizeUiLabel(control.textContent)))
                    .map(control => control.closest('li') || control))];
                const mobileTracksControl = tabControls.find(control => normalizeUiLabel(control.textContent) === 'tracks/places');
                tabList.setAttribute('data-igcd-mobile-tabs', '');
                uniqueTabs.forEach(item => item.setAttribute('data-igcd-mobile-tab', ''));
                if (mobileTracksControl && window.matchMedia('(max-width: 600px)').matches) {
                    const walker = document.createTreeWalker(mobileTracksControl, NodeFilter.SHOW_TEXT);
                    while (walker.nextNode()) {
                        walker.currentNode.textContent = walker.currentNode.textContent.replace(/tracks\s*\/\s*places/i, 'Tracks');
                    }
                }
            }
        }

        // Find the lowest parent whose direct children are individual vehicle cards.
        const vehicleLinks = isUnknownPage
            ? []
            : isMakePage
            ? Array.from(document.querySelectorAll('a[href*="vehicle.php?id="]'))
            : Array.from(document.querySelectorAll('a[href*="vehicle.php?id="] img'))
                .map(image => image.closest('a[href*="vehicle.php?id="]')).filter(Boolean);
        const linksWithin = element => isMakePage
            ? Array.from(element.querySelectorAll('a[href*="vehicle.php?id="]'))
            : Array.from(element.querySelectorAll('a[href*="vehicle.php?id="] img'))
                .map(image => image.closest('a[href*="vehicle.php?id="]')).filter(Boolean);
        const candidateParents = new Set();
        vehicleLinks.forEach(link => {
            for (let node = link.parentElement; node && node !== document.body; node = node.parentElement) {
                candidateParents.add(node);
            }
        });
        let cardGrid = null;
        let cardItems = [];
        candidateParents.forEach(parent => {
            const children = Array.from(parent.children).filter(child => linksWithin(child).length > 0);
            const idsPerChild = children.map(child => {
                const ids = new Set();
                linksWithin(child).forEach(link => {
                    try { ids.add(new URL(link.href, window.location.href).searchParams.get('id')); } catch (_) {}
                });
                return ids;
            });
            const items = children.filter((_, index) => idsPerChild[index].size === 1);
            const distinctIds = new Set(items.flatMap(item => {
                const ids = [];
                linksWithin(item).forEach(link => {
                    try { ids.push(new URL(link.href, window.location.href).searchParams.get('id')); } catch (_) {}
                });
                return ids;
            }));
            if (items.length >= 2 && distinctIds.size >= 2 && items.length > cardItems.length) {
                cardGrid = parent;
                cardItems = items;
            }
        });
        if (isMakePage) {
            // Make pages group listings in Bootstrap rows; use each row's vehicle columns directly.
            let bestMakeRow = null;
            let bestMakeItems = [];
            document.querySelectorAll('.row').forEach(row => {
                const items = Array.from(row.children).filter(child =>
                    child.querySelector('a[href*="vehicle.php?id="]')
                );
                const ids = new Set();
                items.forEach(item => item.querySelectorAll('a[href*="vehicle.php?id="]').forEach(link => {
                    try { ids.add(new URL(link.href, window.location.href).searchParams.get('id')); } catch (_) {}
                }));
                if (items.length >= 2 && ids.size >= 2 && items.length > bestMakeItems.length) {
                    bestMakeRow = row;
                    bestMakeItems = items;
                }
            });
            if (bestMakeRow) {
                cardGrid = bestMakeRow;
                cardItems = bestMakeItems;
            }
        }
        if (cardGrid) {
            cardGrid.setAttribute('data-igcd-mobile-vehicle-grid', '');
            cardItems.forEach(item => item.setAttribute('data-igcd-mobile-vehicle-card', ''));
        }

        if (isMakeModelPage) {
            // Model pages list vehicles in Bootstrap columns; tag those cards directly.
            let bestModelRow = null;
            let bestModelItems = [];
            document.querySelectorAll('.row').forEach(row => {
                const items = Array.from(row.children).filter(column =>
                    column.matches('[class*="col-"]') &&
                    column.querySelector('.card-custom2 a[href*="vehicle.php?id="]')
                );
                if (items.length > bestModelItems.length) {
                    bestModelRow = row;
                    bestModelItems = items;
                }
            });
            if (bestModelRow && bestModelItems.length >= 2) {
                bestModelRow.setAttribute('data-igcd-mobile-vehicle-grid', '');
                bestModelItems.forEach(item => item.setAttribute('data-igcd-mobile-vehicle-card', ''));
            }
        }

        if (isMakePage) {
            document.querySelectorAll('.row').forEach(row => {
                const modelColumns = Array.from(row.children).filter(column =>
                    column.matches('[class*="col-"]') && column.querySelector('.card-custom2 a[href*="marque2.php"]')
                );
                if (modelColumns.length < 2) return;
                row.setAttribute('data-igcd-mobile-make-grid', '');
                modelColumns.forEach(column => column.setAttribute('data-igcd-mobile-make-card', ''));
            });
        }
        if (isUnknownPage) {
            document.querySelectorAll('.row').forEach(row => {
                const unknownColumns = Array.from(row.children).filter(column =>
                    column.matches('[class*="col-"]') && column.querySelector('.card-custom2')
                );
                if (unknownColumns.length < 2) return;
                row.setAttribute('data-igcd-mobile-unknown-grid', '');
                unknownColumns.forEach(column => column.setAttribute('data-igcd-mobile-unknown-card', ''));
                if (window.matchMedia('(max-width: 600px)').matches) {
                    row.style.setProperty('display', 'grid', 'important');
                    row.style.setProperty('grid-template-columns', 'repeat(2, minmax(0, 1fr))', 'important');
                    row.style.setProperty('column-gap', '8px', 'important');
                    unknownColumns.forEach(column => {
                        column.style.setProperty('flex', 'none', 'important');
                        column.style.setProperty('width', '100%', 'important');
                        column.style.setProperty('max-width', '100%', 'important');
                        column.style.setProperty('box-sizing', 'border-box', 'important');
                        column.style.setProperty('padding-left', '0', 'important');
                        column.style.setProperty('padding-right', '0', 'important');
                    });
                }
            });
        }
        if (isGamesListPage || isContributorGamesPage || isContributionsPage || isGameSearchPage || isCircuitsListPage || isMakesByCountryPage || isMakesListPage || isNewPage) {
            document.querySelectorAll('.row').forEach(row => {
                const platformColumns = Array.from(row.children).filter(column =>
                    column.matches('[class*="col-"]') && (
                        column.querySelector('a img') ||
                        ((isContributorGamesPage || isGameSearchPage) && column.querySelector('a[href*="game.php?id="]'))
                    )
                );
                if (platformColumns.length < 2) return;
                row.setAttribute('data-igcd-mobile-platform-grid', '');
                platformColumns.forEach(column => {
                    column.setAttribute('data-igcd-mobile-platform-card', '');
                    if (isMakesListPage) column.setAttribute('data-igcd-mobile-make-list-card', '');
                });
            });
        }

        if (!document.getElementById('igcd-game-mobile-layout-style')) {
            const style = document.createElement('style');
            style.id = 'igcd-game-mobile-layout-style';
            style.textContent = `
                @media (max-width: 600px) {
                    [data-igcd-mobile-tabs] {
                        display: flex !important;
                        flex-flow: row nowrap !important;
                        width: 100% !important;
                    }
                    [data-igcd-mobile-tab] {
                        box-sizing: border-box !important;
                        flex: 1 1 0 !important;
                        width: 33.333% !important;
                        min-width: 0 !important;
                        margin: 0 !important;
                    }
                    [data-igcd-mobile-tab] > a,
                    [data-igcd-mobile-tab] > button,
                    [data-igcd-mobile-tab][role="tab"] {
                        box-sizing: border-box !important;
                        display: flex !important;
                        justify-content: center !important;
                        width: 100% !important;
                        min-width: 0 !important;
                        padding-left: 2px !important;
                        padding-right: 2px !important;
                        white-space: nowrap !important;
                        font-size: clamp(10px, 3.2vw, 14px) !important;
                    }
                    [data-igcd-mobile-vehicle-grid] {
                        display: grid !important;
                        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                        gap: 4px !important;
                        width: 100% !important;
                    }
                    [data-igcd-mobile-vehicle-card] {
                        box-sizing: border-box !important;
                        width: 100% !important;
                        min-width: 0 !important;
                        max-width: 100% !important;
                        margin: 0 !important;
                        padding-left: 2px !important;
                        padding-right: 2px !important;
                        flex: none !important;
                    }
                    [data-igcd-mobile-vehicle-card] img {
                        box-sizing: border-box !important;
                        max-width: 100% !important;
                        height: auto !important;
                    }
                    [data-igcd-mobile-make-grid] {
                        display: flex !important;
                        flex-flow: row wrap !important;
                        width: 100% !important;
                    }
                    [data-igcd-mobile-make-card] {
                        box-sizing: border-box !important;
                        flex: 0 0 50% !important;
                        width: 50% !important;
                        max-width: 50% !important;
                        padding-left: 4px !important;
                        padding-right: 4px !important;
                    }
                    [data-igcd-mobile-make-card] .card-custom2 {
                        width: 100% !important;
                        max-width: 100% !important;
                    }
                    [data-igcd-mobile-make-card] .card-custom2 img {
                        max-width: 100% !important;
                        height: auto !important;
                    }
                    [data-igcd-mobile-unknown-grid] {
                        display: grid !important;
                        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                        column-gap: 8px !important;
                        width: 100% !important;
                    }
                    [data-igcd-mobile-unknown-card] {
                        box-sizing: border-box !important;
                        flex: none !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                    }
                    [data-igcd-mobile-unknown-card] .card-custom2 {
                        width: 100% !important;
                        max-width: 100% !important;
                    }
                    [data-igcd-mobile-platform-grid] {
                        display: grid !important;
                        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                        gap: 8px !important;
                        width: 100% !important;
                    }
                    [data-igcd-mobile-platform-grid] > :not([data-igcd-mobile-platform-card]) {
                        grid-column: 1 / -1 !important;
                    }
                    [data-igcd-mobile-platform-card] {
                        box-sizing: border-box !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        min-width: 0 !important;
                        margin: 0 !important;
                        padding-left: 4px !important;
                        padding-right: 4px !important;
                        flex: none !important;
                    }
                    [data-igcd-mobile-platform-card] img {
                        box-sizing: border-box !important;
                        max-width: 100% !important;
                        height: auto !important;
                    }
                    [data-igcd-mobile-make-list-card] img {
                        display: block !important;
                        width: auto !important;
                        height: auto !important;
                        max-width: 80px !important;
                        max-height: 60px !important;
                        object-fit: contain !important;
                        margin: 0 auto !important;
                    }
                    [data-igcd-mobile-make-list-card] .card,
                    [data-igcd-mobile-make-list-card] .card-custom2 {
                        height: auto !important;
                        min-height: 0 !important;
                        overflow: visible !important;
                    }
                }
            `;
            document.head.appendChild(style);
        }
    };

    // Keep comment columns proportional and stack the message below its metadata on mobile.
    const fixCommentsTableLayout = () => {
        const pagePath = window.location.pathname;
        const isYourCommentsPage = pagePath.includes('yourcomments.php');
        const isGameCommentsPage = pagePath.includes('game.php') &&
            new URLSearchParams(window.location.search).get('type') === 'commentaires';
        if (!pagePath.includes('vehicle.php') && !isYourCommentsPage && !isGameCommentsPage) return;

        const commentsTable = Array.from(document.querySelectorAll('table')).find(table => {
            const headers = table.rows[0]?.cells;
            return headers?.length >= 2 &&
                Array.from(headers).some(cell => uiLabelEquals(cell.textContent, ['Message'])) &&
                (isGameCommentsPage ||
                 Array.from(headers).some(cell => uiLabelEquals(cell.textContent, ['Author', 'Auteur'])) ||
                 Array.from(headers).some(cell => uiLabelEquals(cell.textContent, ['Related page', 'Page liée'])));
        });
        if (!commentsTable) return;

        const headerRow = commentsTable.rows[0];
        if (isYourCommentsPage) {
            commentsTable.closest('.card-custom')?.setAttribute('data-igcd-comments-page-card', '');
            commentsTable.closest('[class*="col-"]')?.setAttribute('data-igcd-comments-page-column', '');
            commentsTable.closest('.container')?.setAttribute('data-igcd-comments-page-container', '');
        }
        const headerCount = headerRow.cells.length;
        const messageIndex = Array.from(headerRow.cells).findIndex(cell => uiLabelEquals(cell.textContent, ['Message']));
        const columnWidths = headerCount === 3 ? ['10%', '10%', '80%'] : ['15%', '85%'];

        commentsTable.setAttribute('data-igcd-comments-table', '');
        if (isGameCommentsPage) commentsTable.setAttribute('data-igcd-game-comments', '');
        if (headerCount === 3) commentsTable.setAttribute('data-igcd-comments-three-columns', '');
        if (headerCount === 2) commentsTable.setAttribute('data-igcd-comments-two-columns', '');
        headerRow.setAttribute('data-igcd-comments-header', '');
        Array.from(commentsTable.rows).slice(1).forEach(row => {
            row.setAttribute('data-igcd-comments-row', '');
            if (row.cells[messageIndex]) {
                row.cells[messageIndex].setAttribute('data-igcd-message-label', headerRow.cells[messageIndex].textContent.trim());
            }
        });

        if (!document.getElementById('igcd-comments-mobile-layout')) {
            const style = document.createElement('style');
            style.id = 'igcd-comments-mobile-layout';
            style.textContent = `
                @media (max-width: 600px) {
                    [data-igcd-comments-page-container] {
                        box-sizing: border-box !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        padding-left: 6px !important;
                        padding-right: 6px !important;
                    }
                    [data-igcd-comments-page-column],
                    [data-igcd-comments-page-card] {
                        box-sizing: border-box !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        margin-left: 0 !important;
                        margin-right: 0 !important;
                    }
                    table[data-igcd-comments-table] {
                        display: block !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        table-layout: auto !important;
                    }
                    table[data-igcd-comments-table] tbody {
                        display: block !important;
                        width: 100% !important;
                    }
                    table[data-igcd-comments-table] tr[data-igcd-comments-header] {
                        display: none !important;
                    }
                    table[data-igcd-comments-three-columns] tr[data-igcd-comments-row] {
                        display: grid !important;
                        grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
                        grid-auto-rows: max-content !important;
                        align-items: start !important;
                        align-content: start !important;
                        width: 100% !important;
                        margin: 0 0 12px !important;
                        border: 1px solid rgba(255, 255, 255, 0.22) !important;
                        border-radius: 5px !important;
                        overflow: hidden !important;
                    }
                    table[data-igcd-comments-three-columns] tr[data-igcd-comments-row] > td {
                        display: block !important;
                        box-sizing: border-box;
                        width: auto !important;
                        min-width: 0 !important;
                        max-width: none !important;
                        height: auto !important;
                        border: 0 !important;
                    }
                    table[data-igcd-comments-three-columns] tr[data-igcd-comments-row] > td:nth-child(-n+2) {
                        align-self: start !important;
                        min-height: 0 !important;
                    }
                    table[data-igcd-comments-three-columns] tr[data-igcd-comments-row] {
                        box-shadow: none !important;
                    }
                    table[data-igcd-comments-three-columns] tr[data-igcd-comments-row] > td {
                        background-color: inherit !important;
                        background-image: none !important;
                        box-shadow: none !important;
                    }
                    table[data-igcd-comments-three-columns] tr[data-igcd-comments-row] > td:first-child * {
                        background-color: transparent !important;
                        box-shadow: none !important;
                        border-color: transparent !important;
                    }
                    table[data-igcd-comments-three-columns] tr[data-igcd-comments-row] > td:nth-child(2) > .card.card-custom2 {
                        background: transparent !important;
                        border: 0 !important;
                        box-shadow: none !important;
                        padding: 0 !important;
                    }
                    table[data-igcd-comments-three-columns] tr[data-igcd-comments-row] > td:nth-child(-n+2) div,
                    table[data-igcd-comments-three-columns] tr[data-igcd-comments-row] > td:nth-child(-n+2) .h-100,
                    table[data-igcd-comments-three-columns] tr[data-igcd-comments-row] > td:nth-child(-n+2) .card,
                    table[data-igcd-comments-three-columns] tr[data-igcd-comments-row] > td:nth-child(-n+2) .card-custom {
                        height: auto !important;
                        min-height: 0 !important;
                    }
                    table[data-igcd-comments-three-columns] tr[data-igcd-comments-row] > td:nth-child(3) {
                        grid-column: 1 / -1;
                        width: 100% !important;
                    }
                    table[data-igcd-comments-three-columns] td[data-igcd-message-label]::before {
                        content: attr(data-igcd-message-label);
                        display: block;
                        padding: 8px 10px;
                        margin-bottom: 8px;
                        font-weight: bold;
                        border-bottom: 1px solid rgba(255, 255, 255, 0.22);
                    }
                    table[data-igcd-comments-two-columns] tr[data-igcd-comments-row] {
                        display: grid !important;
                        grid-template-columns: minmax(0, 1fr) !important;
                        grid-auto-rows: max-content !important;
                        align-items: start !important;
                        align-content: start !important;
                        width: 100% !important;
                        margin: 0 0 12px !important;
                        border: 1px solid rgba(255, 255, 255, 0.22) !important;
                        border-radius: 5px !important;
                        overflow: hidden !important;
                    }
                    table[data-igcd-comments-two-columns] tr[data-igcd-comments-row] > td {
                        display: block !important;
                        grid-column: 1 / -1 !important;
                        box-sizing: border-box !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        height: auto !important;
                        border: 0 !important;
                        background-color: inherit !important;
                        background-image: none !important;
                        box-shadow: none !important;
                    }
                    table[data-igcd-comments-two-columns] tr[data-igcd-comments-row] > td:first-child {
                        align-self: start !important;
                        min-height: 0 !important;
                    }
                    table[data-igcd-comments-two-columns] tr[data-igcd-comments-row] > td:first-child div,
                    table[data-igcd-comments-two-columns] tr[data-igcd-comments-row] > td:first-child .h-100,
                    table[data-igcd-comments-two-columns] tr[data-igcd-comments-row] > td:first-child .card,
                    table[data-igcd-comments-two-columns] tr[data-igcd-comments-row] > td:first-child .card-custom {
                        height: auto !important;
                        min-height: 0 !important;
                    }
                    table[data-igcd-comments-two-columns] td[data-igcd-message-label]::before {
                        content: attr(data-igcd-message-label);
                        display: block;
                        padding: 8px 10px;
                        margin-bottom: 8px;
                        font-weight: bold;
                        border-bottom: 1px solid rgba(255, 255, 255, 0.22);
                    }
                    table[data-igcd-comments-two-columns] tr[data-igcd-comments-row] > td:first-child .card.card-custom2 {
                        background: transparent !important;
                        border: 0 !important;
                        box-shadow: none !important;
                        padding: 0 !important;
                    }
                }
                @media (min-width: 601px) and (max-width: 1400px) {
                    table[data-igcd-comments-three-columns] th:nth-child(1),
                    table[data-igcd-comments-three-columns] td:nth-child(1) {
                        box-sizing: border-box !important;
                        width: 19% !important;
                        max-width: 19% !important;
                    }
                    table[data-igcd-comments-three-columns] th:nth-child(2),
                    table[data-igcd-comments-three-columns] td:nth-child(2) {
                        box-sizing: border-box !important;
                        width: 16% !important;
                        max-width: 16% !important;
                    }
                    table[data-igcd-comments-three-columns] th:nth-child(3),
                    table[data-igcd-comments-three-columns] td:nth-child(3) {
                        box-sizing: border-box !important;
                        width: 65% !important;
                        max-width: 65% !important;
                    }
                }
            `;
            document.head.appendChild(style);
        }

        Object.assign(commentsTable.style, {
            width: '100%',
            maxWidth: '100%',
            tableLayout: 'fixed'
        });

        Array.from(commentsTable.rows).forEach(row => {
            Array.from(row.cells).forEach((cell, index) => {
                Object.assign(cell.style, {
                    width: columnWidths[index] || `${100 / headerCount}%`,
                    maxWidth: '100%',
                    overflowWrap: 'anywhere',
                    wordBreak: 'break-word',
                    whiteSpace: 'normal',
                    verticalAlign: 'top'
                });
                cell.querySelectorAll('*').forEach(child => {
                    if (child.tagName === 'IMG') return;
                    child.style.maxWidth = '100%';
                    child.style.overflowWrap = 'anywhere';
                    child.style.whiteSpace = 'normal';
                });
                if (uiLabelEquals(headerRow.cells[index]?.textContent || '', ['Message'])) {
                    cell.querySelectorAll('img').forEach(image => {
                        Object.assign(image.style, {
                            maxWidth: '100%',
                            height: 'auto'
                        });
                    });
                }
            });
        });
    };
    // Make vehicle picture contributors clickable
    // === Contributors ===

    const processVehicleContributors = () => {
        if (!window.location.href.includes('vehicle.php')) return;

        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const contributorNodes = [];
        while (walker.nextNode()) {
            if (/^\s*(?:Contributor|Contributeur):\s*\S/i.test(walker.currentNode.textContent)) {
                contributorNodes.push(walker.currentNode);
            }
        }

        contributorNodes.forEach(node => {
            const match = node.textContent.match(/^(\s*(?:Contributor|Contributeur):\s*)(.+?)(\s*)$/i);
            if (!match) return;

            const link = document.createElement('a');
            link.href = `https://igcd.net/gameslistcontribu.php?id=${encodeURIComponent(match[2])}`;
            link.textContent = match[2];
            Object.assign(link.style, {
                color: 'inherit',
                fontFamily: 'inherit',
                fontSize: 'inherit',
                textDecoration: 'none',
                cursor: 'pointer'
            });

            const fragment = document.createDocumentFragment();
            fragment.appendChild(document.createTextNode(match[1]));
            fragment.appendChild(link);
            if (match[3]) fragment.appendChild(document.createTextNode(match[3]));
            node.parentNode.replaceChild(fragment, node);
        });
    };
    // Make contributors clickable
    const processContributors = () => {
        if (!window.location.href.includes('game.php')) return;

        // Find the Contributors element
        const allBolds = document.querySelectorAll('b');
        const contributorLabels = [
            'Contributors (assigned)', 'Contributors (page completed)', 'Contributors (in progress)',
            'Contributeurs (assigné(s))', 'Contributeurs (page complète)', 'Contributeurs (en cours de progression)'
        ];
        const contributorsBold = Array.from(allBolds).find(bold => uiLabelStartsWith(bold.textContent, contributorLabels));

        if (!contributorsBold) return;

        // Get the next sibling (text node with the names)
        let nextSibling = contributorsBold.nextSibling;
        if (!nextSibling || nextSibling.nodeType !== Node.TEXT_NODE) return;

        let namesText = nextSibling.textContent.trim();
        if (!namesText || namesText === '') return;

        // These translated placeholders are not contributor usernames.
        if (uiLabelEquals(namesText, ['TBD', 'A déterminer'])) return;

        // Split names by commas and trim whitespace
        let names = namesText.split(',').map(name => name.trim()).filter(name => name !== '');
        if (names.length === 0) return;

        const parent = contributorsBold.parentNode;
        let previous = contributorsBold;

        // Insert a space after the bold text
        const spaceNode = document.createTextNode(' ');
        parent.insertBefore(spaceNode, nextSibling);
        previous = spaceNode;

        // Remove the original text node
        parent.removeChild(nextSibling);

        // Create clickable links for each name
        names.forEach((name, index) => {
            const searchUrl = `https://igcd.net/gameslistcontribu.php?id=${encodeURIComponent(name)}`;
            const link = document.createElement('a');
            link.href = searchUrl;
            link.textContent = name;
            Object.assign(link.style, {
                color: 'inherit',
                fontFamily: 'inherit',
                fontSize: 'inherit',
                textDecoration: 'none',
                cursor: 'pointer'
            });

            parent.insertBefore(link, previous.nextSibling);
            previous = link;

            // Add comma and space after the name (except for the last one)
            if (index < names.length - 1) {
                const commaSpace = document.createTextNode(', ');
                parent.insertBefore(commaSpace, previous.nextSibling);
                previous = commaSpace;
            }
        });
    };

    // Show the game name from the current page title on its cover.
    // === Cover titles and visible names ===

    const addGameCoverTitle = () => {
        if (!window.location.href.includes('vehicle.php')) return;
        const gameMatch = document.title.match(/^IGCD\.net:\s+.*?\s+(?:in|dans|en)\s+(.+)$/i);
        if (!gameMatch) return;
        const gameName = gameMatch[1].trim();
        if (!gameName) return;
        document.querySelectorAll('a[href*="game.php?id="] img[src*="covers/"]').forEach(cover => {
            cover.title = gameName;
            cover.parentElement.title = gameName;
        });
    };

    // Adjust visible names after links and logo lookups have been created.
    const displayMakeNames = () => {
        const update = node => {
            if (node.nodeType === Node.TEXT_NODE) {
                if (!node.parentElement?.closest('script, style, textarea, input, select, option, [contenteditable]')) {
                    node.nodeValue = node.nodeValue.replace(/\bLand-Rover\b/g, 'Land Rover');
                    node.nodeValue = node.nodeValue.replace(/\bSkoda\b/g, '\u0160koda');
                }
            } else if (node.nodeType === Node.ELEMENT_NODE && !node.matches('script, style, textarea, input, select, option, [contenteditable]')) {
                node.childNodes.forEach(update);
            }
        };
        update(document.body);
        new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(update)))
            .observe(document.body, { childList: true, subtree: true });
    };

    // === Start page enhancements ===

    // Execute all functions
    registerCatalogRefresh();
    processClickableInfo();
    processGameInfo();
    fixGamePageMobileLayout();
    addGameCoverTitle();
    processVehicleTitle().then(() => { findAndLogCountry(); displayMakeNames(); });
    addExternalGameLinks();
    processDlcLinks();
    processContributors();
    processVehicleContributors();
    fixCommentsTableLayout();
})();

// === Missing logo reports ===

// Report missing make logos.
(() => {
    'use strict';

    const REPORT_URL = 'https://igcd-logo-reports.klumb3r.workers.dev/report';
    const clean = value => String(value || '').replace(/\s+/g, ' ').trim();
    const pageUrl = new URL(window.location.href);
    if (!/\/vehicle\.php$/.test(pageUrl.pathname) || !/^\d+$/.test(pageUrl.searchParams.get('id') || '')) return;
    if (document.getElementById('igcd-logo-report-one-click-test')) return;

    const host = document.createElement('div');
    host.id = 'igcd-logo-report-one-click-test';
    // Keep report button styles separate from the page.
    host.style.cssText = 'position:absolute;left:0;right:0;bottom:0;z-index:5;display:block;';
    const root = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
        :host { color-scheme:dark; text-align:center; font:10px/1.25 Arial,sans-serif; }
        button { display:block; width:100%; box-sizing:border-box; padding:3px 1px; border:0;
            background:transparent; color:#a9a9b4; font:inherit; cursor:pointer; }
        button:hover:not(:disabled) { color:#aeb7ff; text-decoration:underline; }
        button:focus-visible { outline:2px solid #fff; outline-offset:3px; }
        button:disabled { opacity:.65; cursor:default; }
        .report-hint { box-sizing:border-box; padding:0 2px 2px; color:#a9a9b4;
            font:9px/1.15 Arial,sans-serif; overflow-wrap:anywhere; }
    `;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Report missing logo';
    button.setAttribute('aria-label', 'Send missing logo report');
    const hint = document.createElement('div');
    hint.className = 'report-hint';
    hint.textContent = 'If you have the logo, send it to Klumb3r on Discord.';
    hint.hidden = true;
    hint.addEventListener('click', event => {
        event.preventDefault();
        event.stopPropagation();
    });
    root.append(style, button, hint);
    // Wait for the main script's reserved logo box, including asynchronous loading.
    // Never show a page-wide floating button or a button while a logo is loading.
    let mountedSlot = null;
    let originalPosition = '';
    let changedPosition = false;

    function findLogoSlot() {
        const container = document.querySelector('[data-igcd-vehicle-title]');
        const text = container?.querySelector('[data-igcd-vehicle-title-text]');
        if (!text) return null;
        const slot = container.firstElementChild;
        // The main script reserves its first child (100 x 80 px) for the real make.
        if (!slot || slot === text || !['A', 'DIV'].includes(slot.tagName)) return null;
        const images = Array.from(slot.querySelectorAll('img'));
        if (images.some(image => !image.complete || image.naturalWidth > 0)) return null;
        return slot;
    }

    function updatePlacement() {
        const slot = findLogoSlot();
        if (slot === mountedSlot && host.parentElement === slot) return;
        if (mountedSlot) {
            host.remove();
            if (changedPosition && mountedSlot.style.position === 'relative') {
                mountedSlot.style.position = originalPosition;
            }
        }
        mountedSlot = slot;
        if (!slot) return;
        originalPosition = slot.style.position;
        changedPosition = window.getComputedStyle(slot).position === 'static';
        if (changedPosition) slot.style.position = 'relative';
        slot.appendChild(host);
    }

    let placementPending = false;
    function schedulePlacement() {
        if (placementPending) return;
        placementPending = true;
        queueMicrotask(() => {
            placementPending = false;
            updatePlacement();
        });
    }
    const observer = new MutationObserver(schedulePlacement);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
    document.addEventListener('load', schedulePlacement, true);
    document.addEventListener('error', schedulePlacement, true);
    updatePlacement();

    function readReporterName() {
        const accountMenu = document.querySelector('ul[aria-labelledby="navbarDropdown"]');
        if (!accountMenu?.querySelector('a[href*="logout.php"]')) return 'Guest';
        // Read only the nickname span; the account menu also contains private details.
        const nickname = document.querySelector('#navbarDropdown .navbar-text-desktop') ||
            document.querySelector('span.navbar-text-desktop');
        return clean(nickname?.textContent) || 'Guest';
    }

    function readVehicleTitle() {
        const heading = document.querySelector('[data-igcd-vehicle-title-heading], h5');
        const title = heading?.querySelector('[data-igcd-vehicle-title-text]');
        return (title
            ? clean(Array.from(title.children, part => clean(part.textContent)).join(' '))
            : clean(heading?.innerText || heading?.textContent)) || clean(document.title);
    }

    function readOriginCountry() {
        const labels = ['origin', 'origine', 'origen'];
        const label = Array.from(document.querySelectorAll('b, strong')).find(element =>
            labels.includes(clean(element.textContent).toLowerCase().replace(/:$/, '').trim())
        );
        if (!label) return 'Unknown';
        let flag = label.querySelector('img');
        let country = '';
        for (let node = label.nextSibling; node; node = node.nextSibling) {
            if (['BR', 'B', 'STRONG'].includes(node.nodeName)) break;
            flag ||= node.matches?.('img') ? node : node.querySelector?.('img');
            country += ' ' + (node.nodeType === Node.TEXT_NODE ? node.textContent : node.textContent || '');
        }
        country = clean(country) || clean(flag?.alt) || 'Unknown';
        const match = /(?:^|\/)drapeaux\/([a-z]{2,3})\.(?:png|gif|svg|webp)(?:[?#]|$)/i.exec(flag?.getAttribute('src') || flag?.src || '');
        const flagCodes = { UK: 'GB', CZK: 'CZ' };
        let code = match?.[1].toUpperCase();
        code = flagCodes[code] || code;
        if (!code || code.length !== 2 || ['XX', 'ZZ', 'CS', 'SU', 'DD', 'YU'].includes(code)) return country;
        const emoji = String.fromCodePoint(...Array.from(code, letter => 0x1F1E6 + letter.charCodeAt(0) - 65));
        return `${emoji} ${country}`;
    }

    const escapeDiscordLabel = text => text.replace(/[\\[\]*_~`<>|]/g, '\\$&');

    function buildReport() {
        const vehicleUrl = new URL('/vehicle.php', 'https://igcd.net');
        vehicleUrl.searchParams.set('id', pageUrl.searchParams.get('id'));
        const title = escapeDiscordLabel(readVehicleTitle() || 'Unknown');
        return ['\u2500'.repeat(28),
            `**__Reported by:__** ${escapeDiscordLabel(readReporterName())}`,
            `**__Make:__** [${title}](${vehicleUrl.href})`,
            `**__Country:__** ${readOriginCountry()}`].join('\n');
    }

    function sendReport() {
        return new Promise(resolve => {
            const failed = () => resolve(false);
            GM_xmlhttpRequest({
                method: 'POST', url: REPORT_URL,
                headers: { 'Content-Type': 'application/json' },
                data: JSON.stringify({
                    content: buildReport().slice(0, 2000),
                    allowed_mentions: { parse: [] }, flags: 4
                }),
                timeout: 15000,
                onload: response => {
                    try {
                        const message = JSON.parse(response.responseText);
                        resolve(response.status === 200 && message.ok === true ? message : null);
                    } catch (_) { failed(); }
                },
                onerror: failed, ontimeout: failed, onabort: failed
            });
        });
    }

    let busy = false;
    let reported = false;
    async function reportLogo() {
        if (busy || reported || !findLogoSlot()) return;
        busy = true;
        button.disabled = true;
        button.textContent = 'Report sent';
        button.setAttribute('aria-label', 'Report sent');
        let result = null;
        try { result = await sendReport(); } catch (_) {}
        reported = !!result;
        busy = false;
        button.disabled = reported;
        const count = result?.count;
        const reportText = Number.isSafeInteger(count) && count > 0
            ? `Reported ${count} ${count === 1 ? 'time' : 'times'}`
            : 'Report sent';
        button.textContent = reported ? reportText : 'Report missing logo';
        button.setAttribute('aria-label', reported ? reportText : 'Send missing logo report');
        hint.hidden = !reported;
    }

    button.addEventListener('click', event => {
        // A missing logo can be an empty make link; do not navigate to that link.
        event.preventDefault();
        event.stopPropagation();
        reportLogo();
    });
})();
