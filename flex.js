// Variables globales
let currentUserData = null;
let isInitialized = false;

// Fonction de navigation avec debounce
function navigateTo(page) {
    if (isNavigating) return;
    isNavigating = true;
    
    // Animation de sortie simple
    document.body.style.opacity = '0.7';
    document.body.style.transition = 'opacity 0.2s ease';
    
    setTimeout(() => {
        window.location.href = page;
    }, 200);
}

let isNavigating = false;

// Fonctions de navigation simplifiées
function handleCoursesClick() {
    if (isNavigating) return;
    console.log('🚗 Navigation vers courses...');
    navigateTo('Cherche.html');
}

function handleDestinationClick() {
    if (isNavigating) return;
    console.log('📍 Navigation vers destination...');
    navigateTo('Cherche.html');
}

function handleWalletClick() {
    if (isNavigating) return;
    console.log('💰 Navigation vers portefeuille...');
    navigateTo('Carte.html');
}

function handleMarketClick() {
    if (isNavigating) return;
    console.log('🛒 Navigation vers marché...');
    showStatus('Fonctionnalité marché bientôt disponible', 'info');
}

function handleAdvertisingClick() {
    if (isNavigating) return;
    console.log('📢 Navigation vers publicité...');
    showStatus('Fonctionnalité publicité bientôt disponible', 'info');
}

// Gestion du menu avec debounce
let menuOpen = false;

function openSideMenu() {
    if (menuOpen) return;
    menuOpen = true;
    
    const sideMenu = document.getElementById('sideMenu');
    const menuOverlay = document.getElementById('menuOverlay');
    
    if (sideMenu) sideMenu.classList.add('open');
    if (menuOverlay) menuOverlay.classList.add('active');
    
    document.body.style.overflow = 'hidden';
}

function closeSideMenu() {
    if (!menuOpen) return;
    menuOpen = false;
    
    const sideMenu = document.getElementById('sideMenu');
    const menuOverlay = document.getElementById('menuOverlay');
    
    if (sideMenu) sideMenu.classList.remove('open');
    if (menuOverlay) menuOverlay.classList.remove('active');
    
    document.body.style.overflow = '';
}

// Initialisation des événements - version optimisée
function initMenuEvents() {
    const menuIcon = document.querySelector('.menu-icon');
    const menuOverlay = document.getElementById('menuOverlay');
    const logoutBtn = document.getElementById('logoutBtn');
    const addPhotoBtn = document.getElementById('addPhotoBtn');
    
    // Utiliser des événements simples
    if (menuIcon) {
        menuIcon.addEventListener('click', openSideMenu, { passive: true });
    }
    
    if (menuOverlay) {
        menuOverlay.addEventListener('click', closeSideMenu, { passive: true });
    }
    
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout, { passive: true });
    }
    
    if (addPhotoBtn) {
        addPhotoBtn.addEventListener('click', addProfilePhoto, { passive: true });
    }
    
    // Fermer le menu avec Échap
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && menuOpen) {
            closeSideMenu();
        }
    }, { passive: true });
}

// Chargement des données utilisateur optimisé
async function loadUserDataFromFirestore() {
    try {
        const userId = localStorage.getItem('currentUserId');
        if (!userId) return null;

        const userDoc = await db.collection('users').doc(userId).get();
        if (!userDoc.exists) return null;

        return userDoc.data();
    } catch (error) {
        console.error('Erreur chargement données:', error);
        return null;
    }
}

// Affichage des informations utilisateur
function displayUserInfo(userData) {
    if (!userData) return;
    
    const userNameElement = document.getElementById('userName');
    const userPhoneElement = document.getElementById('userPhone');
    const amountElement = document.querySelector('.amount');
    const profileImage = document.getElementById('profileImage');
    
    if (userNameElement) {
        userNameElement.textContent = userData.username || 'Utilisateur';
    }
    
    if (userPhoneElement) {
        userPhoneElement.textContent = userData.phone1 || 'Non renseigné';
    }
    
    if (amountElement && userData.balance !== undefined) {
        amountElement.textContent = `${userData.balance} F`;
    }
    
    if (profileImage && userData.photoURL) {
        profileImage.innerHTML = '';
        profileImage.style.backgroundImage = `url(${userData.photoURL})`;
        profileImage.style.backgroundSize = 'cover';
        profileImage.style.backgroundPosition = 'center';
    }
}

// Ajouter une photo de profil
async function addProfilePhoto() {
    const userId = localStorage.getItem('currentUserId');
    if (!userId) {
        showStatus('Veuillez vous reconnecter', 'error');
        return;
    }
    
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/*';
    fileInput.style.display = 'none';
    
    fileInput.addEventListener('change', async function(event) {
        const file = event.target.files[0];
        if (file) {
            showStatus('Téléchargement...', 'info');
            
            const reader = new FileReader();
            reader.onload = async function(e) {
                try {
                    const profileImage = document.getElementById('profileImage');
                    if (profileImage) {
                        profileImage.innerHTML = '';
                        profileImage.style.backgroundImage = `url(${e.target.result})`;
                        profileImage.style.backgroundSize = 'cover';
                        profileImage.style.backgroundPosition = 'center';
                    }
                    
                    await db.collection('users').doc(userId).update({
                        photoURL: e.target.result,
                        lastUpdate: new Date()
                    });
                    
                    showStatus('Photo mise à jour !', 'success');
                } catch (error) {
                    console.error('Erreur sauvegarde photo:', error);
                    showStatus('Erreur sauvegarde', 'error');
                }
            };
            
            reader.readAsDataURL(file);
        }
    });
    
    document.body.appendChild(fileInput);
    fileInput.click();
    setTimeout(() => document.body.removeChild(fileInput), 1000);
}

// Déconnexion
function logout() {
    localStorage.removeItem('currentUserId');
    localStorage.removeItem('userPhone');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userName');
    
    showStatus('Déconnexion réussie', 'success');
    
    setTimeout(() => {
        navigateTo('ConnexionUser.html');
    }, 1000);
}

// Affichage des messages de statut
function showStatus(message, type) {
    const existingStatus = document.querySelector('.status-message');
    if (existingStatus) existingStatus.remove();
    
    const statusEl = document.createElement('div');
    statusEl.className = `status-message ${type}`;
    statusEl.textContent = message;
    statusEl.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: ${type === 'success' ? 'var(--green-very-light)' : 
                    type === 'error' ? '#ffe6e6' : 'var(--orange-very-light)'};
        color: ${type === 'success' ? 'var(--green-primary)' : 
                type === 'error' ? '#dc3545' : 'var(--orange-primary)'};
        padding: 10px 16px;
        border-radius: var(--border-radius);
        box-shadow: var(--shadow);
        z-index: 10000;
        font-weight: 500;
        max-width: 280px;
        text-align: center;
        border: 2px solid ${type === 'success' ? 'var(--green-primary)' : 
                          type === 'error' ? '#dc3545' : 'var(--orange-primary)'};
    `;
    
    document.body.appendChild(statusEl);
    
    setTimeout(() => {
        if (statusEl.parentNode) {
            statusEl.parentNode.removeChild(statusEl);
        }
    }, 3000);
}

// Vérification de session
async function checkUserSession() {
    const userId = localStorage.getItem('currentUserId');
    if (!userId) return false;
    
    try {
        const userDoc = await db.collection('users').doc(userId).get();
        return userDoc.exists;
    } catch (error) {
        console.error('Erreur vérification session:', error);
        return false;
    }
}

// Initialisation des boutons principaux
function initMainButtons() {
    const coursesBtn = document.getElementById('coursesBtn');
    const destinationBtn = document.getElementById('destinationBtn');
    const amountBtn = document.querySelector('.amount');
    const marketBtn = document.getElementById('marketBtn');
    const advertisingBtn = document.getElementById('advertisingBtn');
    
    if (coursesBtn) {
        coursesBtn.addEventListener('click', handleCoursesClick, { passive: true });
    }
    
    if (destinationBtn) {
        destinationBtn.addEventListener('click', handleDestinationClick, { passive: true });
    }
    
    if (amountBtn) {
        amountBtn.addEventListener('click', handleWalletClick, { passive: true });
    }
    
    if (marketBtn) {
        marketBtn.addEventListener('click', handleMarketClick, { passive: true });
    }
    
    if (advertisingBtn) {
        advertisingBtn.addEventListener('click', handleAdvertisingClick, { passive: true });
    }
}

// Initialisation principale optimisée
async function initApp() {
    if (isInitialized) return;
    isInitialized = true;
    
    const hasValidSession = await checkUserSession();
    if (!hasValidSession) {
        showStatus('Session expirée', 'error');
        setTimeout(() => navigateTo('ConnexionUser.html'), 1500);
        return;
    }
    
    try {
        currentUserData = await loadUserDataFromFirestore();
        if (currentUserData) {
            displayUserInfo(currentUserData);
        }
    } catch (error) {
        console.error('Erreur initialisation:', error);
        showStatus('Erreur de chargement', 'error');
        return;
    }
    
    // Initialiser les composants
    initMenuEvents();
    initMainButtons();
}

// Démarrer l'application
document.addEventListener('DOMContentLoaded', function() {
    // Petit délai pour laisser le navigateur terminer le rendu initial
    setTimeout(initApp, 100);
});

// Gestionnaire d'erreurs global
window.addEventListener('error', function(e) {
    console.error('Erreur:', e.error);
});

// Contacter le support via WhatsApp
function contactSupport() {
    const phoneNumber = "0555084758";
    const message = "Bonjour, je souhaite contacter le support FLEX";
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
    
    // Ouvrir WhatsApp
    window.open(whatsappUrl, '_blank');
    
    // Fermer le menu
    closeSideMenu();
    
    console.log('📞 Redirection vers WhatsApp:', phoneNumber);
}