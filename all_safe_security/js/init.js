// js/init.js

// Inicializar datos de ejemplo mejorado
function initializeSampleData() {
    if (!localStorage.getItem('allSafeData')) {
        const sampleData = {
            users: [
                { 
                    id: 1, 
                    name: "María González", 
                    email: "cliente@ejemplo.com", 
                    password: "123456", 
                    type: "client", 
                    phone: "+1 (555) 123-4567" 
                },
                { 
                    id: 2, 
                    name: "Juan Pérez", 
                    email: "tecnico@ejemplo.com", 
                    password: "123456", 
                    type: "technician", 
                    phone: "+1 (555) 345-6789",
                    specialty: "Sistemas de Alarma" 
                },
                { 
                    id: 3, 
                    name: "Admin", 
                    email: "admin@allsafe.com", 
                    password: "123456", 
                    type: "admin", 
                    phone: "+1 (555) 000-0000" 
                },
                { 
                    id: 4, 
                    name: "Carlos Rodríguez", 
                    email: "cliente2@ejemplo.com", 
                    password: "123456", 
                    type: "client", 
                    phone: "+1 (555) 987-6543" 
                },
                { 
                    id: 5, 
                    name: "Ana López", 
                    email: "tecnico2@ejemplo.com", 
                    password: "123456", 
                    type: "technician", 
                    phone: "+1 (555) 876-5432",
                    specialty: "Cámaras CCTV" 
                }
            ],
            services: [
                {
                    id: 1,
                    clientId: 1,
                    technicianId: 2,
                    type: "Reparación de Alarma",
                    date: "2024-01-15",
                    status: "completed",
                    rating: 5,
                    description: "Reparación de sistema de alarma principal"
                },
                {
                    id: 2,
                    clientId: 4,
                    technicianId: 5,
                    type: "Instalación de Cámaras",
                    date: "2024-01-18",
                    status: "completed",
                    rating: 4,
                    description: "Instalación de sistema de vigilancia CCTV"
                }
            ],
            appointments: [
                {
                    id: 1,
                    clientId: 1,
                    technicianId: 2,
                    type: "Mantenimiento Preventivo",
                    date: "2024-01-25",
                    time: "10:00",
                    address: "Av. Principal #123, Ciudad",
                    description: "Mantenimiento anual del sistema de seguridad",
                    status: "confirmed"
                },
                {
                    id: 2,
                    clientId: 4,
                    technicianId: 5,
                    type: "Reparación de Cámaras",
                    date: "2024-01-25",
                    time: "14:30",
                    address: "Calle Secundaria #456, Ciudad",
                    description: "Cámara de entrada principal con imagen pixelada",
                    status: "pending"
                }
            ],
            tickets: [
                {
                    id: 1,
                    clientId: 1,
                    technicianId: 2,
                    subject: "Alarma no funciona correctamente",
                    description: "El sistema de alarma emite falsas alarmas frecuentemente",
                    priority: "high",
                    status: "assigned",
                    createdAt: new Date('2024-01-20').getTime()
                },
                {
                    id: 2,
                    clientId: 4,
                    technicianId: 5,
                    subject: "Cámara con problemas de visión nocturna",
                    description: "La cámara de vigilancia no funciona correctamente en modo nocturno",
                    priority: "medium",
                    status: "assigned",
                    createdAt: new Date('2024-01-22').getTime()
                },
                {
                    id: 3,
                    clientId: 1,
                    technicianId: null,
                    subject: "Actualización de software",
                    description: "Necesito actualizar el software del sistema central",
                    priority: "low",
                    status: "open",
                    createdAt: new Date('2024-01-24').getTime()
                }
            ],
            messages: [
                {
                    id: 1,
                    ticketId: 1,
                    sender: "client",
                    senderId: 1,
                    content: "Hola, mi sistema de alarma está emitiendo falsas alarmas frecuentemente.",
                    timestamp: new Date('2024-01-20T09:45:00').getTime()
                },
                {
                    id: 2,
                    ticketId: 1,
                    sender: "technician",
                    senderId: 2,
                    content: "Entiendo el problema. ¿Podrías decirme si hay algún patrón en cuando ocurren estas falsas alarmas?",
                    timestamp: new Date('2024-01-20T09:46:00').getTime()
                }
            ],
            lastUpdate: Date.now()
        };
        localStorage.setItem('allSafeData', JSON.stringify(sampleData));
    }
}

// Inicializar cuando se carga la página
document.addEventListener('DOMContentLoaded', function() {
    initializeSampleData();
    
    // Solo verificar auth en páginas que lo necesiten
    const currentPage = window.location.pathname.split('/').pop();
    const authPages = ['client-dashboard.html', 'technician-dashboard.html', 'admin-dashboard.html', 'login.html', 'register.html'];
    
    if (authPages.includes(currentPage)) {
        checkAuth();
    }
});

// Inicializar comunicación en tiempo real después de cargar todo
window.addEventListener('load', function() {
    // Forzar una actualización inicial
    setTimeout(() => {
        const data = JSON.parse(localStorage.getItem('allSafeData'));
        if (data) {
            data.lastUpdate = Date.now();
            localStorage.setItem('allSafeData', JSON.stringify(data));
        }
    }, 1000);
});