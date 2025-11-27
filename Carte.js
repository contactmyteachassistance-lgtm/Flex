// Variables globales
let currentUserData = null;
let selectedAmount = 0;

// Fonction de navigation avec transition
function navigateTo(page) {
    document.body.style.opacity = '0';
    document.body.style.transition = 'opacity 0.3s ease';
    
    setTimeout(() => {
        window.location.href = page;
    }, 300);
}

// Générer un code promo unique (5 caractères uniquement)
function generatePromoCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 5; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

// Générer QR Code
function generateQRCode(userId, promoCode) {
    const qrContainer = document.getElementById('qrCode');
    qrContainer.innerHTML = '';
    
    // Données à encoder dans le QR code
    const qrData = JSON.stringify({
        userId: userId,
        promoCode: promoCode,
        type: 'flex_wallet'
    });
    
    // Générer le QR code
    const qr = qrcode(0, 'M');
    qr.addData(qrData);
    qr.make();
    
    qrContainer.innerHTML = qr.createImgTag(4);
}

// Charger les données utilisateur
async function loadUserData() {
    try {
        const userId = localStorage.getItem('currentUserId');
        
        if (!userId) {
            console.error('❌ Aucun ID utilisateur trouvé');
            navigateTo('ConnexionUser.html');
            return;
        }

        console.log('📥 Chargement des données utilisateur...');
        
        const userDoc = await db.collection('users').doc(userId).get();
        
        if (!userDoc.exists) {
            throw new Error('Utilisateur non trouvé');
        }

        currentUserData = userDoc.data();
        currentUserData.id = userId;
        
        console.log('✅ Données utilisateur chargées:', currentUserData);
        
        // Afficher les informations
        displayUserInfo();
        
        // Générer ou récupérer le code promo
        await setupPromoCode();
        
        // Générer le QR code
        generateQRCode(userId, currentUserData.promoCode);
        
        // Charger l'historique des transactions
        loadTransactions();
        
    } catch (error) {
        console.error('❌ Erreur chargement données:', error);
        showStatus('Erreur de chargement', 'error');
    }
}

// Afficher les informations utilisateur
function displayUserInfo() {
    if (!currentUserData) return;
    
    // Solde
    const balanceElement = document.getElementById('cardBalance');
    if (balanceElement) {
        balanceElement.textContent = `${currentUserData.balance || 0} F`;
    }
    
    // Nom
    const userNameElement = document.getElementById('cardUserName');
    if (userNameElement) {
        userNameElement.textContent = currentUserData.username || 'Utilisateur';
    }
    
    // Téléphone
    const userPhoneElement = document.getElementById('cardUserPhone');
    if (userPhoneElement) {
        userPhoneElement.textContent = currentUserData.phone1 || '+225 00 00 00 00';
    }
}

// Configurer le code promo
async function setupPromoCode() {
    if (!currentUserData.promoCode) {
        // Générer un nouveau code promo (5 caractères uniquement)
        currentUserData.promoCode = generatePromoCode();
        
        // Sauvegarder dans Firestore
        await db.collection('users').doc(currentUserData.id).update({
            promoCode: currentUserData.promoCode
        });
        
        console.log('✅ Nouveau code promo généré:', currentUserData.promoCode);
    }
    
    // Afficher le code promo dans la nouvelle section
    const promoCodeElement = document.getElementById('promoCode');
    if (promoCodeElement) {
        promoCodeElement.textContent = currentUserData.promoCode;
    }
}

// Charger l'historique des transactions
async function loadTransactions() {
    try {
        const transactionsList = document.getElementById('transactionsList');
        
        // Pour l'instant, afficher "Aucune transaction"
        // Plus tard, on récupérera depuis Firestore
        transactionsList.innerHTML = `
            <div class="no-transactions">
                <i class="fas fa-receipt"></i>
                <p>Aucune transaction</p>
                <small>Vos transactions apparaîtront ici</small>
            </div>
        `;
        
    } catch (error) {
        console.error('❌ Erreur chargement transactions:', error);
    }
}

// MODALS
function showRechargeModal() {
    const modal = document.getElementById('rechargeModal');
    modal.classList.add('active');
    
    // Réinitialiser la sélection
    selectedAmount = 0;
    document.querySelectorAll('.amount-option').forEach(option => {
        option.classList.remove('selected');
    });
    document.getElementById('customAmount').value = '';
}

function closeRechargeModal() {
    const modal = document.getElementById('rechargeModal');
    modal.classList.remove('active');
}

function showTransferModal() {
    const modal = document.getElementById('transferModal');
    modal.classList.add('active');
}

function closeTransferModal() {
    const modal = document.getElementById('transferModal');
    modal.classList.remove('active');
}

// Sélectionner un montant prédéfini
document.addEventListener('click', function(e) {
    if (e.target.classList.contains('amount-option')) {
        // Retirer la sélection précédente
        document.querySelectorAll('.amount-option').forEach(option => {
            option.classList.remove('selected');
        });
        
        // Sélectionner le nouveau
        e.target.classList.add('selected');
        selectedAmount = parseInt(e.target.dataset.amount);
        document.getElementById('customAmount').value = '';
    }
});

// Gérer le montant personnalisé
document.getElementById('customAmount').addEventListener('input', function(e) {
    selectedAmount = parseInt(e.target.value) || 0;
    document.querySelectorAll('.amount-option').forEach(option => {
        option.classList.remove('selected');
    });
});

// Traiter le rechargement
async function processRecharge() {
    try {
        if (selectedAmount < 500) {
            showStatus('Le montant minimum est de 500 F', 'error');
            return;
        }
        
        if (selectedAmount > 50000) {
            showStatus('Le montant maximum est de 50 000 F', 'error');
            return;
        }
        
        // Simulation de rechargement
        // En production, intégrer avec un système de paiement
        showStatus(`Rechargement de ${selectedAmount} F en cours...`, 'info');
        
        // Mettre à jour le solde dans Firestore
        const newBalance = (currentUserData.balance || 0) + selectedAmount;
        
        await db.collection('users').doc(currentUserData.id).update({
            balance: newBalance,
            lastUpdate: new Date()
        });
        
        // Ajouter une transaction
        await db.collection('transactions').add({
            userId: currentUserData.id,
            type: 'recharge',
            amount: selectedAmount,
            date: new Date(),
            status: 'completed',
            description: 'Rechargement de compte'
        });
        
        // Mettre à jour les données locales
        currentUserData.balance = newBalance;
        displayUserInfo();
        
        closeRechargeModal();
        showStatus(`✅ Rechargement de ${selectedAmount} F réussi !`, 'success');
        
    } catch (error) {
        console.error('❌ Erreur rechargement:', error);
        showStatus('Erreur lors du rechargement', 'error');
    }
}

// Traiter le transfert
async function processTransfer() {
    try {
        const recipientPhone = document.getElementById('recipientPhone').value;
        const transferAmount = parseInt(document.getElementById('transferAmount').value);
        
        if (!recipientPhone || !isValidPhone(recipientPhone)) {
            showStatus('Numéro de téléphone invalide', 'error');
            return;
        }
        
        if (!transferAmount || transferAmount < 100) {
            showStatus('Le montant minimum est de 100 F', 'error');
            return;
        }
        
        if (transferAmount > (currentUserData.balance || 0)) {
            showStatus('Solde insuffisant', 'error');
            return;
        }
        
        // Vérifier si le destinataire existe
        const recipientSnapshot = await db.collection('users')
            .where('phone1', '==', recipientPhone)
            .get();
            
        if (recipientSnapshot.empty) {
            showStatus('Destinataire non trouvé', 'error');
            return;
        }
        
        const recipientDoc = recipientSnapshot.docs[0];
        const recipientData = recipientDoc.data();
        
        // Effectuer le transfert
        const senderNewBalance = (currentUserData.balance || 0) - transferAmount;
        const recipientNewBalance = (recipientData.balance || 0) + transferAmount;
        
        // Mettre à jour les soldes (transaction batch pour sécurité)
        const batch = db.batch();
        
        // Débiter l'expéditeur
        batch.update(db.collection('users').doc(currentUserData.id), {
            balance: senderNewBalance,
            lastUpdate: new Date()
        });
        
        // Créditer le destinataire
        batch.update(db.collection('users').doc(recipientDoc.id), {
            balance: recipientNewBalance,
            lastUpdate: new Date()
        });
        
        await batch.commit();
        
        // Enregistrer les transactions
        await db.collection('transactions').add({
            userId: currentUserData.id,
            type: 'transfer_sent',
            amount: -transferAmount,
            recipient: recipientPhone,
            date: new Date(),
            status: 'completed',
            description: `Transfert vers ${recipientPhone}`
        });
        
        await db.collection('transactions').add({
            userId: recipientDoc.id,
            type: 'transfer_received',
            amount: transferAmount,
            sender: currentUserData.phone1,
            date: new Date(),
            status: 'completed',
            description: `Transfert de ${currentUserData.phone1}`
        });
        
        // Mettre à jour les données locales
        currentUserData.balance = senderNewBalance;
        displayUserInfo();
        
        closeTransferModal();
        showStatus(`✅ Transfert de ${transferAmount} F réussi !`, 'success');
        
    } catch (error) {
        console.error('❌ Erreur transfert:', error);
        showStatus('Erreur lors du transfert', 'error');
    }
}

// Utiliser un code promo
async function usePromoCode() {
    try {
        const promoInput = document.getElementById('promoInput');
        const enteredCode = promoInput.value.trim().toUpperCase();
        
        if (!enteredCode) {
            showStatus('Veuillez entrer un code promo', 'error');
            return;
        }
        
        if (enteredCode.length !== 5) {
            showStatus('Le code promo doit contenir 5 caractères', 'error');
            return;
        }
        
        // Vérifier si c'est son propre code
        if (enteredCode === currentUserData.promoCode) {
            showStatus('Vous ne pouvez pas utiliser votre propre code', 'error');
            return;
        }
        
        // Vérifier si l'utilisateur a déjà utilisé ce code
        const usedPromos = currentUserData.usedPromoCodes || [];
        if (usedPromos.includes(enteredCode)) {
            showStatus('Code promo déjà utilisé', 'error');
            return;
        }
        
        // Trouver l'utilisateur propriétaire du code
        const promoOwnerSnapshot = await db.collection('users')
            .where('promoCode', '==', enteredCode)
            .get();
            
        if (promoOwnerSnapshot.empty) {
            showStatus('Code promo invalide', 'error');
            return;
        }
        
        const promoOwnerDoc = promoOwnerSnapshot.docs[0];
        const promoOwnerData = promoOwnerDoc.data();
        
        // Vérifier que le propriétaire n'est pas le même utilisateur
        if (promoOwnerDoc.id === currentUserData.id) {
            showStatus('Vous ne pouvez pas utiliser votre propre code', 'error');
            return;
        }
        
        // Appliquer les bonus
        const batch = db.batch();
        
        // Bonus pour l'utilisateur actuel (50F)
        const userNewBalance = (currentUserData.balance || 0) + 50;
        batch.update(db.collection('users').doc(currentUserData.id), {
            balance: userNewBalance,
            usedPromoCodes: [...usedPromos, enteredCode],
            lastUpdate: new Date()
        });
        
        // Bonus pour le propriétaire du code (100F)
        const ownerNewBalance = (promoOwnerData.balance || 0) + 100;
        batch.update(db.collection('users').doc(promoOwnerDoc.id), {
            balance: ownerNewBalance,
            lastUpdate: new Date()
        });
        
        await batch.commit();
        
        // Enregistrer les transactions
        await db.collection('transactions').add({
            userId: currentUserData.id,
            type: 'promo_bonus',
            amount: 50,
            date: new Date(),
            status: 'completed',
            description: `Bonus code promo ${enteredCode}`
        });
        
        await db.collection('transactions').add({
            userId: promoOwnerDoc.id,
            type: 'promo_referral',
            amount: 100,
            date: new Date(),
            status: 'completed',
            description: `Parrainage code ${enteredCode}`
        });
        
        // Mettre à jour les données locales
        currentUserData.balance = userNewBalance;
        currentUserData.usedPromoCodes = [...usedPromos, enteredCode];
        displayUserInfo();
        
        promoInput.value = '';
        showStatus('✅ Bonus de 50F reçu + 100F pour votre parrain !', 'success');
        
    } catch (error) {
        console.error('❌ Erreur code promo:', error);
        showStatus('Erreur lors de l\'utilisation du code', 'error');
    }
}

// Fonctions utilitaires
function isValidPhone(phone) {
    const phoneRegex = /^[0-9+\-\s()]{10,}$/;
    return phoneRegex.test(phone);
}

function showStatus(message, type) {
    // Créer un élément de message temporaire
    const statusEl = document.createElement('div');
    statusEl.className = `status-message ${type}`;
    statusEl.textContent = message;
    statusEl.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(255, 255, 255, 0.95);
        padding: 12px 20px;
        border-radius: var(--border-radius);
        box-shadow: var(--shadow);
        z-index: 10000;
        font-weight: 500;
        max-width: 300px;
        text-align: center;
        backdrop-filter: blur(10px);
    `;
    
    if (type === 'success') {
        statusEl.style.background = 'var(--green-very-light)';
        statusEl.style.color = 'var(--green-primary)';
        statusEl.style.border = '2px solid var(--green-primary)';
    } else if (type === 'error') {
        statusEl.style.background = '#ffe6e6';
        statusEl.style.color = '#dc3545';
        statusEl.style.border = '2px solid #dc3545';
    } else {
        statusEl.style.background = 'var(--orange-very-light)';
        statusEl.style.color = 'var(--orange-primary)';
        statusEl.style.border = '2px solid var(--orange-primary)';
    }
    
    document.body.appendChild(statusEl);
    
    setTimeout(() => {
        statusEl.remove();
    }, 4000);
}

// Initialisation
document.addEventListener('DOMContentLoaded', function() {
    console.log('💳 Page Portefeuille chargée');
    loadUserData();
    
    // Fermer les modals en cliquant à l'extérieur
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('modal-overlay')) {
            closeRechargeModal();
            closeTransferModal();
        }
    });
});