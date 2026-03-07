// js/client.js

document.addEventListener('DOMContentLoaded', function() {
    const currentUser = getCurrentUser();
    if (!currentUser || currentUser.type !== 'client') {
        window.location.href = 'login.html';
        return;
    }

    // Actualizar nombre del cliente
    document.getElementById('clientNameDisplay').textContent = currentUser.name;
    if (document.getElementById('clientName')) {
        document.getElementById('clientName').textContent = currentUser.name;
    }

    // Cargar datos del cliente
    loadClientData();

    // Configurar event listeners
    setupEventListeners();
    
    // Configurar comunicación en tiempo real
    setupRealTimeListeners();
});

function loadClientData() {
    loadClientAppointments();
    loadServiceHistory();
    loadChatMessages();
}

function loadClientAppointments() {
    const data = JSON.parse(localStorage.getItem('allSafeData'));
    const clientAppointments = data.appointments.filter(apt => apt.clientId === getCurrentUserId());
    const appointmentsList = document.getElementById('appointmentsList');
    
    appointmentsList.innerHTML = '';
    
    if (clientAppointments.length === 0) {
        appointmentsList.innerHTML = '<p style="text-align: center; color: var(--gray);">No tienes citas programadas.</p>';
        return;
    }
    
    clientAppointments.forEach(appointment => {
        const appointmentDate = new Date(appointment.date);
        const options = { day: 'numeric', month: 'short', year: 'numeric' };
        const formattedDate = appointmentDate.toLocaleDateString('es-ES', options);
        
        const appointmentElement = document.createElement('div');
        appointmentElement.className = 'appointment-item';
        appointmentElement.innerHTML = `
            <div class="appointment-info">
                <h4>${appointment.type}</h4>
                <div class="appointment-date">${formattedDate} - ${appointment.time}</div>
                <div class="appointment-address">${appointment.address}</div>
                <div class="appointment-description">${appointment.description}</div>
            </div>
            <div class="appointment-status status-${appointment.status}">${getStatusText(appointment.status)}</div>
        `;
        
        appointmentsList.appendChild(appointmentElement);
    });
}

function loadServiceHistory() {
    const data = JSON.parse(localStorage.getItem('allSafeData'));
    const clientServices = data.services.filter(service => service.clientId === getCurrentUserId());
    const serviceHistoryList = document.getElementById('serviceHistoryList');
    
    serviceHistoryList.innerHTML = '';
    
    if (clientServices.length === 0) {
        serviceHistoryList.innerHTML = '<p style="text-align: center; color: var(--gray);">No hay historial de servicios.</p>';
        return;
    }
    
    clientServices.forEach(service => {
        const serviceDate = new Date(service.date);
        const options = { day: 'numeric', month: 'short', year: 'numeric' };
        const formattedDate = serviceDate.toLocaleDateString('es-ES', options);
        
        const technician = getTechnicianById(service.technicianId);
        
        const serviceElement = document.createElement('div');
        serviceElement.className = 'history-item';
        serviceElement.innerHTML = `
            <div class="history-header">
                <h4>${service.type}</h4>
                <span class="appointment-date">${formattedDate}</span>
            </div>
            <div class="history-details">
                <p><strong>Técnico:</strong> ${technician ? technician.name : 'No asignado'}</p>
                <p><strong>Estado:</strong> ${getStatusText(service.status)}</p>
                ${service.rating ? `
                <div class="rating-section">
                    <strong>Calificación:</strong>
                    <div class="rating">
                        ${generateStarRating(service.rating)}
                    </div>
                </div>
                ` : service.status === 'completed' ? `
                <div class="rating-section">
                    <strong>Calificar servicio:</strong>
                    <div class="rating" data-service-id="${service.id}">
                        ${generateInteractiveStars(service.id)}
                    </div>
                </div>
                ` : ''}
            </div>
        `;
        
        serviceHistoryList.appendChild(serviceElement);
    });

    setupRatingListeners();
}

function loadChatMessages() {
    const activeTicketId = getActiveTicketId();
    if (!activeTicketId) return;
    
    const messages = realTimeComm.getMessages(activeTicketId);
    const chatMessages = document.getElementById('chatMessages');
    
    // Mantener el mensaje inicial si no hay mensajes
    if (messages.length === 0) {
        return;
    }
    
    chatMessages.innerHTML = '';
    
    messages.forEach(message => {
        const messageElement = createMessageElement(message);
        chatMessages.appendChild(messageElement);
    });
    
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function createMessageElement(message) {
    const currentUser = getCurrentUser();
    const isClient = message.sender === 'client';
    const isOwnMessage = isClient && message.senderId === currentUser.id;
    
    const messageElement = document.createElement('div');
    messageElement.className = `message ${isOwnMessage ? 'client' : ''}`;
    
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
    const sendMessageBtn = document.getElementById('sendMessageBtn');
    const chatInput = document.getElementById('chatInput');
    const scheduleAppointmentBtn = document.getElementById('scheduleAppointmentBtn');
    const fileUpload = document.getElementById('fileUpload');
    
    if (sendMessageBtn) {
        sendMessageBtn.addEventListener('click', sendMessage);
    }
    
    if (chatInput) {
        chatInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                sendMessage();
            }
        });
    }
    
    if (scheduleAppointmentBtn) {
        scheduleAppointmentBtn.addEventListener('click', scheduleAppointment);
    }
    
    if (fileUpload) {
        fileUpload.addEventListener('change', handleFileUpload);
    }
}

function setupRealTimeListeners() {
    realTimeComm.on('dataChange', (data) => {
        loadClientData();
        showNotification('Hay actualizaciones nuevas', 'info');
    });
}

function sendMessage() {
    const chatInput = document.getElementById('chatInput');
    const message = chatInput.value.trim();
    
    if (!message) return;
    
    const activeTicketId = getActiveTicketId();
    if (!activeTicketId) {
        showNotification('No hay un ticket activo', 'error');
        return;
    }
    
    realTimeComm.sendMessage(activeTicketId, message, 'client');
    chatInput.value = '';
}

function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const activeTicketId = getActiveTicketId();
    if (!activeTicketId) {
        showNotification('No hay un ticket activo', 'error');
        return;
    }
    
    realTimeComm.sendFile(activeTicketId, file.name, file.size, 'client');
    event.target.value = '';
    showNotification('Archivo enviado correctamente', 'success');
}

function scheduleAppointment() {
    const date = document.getElementById('appointmentDate').value;
    const time = document.getElementById('appointmentTime').value;
    const type = document.getElementById('appointmentType').value;
    const address = document.getElementById('appointmentAddress').value;
    const description = document.getElementById('appointmentDescription').value;
    
    if (!date || !time || !type || !address || !description) {
        showNotification('Por favor, completa todos los campos', 'error');
        return;
    }
    
    const appointmentData = {
        clientId: getCurrentUserId(),
        technicianId: null,
        type: document.getElementById('appointmentType').options[document.getElementById('appointmentType').selectedIndex].text,
        date: date,
        time: time,
        address: address,
        description: description,
        status: 'pending'
    };
    
    realTimeComm.createAppointment(appointmentData);
    
    document.getElementById('appointmentDate').value = '';
    document.getElementById('appointmentTime').value = '';
    document.getElementById('appointmentType').value = '';
    document.getElementById('appointmentAddress').value = '';
    document.getElementById('appointmentDescription').value = '';
    
    showNotification('¡Cita agendada exitosamente!', 'success');
}

function getActiveTicketId() {
    const data = JSON.parse(localStorage.getItem('allSafeData'));
    const clientTickets = data.tickets.filter(t => t.clientId === getCurrentUserId());
    
    if (clientTickets.length > 0) {
        return clientTickets[0].id;
    } else {
        const newTicket = {
            id: Date.now(),
            clientId: getCurrentUserId(),
            technicianId: null,
            subject: "Consulta General",
            description: "Chat de soporte con el técnico",
            priority: "medium",
            status: "open",
            createdAt: Date.now()
        };
        
        data.tickets.push(newTicket);
        localStorage.setItem('allSafeData', JSON.stringify(data));
        return newTicket.id;
    }
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function generateInteractiveStars(serviceId) {
    let stars = '';
    for (let i = 1; i <= 5; i++) {
        stars += `<i class="fas fa-star star" data-rating="${i}" data-service="${serviceId}"></i>`;
    }
    return stars;
}

function setupRatingListeners() {
    const stars = document.querySelectorAll('.star[data-rating]');
    stars.forEach(star => {
        star.addEventListener('click', function() {
            const rating = parseInt(this.getAttribute('data-rating'));
            const serviceId = parseInt(this.getAttribute('data-service'));
            rateService(serviceId, rating);
        });
        
        star.addEventListener('mouseover', function() {
            const rating = parseInt(this.getAttribute('data-rating'));
            highlightStars(rating, this.closest('.rating'));
        });
        
        star.addEventListener('mouseout', function() {
            clearStarHighlights(this.closest('.rating'));
        });
    });
}

function rateService(serviceId, rating) {
    const data = JSON.parse(localStorage.getItem('allSafeData'));
    const service = data.services.find(s => s.id === serviceId);
    
    if (service) {
        service.rating = rating;
        localStorage.setItem('allSafeData', JSON.stringify(data));
        showNotification('¡Servicio calificado! Gracias por tu feedback.', 'success');
        loadServiceHistory();
    }
}

function highlightStars(rating, ratingElement) {
    const stars = ratingElement.querySelectorAll('.star[data-rating]');
    stars.forEach(star => {
        const starRating = parseInt(star.getAttribute('data-rating'));
        if (starRating <= rating) {
            star.classList.add('hover');
        }
    });
}

function clearStarHighlights(ratingElement) {
    const stars = ratingElement.querySelectorAll('.star[data-rating]');
    stars.forEach(star => {
        star.classList.remove('hover');
    });
}

function getTechnicianById(technicianId) {
    const data = JSON.parse(localStorage.getItem('allSafeData'));
    return data.users.find(user => user.id === technicianId && user.type === 'technician');
}

function getStatusText(status) {
    switch(status) {
        case 'pending': return 'Pendiente';
        case 'confirmed': return 'Confirmada';
        case 'completed': return 'Completada';
        case 'cancelled': return 'Cancelada';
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

// Hacer funciones disponibles globalmente
window.acceptTicket = function(ticketId) {
    realTimeComm.updateTicketStatus(ticketId, 'assigned', getCurrentUserId());
    showNotification('Ticket aceptado correctamente', 'success');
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
        
        realTimeComm.updateTicketStatus(ticketId, 'completed');
        showNotification('Ticket marcado como completado', 'success');
    }
};

window.viewTicketDetails = function(ticketId) {
    const ticket = realTimeComm.getTicket(ticketId);
    if (ticket) {
        alert(`Detalles del Ticket:\n\nAsunto: ${ticket.subject}\nDescripción: ${ticket.description}\nPrioridad: ${getPriorityText(ticket.priority)}\nEstado: ${ticket.status}`);
    }
};

function getPriorityText(priority) {
    switch(priority) {
        case 'high': return 'Alta';
        case 'medium': return 'Media';
        case 'low': return 'Baja';
        default: return priority;
    }
}
function sendMessage() {
    console.log('🔄 Función sendMessage ejecutándose...');
    
    const chatInput = document.getElementById('chatInput');
    const message = chatInput.value.trim();
    
    console.log('💬 Mensaje a enviar:', message);
    
    if (!message) {
        console.log('❌ Mensaje vacío, no se envía');
        return;
    }
    
    const activeTicketId = getActiveTicketId();
    console.log('🎫 Ticket activo:', activeTicketId);
    
    if (!activeTicketId) {
        console.error('❌ No hay ticket activo');
        showNotification('Error: No hay conversación activa', 'error');
        return;
    }
    
    // Limpiar input inmediatamente para mejor UX
    chatInput.value = '';
    
    // Enviar mensaje
    realTimeComm.sendMessage(activeTicketId, message, 'client')
        .then((result) => {
            console.log('✅ Mensaje procesado:', result);
        })
        .catch((error) => {
            console.error('❌ Error enviando mensaje:', error);
            showNotification('Error enviando mensaje', 'error');
        });
}
function setupRealTimeListeners() {
    const activeTicketId = getActiveTicketId();
    console.log('🎯 setupRealTimeListeners - Ticket ID:', activeTicketId);
    
    if (!activeTicketId) {
        console.error('❌ No hay ticket activo para configurar listeners');
        return;
    }

    // Limpiar listener anterior si existe
    if (this.messageCleanup) {
        this.messageCleanup();
    }

    // Escuchar mensajes en tiempo real
    this.messageCleanup = realTimeComm.listenToMessages(activeTicketId, (messages) => {
        console.log('📨 Mensajes recibidos en callback:', messages.length, 'mensajes');
        
        const chatMessages = document.getElementById('chatMessages');
        if (!chatMessages) {
            console.error('❌ No se encontró el elemento chatMessages');
            return;
        }

        // Limpiar y reconstruir todos los mensajes
        chatMessages.innerHTML = '';
        
        messages.forEach((message, index) => {
            console.log(`💬 Procesando mensaje ${index + 1}:`, message);
            const messageElement = createMessageElement(message);
            chatMessages.appendChild(messageElement);
        });
        
        // Scroll al final
        chatMessages.scrollTop = chatMessages.scrollHeight;
        
        // Mostrar notificación para nuevos mensajes del técnico
        if (messages.length > 0) {
            const lastMessage = messages[messages.length - 1];
            const currentUser = getCurrentUser();
            if (lastMessage.sender === 'technician' && lastMessage.senderId !== currentUser.id) {
                showNotification('Nuevo mensaje del técnico: ' + lastMessage.content, 'info');
            }
        }
    });

    console.log('✅ Listeners configurados correctamente');
}