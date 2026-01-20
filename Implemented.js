     // API Configuration
        const API_KEY = 'c8c6d5e7b4a04b81ef6f96e04dc2b2fd'; // Using a demo key - in production, use environment variable
        const API_URL = 'https://api.themoviedb.org/3';
        const IMG_PATH = 'https://image.tmdb.org/t/p/w500';
        const YOUTUBE_API_KEY = 'AIzaSyD4lHwFEk3GvPYLPNYjPjRZEqAenO4t4bM'; // Demo key - in production, use your own
        
        // Global variables
        let currentType = 'movie';
        let player;
        
        // DOM Elements
        const contentGrid = document.getElementById('content-grid');
        const loader = document.getElementById('loader');
        const searchInput = document.getElementById('search-input');
        const searchBtn = document.getElementById('search-btn');
        const trendingButtons = document.querySelectorAll('.trending-btn');
        const trailerModal = document.getElementById('trailer-modal');
        const closeModal = document.getElementById('close-modal');
        const modalTitle = document.getElementById('modal-title');
        const trailerPlayer = document.getElementById('trailer-player');
        
        // Initialize the app
        document.addEventListener('DOMContentLoaded', () => {
            // Load trending movies by default
            loadTrendingContent('movie');
            
            // Set up event listeners
            setupEventListeners();
        });
        
        // Set up all event listeners
        function setupEventListeners() {
            // Trending buttons
            trendingButtons.forEach(button => {
                button.addEventListener('click', () => {
                    // Update active button
                    trendingButtons.forEach(btn => btn.classList.remove('active'));
                    button.classList.add('active');
                    
                    // Load content based on selected type
                    currentType = button.dataset.type;
                    loadTrendingContent(currentType);
                });
            });
            
            // Search functionality
            searchBtn.addEventListener('click', performSearch);
            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') performSearch();
            });
            
            // Modal close button
            closeModal.addEventListener('click', () => {
                trailerModal.style.display = 'none';
                if (player && typeof player.stopVideo === 'function') {
                    player.stopVideo();
                }
            });
            
            // Close modal when clicking outside
            trailerModal.addEventListener('click', (e) => {
                if (e.target === trailerModal) {
                    trailerModal.style.display = 'none';
                    if (player && typeof player.stopVideo === 'function') {
                        player.stopVideo();
                    }
                }
            });
        }
        
        // Load trending movies or TV shows
        async function loadTrendingContent(type) {
            showLoader();
            
            try {
                const endpoint = `${API_URL}/trending/${type}/week?api_key=${API_KEY}`;
                const response = await fetch(endpoint);
                const data = await response.json();
                
                displayContent(data.results, type);
            } catch (error) {
                console.error('Error loading trending content:', error);
                contentGrid.innerHTML = `<p class="error">Failed to load content. Please try again later.</p>`;
            } finally {
                hideLoader();
            }
        }
        
        // Search for movies or TV shows
        async function performSearch() {
            const query = searchInput.value.trim();
            
            if (!query) {
                loadTrendingContent(currentType);
                return;
            }
            
            showLoader();
            
            try {
                const endpoint = `${API_URL}/search/${currentType}?api_key=${API_KEY}&query=${encodeURIComponent(query)}`;
                const response = await fetch(endpoint);
                const data = await response.json();
                
                displayContent(data.results, currentType);
            } catch (error) {
                console.error('Error searching content:', error);
                contentGrid.innerHTML = `<p class="error">Search failed. Please try again later.</p>`;
            } finally {
                hideLoader();
            }
        }
        
        // Display content in the grid
        function displayContent(items, type) {
            if (!items || items.length === 0) {
                contentGrid.innerHTML = `<p class="no-results">No results found. Try a different search.</p>`;
                return;
            }
            
            // Clear previous content
            contentGrid.innerHTML = '';
            
            // Create content cards
            items.forEach(item => {
                const card = createContentCard(item, type);
                contentGrid.appendChild(card);
            });
            
            // Add staggered animation to cards
            const cards = document.querySelectorAll('.content-card');
            cards.forEach((card, index) => {
                card.style.animationDelay = `${index * 0.1}s`;
            });
        }
        
        // Create a content card element
        function createContentCard(item, type) {
            const card = document.createElement('div');
            card.className = 'content-card';
            
            // Set image source or use placeholder
            const imageUrl = item.poster_path ? `${IMG_PATH}${item.poster_path}` : 'https://via.placeholder.com/500x750/252a34/ffffff?text=No+Image';
            
            // Format date based on type
            const releaseDate = type === 'movie' ? item.release_date : item.first_air_date;
            const dateText = releaseDate ? new Date(releaseDate).getFullYear() : 'N/A';
            
            // Determine title based on type
            const title = type === 'movie' ? item.title : item.name;
            
            // Truncate description
            const description = item.overview ? 
                (item.overview.length > 150 ? item.overview.substring(0, 150) + '...' : item.overview) : 
                'No description available.';
            
            card.innerHTML = `
                <img src="${imageUrl}" alt="${title}" class="card-image">
                <div class="card-overlay">
                    <h3 class="card-title">${title}</h3>
                    <div class="card-meta">
                        <span>${dateText}</span>
                        <span class="card-rating"><i class="fas fa-star"></i> ${item.vote_average ? item.vote_average.toFixed(1) : 'N/A'}</span>
                    </div>
                    <p class="card-description">${description}</p>
                    <div class="card-actions">
                        <button class="card-btn details-btn" data-id="${item.id}" data-type="${type}">
                            <i class="fas fa-info-circle"></i> Details
                        </button>
                        <button class="card-btn trailer-btn" data-id="${item.id}" data-type="${type}">
                            <i class="fas fa-play"></i> Trailer
                        </button>
                    </div>
                </div>
            `;
            
            // Add event listeners to buttons
            const detailsBtn = card.querySelector('.details-btn');
            const trailerBtn = card.querySelector('.trailer-btn');
            
            detailsBtn.addEventListener('click', () => {
                alert(`Details for "${title}"\n\nRating: ${item.vote_average ? item.vote_average.toFixed(1) : 'N/A'}/10\nRelease Date: ${releaseDate || 'N/A'}\n\n${item.overview || 'No description available.'}`);
            });
            
            trailerBtn.addEventListener('click', () => {
                showTrailer(item.id, type, title);
            });
            
            return card;
        }
        
        // Show trailer for a movie or TV show
        async function showTrailer(id, type, title) {
            try {
                // First, try to get video key from TMDB
                const endpoint = `${API_URL}/${type}/${id}/videos?api_key=${API_KEY}`;
                const response = await fetch(endpoint);
                const data = await response.json();
                
                // Find a YouTube trailer
                const trailer = data.results.find(video => 
                    video.site === 'YouTube' && video.type === 'Trailer'
                );
                
                if (trailer) {
                    // Display YouTube trailer
                    modalTitle.textContent = `${title} - Trailer`;
                    trailerModal.style.display = 'flex';
                    
                    // Load YouTube player
                    if (typeof YT !== 'undefined' && YT.Player) {
                        if (player) {
                            player.loadVideoById(trailer.key);
                            player.playVideo();
                        } else {
                            player = new YT.Player('trailer-player', {
                                height: '500',
                                width: '100%',
                                videoId: trailer.key,
                                playerVars: {
                                    'autoplay': 1,
                                    'controls': 1,
                                    'rel': 0,
                                    'modestbranding': 1
                                },
                                events: {
                                    'onReady': onPlayerReady
                                }
                            });
                        }
                    }
                } else {
                    // No trailer found
                    alert(`Sorry, no trailer available for "${title}".`);
                }
            } catch (error) {
                console.error('Error loading trailer:', error);
                alert('Failed to load trailer. Please try again later.');
            }
        }
        
        // YouTube player ready callback
        function onPlayerReady(event) {
            event.target.playVideo();
        }
        
        // Show loader
        function showLoader() {
            loader.style.display = 'block';
            contentGrid.style.opacity = '0.5';
        }
        
        // Hide loader
        function hideLoader() {
            loader.style.display = 'none';
            contentGrid.style.opacity = '1';
        }
        
        // Initialize YouTube API
        function onYouTubeIframeAPIReady() {
            // This function is called by the YouTube API when it's ready
            // Player is initialized when needed in showTrailer function
        }