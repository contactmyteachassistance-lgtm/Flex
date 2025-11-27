// Variables globales
let isLoggingIn = false;

// Attendre que le DOM soit chargé
document.addEventListener('DOMContentLoaded', function() {
    console.log("🔐 Application de connexion utilisateur démarrée");
    
    // Transition du splash screen
    setTimeout(() => {
        const splashScreen = document.getElementById('splashScreen');
        const connexionPage = document.getElementById('connexionPage');
        
        if (splashScreen) {
            splashScreen.style.animation = 'fadeOut 0.5s ease-in-out forwards';
        }
        
        setTimeout(() => {
            if (splashScreen) splashScreen.style.display = 'none';
            if (connexionPage) connexionPage.style.display = 'flex';
        }, 500);
        
    }, 1500);

    // Initialiser les événements
    initEvents();
});

// Initialiser les événements
function initEvents() {
    const loginForm = document.getElementById('loginForm');
    const loginBtn = document.getElementById('loginBtn');
    
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    // Validation en temps réel
    setupRealTimeValidation();
}

// Configuration de la validation en temps réel
function setupRealTimeValidation() {
    const phoneInput = document.getElementById('loginPhone');
    const passwordInput = document.getElementById('loginPassword');
    
    if (phoneInput) phoneInput.addEventListener('blur', validatePhoneRealTime);
    if (passwordInput) passwordInput.addEventListener('blur', validatePasswordRealTime);
}

// Validation en temps réel du téléphone
function validatePhoneRealTime() {
    const phone = this.value;
    if (phone && !isValidPhone(phone)) {
        showError('phoneError', 'Format de téléphone invalide');
    } else {
        hideError('phoneError');
    }
}

// Validation en temps réel du mot de passe
function validatePasswordRealTime() {
    const password = this.value;
    if (password && password.length < 6) {
        showError('passwordError', '6 caractères minimum');
    } else {
        hideError('passwordError');
    }
}

// Gestion de la connexion
async function handleLogin(event) {
    event.preventDefault();
    
    if (isLoggingIn) return;
    
    if (validateLoginForm()) {
        await loginUser();
    }
}

// Valider le formulaire de connexion
function validateLoginForm() {
    const phone = document.getElementById('loginPhone').value;
    const password = document.getElementById('loginPassword').value;
    
    let isValid = true;

    if (!phone || !isValidPhone(phone)) {
        showError('phoneError', 'Numéro de téléphone valide requis');
        isValid = false;
    } else {
        hideError('phoneError');
    }

    if (!password || password.length < 6) {
        showError('passwordError', 'Mot de passe requis');
        isValid = false;
    } else {
        hideError('passwordError');
    }

    return isValid;
}

// CONNEXION DE L'UTILISATEUR - CORRIGÉ
async function loginUser() {
    const loginBtn = document.getElementById('loginBtn');
    if (!loginBtn) return;

    const originalText = loginBtn.innerHTML;
    
    try {
        // État de chargement
        isLoggingIn = true;
        loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Connexion...';
        loginBtn.disabled = true;

        const phone = document.getElementById('loginPhone').value;
        const password = document.getElementById('loginPassword').value;
        
        console.log('🔐 Tentative de connexion utilisateur...');

        // 1. RECHERCHER L'UTILISATEUR PAR TÉLÉPHONE DANS LA COLLECTION "users"
        console.log('🔍 Recherche de l\'utilisateur...');
        const querySnapshot = await db.collection('users')
            .where('phone1', '==', phone) // CORRECTION : 'phone1' au lieu de 'telephone'
            .get();

        if (querySnapshot.empty) {
            throw new Error('Aucun compte trouvé avec ce numéro');
        }

        // 2. VÉRIFIER LE MOT DE PASSE
        const userDoc = querySnapshot.docs[0];
        const userData = userDoc.data();
        
        console.log('✅ Utilisateur trouvé:', userData);
        
        // Vérifier le mot de passe
        if (userData.password !== password) {
            throw new Error('Mot de passe incorrect');
        }

        // 3. SAUVEGARDER LA SESSION UTILISATEUR - CORRECTION
        localStorage.setItem('currentUserId', userDoc.id); // IMPORTANT !
        localStorage.setItem('userPhone', userData.phone1);
        localStorage.setItem('userEmail', userData.email || '');
        localStorage.setItem('userName', userData.username || 'Utilisateur');
        
        console.log('💾 Session sauvegardée:', {
            userId: userDoc.id,
            phone: userData.phone1,
            username: userData.username
        });

        // Mettre à jour la dernière connexion
        await db.collection('users').doc(userDoc.id).update({
            lastLogin: new Date()
        });

        console.log('🎉 Connexion utilisateur réussie !');
        showStatus('✅ Connexion réussie ! Redirection...', 'success');
        
        // 4. REDIRECTION VERS LA PAGE PRINCIPALE FLEX.HTML
        setTimeout(() => {
            console.log('🔄 Redirection vers Flex.html');
            window.location.href = 'Flex.html';
        }, 2000);

    } catch (error) {
        console.error('💥 Erreur de connexion utilisateur:', error);
        
        let errorMessage = 'Erreur de connexion';
        
        if (error.message.includes('Aucun compte trouvé')) {
            errorMessage = 'Aucun compte trouvé avec ce numéro';
        } else if (error.message.includes('Mot de passe incorrect')) {
            errorMessage = 'Mot de passe incorrect';
        } else if (error.code === 'unavailable') {
            errorMessage = 'Problème de connexion internet';
        } else {
            errorMessage = error.message;
        }
        
        showStatus(errorMessage, 'error');
        
    } finally {
        isLoggingIn = false;
        if (loginBtn) {
            loginBtn.innerHTML = originalText;
            loginBtn.disabled = false;
        }
    }
}

// FONCTIONS UTILITAIRES
function isValidPhone(phone) {
    // Accepte les formats internationaux et locaux
    const phoneRegex = /^[0-9+\-\s()]{10,}$/;
    return phoneRegex.test(phone);
}

function showError(elementId, message) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = message;
        element.classList.add('show');
    }
    
    const inputElement = document.getElementById(elementId.replace('Error', ''));
    if (inputElement) inputElement.classList.add('error');
}

function hideError(elementId) {
    const element = document.getElementById(elementId);
    if (element) {
        element.classList.remove('show');
    }
    
    const inputElement = document.getElementById(elementId.replace('Error', ''));
    if (inputElement) inputElement.classList.remove('error');
}

function showStatus(message, type) {
    const statusElement = document.getElementById('statusMessage');
    if (statusElement) {
        statusElement.textContent = message;
        statusElement.className = `status-message ${type}`;
        statusElement.style.display = 'block';
        
        // Positionnement pour mobile
        statusElement.style.top = '20px';
        statusElement.style.left = '50%';
        statusElement.style.transform = 'translateX(-50%)';
        statusElement.style.width = '90%';
        statusElement.style.maxWidth = '400px';
        
        setTimeout(() => {
            statusElement.style.display = 'none';
        }, 5000);
    } else {
        alert(message);
    }
}

// Gestion du clavier mobile
window.addEventListener('resize', function() {
    const vh = window.innerHeight * 0.01;
    document.documentElement.style.setProperty('--vh', `${vh}px`);
});

// Initialiser la hauteur viewport
window.dispatchEvent(new Event('resize'));