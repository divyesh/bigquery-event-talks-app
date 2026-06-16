// BigQuery Release Notes main.js

document.addEventListener('DOMContentLoaded', () => {
    // State Variables
    let allReleases = [];
    let activeCategory = 'all';
    let searchQuery = '';
    let selectedRelease = null;

    // DOM Elements
    const refreshBtn = document.getElementById('refresh-btn');
    const lastUpdatedText = document.getElementById('last-updated-text');
    const searchInput = document.getElementById('search-input');
    const clearSearchBtn = document.getElementById('clear-search-btn');
    const categoryContainer = document.getElementById('category-filters-container');
    
    // States Containers
    const loadingState = document.getElementById('loading-state');
    const errorState = document.getElementById('error-state');
    const errorMessage = document.getElementById('error-message');
    const retryBtn = document.getElementById('retry-btn');
    const emptyState = document.getElementById('empty-state');
    const notesTimeline = document.getElementById('notes-timeline');

    // Tweet Modal Elements
    const tweetModal = document.getElementById('tweet-modal');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const cancelTweetBtn = document.getElementById('cancel-tweet-btn');
    const postTweetBtn = document.getElementById('post-tweet-btn');
    const tweetTextarea = document.getElementById('tweet-textarea');
    const charCounter = document.getElementById('char-counter');
    const previewDate = document.getElementById('preview-date');
    const previewCategory = document.getElementById('preview-category');
    const previewText = document.getElementById('preview-text');
    const previewLink = document.getElementById('preview-link');

    // Category mapping for badge styling
    const categoryClasses = {
        'feature': 'badge-feature',
        'issue': 'badge-issue',
        'changed': 'badge-changed',
        'deprecated': 'badge-deprecated',
        'resolved': 'badge-resolved'
    };

    // Initialize Page
    fetchReleases();

    // Event Listeners
    refreshBtn.addEventListener('click', () => fetchReleases(true));
    retryBtn.addEventListener('click', () => fetchReleases(true));

    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        clearSearchBtn.style.display = searchQuery ? 'flex' : 'none';
        filterAndRender();
    });

    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        clearSearchBtn.style.display = 'none';
        filterAndRender();
    });

    // Close Modal Events
    closeModalBtn.addEventListener('click', closeTweetModal);
    cancelTweetBtn.addEventListener('click', closeTweetModal);
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) closeTweetModal();
    });

    // Textarea character count listener
    tweetTextarea.addEventListener('input', updateTweetCharCount);

    // Post to X Button click
    postTweetBtn.addEventListener('click', () => {
        const text = tweetTextarea.value;
        if (text.length > 280) return;
        
        // Open X (Twitter) Share Intent
        const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
        window.open(twitterUrl, '_blank', 'noopener,noreferrer');
        closeTweetModal();
    });

    // Fetch releases from Backend API
    function fetchReleases(force = false) {
        showState('loading');
        
        // Spin the refresh icon
        const spinner = refreshBtn.querySelector('.spinner-icon');
        if (spinner) spinner.classList.add('spinning');
        refreshBtn.disabled = true;

        const url = `/api/releases${force ? '?refresh=true' : ''}`;
        
        fetch(url)
            .then(res => {
                if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
                return res.json();
            })
            .then(res => {
                if (res.status === 'error') throw new Error(res.message);
                
                allReleases = res.data;
                
                // Update timestamp
                const fetchTime = new Date(res.last_fetched);
                const timeString = fetchTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                lastUpdatedText.textContent = `Last fetched: ${timeString}`;
                
                // Populate category buttons dynamically
                buildCategoryFilters();
                
                // Render list
                filterAndRender();
            })
            .catch(err => {
                console.error("Fetch failed:", err);
                errorMessage.textContent = err.message || "Failed to parse release notes.";
                showState('error');
            })
            .finally(() => {
                if (spinner) spinner.classList.remove('spinning');
                refreshBtn.disabled = false;
            });
    }

    // Dynamic Category Filters Builder
    function buildCategoryFilters() {
        // Find all unique categories present in the feed
        const categories = new Set();
        allReleases.forEach(item => {
            if (item.category) categories.add(item.category);
        });

        // Clear existing generated dynamic pills
        const existingDynamic = categoryContainer.querySelectorAll('.pill-filter:not([data-category="all"])');
        existingDynamic.forEach(el => el.remove());

        // Create new category buttons
        categories.forEach(cat => {
            const btn = document.createElement('button');
            btn.className = 'pill-filter';
            btn.textContent = cat;
            btn.setAttribute('data-category', cat);
            
            btn.addEventListener('click', () => {
                categoryContainer.querySelectorAll('.pill-filter').forEach(el => el.classList.remove('active'));
                btn.classList.add('active');
                activeCategory = cat;
                filterAndRender();
            });
            
            categoryContainer.appendChild(btn);
        });

        // Restore active selection or set to 'all' if active selection is missing
        const activePill = categoryContainer.querySelector(`.pill-filter[data-category="${activeCategory}"]`);
        if (activePill) {
            activePill.classList.add('active');
        } else {
            categoryContainer.querySelector('[data-category="all"]').classList.add('active');
            activeCategory = 'all';
        }
        
        // Add listener to the static 'all' button
        const allBtn = categoryContainer.querySelector('[data-category="all"]');
        allBtn.onclick = () => {
            categoryContainer.querySelectorAll('.pill-filter').forEach(el => el.classList.remove('active'));
            allBtn.classList.add('active');
            activeCategory = 'all';
            filterAndRender();
        };
    }

    // Filter releases based on current category and search query, then render cards
    function filterAndRender() {
        const filtered = allReleases.filter(item => {
            const matchesCategory = (activeCategory === 'all' || item.category === activeCategory);
            
            const searchContent = `${item.date} ${item.category} ${item.text}`.toLowerCase();
            const matchesSearch = (!searchQuery || searchContent.includes(searchQuery));
            
            return matchesCategory && matchesSearch;
        });

        if (filtered.length === 0) {
            showState('empty');
            return;
        }

        renderTimeline(filtered);
        showState('content');
    }

    // Render Note Cards
    function renderTimeline(items) {
        notesTimeline.innerHTML = '';
        
        items.forEach(item => {
            const card = document.createElement('article');
            card.className = 'note-card';

            const catClass = categoryClasses[item.category.toLowerCase()] || 'badge-default';
            
            card.innerHTML = `
                <div class="card-header">
                    <div class="card-meta">
                        <span class="card-date">${item.date}</span>
                        <span class="badge ${catClass}">${item.category}</span>
                    </div>
                </div>
                <div class="card-content">
                    ${item.html}
                </div>
                <div class="card-actions">
                    <a href="${item.link}" target="_blank" rel="noopener noreferrer" class="external-link">
                        <span>Read full day's notes</span>
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="7" y1="17" x2="17" y2="7"></line>
                            <polyline points="7 7 17 7 17 17"></polyline>
                        </svg>
                    </a>
                    <button class="btn-tweet-sm" title="Post this update to X/Twitter">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                        </svg>
                        <span>Tweet</span>
                    </button>
                </div>
            `;

            // Attach Tweet Button Click Event
            const tweetBtn = card.querySelector('.btn-tweet-sm');
            tweetBtn.addEventListener('click', () => openTweetModal(item));

            notesTimeline.appendChild(card);
        });
    }

    // Toggle different display states
    function showState(state) {
        loadingState.style.display = state === 'loading' ? 'flex' : 'none';
        errorState.style.display = state === 'error' ? 'flex' : 'none';
        emptyState.style.display = state === 'empty' ? 'flex' : 'none';
        notesTimeline.style.display = state === 'content' ? 'flex' : 'none';
    }

    // Tweet Modal Functions
    function openTweetModal(item) {
        selectedRelease = item;
        
        // Setup original values for preview block
        previewDate.textContent = item.date;
        previewCategory.textContent = item.category;
        
        // Add correct badge color to modal preview
        previewCategory.className = 'preview-category-badge ' + (categoryClasses[item.category.toLowerCase()] || 'badge-default');
        
        previewText.textContent = item.text;
        
        // Clean short link display
        try {
            const urlObj = new URL(item.link);
            previewLink.href = item.link;
            previewLink.textContent = urlObj.hostname + urlObj.pathname.substring(0, 15) + '...';
        } catch {
            previewLink.href = item.link;
            previewLink.textContent = item.link;
        }

        // Generate Tweet Text Content
        // Template: [BigQuery] Category: Shortened_Text... url
        const header = `BigQuery Release [${item.date}] - ${item.category}:\n`;
        const linkStr = `\nSource: ${item.link}`;
        
        // Character Budget Calculation:
        // Max: 280
        // Twitter treats URL as 23 characters regardless of length.
        // We calculate max text characters allowed: 280 - headerLength - 23 (url) - newlines/separators
        const headerLen = header.length;
        const availableTextLen = 280 - headerLen - 25; // 25 is safe budget for URL and newlines
        
        let shareText = item.text;
        if (shareText.length > availableTextLen) {
            shareText = shareText.substring(0, availableTextLen - 3) + '...';
        }
        
        tweetTextarea.value = `${header}"${shareText}"${linkStr}`;
        
        // Show modal & focus composer
        tweetModal.style.display = 'flex';
        tweetTextarea.focus();
        updateTweetCharCount();
    }

    function closeTweetModal() {
        tweetModal.style.display = 'none';
        selectedRelease = null;
    }

    // Calculate characters accounting for Twitter's 23-char URL shortening rule
    function updateTweetCharCount() {
        const text = tweetTextarea.value;
        
        // To accurately count characters for Twitter:
        // We find the URL in the text and replace its length count with 23.
        const urlRegex = /https?:\/\/[^\s]+/g;
        let count = text.length;
        
        const urls = text.match(urlRegex);
        if (urls) {
            urls.forEach(url => {
                // Deduct the actual URL string length, add 23
                count = count - url.length + 23;
            });
        }

        charCounter.textContent = `${count} / 280`;
        
        if (count > 280) {
            charCounter.classList.add('error');
            postTweetBtn.disabled = true;
        } else {
            charCounter.classList.remove('error');
            postTweetBtn.disabled = false;
        }
    }
});
