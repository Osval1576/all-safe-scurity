// js/technician.js

let map;

document.addEventListener('DOMContentLoaded', function() {
    const currentUser = getCurrentUser();
    if (!currentUser || currentUser.type !== 'technician') {
        window.location.href = 'login.html';
        return;
    }

    // Cargar datos del técnico
    loadTechnicianData();

    // Configurar event listeners
    setupEventListeners();

    // Inicializar mapa
    initializeMap();
    
    // Configurar comunicación en tiempo real
    setupRealTimeListeners();
});

function loadTechnicianData() {
    loadTechnicianTickets();
    loadTechnicianAppointments();
    loadTechnicianStats();
    loadTechServiceHistory();
    loadTechChatMessages();
}

function loadTechnicianTickets() {
    const technicianTickets = realTimeComm.getUserTickets(getCurrentUserId(), 'technician');
    const ticketsList = document.getElementById('ticketsList');
    const pendingTicketsCount = document.getElementById('pendingTicketsCount');
    
    ticketsList.innerHTML = '';
    pendingTicketsCount.textContent = `${technicianTickets.length} pendientes`;
    
    if (technicianTickets.length === 0) {
        ticketsList.innerHTML = '<p style="text-align: center; color: var(--gray);">No tienes tickets asignados.</p>';
        return;
    }
    
    technicianTickets.forEach(ticket => {
        const client = getClientById(ticket.clientId);
        
        const ticketElement = document.createElement('div');
        ticketElement.className = 'ticket-item';
        ticketElement.innerHTML = `
            <div class="ticket-header">
                <div class="ticket-client">${client ? client.name : 'Cliente'}</div>
                <div class="ticket-priority priority-${ticket.priority}">${getPriorityText(ticket.priority)}</div>
            </div>
            <div class="ticket-description">
                <strong>${ticket.subject}</strong>
                <p>${ticket.description}</p>
            </div>
            <div class="ticket-actions">
                ${ticket.technicianId === null ? 
                    `<button class="btn btn-primary btn-sm" onclick="acceptTicket(${ticket.id})">Aceptar Ticket</button>` :
                    `<button class="btn btn-success btn-sm" onclick="completeTicket(${ticket.id})">Marcar Completado</button>`
                }
                <button class="btn btn-outline btn-sm" onclick="viewTicketDetails(${ticket.id})">Ver Detalles</button>
            </div>
        `;
        
        ticketsList.appendChild(ticketElement);
    });
}

function loadTechnicianAppointments() {
    const data = JSON.parse(localStorage.getItem('allSafeData'));
    const today = new Date().toISOString().split('T')[0];
    const technicianAppointments = data.appointments.filter(apt => 
        apt.technicianId === getCurrentUserId() && apt.date === today
    );
    
    const techAppointmentsList = document.getElementById('techAppointmentsList');
    const todayAppointmentsCount = document.getElementById('todayAppointmentsCount');
    
    techAppointmentsList.innerHTML = '';
    todayAppointmentsCount.textContent = `${technicianAppointments.length} para hoy`;
    
    if (technicianAppointments.length === 0) {
        techAppointmentsList.innerHTML = '<p style="text-align: center; color: var(--gray);">No tienes citas programadas para hoy.</p>';
        return;
    }
    
    technicianAppointments.forEach(appointment => {
        const client = getClientById(appointment.clientId);
        
        const appointmentElement = document.createElement('div');
        appointmentElement.className = 'appointment-item';
        appointmentElement.innerHTML = `
            <div class="appointment-info">
                <h4>${client ? client.name : 'Cliente'}</h4>
                <div class="appointment-date">${appointment.time} - ${appointment.type}</div>
                <div class="appointment-address">${appointment.address}</div>
                <div class="appointment-description">${appointment.description}</div>
            </div>
            <div class="appointment-status status-${appointment.status}">${getStatusText(appointment.status)}</div>
        `;
        
        techAppointmentsList.appendChild(appointmentElement);
    });
}

function loadTechnicianStats() {
    const data = JSON.parse(localStorage.getItem('allSafeData'));
    const completedServices = data.services.filter(service => 
        service.technicianId === getCurrentUserId() && service.status === 'completed'
    );
    
    const ratings = completedServices.filter(service => service.rating).map(service => service.rating);
    const avgRating = ratings.length > 0 ? 
        (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : '0.0';
    
    document.getElementById('completedServices').textContent = completedServices.length;
    document.getElementById('avgRating').textContent = avgRating;
}

function loadTechServiceHistory() {
    const data = JSON.parse(localStorage.getItem('allSafeData'));
    const techServices = data.services.filter(service => 
        service.technicianId === getCurrentUserId()
    ).slice(0, 5);
    
    const techServiceHistory = document.getElementById('techServiceHistory');
    
    techServiceHistory.innerHTML = '';
    
    if (techServices.length === 0) {
        techServiceHistory.innerHTML = '<p style="text-align: center; color: var(--gray);">No hay servicios recientes.</p>';
        return;
    }
    
    techServices.forEach(service => {
        const client = getClientById(service.clientId);
        const serviceDate = new Date(service.date);
        const formattedDate = serviceDate.toLocaleDateString('es-ES');
        
        const serviceElement = document.createElement('div');
        serviceElement.className = 'history-item';
        serviceElement.innerHTML = `
            <div class="history-header">
                <h4>${service.type}</h4>
                <span class="appointment-date">${formattedDate}</span>
            </div>
            <div class="history-details">
                <p><strong>Cliente:</strong> ${client ? client.name : 'N/A'}</p>
                <p><strong>Estado:</strong> ${getStatusText(service.status)}</p>
                ${service.rating ? `
                <div class="rating">
                    <strong>Calificación:</strong>
                    ${generateStarRating(service.rating)}
                </div>
                ` : ''}
            </div>
        `;
        
        techServiceHistory.appendChild(serviceElement);
    });
}

function loadTechChatMessages() {
    const activeTicketId = getActiveTechTicketId();
    if (!activeTicketId) return;
    
    const messages = realTimeComm.getMessages(activeTicketId);
    const techChatMessages = document.getElementById('techChatMessages');
    
    if (messages.length === 0) {
        return;
    }
    
    techChatMessages.innerHTML = '';
    
    messages.forEach(message => {
        const messageElement = createTechMessageElement(message);
        techChatMessages.appendChild(messageElement);
    });
    
    techChatMessages.scrollTop = techChatMessages.scrollHeight;
}

function createTechMessageElement(message) {
    const currentUser = getCurrentUser();
    const isTechnician = message.sender === 'technician';
    const isOwnMessage = isTechnician && message.senderId === currentUser.id;
    
    const messageElement = document.createElement('div');
    messageElement.className = `message ${isOwnMessage ? 'technician' : ''}`;
    
    const timeString = new Date(message.timestamp).toLocaleTimeString([], { 
        hour: '2-digit', minute: '2-digit' 
    });
    
    let messageContent = message.content;
    if (message.file) {
        messageContent += `
            <div class="attachment">
                <i class="fas fa-paperclip"></i> 
                ${message.file.name} (${formatFileSize(message.file.size)})
            </div>
        `;
    }
    
    messageElement.innerHTML = `
        <div class="message-content">${messageContent}</div>
        <div class="message-time">${timeString}</div>
    `;
    
    return messageElement;
}

function setupEventListeners() {
    const techSendMessageBtn = document.getElementById('techSendMessageBtn');
    const techChatInput = document.getElementById('techChatInput');
    
    if (techSendMessageBtn) {
        techSendMessageBtn.addEventListener('click', sendTechMessage);
    }
    
    if (techChatInput) {
        techChatInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                sendTechMessage();
            }
        });
    }
}

function setupRealTimeListeners() {
    realTimeComm.on('dataChange', (data) => {
        loadTechnicianData();
        showNotification('Hay actualizaciones nuevas', 'info');
    });
}

function sendTechMessage() {
    const techChatInput = document.getElementById('techChatInput');
    const message = techChatInput.value.trim();
    
    if (!message) return;
    
    const activeTicketId = getActiveTechTicketId();
    if (!activeTicketId) {
        showNotification('Selecciona un ticket para chatear', 'error');
        return;
    }
    
    realTimeComm.sendMessage(activeTicketId, message, 'technician');
    techChatInput.value = '';
}

function initializeMap() {
    if (map) {
        map.remove();
    }
    
    map = L.map('map').setView([40.7128, -74.0060], 12);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);
    
    addAppointmentMarkers();
}

function addAppointmentMarkers() {
    const data = JSON.parse(localStorage.getItem('allSafeData'));
    const today = new Date().toISOString().split('T')[0];
    const todayAppointments = data.appointments.filter(apt => 
        apt.technicianId === getCurrentUserId() && apt.date === today
    );
    
    todayAppointments.forEach(appointment => {
        const lat = 40.7128 + (Math.random() - 0.5) * 0.1;
        const lng = -74.0060 + (Math.random() - 0.5) * 0.1;
        
        const client = getClientById(appointment.clientId);
        
        L.marker([lat, lng])
            .addTo(map)
            .bindPopup(`
                <b>${client ? client.name : 'Cliente'}</b><br>
                <b>Servicio:</b> ${appointment.type}<br>
                <b>Hora:</b> ${appointment.time}<br>
                <b>Dirección:</b> ${appointment.address}
            `)
            .openPopup();
    });
}

function getActiveTechTicketId() {
    const techTickets = realTimeComm.getUserTickets(getCurrentUserId(), 'technician');
    return techTickets.length > 0 ? techTickets[0].id : null;
}

function getClientById(clientId) {
    const data = JSON.parse(localStorage.getItem('allSafeData'));
    return data.users.find(user => user.id === clientId && user.type === 'client');
}

function getPriorityText(priority) {
    switch(priority) {
        case 'high': return 'Alta';
        case 'medium': return 'Media';
        case 'low': return 'Baja';
        default: return priority;
    }
}

function getStatusText(status) {
    switch(status) {
        case 'pending': return 'Pendiente';
        case 'confirmed': return 'Confirmada';
        case 'completed': return 'Completada';
        case 'assigned': return 'Asignada';
        case 'open': return 'Abierto';
        default: return status;
    }
}

function generateStarRating(rating) {
    let stars = '';
    for (let i = 1; i <= 5; i++) {
        stars += `<i class="fas fa-star star ${i <= rating ? 'active' : ''}"></i>`;
    }
    return stars;
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Hacer funciones disponibles globalmente
window.acceptTicket = function(ticketId) {
    if (realTimeComm.updateTicketStatus(ticketId, 'assigned', getCurrentUserId())) {
        showNotification('Ticket aceptado correctamente', 'success');
    }
};

window.completeTicket = function(ticketId) {
    const data = JSON.parse(localStorage.getItem('allSafeData'));
    const ticket = data.tickets.find(t => t.id === ticketId);
    
    if (ticket) {
        const newService = {
            id: Date.now(),
            clientId: ticket.clientId,
            technicianId: getCurrentUserId(),
            type: 'Reparación',
            date: new Date().toISOString().split('T')[0],
            status: 'completed',
            rating: null
        };
        
        data.services.push(newService);
        localStorage.setItem('allSafeData', JSON.stringify(data));
        
        if (realTimeComm.updateTicketStatus(ticketId, 'completed')) {
            showNotification('Ticket marcado como completado', 'success');
        }
    }
};

window.viewTicketDetails = function(ticketId) {
    const ticket = realTimeComm.getTicket(ticketId);
    if (ticket) {
        const client = getClientById(ticket.clientId);
        const details = `
            <strong>Cliente:</strong> ${client ? client.name : 'N/A'}<br>
            <strong>Asunto:</strong> ${ticket.subject}<br>
            <strong>Descripción:</strong> ${ticket.description}<br>
            <strong>Prioridad:</strong> ${getPriorityText(ticket.priority)}<br>
            <strong>Estado:</strong> ${ticket.status}
        `;
        
        showTicketDetailsModal(details);
    }
};

function showTicketDetailsModal(content) {
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.5);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 1000;
    `;
    
    modal.innerHTML = `
        <div style="background: white; padding: 2rem; border-radius: var(--radius); max-width: 500px; width: 90%;">
            <h3>Detalles del Ticket</h3>
            <div style="margin: 1rem 0;">${content}</div>
            <button class="btn btn-primary" onclick="this.closest('.modal').remove()">Cerrar</button>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            modal.remove();
        }
    });
}
function sendTechMessage() {
    console.log('🔄 Función sendTechMessage ejecutándose...');
    
    const techChatInput = document.getElementById('techChatInput');
    const message = techChatInput.value.trim();
    
    console.log('💬 Mensaje técnico a enviar:', message);
    
    if (!message) {
        console.log('❌ Mensaje vacío, no se envía');
        return;
    }
    
    const activeTicketId = getActiveTechTicketId();
    console.log('🎫 Ticket activo técnico:', activeTicketId);
    
    if (!activeTicketId) {
        console.error('❌ No hay ticket activo para técnico');
        showNotification('Selecciona un ticket para chatear', 'error');
        return;
    }
    
    techChatInput.value = '';
    
    realTimeComm.sendMessage(activeTicketId, message, 'technician')
        .then((result) => {
            console.log('✅ Mensaje técnico procesado:', result);
        })
        .catch((error) => {
            console.error('❌ Error enviando mensaje técnico:', error);
            showNotification('Error enviando mensaje', 'error');
        });
}