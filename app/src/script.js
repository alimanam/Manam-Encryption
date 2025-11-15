document.addEventListener('DOMContentLoaded', () => {
    const tagsContainer = document.getElementById('tags-container');
    const marketsContainer = document.getElementById('markets-container');
    const marketsTitle = document.getElementById('markets-title');
    const marketsGrid = document.getElementById('markets-grid');
    const prevPage = document.getElementById('prev-page');
    const nextPage = document.getElementById('next-page');
    const marketModal = document.getElementById('market-modal');
    const marketTitle = document.getElementById('market-title');
    const marketDetails = document.getElementById('market-details');
    const polymarketLink = document.getElementById('polymarket-link');
    const closeModal = document.getElementById('close-modal');
    const backToTags = document.getElementById('back-to-tags');

    const apiUrl = 'https://gamma-api.polymarket.com';
    let currentTagId = null;
    let currentOffset = 0;
    const limit = 25;

    const fetchTags = async () => {
        try {
            const response = await fetch(`${apiUrl}/tags`);
            const tags = await response.json();
            displayTags(tags);
        } catch (error) {
            console.error('Error fetching tags:', error);
        }
    };

    const displayTags = (tags) => {
        tagsContainer.innerHTML = '';
        tags.forEach(tag => {
            const tagCard = document.createElement('div');
            tagCard.className = 'max-w-sm rounded overflow-hidden shadow-lg p-4 bg-white cursor-pointer transform hover:scale-105 transition-transform duration-200';
            tagCard.innerHTML = `
                <div class="font-bold text-xl mb-2">${tag.label}</div>
                <p class="text-gray-700 text-base">
                    Tag ID: ${tag.id}
                </p>
            `;
            tagCard.addEventListener('click', () => {
                currentTagId = tag.id;
                currentOffset = 0;
                fetchAndDisplayMarkets(tag.label);
            });
            tagsContainer.appendChild(tagCard);
        });
    };

    const fetchAndDisplayMarkets = async (tagLabel) => {
        try {
            const response = await fetch(`${apiUrl}/markets?tag_id=${currentTagId}&closed=false&limit=${limit}&offset=${currentOffset}`);
            const markets = await response.json();
            displayMarkets(markets, tagLabel);
        } catch (error) {
            console.error('Error fetching markets:', error);
        }
    };

    const displayMarkets = (markets, tagLabel) => {
        tagsContainer.classList.add('hidden');
        marketsContainer.classList.remove('hidden');
        backToTags.classList.remove('hidden');
        marketsTitle.textContent = `Markets for ${tagLabel}`;
        marketsGrid.innerHTML = '';

        if (markets.length === 0) {
            marketsGrid.innerHTML = '<p>No active markets found for this tag.</p>';
        }

        markets.forEach(market => {
            const marketCard = document.createElement('div');
            marketCard.className = 'max-w-sm rounded overflow-hidden shadow-lg p-4 bg-white cursor-pointer transform hover:scale-105 transition-transform duration-200';
            marketCard.innerHTML = `
                <div class="font-bold text-xl mb-2">${market.question}</div>
            `;
            marketCard.addEventListener('click', () => showMarketModal(market));
            marketsGrid.appendChild(marketCard);
        });

        updatePaginationButtons(markets.length);
    };

    const updatePaginationButtons = (marketCount) => {
        prevPage.disabled = currentOffset === 0;
        nextPage.disabled = marketCount < limit;
        prevPage.className = prevPage.disabled ? 'px-4 py-2 bg-gray-200 text-gray-400 rounded-md cursor-not-allowed' : 'px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400';
        nextPage.className = nextPage.disabled ? 'px-4 py-2 bg-gray-200 text-gray-400 rounded-md cursor-not-allowed' : 'px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400';
    };

    const showMarketModal = (market) => {
        marketTitle.textContent = market.question;
        marketDetails.innerHTML = `
            <p><strong>Condition ID:</strong> ${market.condition_id}</p>
            <p><strong>Slug:</strong> ${market.slug}</p>
            <p><strong>Resolution Source:</strong> ${market.resolution_source}</p>
        `;
        polymarketLink.href = `https://polymarket.com/event/${market.slug}`;
        marketModal.classList.remove('hidden');
    };

    closeModal.addEventListener('click', () => {
        marketModal.classList.add('hidden');
    });

    window.addEventListener('click', (event) => {
        if (event.target == marketModal) {
            marketModal.classList.add('hidden');
        }
    });

    prevPage.addEventListener('click', () => {
        if (currentOffset > 0) {
            currentOffset -= limit;
            fetchAndDisplayMarkets(marketsTitle.textContent.replace('Markets for ', ''));
        }
    });

    nextPage.addEventListener('click', () => {
        currentOffset += limit;
        fetchAndDisplayMarkets(marketsTitle.textContent.replace('Markets for ', ''));
    });

    backToTags.addEventListener('click', () => {
        marketsContainer.classList.add('hidden');
        backToTags.classList.add('hidden');
        tagsContainer.classList.remove('hidden');
    });

    fetchTags();
});