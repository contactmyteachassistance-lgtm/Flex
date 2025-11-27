// Éléments DOM
const searchInput = document.getElementById('searchInput');
const clearBtn = document.getElementById('clearBtn');
const searchResults = document.getElementById('searchResults');
const noResults = document.getElementById('noResults');
const backBtn = document.getElementById('backBtn');

// FONCTION DE TRANSITION AJOUTÉE ICI
function navigateTo(page) {
    // Animation de sortie
    document.body.style.opacity = '0';
    document.body.style.transform = 'translateY(30px)';
    document.body.style.transition = 'all 0.4s ease';
    
    // Redirection après l'animation
    setTimeout(() => {
        window.location.href = page;
    }, 400);
}

// Base de données des lieux de Bouaké
const bouakePlaces = [
    // ÉDUCATION
    { name: "Université Alassane Ouattara - Campus 1", address: "Bouaké", coordinates: [-5.06510, 7.68804], type: "education", keywords: ["université", "campus", "faculté"] },
    { name: "Université Alassane Ouattara - Campus 2", address: "Bouaké", coordinates: [-5.075800, 7.681065], type: "education", keywords: ["université", "campus"] },
    { name: "Lycée Classique", address: "Bouaké", coordinates: [-5.0270, 7.6940], type: "education", keywords: ["lycée", "école"] },
    
    // MARCHÉS & COMMERCES
    { name: "Grand Marché de Bouaké", address: "Centre-ville", coordinates: [-5.0350, 7.6850], type: "market", keywords: ["marché", "commerce", "achat"] },
    { name: "Supermaré Score", address: "Bouaké", coordinates: [-5.0270, 7.6920], type: "market", keywords: ["supermarché", "score", "course"] },
    { name: "Supermaré Prosuma", address: "Bouaké", coordinates: [-5.0290, 7.6900], type: "market", keywords: ["supermarché", "prosuma"] },
    
    // SANTÉ
    { name: "Hôpital Mère-Enfant", address: "Bouaké", coordinates: [-5.0280, 7.6900], type: "hospital", keywords: ["hôpital", "médecin", "santé", "clinique"] },
    { name: "Pharmacie du Centre", address: "Centre-ville", coordinates: [-5.0330, 7.6860], type: "pharmacy", keywords: ["pharmacie", "médicament"] },
    { name: "Centre de Santé", address: "Bouaké", coordinates: [-5.0310, 7.6890], type: "hospital", keywords: ["centre", "santé"] },
    
    // TRANSPORTS
    { name: "Gare Routière", address: "Bouaké", coordinates: [-5.0400, 7.6800], type: "transport", keywords: ["gare", "bus", "car", "transport"] },
    { name: "Station Shell", address: "Bouaké", coordinates: [-5.0360, 7.6820], type: "gas_station", keywords: ["station", "essence", "shell"] },
    
    // ADMINISTRATION
    { name: "Mairie de Bouaké", address: "Centre-ville", coordinates: [-5.0320, 7.6880], type: "government", keywords: ["mairie", "administration"] },
    { name: "Préfecture", address: "Bouaké", coordinates: [-5.0315, 7.6875], type: "government", keywords: ["préfecture"] },
    
    // RESTAURANTS & HÔTELS
    { name: "Restaurant Le Bon Goût", address: "Bouaké", coordinates: [-5.0290, 7.6910], type: "restaurant", keywords: ["restaurant", "manger", "nourriture"] },
    { name: "Hôtel de la Paix", address: "Bouaké", coordinates: [-5.0295, 7.6895], type: "hotel", keywords: ["hôtel", "dormir"] },
    
    // BANQUES
    { name: "Banque BICICI", address: "Centre-ville", coordinates: [-5.0310, 7.6870], type: "bank", keywords: ["banque", "bicici", "argent"] },
    { name: "Banque Atlantique", address: "Bouaké", coordinates: [-5.0300, 7.6860], type: "bank", keywords: ["banque", "atlantique"] },
    
    // LIEUX PUBLICS
    { name: "Stade de la Paix", address: "Bouaké", coordinates: [-5.04458, 7.68296], type: "stadium", keywords: ["stade", "sport", "football"] },
    { name: "Mosquée Centrale", address: "Bouaké", coordinates: [-5.0340, 7.6840], type: "religious", keywords: ["mosquée", "prière"] },
    { name: "Église Catholique", address: "Bouaké", coordinates: [-5.0335, 7.6850], type: "religious", keywords: ["église", "catholique"] }
];

// Types d'icônes
const placeIcons = {
    education: 'fas fa-graduation-cap',
    market: 'fas fa-shopping-cart',
    hospital: 'fas fa-hospital',
    transport: 'fas fa-bus',
    stadium: 'fas fa-running',
    government: 'fas fa-landmark',
    pharmacy: 'fas fa-pills',
    restaurant: 'fas fa-utensils',
    bank: 'fas fa-university',
    religious: 'fas fa-place-of-worship',
    hotel: 'fas fa-hotel',
    gas_station: 'fas fa-gas-pump'
};

// Recherche intelligente
function searchPlaces(query) {
    if (!query || query.length < 1) {
        showPopularPlaces();
        return;
    }

    const searchTerm = query.toLowerCase().trim();
    
    // Recherche dans nom, adresse ET mots-clés
    const results = bouakePlaces.filter(place => {
        const searchInName = place.name.toLowerCase().includes(searchTerm);
        const searchInAddress = place.address.toLowerCase().includes(searchTerm);
        const searchInKeywords = place.keywords.some(keyword => keyword.includes(searchTerm));
        
        return searchInName || searchInAddress || searchInKeywords;
    });

    if (results.length > 0) {
        displayResults(results);
    } else {
        showNoResults();
    }
}

// Afficher les lieux populaires au début
function showPopularPlaces() {
    const popularPlaces = bouakePlaces.slice(0, 8);
    
    searchResults.innerHTML = `
        <div class="popular-section">
            <div class="section-title">Lieux populaires</div>
            ${popularPlaces.map(place => `
                <div class="result-item popular-place">
                    <div class="result-icon">
                        <i class="${placeIcons[place.type]}"></i>
                    </div>
                    <div class="result-info">
                        <div class="result-name">${place.name}</div>
                        <div class="result-address">${place.address}</div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
    
    // Ajouter les événements click
    document.querySelectorAll('.popular-place').forEach((item, index) => {
        item.addEventListener('click', () => {
            selectPlace(popularPlaces[index]);
        });
    });
    
    noResults.style.display = 'none';
}

// Afficher les résultats
function displayResults(places) {
    searchResults.innerHTML = '';
    
    places.forEach(place => {
        const resultItem = createResultItem(place);
        searchResults.appendChild(resultItem);
    });
    
    noResults.style.display = 'none';
}

// Créer un élément de résultat
function createResultItem(place) {
    const item = document.createElement('div');
    item.className = 'result-item';
    
    const iconClass = placeIcons[place.type] || 'fas fa-map-marker-alt';

    item.innerHTML = `
        <div class="result-icon">
            <i class="${iconClass}"></i>
        </div>
        <div class="result-info">
            <div class="result-name">${place.name}</div>
            <div class="result-address">${place.address}</div>
        </div>
    `;
    
    item.addEventListener('click', () => {
        selectPlace(place);
    });
    
    return item;
}

// Sélectionner un lieu - CORRIGÉ
function selectPlace(place) {
    console.log('Lieu sélectionné:', place);
    
    // Stocker les données dans localStorage
    localStorage.setItem('selectedDestination', JSON.stringify({
        name: place.name,
        address: place.address,
        coordinates: place.coordinates
    }));
    
    console.log('Redirection vers FlexCarte.html...');
    
    // UTILISATION DE LA FONCTION DE TRANSITION ICI
    navigateTo('FlexCarte.html');
}

// Afficher aucun résultat
function showNoResults() {
    searchResults.innerHTML = '';
    noResults.style.display = 'block';
}

// Effacer la recherche
function clearSearch() {
    searchInput.value = '';
    clearBtn.classList.remove('visible');
    showPopularPlaces();
}

// Événements
searchInput.addEventListener('input', function() {
    const query = this.value.trim();
    
    if (query.length > 0) {
        clearBtn.classList.add('visible');
        searchPlaces(query);
    } else {
        clearBtn.classList.remove('visible');
        showPopularPlaces();
    }
});

clearBtn.addEventListener('click', clearSearch);

// MODIFICATION ICI : UTILISATION DE LA TRANSITION POUR LE RETOUR
backBtn.addEventListener('click', function() {
    navigateTo('Flex.html');
});

// Initialisation
document.addEventListener('DOMContentLoaded', function() {
    searchInput.focus();
    showPopularPlaces();
});