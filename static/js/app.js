// ==========================================================================
// APP STATE & CONFIGURATION
// ==========================================================================
let releaseNotes = []; // Holds the full parsed feed list
let activeCategory = 'all';
let searchQuery = '';
let currentSelectedItem = null; // Currently selected item for Twitter Sharing

// Elements Caching
const feedGrid = document.getElementById('feed-grid');
const feedLoader = document.getElementById('feed-loader');
const noResults = document.getElementById('no-results');
const searchInput = document.getElementById('search-input');
const refreshBtn = document.getElementById('refresh-btn');
const refreshSvg = document.getElementById('refresh-svg');
const cacheTimeEl = document.getElementById('cache-time');
const categoryPillsContainer = document.getElementById('category-pills');
const clearSearchBtn = document.getElementById('clear-search-btn');
const themeToggleBtn = document.getElementById('theme-toggle');
const sunIcon = document.querySelector('.sun-icon');
const moonIcon = document.querySelector('.moon-icon');
const exportCsvBtn = document.getElementById('export-csv-btn');

// Modal Elements
const tweetModal = document.getElementById('tweet-modal');
const modalCloseBtn = document.getElementById('modal-close');
const modalCancelBtn = document.getElementById('modal-cancel');
const tweetTextArea = document.getElementById('tweet-textarea');
const charCountEl = document.getElementById('char-count');
const progressBarCircle = document.getElementById('progress-bar-circle');
const xTweetPreviewText = document.getElementById('x-tweet-preview-text');
const attachmentTitleEl = document.getElementById('attachment-title');
const tweetShareBtn = document.getElementById('tweet-share-btn');
const styleChoiceButtons = document.querySelectorAll('.style-choice-btn');

// ==========================================================================
// API FEET & DATA INITIALIZATION
// ==========================================================================

async function fetchReleaseNotes(force = false) {
    try {
        setLoadingState(true);
        const url = `/api/release-notes${force ? '?force=true' : ''}`;
        const response = await fetch(url);
        const result = await response.json();
        
        if (result.success && Array.isArray(result.data)) {
            releaseNotes = result.data;
            cacheTimeEl.textContent = result.last_cached_time || 'Just now';
            updateCategoryCounts();
            renderReleaseNotes();
            showToast('Feed fetched successfully', 'success');
        } else {
            throw new Error(result.error || 'Failed to parse release notes.');
        }
    } catch (error) {
        console.error('Error fetching release notes:', error);
        showToast(`Error fetching feed: ${error.message}`, 'error');
        setLoadingState(false);
    }
}

function setLoadingState(loading) {
    if (loading) {
        feedLoader.classList.remove('hidden');
        feedGrid.classList.add('hidden');
        noResults.classList.add('hidden');
        refreshSvg.classList.add('spinning');
        refreshBtn.disabled = true;
    } else {
        feedLoader.classList.add('hidden');
        refreshSvg.classList.remove('spinning');
        refreshBtn.disabled = false;
    }
}

// ==========================================================================
// RENDERING CARDS
// ==========================================================================

function renderReleaseNotes() {
    setLoadingState(false);
    
    // Filter release notes based on category and search query
    const filteredNotes = releaseNotes.filter(note => {
        const matchesCategory = activeCategory === 'all' || 
                               note.category.toLowerCase() === activeCategory;
        
        const textToSearch = `${note.date} ${note.category} ${note.plain_text}`.toLowerCase();
        const matchesSearch = textToSearch.includes(searchQuery.toLowerCase());
        
        return matchesCategory && matchesSearch;
    });

    // Handle Empty States
    if (filteredNotes.length === 0) {
        feedGrid.classList.add('hidden');
        noResults.classList.remove('hidden');
        return;
    }

    noResults.classList.add('hidden');
    feedGrid.classList.remove('hidden');
    feedGrid.innerHTML = '';

    filteredNotes.forEach((note, index) => {
        const card = document.createElement('div');
        card.className = 'release-card';
        card.style.animationDelay = `${index * 0.05}s`;
        
        // Map category to CSS class modifier
        const catClass = note.category.toLowerCase().replace(/[^a-z0-9]/g, '');
        const badgeClass = `badge-${catClass}`;

        card.innerHTML = `
            <div class="card-header">
                <div class="card-date">
                    <svg class="card-date-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                        <line x1="16" y1="2" x2="16" y2="6"></line>
                        <line x1="8" y1="2" x2="8" y2="6"></line>
                        <line x1="3" y1="10" x2="21" y2="10"></line>
                    </svg>
                    <span>${note.date}</span>
                </div>
                <span class="badge ${badgeClass}">${note.category}</span>
            </div>
            <div class="card-body">
                ${note.html_content}
            </div>
            <div class="card-footer">
                <button class="btn-icon-sm btn-share-link" title="Copy Direct Share Link" data-link="${note.link}">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                    </svg>
                </button>
                <button class="btn-icon-sm btn-copy-text" title="Copy Release Note Text" data-id="${note.id}">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                    </svg>
                </button>
                <button class="btn-icon-sm btn-tweet-sm btn-tweet-trigger" title="Draft Tweet about this update" data-id="${note.id}">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                        <path d="M18.244 2.25h3.308l-7.227 7.56 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.085L1.254 2.25h6.8l4.828 6.386z"/>
                    </svg>
                </button>
            </div>
        `;
        feedGrid.appendChild(card);
    });

    // Attach Action Listeners on newly rendered elements
    document.querySelectorAll('.btn-share-link').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const link = btn.getAttribute('data-link');
            copyToClipboard(link, 'Release note link copied!', btn);
        });
    });

    document.querySelectorAll('.btn-copy-text').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = btn.getAttribute('data-id');
            const item = releaseNotes.find(n => n.id === id);
            if (item) {
                copyToClipboard(item.plain_text, 'Release content copied!', btn);
            }
        });
    });

    document.querySelectorAll('.btn-tweet-trigger').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = btn.getAttribute('data-id');
            const item = releaseNotes.find(n => n.id === id);
            if (item) {
                openTweetComposer(item);
            }
        });
    });
}

// ==========================================================================
// FILTERS AND SEARCHES
// ==========================================================================

function updateCategoryCounts() {
    const counts = {
        all: releaseNotes.length,
        feature: 0,
        announcement: 0,
        issue: 0,
        deprecated: 0
    };

    releaseNotes.forEach(note => {
        const cat = note.category.toLowerCase();
        if (counts.hasOwnProperty(cat)) {
            counts[cat]++;
        }
    });

    // Update pill elements in UI
    document.getElementById('count-all').textContent = counts.all;
    document.getElementById('count-feature').textContent = counts.feature;
    document.getElementById('count-announcement').textContent = counts.announcement;
    document.getElementById('count-issue').textContent = counts.issue;
    document.getElementById('count-deprecated').textContent = counts.deprecated;
}

// Category filter selection handler
categoryPillsContainer.addEventListener('click', (e) => {
    const pill = e.target.closest('.pill');
    if (!pill) return;

    // Toggle active classes
    document.querySelectorAll('.pill').forEach(btn => btn.classList.remove('active'));
    pill.classList.add('active');

    activeCategory = pill.getAttribute('data-category');
    renderReleaseNotes();
});

// Search input handler
searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderReleaseNotes();
});

// Refresh button trigger
refreshBtn.addEventListener('click', () => {
    fetchReleaseNotes(true);
});

// Clear filter trigger
clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    searchQuery = '';
    activeCategory = 'all';
    
    document.querySelectorAll('.pill').forEach(btn => btn.classList.remove('active'));
    document.querySelector('[data-category="all"]').classList.add('active');
    
    renderReleaseNotes();
});

// ==========================================================================
// TWEET COMPOSER MODAL LOGIC
// ==========================================================================

function openTweetComposer(item) {
    currentSelectedItem = item;
    tweetModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden'; // Stop scrolling behind modal

    // Set preview metadata
    attachmentTitleEl.textContent = `BigQuery Updates — ${item.date}`;

    // Select the active style button or default to professional
    const activeStyleBtn = document.querySelector('.style-choice-btn.active');
    const activeStyle = activeStyleBtn ? activeStyleBtn.getAttribute('data-style') : 'professional';
    
    generateAndPopulateTweet(item, activeStyle);
}

function closeTweetComposer() {
    tweetModal.classList.add('hidden');
    document.body.style.overflow = 'auto'; // Re-enable background scrolling
    currentSelectedItem = null;
}

// Attach close triggers
modalCloseBtn.addEventListener('click', closeTweetComposer);
modalCancelBtn.addEventListener('click', closeTweetComposer);
tweetModal.addEventListener('click', (e) => {
    if (e.target === tweetModal) {
        closeTweetComposer();
    }
});

// Style Templates selection handler
styleChoiceButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        styleChoiceButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        const selectedStyle = btn.getAttribute('data-style');
        if (currentSelectedItem) {
            generateAndPopulateTweet(currentSelectedItem, selectedStyle);
        }
    });
});

// Generate custom drafted copy based on the template choice
function generateAndPopulateTweet(item, style) {
    let text = '';
    const date = item.date;
    const cat = item.category.toUpperCase();
    const link = item.link;
    
    // Safely truncate plain text snippet to fit within 280 characters easily
    const maxSnippetLength = 120;
    let snippet = item.plain_text;
    if (snippet.length > maxSnippetLength) {
        snippet = snippet.substring(0, maxSnippetLength) + '...';
    }

    switch(style) {
        case 'hype':
            text = `🚀 BigQuery is heating up! (${date})\n\n⚡ ${cat}: ${snippet}\n\nDive into details here 👇\n${link}`;
            break;
            
        case 'punchy':
            text = `BigQuery Update (${date}) 🛠️\n\n[${cat}] — ${snippet}\n\nLink: ${link}`;
            break;
            
        case 'professional':
        default:
            text = `Google Cloud has announced a new update for BigQuery (${date}):\n\n📌 ${cat}: ${snippet}\n\nOfficial Release Notes: ${link}`;
            break;
    }

    tweetTextArea.value = text;
    updateCharacterCount();
}

// Textarea input event for count updating
tweetTextArea.addEventListener('input', updateCharacterCount);

function updateCharacterCount() {
    const text = tweetTextArea.value;
    const count = text.length;
    charCountEl.textContent = count;
    
    // Realtime Twitter Card Preview Renderer
    xTweetPreviewText.textContent = text || "Compose what you want to tweet...";

    // Color progress ring logic
    const limit = 280;
    const percentage = Math.min((count / limit) * 100, 100);
    const radius = 10;
    const circumference = 2 * Math.PI * radius; // ~62.8
    const offset = circumference - (percentage / 100) * circumference;
    
    progressBarCircle.style.strokeDashoffset = offset;
    
    // Adjust colors based on limits
    if (count > limit) {
        progressBarCircle.style.stroke = 'var(--color-deprecated)'; // Red
        charCountEl.style.color = 'var(--color-deprecated)';
        tweetShareBtn.disabled = true;
        tweetShareBtn.style.opacity = '0.5';
    } else if (count >= limit - 20) {
        progressBarCircle.style.stroke = 'var(--color-issue)'; // Yellow warning
        charCountEl.style.color = 'var(--color-issue)';
        tweetShareBtn.disabled = false;
        tweetShareBtn.style.opacity = '1';
    } else {
        progressBarCircle.style.stroke = 'var(--primary-color)'; // Tech Blue
        charCountEl.style.color = 'var(--text-secondary)';
        tweetShareBtn.disabled = false;
        tweetShareBtn.style.opacity = '1';
    }
}

// Launch Twitter / X Share Intent
tweetShareBtn.addEventListener('click', () => {
    if (!tweetTextArea.value) return;
    
    const textToTweet = encodeURIComponent(tweetTextArea.value);
    const shareUrl = `https://twitter.com/intent/tweet?text=${textToTweet}`;
    
    window.open(shareUrl, '_blank', 'noopener,noreferrer');
    
    closeTweetComposer();
    showToast('Redirected to X (Twitter) share panel', 'success');
});

// ==========================================================================
// SYSTEM UTILITIES (TOASTS, CLIPBOARD)
// ==========================================================================

function copyToClipboard(text, successMessage = 'Release note link copied!', btn = null) {
    if (navigator.clipboard) {
        navigator.clipboard.writeText(text)
            .then(() => {
                showToast(successMessage, 'success');
                if (btn) animateButtonSuccess(btn);
            })
            .catch(err => {
                fallbackCopyTextToClipboard(text, successMessage, btn);
            });
    } else {
        fallbackCopyTextToClipboard(text, successMessage, btn);
    }
}

function fallbackCopyTextToClipboard(text, successMessage = 'Release note link copied!', btn = null) {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";  // Avoid scrolling to bottom
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    try {
        const successful = document.execCommand('copy');
        if (successful) {
            showToast(successMessage, 'success');
            if (btn) animateButtonSuccess(btn);
        } else {
            showToast('Unable to copy text', 'error');
        }
    } catch (err) {
        showToast('Error copying text', 'error');
    }
    document.body.removeChild(textArea);
}

function animateButtonSuccess(btn) {
    if (btn.classList.contains('active-success')) return;
    btn.classList.add('active-success');
    const originalContent = btn.innerHTML;
    btn.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
    `;
    setTimeout(() => {
        btn.classList.remove('active-success');
        btn.innerHTML = originalContent;
    }, 1500);
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    // Custom inline SVGs for toast status
    const icon = type === 'success' ? 
        `<svg class="toast-icon" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/>
         </svg>` : 
        `<svg class="toast-icon" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/>
         </svg>`;

    toast.innerHTML = `
        ${icon}
        <span>${message}</span>
    `;
    
    container.appendChild(toast);

    // Auto-remove toast after 4 seconds
    setTimeout(() => {
        toast.classList.add('removing');
        // Wait 300ms for the CSS transition (0.3s) to finish, then safely purge the DOM node
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 4000);
}

// ==========================================================================
// UTILITY FEATURES & THEME TOGGLE
// ==========================================================================

// Export filtered release notes list to CSV file
function exportToCSV() {
    const filteredNotes = releaseNotes.filter(note => {
        const matchesCategory = activeCategory === 'all' || 
                               note.category.toLowerCase() === activeCategory;
        
        const textToSearch = `${note.date} ${note.category} ${note.plain_text}`.toLowerCase();
        const matchesSearch = textToSearch.includes(searchQuery.toLowerCase());
        
        return matchesCategory && matchesSearch;
    });

    if (filteredNotes.length === 0) {
        showToast('No notes to export in the current selection.', 'error');
        return;
    }

    // CSV headers matching standard structure
    const headers = ['Date', 'Category', 'Source Link', 'Content Summary'];
    const csvRows = [headers.join(',')];

    filteredNotes.forEach(note => {
        const row = [
            note.date,
            note.category,
            note.link,
            note.plain_text
        ].map(val => {
            // Escape double-quotes and wrap everything in quotes per RFC 4180 specs
            const escaped = ('' + val).replace(/"/g, '""');
            return `"${escaped}"`;
        });
        csvRows.push(row.join(','));
    });

    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.setAttribute('href', url);
    
    // Set custom descriptive filename
    const cleanCat = activeCategory.replace(/[^a-z0-9]/g, '_');
    const dateStr = new Date().toISOString().slice(0, 10);
    link.setAttribute('download', `bigquery_release_notes_${cleanCat}_${dateStr}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    showToast(`Exported ${filteredNotes.length} updates to CSV!`, 'success');
}

// Bind Export button listener
exportCsvBtn.addEventListener('click', exportToCSV);

// Theme Toggle Logic
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    if (savedTheme === 'light') {
        document.body.classList.add('light-theme');
        sunIcon.classList.remove('hidden');
        moonIcon.classList.add('hidden');
    } else {
        document.body.classList.remove('light-theme');
        sunIcon.classList.add('hidden');
        moonIcon.classList.remove('hidden');
    }
}

themeToggleBtn.addEventListener('click', () => {
    const isLight = document.body.classList.toggle('light-theme');
    localStorage.setItem('theme', isLight ? 'light' : 'dark');
    
    if (isLight) {
        sunIcon.classList.remove('hidden');
        moonIcon.classList.add('hidden');
        showToast('Switched to Light Mode', 'success');
    } else {
        sunIcon.classList.add('hidden');
        moonIcon.classList.remove('hidden');
        showToast('Switched to Dark Mode', 'success');
    }
});

// ==========================================================================
// STARTUP BOOTSTRAP
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    fetchReleaseNotes();
});
