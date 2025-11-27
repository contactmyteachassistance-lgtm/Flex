// Configuration Firebase
const firebaseConfig = {
    apiKey: "AIzaSyDwaX8mT0dze3AWY15mQMfbcuAolzCCvvI",
    authDomain: "flex-421be.firebaseapp.com",
    projectId: "flex-421be",
    storageBucket: "flex-421be.firebasestorage.app",
    messagingSenderId: "836521847175",
    appId: "1:836521847175:web:e85e459dde8c58975b8b22",
    measurementId: "G-WMVHCZ6Z7N"
};

// Initialiser Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// Variables globales
let currentStep = 1;
let userData = {};

// Attendre que le DOM soit chargé
document.addEventListener('DOMContentLoaded', function() {
    // Transition du splash screen
    setTimeout(() => {
        const splashScreen = document.getElementById('splashScreen');
        const inscriptionPage = document.getElementById('inscriptionPage');
        
        splashScreen.style.animation = 'fadeOut 0.5s ease-in-out forwards';
        
        setTimeout(() => {
            splashScreen.style.display = 'none';
            inscriptionPage.style.display = 'flex';
        }, 500);
        
    }, 2000); // 2 secondes d'affichage du logo

    // Initialiser les événements
    initEvents();
});

// Initialiser les événements
function initEvents() {
    const nextStepBtn = document.getElementById('nextStepBtn');
    const registerBtn = document.getElementById('registerBtn');
    
    if (nextStepBtn) {
        nextStepBtn.addEventListener('click', goToNextStep);
    }
    
    if (registerBtn) {
        registerBtn.addEventListener('click', registerUser);
    }
}

// Aller à l'étape suivante
function goToNextStep() {
    if (validateStep1()) {
        // Stocker les données de l'étape 1
        userData.email = document.getElementById('email').value;
        userData.password = document.getElementById('password').value;
        
        // Changer d'étape
        document.getElementById('step1Form').style.display = 'none';
        document.getElementById('step2Form').style.display = 'block';
        document.getElementById('step1').classList.remove('active');
        document.getElementById('step2').classList.add('active');
        currentStep = 2;
    }
}

// Valider l'étape 1
function validateStep1() {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    let isValid = true;

    // Validation email
    if (!email || !isValidEmail(email)) {
        showError('emailError', 'Veuillez entrer un email valide');
        isValid = false;
    } else {
        hideError('emailError');
    }

    // Validation mot de passe
    if (!password || password.length < 6) {
        showError('passwordError', 'Le mot de passe doit contenir au moins 6 caractères');
        isValid = false;
    } else {
        hideError('passwordError');
    }

    // Validation confirmation mot de passe
    if (password !== confirmPassword) {
        showError('confirmPasswordError', 'Les mots de passe ne correspondent pas');
        isValid = false;
    } else {
        hideError('confirmPasswordError');
    }

    return isValid;
}

// Valider l'étape 2
function validateStep2() {
    const username = document.getElementById('username').value;
    const phone1 = document.getElementById('phone1').value;
    
    let isValid = true;

    // Validation nom d'utilisateur
    if (!username || username.length < 3) {
        showError('usernameError', 'Le nom d\'utilisateur doit contenir au moins 3 caractères');
        isValid = false;
    } else {
        hideError('usernameError');
    }

    // Validation téléphone 1
    if (!phone1 || !isValidPhone(phone1)) {
        showError('phone1Error', 'Veuillez entrer un numéro de téléphone valide');
        isValid = false;
    } else {
        hideError('phone1Error');
    }

    return isValid;
}

// Inscrire l'utilisateur
async function registerUser() {
    if (!validateStep2()) return;

    const registerBtn = document.getElementById('registerBtn');
    const originalText = registerBtn.innerHTML;
    
    try {
        registerBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Inscription...';
        registerBtn.disabled = true;

        // Récupérer les données
        userData.username = document.getElementById('username').value;
        userData.phone1 = document.getElementById('phone1').value;
        userData.phone2 = document.getElementById('phone2').value || '';
        userData.createdAt = new Date();
        userData.balance = 0;

        // Vérifier si l'email existe déjà
        const emailSnapshot = await db.collection('users')
            .where('email', '==', userData.email)
            .get();

        if (!emailSnapshot.empty) {
            throw new Error('Un compte avec cet email existe déjà');
        }

        // Vérifier si le numéro existe déjà
        const phoneSnapshot = await db.collection('users')
            .where('phone1', '==', userData.phone1)
            .get();

        if (!phoneSnapshot.empty) {
            throw new Error('Un compte avec ce numéro existe déjà');
        }

        // Ajouter l'utilisateur à Firestore
        const docRef = await db.collection('users').add(userData);
        
        showStatus('Compte créé avec succès ! Redirection...', 'success');
        
        // Rediriger vers la page principale après 2 secondes
        setTimeout(() => {
            window.location.href = 'Flex.html';
        }, 2000);

    } catch (error) {
        console.error('Erreur d\'inscription:', error);
        showStatus(error.message, 'error');
    } finally {
        registerBtn.innerHTML = originalText;
        registerBtn.disabled = false;
    }
}

// Fonctions utilitaires
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function isValidPhone(phone) {
    const phoneRegex = /^[0-9+\-\s()]{10,}$/;
    return phoneRegex.test(phone);
}

function showError(elementId, message) {
    const element = document.getElementById(elementId);
    element.textContent = message;
    element.classList.add('show');
    
    const inputElement = document.getElementById(elementId.replace('Error', ''));
    inputElement.classList.add('error');
}

function hideError(elementId) {
    const element = document.getElementById(elementId);
    element.classList.remove('show');
    
    const inputElement = document.getElementById(elementId.replace('Error', ''));
    inputElement.classList.remove('error');
}

function showStatus(message, type) {
    const statusElement = document.getElementById('statusMessage');
    statusElement.textContent = message;
    statusElement.className = `status-message ${type}`;
    statusElement.style.display = 'block';
    
    setTimeout(() => {
        statusElement.style.display = 'none';
    }, 5000);
}