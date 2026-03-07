// js/auth.js

// Clave única por pestaña para evitar conflictos
const getSessionKey = () => {
    let sessionId = sessionStorage.getItem('currentSessionId');
    if (!sessionId) {
        sessionId = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        sessionStorage.setItem('currentSessionId', sessionId);
    }
    return sessionId;
};

// Verificar autenticación mejorado
function checkAuth() {
    const sessionKey = getSessionKey();
    const currentUser = JSON.parse(localStorage.getItem(`currentUser_${sessionKey}`));
    const currentPage = window.location.pathname.split('/').pop();
    
    // Páginas que requieren autenticación
    const protectedPages = ['client-dashboard.html', 'technician-dashboard.html', 'admin-dashboard.html'];
    
    if (protectedPages.includes(currentPage) && !currentUser) {
        window.location.href = 'login.html';
        return null;
    }
    
    // Páginas de auth que redirigen si ya está autenticado
    const authPages = ['login.html', 'register.html'];
    if (authPages.includes(currentPage) && currentUser) {
        redirectToDashboard(currentUser.type);
        return null;
    }
    
    return currentUser;
}

// Redirigir al dashboard correspondiente
function redirectToDashboard(userType) {
    switch(userType) {
        case 'client':
            window.location.href = 'client-dashboard.html';
            break;
        case 'technician':
            window.location.href = 'technician-dashboard.html';
            break;
        case 'admin':
            window.location.href = 'admin-dashboard.html';
            break;
        default:
            window.location.href = 'index.html';
    }
}

// Login mejorado
function handleLogin(email, password, userType) {
    const data = JSON.parse(localStorage.getItem('allSafeData'));
    const user = data.users.find(u => u.email === email && u.password === password && u.type === userType);
    
    if (user) {
        const sessionKey = getSessionKey();
        localStorage.setItem(`currentUser_${sessionKey}`, JSON.stringify(user));
        redirectToDashboard(userType);
        return true;
    }
    return false;
}

// Registro mejorado
function handleRegister(userData) {
    const data = JSON.parse(localStorage.getItem('allSafeData'));
    const newUser = {
        id: Date.now(),
        ...userData
    };
    
    data.users.push(newUser);
    localStorage.setItem('allSafeData', JSON.stringify(data));
    
    const sessionKey = getSessionKey();
    localStorage.setItem(`currentUser_${sessionKey}`, JSON.stringify(newUser));
    
    return newUser;
}

// Logout mejorado
function handleLogout() {
    const sessionKey = getSessionKey();
    localStorage.removeItem(`currentUser_${sessionKey}`);
    sessionStorage.removeItem('currentSessionId');
    window.location.href = 'index.html';
}

// Obtener usuario actual mejorado
function getCurrentUser() {
    const sessionKey = getSessionKey();
    return JSON.parse(localStorage.getItem(`currentUser_${sessionKey}`));
}

// Obtener ID del usuario actual
function getCurrentUserId() {
    const currentUser = getCurrentUser();
    return currentUser ? currentUser.id : null;
}

// Mostrar notificación
function showNotification(message, type = 'info') {
    const notificationContainer = document.getElementById('notificationContainer');
    if (!notificationContainer) return;
    
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <i class="fas fa-${getNotificationIcon(type)}"></i>
        <div>${message}</div>
    `;
    
    notificationContainer.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 5000);
}

function getNotificationIcon(type) {
    switch(type) {
        case 'success': return 'check-circle';
        case 'warning': return 'exclamation-triangle';
        case 'error': return 'exclamation-circle';
        default: return 'info-circle';
    }
}

// Función para debug (opcional)
function debugSessions() {
    console.log('=== DEBUG SESSIONS ===');
    const sessionKey = getSessionKey();
    console.log('Session Key:', sessionKey);
    console.log('Current User:', getCurrentUser());
    
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key.startsWith('currentUser_session_')) {
            console.log('Active Session:', key, JSON.parse(localStorage.getItem(key)));
        }
    }
    console.log('======================');
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', function() {
    // Configurar event listeners para logout
    const logoutBtn = document.getElementById('logoutBtn');
    const techLogoutBtn = document.getElementById('techLogoutBtn');
    const adminLogoutBtn = document.getElementById('adminLogoutBtn');
    
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
    if (techLogoutBtn) {
        techLogoutBtn.addEventListener('click', handleLogout);
    }
    if (adminLogoutBtn) {
        adminLogoutBtn.addEventListener('click', handleLogout);
    }
});

// Hacer funciones disponibles globalmente
window.handleLogin = handleLogin;
window.handleRegister = handleRegister;
window.handleLogout = handleLogout;
window.showNotification = showNotification;
window.redirectToDashboard = redirectToDashboard;
window.getCurrentUser = getCurrentUser;
window.getCurrentUserId = getCurrentUserId;
window.debugSessions = debugSessions;