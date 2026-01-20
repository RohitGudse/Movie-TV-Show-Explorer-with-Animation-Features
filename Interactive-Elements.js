
        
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