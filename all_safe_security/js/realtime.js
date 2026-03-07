// js/realtime.js - VERSIÓN COMPLETA CON TODAS LAS FUNCIONES

class RealTimeCommunication {
    constructor() {
        this.listeners = {};
        this.isFirebaseInitialized = false;
        this.messagesListeners = {};
        this.useLocalStorage = false;
        
        console.log('🔄 Inicializando sistema de mensajes...');
        this.initializeFirebase();
    }

    initializeFirebase() {
        // 🔥 CONFIGURACIÓN - REEMPLAZA CON TUS DATOS REALES DE FIREBASE
        const firebaseConfig = {
            apiKey: "AIzaSyABC123def456ghi789jkl012mno345pqr678stu",
            authDomain: "all-safe-security.firebaseapp.com",
            databaseURL: "https://all-safe-security-default-rtdb.firebaseio.com",
            projectId: "all-safe-security",
            storageBucket: "all-safe-security.appspot.com",
            messagingSenderId: "123456789012",
            appId: "1:123456789012:web:abc123def456ghi789jkl0"
        };

        console.log('🔥 Intentando inicializar Firebase...');

        // Verificar si Firebase está disponible
        if (typeof firebase === 'undefined') {
            console.warn('⚠️ Firebase no está disponible. Usando localStorage.');
            this.useLocalStorage = true;
            this.startPolling();
            return;
        }

        try {
            // Verificar si Firebase ya fue inicializado
            if (firebase.apps.length > 0) {
                this.database = firebase.database();
                this.isFirebaseInitialized = true;
                console.log('✅ Firebase ya estaba inicializado');
            } else {
                // Inicializar Firebase
                firebase.initializeApp(firebaseConfig);
                this.database = firebase.database();
                this.isFirebaseInitialized = true;
                console.log('✅ Firebase inicializado correctamente');
            }
            
            // Probar conexión
            this.testConnection();
            
        } catch (error) {
            console.error('❌ Error inicializando Firebase:', error.message);
            this.useLocalStorage = true;
            this.startPolling();
        }
    }

    async testConnection() {
        if (!this.isFirebaseInitialized) return;
        
        try {
            const testRef = this.database.ref('test_connection');
            await testRef.set({
                message: 'Conexión exitosa desde All Safe Security',
                timestamp: Date.now(),
                app: 'all-safe-security'
            });
            console.log('✅ Conexión a Firebase establecida correctamente');
        } catch (error) {
            console.error('❌ Error probando conexión Firebase:', error.message);
            this.useLocalStorage = true;
            this.startPolling();
        }
    }

    // 📨 ENVIAR MENSAJE
    async sendMessage(ticketId, message, senderType) {
        console.log('📤 Iniciando envío de mensaje...');

        // Validaciones básicas
        const currentUser = getCurrentUser();
        if (!currentUser) {
            console.error('❌ No hay usuario autenticado');
            showNotification('Error: Debes iniciar sesión', 'error');
            return null;
        }

        if (!ticketId || ticketId === 'undefined') {
            console.error('❌ ID de ticket inválido:', ticketId);
            showNotification('Error: No hay conversación activa', 'error');
            return null;
        }

        if (!message || message.trim() === '') {
            console.error('❌ Mensaje vacío');
            return null;
        }

        const messageData = {
            id: this.generateId(),
            ticketId: parseInt(ticketId),
            sender: senderType,
            senderId: currentUser.id,
            senderName: currentUser.name,
            content: message.trim(),
            timestamp: Date.now(),
            status: 'sent'
        };

        console.log('💾 Preparando mensaje:', messageData);

        // Intentar con Firebase
        if (this.isFirebaseInitialized && this.database) {
            try {
                console.log('🔥 Enviando a Firebase...');
                const messagesRef = this.database.ref(`chats/${ticketId}/messages`);
                const newMessageRef = messagesRef.push();
                await newMessageRef.set(messageData);
                
                console.log('✅ Mensaje enviado exitosamente a Firebase');
                showNotification('Mensaje enviado ✓', 'success');
                return messageData;
                
            } catch (error) {
                console.error('❌ Error enviando a Firebase:', error.message);
                console.log('🔄 Cambiando a localStorage...');
                return this.sendMessageLocal(ticketId, message, senderType);
            }
        } else {
            console.log('🔄 Usando localStorage (Firebase no disponible)');
            return this.sendMessageLocal(ticketId, message, senderType);
        }
    }

    // 📨 ENVIAR CON LOCALSTORAGE
    sendMessageLocal(ticketId, message, senderType) {
        try {
            const currentUser = getCurrentUser();
            if (!currentUser) {
                throw new Error('Usuario no autenticado');
            }

            const storageData = localStorage.getItem('allSafeData');
            const data = storageData ? JSON.parse(storageData) : { messages: [] };
            
            const newMessage = {
                id: this.generateId(),
                ticketId: parseInt(ticketId),
                sender: senderType,
                senderId: currentUser.id,
                senderName: currentUser.name,
                content: message.trim(),
                timestamp: Date.now(),
                source: 'localStorage'
            };

            if (!data.messages) data.messages = [];
            data.messages.push(newMessage);
            data.lastUpdate = Date.now();
            
            localStorage.setItem('allSafeData', JSON.stringify(data));
            this.triggerStorageEvent();
            
            console.log('✅ Mensaje guardado en localStorage');
            showNotification('Mensaje enviado (modo local)', 'info');
            return newMessage;
            
        } catch (error) {
            console.error('❌ Error crítico con localStorage:', error.message);
            showNotification('Error enviando mensaje', 'error');
            return null;
        }
    }

    // 👂 ESCUCHAR MENSAJES - VERSIÓN CORREGIDA
    listenToMessages(ticketId, callback) {
        console.log('🎯 listenToMessages llamado para ticket:', ticketId);
        
        // Validación más robusta
        if (!ticketId || ticketId === 'undefined' || ticketId === 'null') {
            console.warn('⚠️ Ticket ID inválido:', ticketId);
            return () => {}; // Función de cleanup vacía
        }

        const numericTicketId = parseInt(ticketId);
        if (isNaN(numericTicketId)) {
            console.error('❌ Ticket ID no es numérico:', ticketId);
            return () => {};
        }

        console.log('🔍 Buscando mensajes para ticket:', numericTicketId);

        // Usar Firebase si está disponible
        if (this.isFirebaseInitialized && this.database) {
            console.log('🔥 Usando Firebase para escuchar mensajes');
            return this.setupFirebaseListener(numericTicketId, callback);
        } else {
            console.log('🔄 Usando localStorage para escuchar mensajes');
            return this.setupLocalStorageListener(numericTicketId, callback);
        }
    }

    // 👂 CONFIGURAR LISTENER DE FIREBASE - VERSIÓN MEJORADA
    setupFirebaseListener(ticketId, callback) {
        try {
            console.log('🔥 Configurando listener Firebase para ticket:', ticketId);
            
            const messagesRef = this.database.ref(`chats/${ticketId}/messages`);
            
            console.log('📡 Referencia de Firebase:', messagesRef.toString());

            const onMessageReceived = (snapshot) => {
                try {
                    const messages = [];
                    snapshot.forEach((childSnapshot) => {
                        const message = childSnapshot.val();
                        console.log('📥 Mensaje recibido de Firebase:', message);
                        messages.push(message);
                    });
                    
                    // Ordenar por timestamp
                    messages.sort((a, b) => a.timestamp - b.timestamp);
                    console.log(`✅ ${messages.length} mensajes procesados de Firebase`);
                    
                    // Llamar al callback con los mensajes
                    callback(messages);
                    
                } catch (error) {
                    console.error('❌ Error procesando mensajes de Firebase:', error);
                }
            };

            // Escuchar cambios
            messagesRef.on('value', onMessageReceived);
            
            // También escuchar nuevos mensajes individualmente
            messagesRef.on('child_added', (snapshot) => {
                console.log('🆕 Nuevo mensaje agregado en Firebase:', snapshot.val());
            });

            console.log('✅ Listener Firebase configurado correctamente');
            
            // Retornar función para limpiar el listener
            return () => {
                console.log('🧹 Limpiando listener Firebase para ticket:', ticketId);
                messagesRef.off('value', onMessageReceived);
            };
            
        } catch (error) {
            console.error('❌ Error crítico configurando listener Firebase:', error);
            return this.setupLocalStorageListener(ticketId, callback);
        }
    }

    // 👂 CONFIGURAR LISTENER DE LOCALSTORAGE
    setupLocalStorageListener(ticketId, callback) {
        console.log('🔄 Configurando listener localStorage para ticket:', ticketId);
        
        const initialMessages = this.getMessages(ticketId);
        callback(initialMessages);
        
        const intervalId = setInterval(() => {
            const currentMessages = this.getMessages(ticketId);
            callback(currentMessages);
        }, 2000);

        return () => {
            console.log('🧹 Limpiando listener localStorage para ticket:', ticketId);
            clearInterval(intervalId);
        };
    }

    // 📩 OBTENER MENSAJES DE LOCALSTORAGE
    getMessages(ticketId) {
        try {
            const storageData = localStorage.getItem('allSafeData');
            if (!storageData) return [];
            
            const data = JSON.parse(storageData);
            const messages = data.messages || [];
            
            return messages
                .filter(msg => msg.ticketId === parseInt(ticketId))
                .sort((a, b) => a.timestamp - b.timestamp);
                
        } catch (error) {
            console.error('❌ Error obteniendo mensajes:', error.message);
            return [];
        }
    }

    // 👥 OBTENER TICKETS DE USUARIO
    getUserTickets(userId, userType) {
        console.log('📋 Obteniendo tickets para:', { userId, userType });
        
        if (this.isFirebaseInitialized && this.database) {
            return this.getUserTicketsLocal(userId, userType);
        } else {
            return this.getUserTicketsLocal(userId, userType);
        }
    }

    // 👥 OBTENER TICKETS DE LOCALSTORAGE
    getUserTicketsLocal(userId, userType) {
        try {
            const data = JSON.parse(localStorage.getItem('allSafeData') || '{}');
            const tickets = data.tickets || [];
            
            if (userType === 'client') {
                return tickets.filter(ticket => ticket.clientId === parseInt(userId));
            } else if (userType === 'technician') {
                return tickets.filter(ticket => 
                    ticket.technicianId === parseInt(userId) || 
                    (ticket.technicianId === null && userType === 'technician')
                );
            }
            
            return tickets;
        } catch (error) {
            console.error('❌ Error obteniendo tickets:', error.message);
            return [];
        }
    }

    // 📅 CREAR CITA
    createAppointment(appointmentData) {
        console.log('📅 Creando cita:', appointmentData);
        
        if (this.isFirebaseInitialized && this.database) {
            return this.createAppointmentFirebase(appointmentData);
        } else {
            return this.createAppointmentLocal(appointmentData);
        }
    }

    // 📅 CREAR CITA EN FIREBASE
    async createAppointmentFirebase(appointmentData) {
        try {
            const appointmentsRef = this.database.ref('appointments');
            const newAppointmentRef = appointmentsRef.push();
            
            const appointmentWithId = {
                id: newAppointmentRef.key,
                ...appointmentData,
                createdAt: Date.now()
            };
            
            await newAppointmentRef.set(appointmentWithId);
            console.log('✅ Cita creada en Firebase');
            return appointmentWithId;
            
        } catch (error) {
            console.error('❌ Error creando cita en Firebase:', error.message);
            return this.createAppointmentLocal(appointmentData);
        }
    }

    // 📅 CREAR CITA EN LOCALSTORAGE
    createAppointmentLocal(appointmentData) {
        try {
            const data = JSON.parse(localStorage.getItem('allSafeData') || '{}');
            
            const newAppointment = {
                id: Date.now(),
                ...appointmentData,
                createdAt: Date.now()
            };

            if (!data.appointments) data.appointments = [];
            data.appointments.push(newAppointment);
            data.lastUpdate = Date.now();
            
            localStorage.setItem('allSafeData', JSON.stringify(data));
            this.triggerStorageEvent();
            
            console.log('✅ Cita creada en localStorage');
            return newAppointment;
            
        } catch (error) {
            console.error('❌ Error creando cita:', error.message);
            throw error;
        }
    }

    // 🎫 OBTENER TICKET POR ID
    getTicket(ticketId) {
        try {
            const data = JSON.parse(localStorage.getItem('allSafeData') || '{}');
            const tickets = data.tickets || [];
            return tickets.find(ticket => ticket.id === parseInt(ticketId));
        } catch (error) {
            console.error('❌ Error obteniendo ticket:', error.message);
            return null;
        }
    }

    // 🔄 ACTUALIZAR ESTADO DE TICKET
    updateTicketStatus(ticketId, status, technicianId = null) {
        console.log('🔄 Actualizando estado de ticket:', { ticketId, status, technicianId });
        
        if (this.isFirebaseInitialized && this.database) {
            return this.updateTicketStatusFirebase(ticketId, status, technicianId);
        } else {
            return this.updateTicketStatusLocal(ticketId, status, technicianId);
        }
    }

    // 🔄 ACTUALIZAR TICKET EN FIREBASE
    async updateTicketStatusFirebase(ticketId, status, technicianId = null) {
        try {
            const ticketRef = this.database.ref(`tickets/${ticketId}`);
            const updates = {
                status: status,
                updatedAt: Date.now()
            };
            
            if (technicianId !== null) {
                updates.technicianId = parseInt(technicianId);
            }
            
            await ticketRef.update(updates);
            console.log('✅ Ticket actualizado en Firebase');
            return true;
            
        } catch (error) {
            console.error('❌ Error actualizando ticket en Firebase:', error.message);
            return this.updateTicketStatusLocal(ticketId, status, technicianId);
        }
    }

    // 🔄 ACTUALIZAR TICKET EN LOCALSTORAGE
    updateTicketStatusLocal(ticketId, status, technicianId = null) {
        try {
            const data = JSON.parse(localStorage.getItem('allSafeData') || '{}');
            const tickets = data.tickets || [];
            const ticketIndex = tickets.findIndex(t => t.id === parseInt(ticketId));
            
            if (ticketIndex !== -1) {
                tickets[ticketIndex].status = status;
                tickets[ticketIndex].updatedAt = Date.now();
                
                if (technicianId !== null) {
                    tickets[ticketIndex].technicianId = parseInt(technicianId);
                }
                
                data.lastUpdate = Date.now();
                localStorage.setItem('allSafeData', JSON.stringify(data));
                this.triggerStorageEvent();
                
                console.log('✅ Ticket actualizado en localStorage');
                return true;
            }
            
            console.error('❌ Ticket no encontrado:', ticketId);
            return false;
            
        } catch (error) {
            console.error('❌ Error actualizando ticket:', error.message);
            return false;
        }
    }

    // 🆔 GENERAR ID ÚNICO
    generateId() {
        return Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    // 🔄 SISTEMA DE POLLING
    startPolling() {
        console.log('🔄 Iniciando sistema de polling...');
        this.pollingInterval = setInterval(() => {
            this.checkForLocalStorageUpdates();
        }, 2000);
    }

    checkForLocalStorageUpdates() {
        if (this.listeners['dataChange'] && this.listeners['dataChange'].length > 0) {
            const data = JSON.parse(localStorage.getItem('allSafeData') || '{}');
            this.listeners['dataChange'].forEach(callback => {
                try {
                    callback(data);
                } catch (error) {
                    console.error('Error en listener dataChange:', error.message);
                }
            });
        }
    }

    // 🎯 DISPARAR EVENTO DE STORAGE
    triggerStorageEvent() {
        try {
            const event = new Event('allSafeDataChanged');
            window.dispatchEvent(event);
        } catch (error) {
            console.error('Error disparando evento storage:', error.message);
        }
    }

    // 📞 REGISTRAR LISTENERS
    on(event, callback) {
        if (!this.listeners[event]) {
            this.listeners[event] = [];
        }
        this.listeners[event].push(callback);
    }

// 🧹 LIMPIAR RECURSOS
destroy() {
    // Ejecutar funciones de limpieza almacenadas en messagesListeners
    Object.values(this.messagesListeners).forEach(cleanup => {
        try {
            if (typeof cleanup === 'function') {
                cleanup();
            } else if (cleanup && typeof cleanup.off === 'function') {
                cleanup.off();
            }
        } catch (err) {
            console.error('Error limpiando listener de mensajes:', err);
        }
    });
    this.messagesListeners = {};

    // Detener polling si está activo
    if (this.pollingInterval) {
        clearInterval(this.pollingInterval);
        this.pollingInterval = null;
    }

    // Limpiar listeners genéricos
    this.listeners = {};

    // Intentar remover un manejador global de evento si fue registrado anteriormente
    try {
        if (this._storageEventHandler) {
            window.removeEventListener('allSafeDataChanged', this._storageEventHandler);
            this._storageEventHandler = null;
        }
    } catch (err) {
        // noop
    }

    console.log('🧹 RealTimeCommunication destruido y listeners limpiados');
}
}

// Función simulada para obtener el usuario actual
function getCurrentUser() {
    return { id: 1, name: 'Usuario de Prueba' };
}

// Función simulada para mostrar notificaciones
function showNotification(message, type) {
    console.log(`🔔 [${type.toUpperCase()}] ${message}`);
}
// ✅ FUNCIÓN MEJORADA PARA ACEPTAR TICKET
window.acceptTicket = function(ticketId) {
    console.log('🎯 acceptTicket llamado:', ticketId);
    
    const currentUser = getCurrentUser();
    if (!currentUser) {
        showNotification('Error: No estás autenticado', 'error');
        return;
    }

    realTimeComm.updateTicketStatus(ticketId, 'assigned', currentUser.id)
        .then((success) => {
            if (success) {
                console.log('✅ Ticket aceptado exitosamente');
                showNotification('Ticket aceptado correctamente', 'success');
                // Recargar la lista de tickets
                loadTechnicianTickets();
            } else {
                console.error('❌ Error al aceptar ticket');
                showNotification('Error al aceptar ticket', 'error');
            }
        })
        .catch((error) => {
            console.error('❌ Error en acceptTicket:', error);
            showNotification('Error de conexión', 'error');
        });
};

// ✅ FUNCIÓN MEJORADA PARA COMPLETAR TICKET
window.completeTicket = function(ticketId) {
    console.log('🎯 completeTicket llamado:', ticketId);
    
    const ticket = realTimeComm.getTicket(ticketId);
    if (!ticket) {
        showNotification('Error: Ticket no encontrado', 'error');
        return;
    }

    // Primero actualizar el estado del ticket
    realTimeComm.updateTicketStatus(ticketId, 'completed')
        .then((success) => {
            if (success) {
                console.log('✅ Estado del ticket actualizado a "completed"');
                
                // Luego crear el servicio completado
                const data = JSON.parse(localStorage.getItem('allSafeData') || '{}');
                const newService = {
                    id: Date.now(),
                    clientId: ticket.clientId,
                    technicianId: getCurrentUserId(),
                    type: ticket.subject || 'Servicio técnico',
                    date: new Date().toISOString().split('T')[0],
                    status: 'completed',
                    rating: null,
                    description: ticket.description || 'Servicio completado'
                };

                if (!data.services) data.services = [];
                data.services.push(newService);
                data.lastUpdate = Date.now();
                
                localStorage.setItem('allSafeData', JSON.stringify(data));
                
                console.log('✅ Servicio creado exitosamente');
                showNotification('Ticket marcado como completado', 'success');
                
                // Recargar datos
                loadTechnicianTickets();
                loadTechnicianStats();
                loadTechServiceHistory();
                
            } else {
                console.error('❌ Error al actualizar estado del ticket');
                showNotification('Error al completar ticket', 'error');
            }
        })
        .catch((error) => {
            console.error('❌ Error en completeTicket:', error);
            showNotification('Error de conexión', 'error');
        });
};
// Exportar la clase para uso en otros módulos
export default RealTimeCommunication;

