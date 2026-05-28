// server.js — servidor SOAP de la agenda
// server.js — Servidor SOAP de la Agenda de Contactos
const express = require('express');
const soap    = require('soap');
const fs      = require('fs');
const path    = require('path');
const cors    = require('cors'); // permite peticiones desde el navegador

const app = express();

// Habilitar CORS para todas las rutas.
// Sin esto el navegador bloquearía las peticiones del index.html al servidor.
app.use(cors());

// ── Almacen en memoria ──────────────────────────────────────────────
// Los contactos se guardan en este arreglo mientras el servidor corra.
// Cada elemento es un objeto con los cuatro campos del contacto.
const contactos = [];

// ── Implementacion del servicio ─────────────────────────────────────
const servicioAgenda = {
  Agenda: {       // coincide con <service name='Agenda'>
    AgendaPort: { // coincide con <port name='AgendaPort'>

        // ── Operacion 1: AgregarContacto ───────────────────────────
        // Recibe los cuatro campos del contacto y lo agrega al arreglo.
        AgregarContacto: async function(args) {
            // Validar que todos los campos lleguen con contenido
            if (!args.nombre || !args.apellidos || !args.telefono || !args.correo) {
                throw {
                    Fault: {
                    faultcode:   'Client',
                    faultstring: 'Todos los campos son obligatorios: nombre, apellidos, teléfono y correo',
                }
            };
        }

        // Validar que el teléfono no esté ya registrado
        const existe = contactos.find(c => c.telefono === args.telefono);
        if (existe) {
            throw {
                Fault: {
                    faultcode:   'Client',
                    faultstring: 'Ya existe un contacto con el teléfono ' + args.telefono,
                }
            };
        }

        // Agregar el contacto al arreglo
        contactos.push({
            nombre:    args.nombre,
            apellidos: args.apellidos,
            telefono:  args.telefono,
            correo:    args.correo,
        });

        console.log('Contacto agregado:', args.nombre, args.apellidos);

        // Devolver mensaje de confirmacion
        // La clave 'resultado' coincide con el elemento en AgregarContactoResponse del WSDL
        return { resultado: 'Contacto agregado correctamente' };
    },

    // ── Operacion 2: ObtenerContactos ──────────────────────────
    // No recibe parametros. Devuelve todos los contactos como JSON.
    ObtenerContactos: async function(args) {
        console.log('Solicitud de lista de contactos. Total:', contactos.length);

        // JSON.stringify convierte el arreglo a texto para poder enviarlo
        // en el campo 'contactos' de tipo xsd:string definido en el WSDL.
        // El cliente debera usar JSON.parse para convertirlo de vuelta a arreglo.
        return { contactos: JSON.stringify(contactos) };
    },

    // ── Operacion 3: BuscarContacto ────────────────────────────
    // Recibe un numero de teléfono y busca el contacto correspondiente.
    BuscarContacto: async function(args) {
        if (!args.telefono) {
            throw {
                Fault: {
                    faultcode:   'Client',
                    faultstring: 'El campo teléfono es obligatorio para la busqueda',
                }
            };
        }

        // Array.find devuelve el primer elemento que cumpla la condicion,
        // o undefined si no encuentra ninguno.
        const contacto = contactos.find(c => c.telefono === args.telefono);
        if (!contacto) {
            throw {
                Fault: {
                    faultcode:   'Client',
                    faultstring: 'No se encontro ningun contacto con el teléfono ' + args.telefono,
                }
            };
        }

        console.log('Contacto encontrado:', contacto.nombre);

        // Devolver los cuatro campos del contacto encontrado.
        // Las claves coinciden con los elementos de BuscarContactoResponse del WSDL.
        return {
                nombre:    contacto.nombre,
                apellidos: contacto.apellidos,
                telefono:  contacto.telefono,
                correo:    contacto.correo,
            };
        }

        }
    }
};

// ── Inicio del servidor ─────────────────────────────────────────────
async function iniciar() {
    const rutaWsdl = path.join(__dirname, 'wsdl', 'agenda.wsdl');
    const wsdl     = fs.readFileSync(rutaWsdl, 'utf8');
    const PUERTO   = 3000;

    app.listen(PUERTO, () => {
        console.log('Servidor corriendo en puerto', PUERTO);
        soap.listen(app, '/agenda', servicioAgenda, wsdl, () => {
            console.log('Servicio SOAP listo');
            console.log('WSDL: http://localhost:3000/agenda?wsdl');
        });
    });
}

iniciar();