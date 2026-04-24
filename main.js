document.addEventListener('DOMContentLoaded', () => {
    // 0. Dot Grid Hover Effect
    const gridGlow = document.querySelector('.dot-grid-glow');
    if (gridGlow) {
        document.addEventListener('mousemove', (e) => {
            // Activate glow layer on first move
            if(!gridGlow.classList.contains('active')) {
                gridGlow.classList.add('active');
            }
            // Update CSS variables for mask center
            gridGlow.style.setProperty('--mouse-x', `${e.clientX}px`);
            gridGlow.style.setProperty('--mouse-y', `${e.clientY}px`);
        });
    }

    // 1. Load configuration from config.js (window.PORTFOLIO_CONFIG)
    const config = window.PORTFOLIO_CONFIG || {};

    // Map links to IDs
    const linkMap = {
        'resume-btn': config.RESUME_URL,
        'github-cta': config.GITHUB_URL,
        'github-link': config.GITHUB_URL,
        'footer-github': config.GITHUB_URL,
        'footer-linkedin': config.LINKEDIN_URL,
        'footer-x': config.X_URL,
        'leetcode-link': config.LEETCODE_URL,
        'codeforces-link': config.CODEFORCES_URL,
        'footer-email': config.EMAIL
    };

    // Populate URLs
    Object.entries(linkMap).forEach(([id, url]) => {
        const element = document.getElementById(id);
        if (element && url) {
            element.href = url;
            // Open external links in new tab except mailto
            if (url.startsWith('http')) {
                element.target = '_blank';
                element.rel = 'noopener noreferrer';
            }
        }
    });

    // Footer year and quick contact action
    const yearEl = document.getElementById('footer-year');
    if (yearEl) yearEl.textContent = `©${new Date().getFullYear()}`;

    const contactBtn = document.getElementById('contact-submit');
    const contactInput = document.getElementById('contact-email');
    if (contactBtn && contactInput) {
        contactBtn.addEventListener('click', () => {
            const emailHref = config.EMAIL || 'mailto:your-email@gmail.com';
            const typedEmail = (contactInput.value || '').trim();
            const subject = encodeURIComponent('Project Inquiry');
            const body = encodeURIComponent(
                typedEmail
                    ? `Hi Rohan,\n\nI want to discuss a project.\n\nMy email: ${typedEmail}`
                    : 'Hi Rohan,\n\nI want to discuss a project.'
            );
            const divider = emailHref.includes('?') ? '&' : '?';
            window.location.href = `${emailHref}${divider}subject=${subject}&body=${body}`;
        });
    }

    // Current listening song from config-driven API
    async function refreshCurrentSong() {
        const songEl = document.getElementById('listening-song-text');
        if (!songEl) return;

        const endpoint = config.CURRENT_SONG_API_URL;
        if (!endpoint) {
            songEl.textContent = 'Not playing right now';
            return;
        }

        try {
            const response = await fetch(endpoint, { cache: 'no-store' });
            if (!response.ok) throw new Error(`Song API failed: ${response.status}`);
            const payload = await response.json();

            // Accept multiple shapes so backend can evolve without frontend changes.
            const plainSong = typeof payload.song === 'string' ? payload.song.trim() : '';
            const nowPlaying = payload.nowPlaying || {};
            const title = typeof nowPlaying.title === 'string' ? nowPlaying.title.trim() : '';
            const artist = typeof nowPlaying.artist === 'string' ? nowPlaying.artist.trim() : '';

            const resolved = plainSong || (title && artist ? `${title} - ${artist}` : title);
            songEl.textContent = resolved || 'Not playing right now';
        } catch (err) {
            songEl.textContent = 'Not playing right now';
            console.error(err);
        }
    }
    refreshCurrentSong();
    const pollMs = Number(config.CURRENT_SONG_POLL_MS) || 60000;
    setInterval(refreshCurrentSong, Math.max(15000, pollMs));

    // Stats popups (LeetCode / Codeforces / GitHub)
    const statsModal = document.getElementById('stats-modal');
    const statsModalBackdrop = document.getElementById('stats-modal-backdrop');
    const statsModalClose = document.getElementById('stats-modal-close');
    const statsModalTitle = document.getElementById('stats-modal-title');
    const statsModalProfileLink = document.getElementById('stats-modal-profile-link');
    const statsModalContent = document.getElementById('stats-modal-content');
    let statsModalCloseTimer = null;
    let statsRenderTimer = null;
    let statsRequestSeq = 0;

    const fallbackStats = config.STATS_FALLBACK || {};
    const statsApiMap = {
        leetcode: config.LEETCODE_STATS_API_URL,
        codeforces: config.CODEFORCES_STATS_API_URL,
        github: config.GITHUB_STATS_API_URL
    };
    const profileUrlMap = {
        leetcode: config.LEETCODE_URL,
        codeforces: config.CODEFORCES_URL,
        github: config.GITHUB_URL
    };

    function closeStatsModal() {
        if (!statsModal) return;
        if (!statsModal.classList.contains('open')) return;
        statsModal.classList.add('closing');
        if (statsRenderTimer) {
            clearTimeout(statsRenderTimer);
            statsRenderTimer = null;
        }
        if (statsModalCloseTimer) clearTimeout(statsModalCloseTimer);
        statsModalCloseTimer = setTimeout(() => {
            statsModal.classList.remove('open', 'closing');
            statsModal.setAttribute('aria-hidden', 'true');
        }, 700);
    }

    function openStatsModal(originEvent) {
        if (!statsModal) return;
        if (statsModalCloseTimer) clearTimeout(statsModalCloseTimer);
        const x = originEvent ? `${originEvent.clientX}px` : '50%';
        const y = originEvent ? `${originEvent.clientY}px` : '50%';
        statsModal.style.setProperty('--popup-origin-x', x);
        statsModal.style.setProperty('--popup-origin-y', y);
        statsModal.classList.remove('closing');
        statsModal.classList.add('open');
        statsModal.setAttribute('aria-hidden', 'false');
    }

    function renderBars(items) {
        if (!items || !items.length) return '<p>No graph data available.</p>';
        const maxValue = Math.max(...items.map(item => Number(item.value) || 0), 1);
        const rows = items.map(item => {
            const val = Number(item.value) || 0;
            const pct = Math.max(4, Math.round((val / maxValue) * 100));
            return `
                <div class="stats-bar-row">
                    <span>${item.label || '-'}</span>
                    <div class="stats-bar-track"><div class="stats-bar-fill" style="width:${pct}%"></div></div>
                    <span>${val}</span>
                </div>
            `;
        }).join('');
        return `<div class="stats-bars">${rows}</div>`;
    }

    function renderLineChart(items) {
        if (!items || items.length < 2) return '<p>No rating graph data available.</p>';
        const values = items.map(item => Number(item.value) || 0);
        const min = Math.min(...values);
        const max = Math.max(...values);
        const span = Math.max(1, max - min);
        const width = 760;
        const height = 170;
        const left = 30;
        const right = width - 20;
        const top = 20;
        const bottom = height - 30;

        const points = items.map((item, i) => {
            const x = left + (i / (items.length - 1)) * (right - left);
            const y = bottom - ((Number(item.value) - min) / span) * (bottom - top);
            return { x, y, label: item.label, value: Number(item.value) || 0 };
        });

        const polyline = points.map(p => `${p.x},${p.y}`).join(' ');
        const circles = points.map(p => `<circle cx="${p.x}" cy="${p.y}" r="3" fill="#f2a900"/>`).join('');
        const xLabels = points
            .filter((_, idx) => idx === 0 || idx === points.length - 1)
            .map(p => `<text x="${p.x}" y="${height - 8}" font-size="10" fill="rgba(255,255,255,0.72)" text-anchor="middle">${p.label || ''}</text>`)
            .join('');

        return `
            <div class="stats-linechart">
                <svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">
                    <line x1="${left}" y1="${bottom}" x2="${right}" y2="${bottom}" stroke="rgba(255,255,255,0.14)" />
                    <polyline fill="none" stroke="#f2a900" stroke-width="2.5" points="${polyline}" />
                    ${circles}
                    ${xLabels}
                </svg>
            </div>
        `;
    }

    function renderCodeforcesBandChart(items) {
        if (!items || items.length < 2) return '<p>No rating graph data available.</p>';
        const width = 760;
        const height = 190;
        const left = 42;
        const right = width - 16;
        const top = 16;
        const bottom = height - 34;
        const plotH = bottom - top;

        const values = items.map(item => Number(item.value) || 0);
        const yMin = 0;
        const yMax = Math.max(2100, ...values.map(v => v + 120));
        const ySpan = Math.max(1, yMax - yMin);
        const yFromRating = (r) => bottom - ((r - yMin) / ySpan) * plotH;

        const bands = [
            { from: 0, to: 1200, color: '#b8b8b8' },
            { from: 1200, to: 1400, color: '#67ea67' },
            { from: 1400, to: 1600, color: '#6ecbb0' },
            { from: 1600, to: 1900, color: '#9995df' },
            { from: 1900, to: yMax, color: '#e07ddd' }
        ];

        const bandRects = bands.map(b => {
            const y1 = yFromRating(Math.min(b.to, yMax));
            const y2 = yFromRating(Math.max(b.from, yMin));
            const h = Math.max(0, y2 - y1);
            return `<rect x="${left}" y="${y1}" width="${right - left}" height="${h}" fill="${b.color}" />`;
        }).join('');

        const points = items.map((item, i) => {
            const x = left + (i / (items.length - 1)) * (right - left);
            const y = yFromRating(Number(item.value) || 0);
            return { x, y, label: item.label, value: Number(item.value) || 0 };
        });
        const polyline = points.map(p => `${p.x},${p.y}`).join(' ');
        const circles = points.map(p => `<circle cx="${p.x}" cy="${p.y}" r="3.2" fill="#fff" stroke="#f2a900" stroke-width="2"/>`).join('');

        const yTicks = [1200, 1400, 1600, 1900].map(v => `
            <g>
                <line x1="${left}" y1="${yFromRating(v)}" x2="${right}" y2="${yFromRating(v)}" stroke="rgba(0,0,0,0.15)" />
                <text x="${left - 8}" y="${yFromRating(v) + 4}" font-size="10" fill="rgba(255,255,255,0.85)" text-anchor="end">${v}</text>
            </g>
        `).join('');

        const xLabels = points.map((p, idx) => {
            const show = idx === 0 || idx === points.length - 1 || idx % 2 === 0;
            if (!show) return '';
            return `<text x="${p.x}" y="${height - 10}" font-size="10" fill="rgba(255,255,255,0.78)" text-anchor="middle">${p.label || ''}</text>`;
        }).join('');

        return `
            <div class="stats-linechart">
                <svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">
                    <rect x="${left}" y="${top}" width="${right - left}" height="${plotH}" fill="rgba(0,0,0,0.06)" />
                    ${bandRects}
                    ${yTicks}
                    <polyline fill="none" stroke="#f2a900" stroke-width="2.5" points="${polyline}" />
                    ${circles}
                    <rect x="${left}" y="${top}" width="${right - left}" height="${plotH}" fill="none" stroke="rgba(255,255,255,0.35)" />
                    ${xLabels}
                </svg>
            </div>
        `;
    }

    function normalizeHeatmap(heatmap) {
        if (!Array.isArray(heatmap) || !heatmap.length) return null;
        const matrix = heatmap.map(week => Array.isArray(week) ? week : []);
        const weeks = 53;
        const days = 7;
        return Array.from({ length: weeks }, (_, w) =>
            Array.from({ length: days }, (_, d) => {
                const raw = matrix[w] && Number.isFinite(matrix[w][d]) ? Number(matrix[w][d]) : 0;
                return Math.max(0, Math.min(4, Math.round(raw)));
            })
        );
    }

    function generatedHeatmap() {
        const weeks = 53;
        const days = 7;
        return Array.from({ length: weeks }, (_, w) =>
            Array.from({ length: days }, (_, d) => {
                const base = Math.sin((w + 1) * 0.33 + d * 0.9) + Math.cos((w + 2) * 0.18 - d * 0.5);
                const scaled = Math.floor(((base + 2) / 4) * 5);
                return Math.max(0, Math.min(4, scaled));
            })
        );
    }

    function renderHeatmap(heatmap) {
        const matrix = normalizeHeatmap(heatmap) || generatedHeatmap();
        const cells = [];
        for (let day = 0; day < 7; day++) {
            for (let week = 0; week < 53; week++) {
                const v = matrix[week][day];
                cells.push(`<span class="stats-heat-cell stats-heat-${v}" title="Activity: ${v}"></span>`);
            }
        }
        return `
            <div class="stats-heatmap-wrap">
                <div class="stats-heatmap-grid">${cells.join('')}</div>
                <div class="stats-heat-legend">
                    <span>Less</span>
                    <span class="stats-heat-cell stats-heat-0"></span>
                    <span class="stats-heat-cell stats-heat-1"></span>
                    <span class="stats-heat-cell stats-heat-2"></span>
                    <span class="stats-heat-cell stats-heat-3"></span>
                    <span class="stats-heat-cell stats-heat-4"></span>
                    <span>More</span>
                </div>
            </div>
        `;
    }

    function renderTable(headers, rows) {
        const headHtml = headers.map(h => `<th>${h}</th>`).join('');
        const rowHtml = (rows || []).map(row => `<tr>${row.map(cell => `<td>${cell ?? '-'}</td>`).join('')}</tr>`).join('');
        return `
            <div class="stats-table-wrap">
                <table class="stats-table">
                    <thead><tr>${headHtml}</tr></thead>
                    <tbody>${rowHtml || '<tr><td colspan="8">No rows available.</td></tr>'}</tbody>
                </table>
            </div>
        `;
    }

    function renderLeetCode(stats) {
        const solved = stats.solvedByDifficulty || {};
        return `
            <div class="stats-meta-grid">
                <div class="stat-chip"><div class="label">Current Rating</div><div class="value">${stats.currentRating ?? '-'}</div></div>
                <div class="stat-chip"><div class="label">Global Rank</div><div class="value">${stats.rank ?? '-'}</div></div>
                <div class="stat-chip"><div class="label">Knight Badge</div><div class="value">${stats.knightBadge || '-'}</div></div>
                <div class="stat-chip"><div class="label">Total Questions</div><div class="value">${stats.totalQuestions ?? '-'}</div></div>
                <div class="stat-chip"><div class="label">Easy / Medium / Hard</div><div class="value">${solved.easy ?? 0} / ${solved.medium ?? 0} / ${solved.hard ?? 0}</div></div>
            </div>
            <div class="stats-section-block">
                <h4>Contest Rating Graph</h4>
                ${renderLineChart(stats.ratingHistory)}
            </div>
            <div class="stats-section-block">
                <h4>Submission Heatmap (Past Year)</h4>
                ${renderHeatmap(stats.submissionHeatmap)}
            </div>
            <div class="stats-section-block">
                <h4>Recent Submission Table</h4>
                ${renderTable(
                    ['Problem', 'Result', 'Date'],
                    (stats.recentSubmissions || []).map(s => [s.problem, s.result, s.date])
                )}
            </div>
        `;
    }

    function renderCodeforces(stats) {
        return `
            <div class="stats-meta-grid">
                <div class="stat-chip"><div class="label">Current Rating</div><div class="value">${stats.currentRating ?? '-'}</div></div>
                <div class="stat-chip"><div class="label">Current Tag</div><div class="value">${stats.currentTag || '-'}</div></div>
                <div class="stat-chip"><div class="label">Max Rating</div><div class="value">${stats.maxRating ?? '-'}</div></div>
                <div class="stat-chip"><div class="label">Max Tag</div><div class="value">${stats.maxTag || '-'}</div></div>
            </div>
            <div class="stats-section-block">
                <h4>Rating Graph</h4>
                ${renderCodeforcesBandChart(stats.ratingHistory)}
            </div>
            <div class="stats-section-block">
                <h4>Recent Contest Table</h4>
                ${renderTable(
                    ['Contest', 'Rank', 'Rating Change'],
                    (stats.recentContests || []).map(c => [c.contest, c.rank, c.change])
                )}
            </div>
        `;
    }

    function renderGitHub(stats) {
        return `
            <div class="stats-meta-grid">
                <div class="stat-chip"><div class="label">Total Repos</div><div class="value">${stats.totalRepos ?? '-'}</div></div>
                <div class="stat-chip"><div class="label">Total Stars</div><div class="value">${stats.totalStars ?? '-'}</div></div>
                <div class="stat-chip"><div class="label">Total Commits</div><div class="value">${stats.totalCommits ?? '-'}</div></div>
                <div class="stat-chip"><div class="label">Total PRs</div><div class="value">${stats.totalPRs ?? '-'}</div></div>
            </div>
            <div class="stats-section-block">
                <h4>Contribution Graph</h4>
                ${renderBars(stats.contributionHistory)}
            </div>
            <div class="stats-section-block">
                <h4>Repository Contribution Table</h4>
                ${renderTable(
                    ['Repository', 'Commits', 'Last Updated'],
                    (stats.recentRepos || []).map(r => [r.repo, r.commits, r.updated])
                )}
            </div>
        `;
    }

    async function getStatsFor(platform) {
        const fallback = fallbackStats[platform] || {};
        const endpoint = statsApiMap[platform];
        if (!endpoint) return fallback;

        try {
            const response = await fetch(endpoint, { cache: 'no-store' });
            if (!response.ok) throw new Error(`Stats API failed: ${response.status}`);
            const data = await response.json();
            return { ...fallback, ...data };
        } catch (err) {
            console.error(err);
            return fallback;
        }
    }

    async function showStats(platform, originEvent) {
        if (!statsModalTitle || !statsModalContent || !statsModalProfileLink) return;
        const seq = ++statsRequestSeq;

        const titleMap = {
            leetcode: 'LeetCode Stats',
            codeforces: 'Codeforces Stats',
            github: 'GitHub Stats'
        };
        statsModalTitle.textContent = titleMap[platform] || 'Stats';
        statsModalContent.innerHTML = '<div class="stats-section-block"><h4>Syncing</h4><p>Preparing stats...</p></div>';
        statsModalProfileLink.href = profileUrlMap[platform] || '#';
        openStatsModal(originEvent);

        const stats = await getStatsFor(platform);
        if (seq !== statsRequestSeq) return;
        const profileUrl = stats.profileUrl || profileUrlMap[platform] || '#';
        statsModalProfileLink.href = profileUrl;

        if (statsRenderTimer) clearTimeout(statsRenderTimer);
        statsRenderTimer = setTimeout(() => {
            if (seq !== statsRequestSeq) return;
            if (platform === 'leetcode') {
                statsModalContent.innerHTML = renderLeetCode(stats);
            } else if (platform === 'codeforces') {
                statsModalContent.innerHTML = renderCodeforces(stats);
            } else {
                statsModalContent.innerHTML = renderGitHub(stats);
            }
        }, 1080);
    }

    const statsIconMap = {
        'leetcode-link': 'leetcode',
        'codeforces-link': 'codeforces',
        'github-link': 'github'
    };
    Object.entries(statsIconMap).forEach(([id, platform]) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('click', (e) => {
            e.preventDefault();
            showStats(platform, e);
        });
    });

    if (statsModalBackdrop) statsModalBackdrop.addEventListener('click', closeStatsModal);
    if (statsModalClose) statsModalClose.addEventListener('click', closeStatsModal);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeStatsModal();
    });

    // 2. Smooth Scroll for Navigation
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const id = this.getAttribute('href');
            if (id !== '#') {
                e.preventDefault();
                const target = document.querySelector(id);
                if (target) {
                    target.scrollIntoView({
                        behavior: 'smooth'
                    });
                }
            }
        });
    });

    // 3. Wormhole Projects Transition Logic
    const arena = document.getElementById('wormhole-arena');
    const innerLayer = document.getElementById('inner-layer');
    const btnExit = document.getElementById('btn-exit');

    if (arena && innerLayer) {
        document.querySelectorAll('.project-branch').forEach(branch => {
            branch.addEventListener('click', () => {
                // Trigger rapid CSS transition
                arena.classList.add('sucked-in');
                
                // Wait exactly 500ms (0.5s) for the animation to peak
                setTimeout(() => {
                    innerLayer.classList.add('active');
                    
                    // Simulate loading project data
                    const projectTitle = branch.querySelector('h3') ? branch.querySelector('h3').innerText : `Project ${branch.getAttribute('data-id')}`;
                    document.getElementById('inner-title').innerText = projectTitle;
                }, 500);
            });
        });

        // Exit Inner Layer
        btnExit.addEventListener('click', () => {
            innerLayer.classList.remove('active');
            
            // Wait slightly for modal fade out, then reverse wormhole scale
            setTimeout(() => {
                arena.classList.remove('sucked-in');
            }, 200);
        });
    }

    // 4. Dynamic 3D Swirling Wormhole Canvas
    function initCanvasWormhole() {
        const canvas = document.getElementById('wormhole-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        
        // Exact pixel size (matches CSS)
        canvas.width = 800;
        canvas.height = 800;

        const particles = [];
        const numParticles = 1200; // Dense swirling mass
        
        for(let i = 0; i < numParticles; i++) {
            const isArm = i < 900; // 75% of particles form the 4 stream arms bridging perfectly to the cards
            particles.push({
                radius: Math.random() * 400 + 30, 
                baseAngle: isArm ? Math.floor(Math.random() * 4) * (Math.PI / 2) + Math.PI/4 : Math.random() * Math.PI * 2,
                inwardSpeed: Math.random() * 1.5 + 0.5, 
                length: Math.random() * 20 + 10,
                thickness: Math.random() * 1.5 + 0.5,
                noiseOffset: isArm ? (Math.random() * 0.4 - 0.2) : 0,
                isArm: isArm
            });
        }

        function drawWormhole() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.save();
            ctx.translate(canvas.width/2, canvas.height/2);
            
            // Isometric 3D disk squish
            ctx.scale(1, 0.4); 
            
            particles.forEach(p => {
                p.radius -= p.inwardSpeed; 
                
                // Respawn particle at the outer edge
                if(p.radius < 25) {
                    p.radius = 400 + Math.random() * 50;
                    if(p.isArm) p.baseAngle = Math.floor(Math.random() * 4) * (Math.PI / 2) + Math.PI/4;
                }

                // Math for curved spiral arms touching the 4 corners precisely
                const twist = ((400 - p.radius) / 400) * 1.2 * Math.PI;
                const currentAngle = p.baseAngle + twist + p.noiseOffset;
                
                const oldRadius = p.radius + p.inwardSpeed * p.length;
                const oldTwist = ((400 - oldRadius) / 400) * 1.2 * Math.PI;
                const oldAngle = p.baseAngle + oldTwist + p.noiseOffset;

                const x1 = Math.cos(currentAngle) * p.radius;
                const y1 = Math.sin(currentAngle) * p.radius;
                const x2 = Math.cos(oldAngle) * oldRadius;
                const y2 = Math.sin(oldAngle) * oldRadius;

                // Fading at the boundaries
                let opacity = 1;
                if (p.radius > 350) opacity = (400 - p.radius) / 50;
                if (p.radius < 80) opacity = (p.radius - 25) / 55;
                if (opacity < 0) opacity = 0;

                ctx.beginPath();
                ctx.moveTo(x2, y2);
                ctx.lineTo(x1, y1);
                ctx.lineWidth = p.thickness;
                ctx.strokeStyle = `rgba(255, 255, 255, ${opacity})`;
                ctx.stroke();
            });

            // Undo the isometric squish for the central body so it remains a perfect 3D sphere
            ctx.scale(1, 2.5);

            // Glowing radial bloom around the sphere (simulating light absorption)
            const grad = ctx.createRadialGradient(0,0,28, 0,0,50);
            grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
            grad.addColorStop(0.3, 'rgba(255, 255, 255, 0.8)');
            grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
            
            ctx.beginPath();
            ctx.arc(0, 0, 50, 0, Math.PI * 2);
            ctx.fillStyle = grad;
            ctx.fill();

            // The Pitch Black Event Horizon
            ctx.beginPath();
            ctx.arc(0, 0, 32, 0, Math.PI * 2);
            ctx.fillStyle = 'black';
            ctx.fill();
            
            // Faint crisp border ring around the black hole
            ctx.lineWidth = 1;
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.stroke();

            ctx.restore();
            requestAnimationFrame(drawWormhole);
        }
        
        drawWormhole();
    }

    initCanvasWormhole();

    // 5. Tech Section Matrix Rain – dense, continuous curtain
    function initTechMatrix() {
        const canvas = document.getElementById('tech-matrix-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');

        const fontSize = 14;
        const colGap   = fontSize + 1;    // tighter columns = denser curtain
        const trailLen = 28;              // longer trail for more body
        const chars = '01ABCDEFGHIJKLMNOPQRSTUVWXYZ{}[]|/<>\u2211\u03c0\u221e\u2261\u03c6@#$&'.split('');
        let streams = [];

        function buildStreams() {
            const zone = document.getElementById('matrix-zone');
            if (!zone) return;
            canvas.width  = zone.clientWidth;
            canvas.height = zone.clientHeight - 52;
            const numCols = Math.floor(canvas.width / colGap);
            streams = Array.from({length: numCols}, (_, i) => ({
                x:      i * colGap + 2,
                // Stagger starts so all columns are at different heights immediately
                y:      Math.random() * (canvas.height / fontSize),
                trail:  Array.from({length: trailLen}, () => chars[Math.floor(Math.random() * chars.length)]),
                speed:  0.12 + Math.random() * 0.20,
                active: true   // ALL columns always active = solid continuous curtain
            }));
        }
        buildStreams();
        window.addEventListener('resize', () => { buildStreams(); drawConnectors(); });

        let lastTs = 0;
        function drawMatrix(ts) {
            if (ts - lastTs < 28) { requestAnimationFrame(drawMatrix); return; }
            lastTs = ts;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.font = `${fontSize}px "Courier New", monospace`;

            for (const s of streams) {
                // Randomly mutate one char per frame to create shimmer
                if (Math.random() > 0.55) {
                    s.trail[Math.floor(Math.random() * trailLen)] =
                        chars[Math.floor(Math.random() * chars.length)];
                }
                for (let t = 0; t < trailLen; t++) {
                    const cy = (s.y - t) * fontSize;
                    if (cy < -fontSize || cy > canvas.height) continue;
                    // Graduated brightness: bright head, long fading tail
                    let alpha;
                    if      (t === 0) alpha = 1.00;
                    else if (t === 1) alpha = 0.80;
                    else if (t < 5)   alpha = 0.50;
                    else if (t < 10)  alpha = 0.28;
                    else              alpha = Math.max(0.05, (trailLen - t) / trailLen * 0.18);
                    ctx.fillStyle = t < 2
                        ? `rgba(255,255,255,${alpha})`
                        : `rgba(160,160,160,${alpha})`;
                    ctx.fillText(s.trail[t], s.x, cy);
                }
                s.y += s.speed;
                // Instant respawn so there's zero gap between streams
                if (s.y * fontSize > canvas.height + trailLen * fontSize) {
                    s.y    = -(Math.random() * 8);  // tiny random offset to prevent sync
                    s.speed = 0.12 + Math.random() * 0.20;
                }
            }
            requestAnimationFrame(drawMatrix);
        }
        requestAnimationFrame(drawMatrix);
    }

    function drawConnectors() {
        const svgEl = document.getElementById('tech-connectors');
        const barEl = document.getElementById('matrix-top-bar');
        const tags = document.querySelectorAll('.skill-tag');
        if (!svgEl || !barEl || !tags.length) return;

        const sectionRect = document.getElementById('tech').getBoundingClientRect();
        const barRect = barEl.getBoundingClientRect();

        // Clear previous lines
        svgEl.innerHTML = '';

        // Bar port container
        const barPorts = document.getElementById('bar-ports');
        if (barPorts) barPorts.innerHTML = '';

        const barPortXStart = barRect.left - sectionRect.left + 20;
        const barPortXStep = (barRect.width - 40) / (tags.length - 1);
        const barY = barRect.bottom - sectionRect.top; // bottom edge of bar (in section coords)

        tags.forEach((tag, idx) => {
            const tagRect = tag.getBoundingClientRect();
            // Tag right-center point relative to the section
            const tx = tagRect.right - sectionRect.left;
            const ty = tagRect.top + tagRect.height / 2 - sectionRect.top;

            // Port position on the bar bottom edge
            const px = barPortXStart + idx * barPortXStep;

            // Draw the path: horizontal from tag → bend → vertical into bar port
            const midX = px; // align with port
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            const d = `M ${tx},${ty} H ${midX} V ${barY}`;
            path.setAttribute('d', d);
            path.setAttribute('stroke', 'rgba(255,255,255,0.25)');
            path.setAttribute('stroke-width', '1');
            path.setAttribute('fill', 'none');
            path.setAttribute('stroke-dasharray', '4 4');

            // Animated dash travel
            const anim = document.createElementNS('http://www.w3.org/2000/svg', 'animate');
            anim.setAttribute('attributeName', 'stroke-dashoffset');
            anim.setAttribute('from', '100');
            anim.setAttribute('to', '0');
            anim.setAttribute('dur', `${1.5 + idx * 0.3}s`);
            anim.setAttribute('repeatCount', 'indefinite');
            path.appendChild(anim);
            svgEl.appendChild(path);

            // Small dot at the tag end
            const dotTag = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            dotTag.setAttribute('cx', tx);
            dotTag.setAttribute('cy', ty);
            dotTag.setAttribute('r', '3');
            dotTag.setAttribute('fill', 'rgba(255,255,255,0.6)');
            svgEl.appendChild(dotTag);

            // Port dot on the bar bottom
            if (barPorts) {
                const portDot = document.createElement('span');
                portDot.className = 'bar-port-dot';
                portDot.style.left = `${px - (barRect.left - sectionRect.left)}px`;
                portDot.style.animationDelay = `${idx * 0.25}s`;
                barPorts.appendChild(portDot);
            }
        });
    }

    // Wait for layout to paint before measuring positions
    requestAnimationFrame(() => {
        setTimeout(() => {
            initTechMatrix();
            initTronCubes();
            drawConnectors();
            // Redraw connectors on scroll since tags scroll but bar is sticky
            const techSection = document.getElementById('tech');
            if (techSection) {
                const obs = new IntersectionObserver((entries) => {
                    if (entries[0].isIntersecting) {
                        window.addEventListener('scroll', drawConnectors, {passive: true});
                    } else {
                        window.removeEventListener('scroll', drawConnectors);
                    }
                });
                obs.observe(techSection);
            }
        }, 200);
    });

    // 6. Tron Cube-Rain — matrix-style column streams from injury zones & raised hand
    function initTronCubes() {
        const canvas = document.getElementById('tron-cubes-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');

        function resize() {
            const zone = document.getElementById('matrix-zone');
            if (!zone) return;
            canvas.width  = zone.clientWidth;
            canvas.height = zone.clientHeight - 52;
        }
        resize();
        window.addEventListener('resize', resize);

        const cubeSize = 7;
        const cubeStep = cubeSize + 4;   // vertical spacing between cubes in trail
        const trailLen = 16;             // how many cubes in each stream's tail

        // ── Spawn zones: fixed positions matching Tron PNG anatomy ──
        // The figure fills roughly x: 15–85%, y: 8–95% of the zone
        // Based on the action pose (arm raised upper-right, injuries mid/lower)
        const spawnDefs = [
            { xf: 0.74, yf: 0.18, speed: 0.30, label: 'raised-hand' },   // disc hand (upper right)
            { xf: 0.22, yf: 0.62, speed: 0.22, label: 'left-forearm' },  // left forearm injury
            { xf: 0.51, yf: 0.47, speed: 0.25, label: 'torso-break' },   // chest/spine break
            { xf: 0.63, yf: 0.69, speed: 0.20, label: 'right-thigh' },   // right thigh break
        ];

        // Initialise streams — each one is a falling column of cubes
        const streams = spawnDefs.map(d => ({
            ...d,
            headDelta: Math.random() * 80,  // stagger initial positions
        }));

        function drawCubes() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            for (const s of streams) {
                const ox = s.xf * canvas.width;   // origin x
                const oy = s.yf * canvas.height;  // origin y (spawn point)

                // Advance head downward each frame
                s.headDelta += s.speed;

                // Reset when the full trail has scrolled past the canvas bottom
                if (oy + s.headDelta - trailLen * cubeStep > canvas.height) {
                    s.headDelta = 0;
                }

                // Draw trail: t=0 is the head (brightest, at the front), t>0 fades upward
                for (let t = 0; t < trailLen; t++) {
                    const cubeY = oy + s.headDelta - t * cubeStep;
                    // Only draw cubes that have "left" the spawn point
                    if (cubeY < oy) continue;
                    if (cubeY > canvas.height + cubeSize) continue;

                    // Opacity profile identical to matrix rain
                    let alpha;
                    if      (t === 0) alpha = 1.00;
                    else if (t === 1) alpha = 0.78;
                    else if (t < 5)   alpha = 0.45;
                    else              alpha = Math.max(0.05, (trailLen - t) / trailLen * 0.30);

                    // Tiny x-jitter for organic feel (max ±2 px)
                    const jx = (Math.sin(cubeY * 0.4 + t) * 2);

                    ctx.save();
                    ctx.globalAlpha = alpha;
                    ctx.strokeStyle = 'white';
                    ctx.lineWidth   = t === 0 ? 1.3 : 0.75;
                    ctx.strokeRect(ox + jx - cubeSize / 2, cubeY - cubeSize / 2, cubeSize, cubeSize);

                    // Head cube gets a faint inner fill for extra brightness
                    if (t < 2) {
                        ctx.fillStyle = `rgba(255,255,255,${alpha * 0.22})`;
                        ctx.fillRect(ox + jx - cubeSize / 2, cubeY - cubeSize / 2, cubeSize, cubeSize);
                    }
                    ctx.restore();
                }

                // Pulsing spawn-point indicator square
                const pulse = 0.35 + Math.sin(Date.now() * 0.005 + s.xf * 10) * 0.25;
                ctx.save();
                ctx.globalAlpha = pulse;
                ctx.strokeStyle = 'white';
                ctx.lineWidth = 1;
                ctx.strokeRect(ox - 4, oy - 4, 8, 8);
                ctx.restore();
            }

            requestAnimationFrame(drawCubes);
        }
        requestAnimationFrame(drawCubes);
    }
});
