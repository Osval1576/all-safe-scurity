// js/admin.js

document.addEventListener('DOMContentLoaded', function() {
    const currentUser = getCurrentUser();
    if (!currentUser || currentUser.type !== 'admin') {
        window.location.href = 'login.html';
        return;
    }

    // Cargar datos del administrador
    loadAdminData();

    // Configurar event listeners
    setupEventListeners();
});

function loadAdminData() {
    loadAdminStats();
    loadTechniciansList();
    loadServiceMetrics();
    loadRecentActivity();
    loadAllTickets();
}

function loadAdminStats() {
    const data = JSON.parse(localStorage.getItem('allSafeData'));
    
    const totalUsers = data.users.length;
    document.getElementById('totalUsers').textContent = totalUsers;
    
    const activeTickets = data.tickets.filter(ticket => 
        ticket.status === 'open' || ticket.status === 'assigned'
    ).length;
    document.getElementById('activeTickets').textContent = activeTickets;
    
    const completedServices = data.services.filter(service => 
        service.status === 'completed'
    ).length;
    document.getElementById('completedServices').textContent = completedServices;
    
    const ratings = data.services.filter(service => service.rating).map(service => service.rating);
    const avgRating = ratings.length > 0 ? 
        (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : '0.0';
    document.getElementById('avgRating').textContent = avgRating;
}

function loadTechniciansList() {
    const data = JSON.parse(localStorage.getItem('allSafeData'));
    const technicians = data.users.filter(user => user.type === 'technician');
    const techniciansList = document.getElementById('techniciansList');
    
    techniciansList.innerHTML = '';
    
    if (technicians.length === 0) {
        techniciansList.innerHTML = '<p style="text-align: center; color: var(--gray);">No hay técnicos registrados.</p>';
        return;
    }
    
    technicians.forEach(technician => {
        const techServices = data.services.filter(service => service.technicianId === technician.id);
        const completedServices = techServices.filter(service => service.status === 'completed').length;
        const ratings = techServices.filter(service => service.rating).map(service => service.rating);
        const avgRating = ratings.length > 0 ? 
            (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : 'Sin calificaciones';
        
        const technicianElement = document.createElement('div');
        technicianElement.className = 'ticket-item';
        technicianElement.innerHTML = `
            <div class="ticket-header">
                <div class="ticket-client">${technician.name}</div>
                <div class="ticket-priority priority-medium">Activo</div>
            </div>
            <div class="ticket-description">
                <p><strong>Email:</strong> ${technician.email}</p>
                <p><strong>Teléfono:</strong> ${technician.phone}</p>
                <p><strong>Servicios completados:</strong> ${completedServices}</p>
                <p><strong>Calificación promedio:</strong> ${avgRating}</p>
                ${technician.specialty ? `<p><strong>Especialidad:</strong> ${getSpecialtyText(technician.specialty)}</p>` : ''}
            </div>
            <div class="ticket-actions">
                <button class="btn btn-warning btn-sm" onclick="editTechnician(${technician.id})">Editar</button>
                <button class="btn btn-danger btn-sm" onclick="deleteTechnician(${technician.id})">Eliminar</button>
            </div>
        `;
        
        techniciansList.appendChild(technicianElement);
    });
}

function loadServiceMetrics() {
    const data = JSON.parse(localStorage.getItem('allSafeData'));
    
    const highPriority = data.tickets.filter(ticket => ticket.priority === 'high').length;
    const mediumPriority = data.tickets.filter(ticket => ticket.priority === 'medium').length;
    const lowPriority = data.tickets.filter(ticket => ticket.priority === 'low').length;
    
    document.getElementById('highPriorityCount').textContent = highPriority;
    document.getElementById('mediumPriorityCount').textContent = mediumPriority;
    document.getElementById('lowPriorityCount').textContent = lowPriority;
    
    const serviceTypes = {};
    data.services.forEach(service => {
        serviceTypes[service.type] = (serviceTypes[service.type] || 0) + 1;
    });
    
    const serviceTypeStats = document.getElementById('serviceTypeStats');
    serviceTypeStats.innerHTML = '';
    
    Object.entries(serviceTypes).forEach(([type, count]) => {
        const statElement = document.createElement('div');
        statElement.className = 'service-type-stat';
        statElement.innerHTML = `
            <span>${type}: </span>
            <strong>${count}</strong>
        `;
        serviceTypeStats.appendChild(statElement);
    });
}

function loadRecentActivity() {
    const data = JSON.parse(localStorage.getItem('allSafeData'));
    const recentActivity = document.getElementById('recentActivity');
    
    const activities = [
        ...data.tickets.map(ticket => ({
            type: 'ticket',
            action: ticket.status === 'open' ? 'creado' : 'actualizado',
            description: `Ticket "${ticket.subject}" ${ticket.status === 'open' ? 'creado' : 'actualizado'}`,
            timestamp: ticket.createdAt || Date.now()
        })),
        ...data.appointments.map(apt => ({
            type: 'appointment',
            action: 'agendada',
            description: `Cita de ${apt.type} agendada`,
            timestamp: Date.now() - Math.random() * 86400000
        })),
        ...data.services.map(service => ({
            type: 'service',
            action: 'completado',
            description: `Servicio ${service.type} completado`,
            timestamp: service.date ? new Date(service.date).getTime() : Date.now()
        }))
    ].sort((a, b) => b.timestamp - a.timestamp).slice(0, 10);
    
    recentActivity.innerHTML = '';
    
    if (activities.length === 0) {
        recentActivity.innerHTML = '<p style="text-align: center; color: var(--gray);">No hay actividad reciente.</p>';
        return;
    }
    
    activities.forEach(activity => {
        const activityElement = document.createElement('div');
        activityElement.className = 'activity-item';
        activityElement.innerHTML = `
            <div class="activity-icon">
                <i class="fas fa-${getActivityIcon(activity.type)}"></i>
            </div>
            <div class="activity-content">
                <div class="activity-description">${activity.description}</div>
                <div class="activity-time">${new Date(activity.timestamp).toLocaleString()}</div>
            </div>
        `;
        
        recentActivity.appendChild(activityElement);
    });
}

function loadAllTickets() {
    const data = JSON.parse(localStorage.getItem('allSafeData'));
    const allTicketsList = document.getElementById('allTicketsList');
    
    allTicketsList.innerHTML = '';
    
    if (data.tickets.length === 0) {
        allTicketsList.innerHTML = '<p style="text-align: center; color: var(--gray);">No hay tickets en el sistema.</p>';
        return;
    }
    
    data.tickets.forEach(ticket => {
        const client = getClientById(ticket.clientId);
        const technician = getTechnicianById(ticket.technicianId);
        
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
                <p><strong>Técnico asignado:</strong> ${technician ? technician.name : 'Sin asignar'}</p>
            </div>
            <div class="ticket-actions">
                ${!ticket.technicianId ? 
                    `<button class="btn btn-primary btn-sm" onclick="assignTechnician(${ticket.id})">Asignar Técnico</button>` :
                    `<button class="btn btn-outline btn-sm" onclick="reassignTechnician(${ticket.id})">Reasignar</button>`
                }
                <button class="btn btn-warning btn-sm" onclick="editTicket(${ticket.id})">Editar</button>
            </div>
        `;
        
        allTicketsList.appendChild(ticketElement);
    });
}

function setupEventListeners() {
    const addTechnicianBtn = document.getElementById('addTechnicianBtn');
    const addTechnicianModal = document.getElementById('addTechnicianModal');
    const closeModal = document.querySelector('.close-modal');
    const cancelTechnicianBtn = document.getElementById('cancelTechnicianBtn');
    const technicianForm = document.getElementById('technicianForm');
    
    if (addTechnicianBtn) {
        addTechnicianBtn.addEventListener('click', function() {
            addTechnicianModal.style.display = 'block';
        });
    }
    
    if (closeModal) {
        closeModal.addEventListener('click', function() {
            addTechnicianModal.style.display = 'none';
        });
    }
    
    if (cancelTechnicianBtn) {
        cancelTechnicianBtn.addEventListener('click', function() {
            addTechnicianModal.style.display = 'none';
        });
    }
    
    if (technicianForm) {
        technicianForm.addEventListener('submit', function(e) {
            e.preventDefault();
            addNewTechnician();
        });
    }
    
    window.addEventListener('click', function(e) {
        const modal = document.getElementById('addTechnicianModal');
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    });
}

function addNewTechnician() {
    const name = document.getElementById('techName').value;
    const email = document.getElementById('techEmail').value;
    const phone = document.getElementById('techPhone').value;
    const specialty = document.getElementById('techSpecialty').value;
    
    if (!name || !email || !phone || !specialty) {
        showNotification('Por favor, completa todos los campos', 'error');
        return;
    }
    
    const newTechnician = {
        id: Date.now(),
        name: name,
        email: email,
        phone: phone,
        specialty: specialty,
        password: '123456',
        type: 'technician'
    };
    
    const data = JSON.parse(localStorage.getItem('allSafeData'));
    data.users.push(newTechnician);
    localStorage.setItem('allSafeData', JSON.stringify(data));
    
    document.getElementById('addTechnicianModal').style.display = 'none';
    document.getElementById('technicianForm').reset();
    
    loadTechniciansList();
    loadAdminStats();
    
    showNotification('Técnico agregado correctamente', 'success');
}

function editTechnician(technicianId) {
    const data = JSON.parse(localStorage.getItem('allSafeData'));
    const technician = data.users.find(user => user.id === technicianId);
    
    if (technician) {
        const newName = prompt('Nuevo nombre:', technician.name);
        const newEmail = prompt('Nuevo email:', technician.email);
        const newPhone = prompt('Nuevo teléfono:', technician.phone);
        const newSpecialty = prompt('Nueva especialidad:', technician.specialty || 'general');
        
        if (newName && newEmail && newPhone) {
            technician.name = newName;
            technician.email = newEmail;
            technician.phone = newPhone;
            technician.specialty = newSpecialty;
            
            localStorage.setItem('allSafeData', JSON.stringify(data));
            loadTechniciansList();
            showNotification('Técnico actualizado correctamente', 'success');
        }
    }
}

function deleteTechnician(technicianId) {
    if (confirm('¿Estás seguro de que quieres eliminar este técnico?')) {
        const data = JSON.parse(localStorage.getItem('allSafeData'));
        data.users = data.users.filter(user => user.id !== technicianId);
        
        data.tickets.forEach(ticket => {
            if (ticket.technicianId === technicianId) {
                ticket.technicianId = null;
                ticket.status = 'open';
            }
        });
        
        localStorage.setItem('allSafeData', JSON.stringify(data));
        loadTechniciansList();
        loadAllTickets();
        loadAdminStats();
        
        showNotification('Técnico eliminado correctamente', 'success');
    }
}

function assignTechnician(ticketId) {
    const data = JSON.parse(localStorage.getItem('allSafeData'));
    const technicians = data.users.filter(user => user.type === 'technician');
    
    if (technicians.length === 0) {
        showNotification('No hay técnicos disponibles', 'error');
        return;
    }
    
    const technicianNames = technicians.map(tech => tech.name);
    const selectedTechnician = prompt(`Selecciona un técnico:\n${technicianNames.join('\n')}`);
    
    if (selectedTechnician) {
        const technician = technicians.find(tech => tech.name === selectedTechnician);
        if (technician) {
            realTimeComm.updateTicketStatus(ticketId, 'assigned', technician.id);
            loadAllTickets();
            showNotification(`Ticket asignado a ${technician.name}`, 'success');
        }
    }
}

function reassignTechnician(ticketId) {
    assignTechnician(ticketId);
}

function editTicket(ticketId) {
    const data = JSON.parse(localStorage.getItem('allSafeData'));
    const ticket = data.tickets.find(t => t.id === ticketId);
    
    if (ticket) {
        const newSubject = prompt('Nuevo asunto:', ticket.subject);
        const newDescription = prompt('Nueva descripción:', ticket.description);
        const newPriority = prompt('Nueva prioridad (high/medium/low):', ticket.priority);
        
        if (newSubject && newDescription && newPriority) {
            ticket.subject = newSubject;
            ticket.description = newDescription;
            ticket.priority = newPriority;
            
            localStorage.setItem('allSafeData', JSON.stringify(data));
            loadAllTickets();
            loadServiceMetrics();
            showNotification('Ticket actualizado correctamente', 'success');
        }
    }
}

function getActivityIcon(activityType) {
    switch(activityType) {
        case 'ticket': return 'ticket-alt';
        case 'appointment': return 'calendar-check';
        case 'service': return 'tools';
        default: return 'bell';
    }
}

function getClientById(clientId) {
    const data = JSON.parse(localStorage.getItem('allSafeData'));
    return data.users.find(user => user.id === clientId && user.type === 'client');
}

function getTechnicianById(technicianId) {
    const data = JSON.parse(localStorage.getItem('allSafeData'));
    return data.users.find(user => user.id === technicianId && user.type === 'technician');
}

function getPriorityText(priority) {
    switch(priority) {
        case 'high': return 'Alta';
        case 'medium': return 'Media';
        case 'low': return 'Baja';
        default: return priority;
    }
}

function getSpecialtyText(specialty) {
    switch(specialty) {
        case 'alarms': return 'Sistemas de Alarma';
        case 'cameras': return 'Cámaras CCTV';
        case 'access': return 'Control de Acceso';
        case 'general': return 'General';
        default: return specialty;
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

// Hacer funciones disponibles globalmente
window.editTechnician = editTechnician;
window.deleteTechnician = deleteTechnician;
window.assignTechnician = assignTechnician;
window.reassignTechnician = reassignTechnician;
window.editTicket = editTicket;