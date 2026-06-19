// js/reservas.js
// Guarda reservas en Firestore.
// Colección usada: reservas

import { db } from "./firebase.js";
import {
  collection,
  addDoc,
  serverTimestamp,
  query,
  where,
  getDocs
} from "https://www.gstatic.com/firebasejs/10.12.4/firebase-firestore.js";

export const paquetesStreetStudio = [
  { id: 1, nombre: "RETRATO CALLEJERO", categoria: "Retrato", precio: 1500 },
  { id: 2, nombre: "NEÓN NOCTURNO", categoria: "Editorial", precio: 2800 },
  { id: 3, nombre: "BODA INDUSTRIAL", categoria: "Bodas", precio: 12000 },
  { id: 4, nombre: "PRODUCTO URBANO", categoria: "Comercial", precio: 3500 },
  { id: 5, nombre: "ESTUDIO MINIMALISTA", categoria: "Retrato", precio: 1200 },
  { id: 6, nombre: "BANDA Y ARTE", categoria: "Editorial", precio: 4000 },
  { id: 7, nombre: "VIDEOCLIP URBANO", categoria: "Video", precio: 8000 }
];

export const horariosDisponibles = ["10:00", "12:00", "14:00", "16:00", "18:00"];

export function obtenerPaquetePorId(id) {
  return paquetesStreetStudio.find(p => Number(p.id) === Number(id));
}

export async function guardarReserva({ nombre, telefono, paqueteId, fecha, hora }) {
  const paquete = obtenerPaquetePorId(paqueteId);

  if (!nombre || !telefono || !paquete || !fecha || !hora) {
    throw new Error("Faltan datos para guardar la reserva.");
  }

  const ocupada = await horarioEstaOcupado(fecha, hora);
  if (ocupada) {
    throw new Error("Ese horario ya está ocupado. Selecciona otro.");
  }

  const docRef = await addDoc(collection(db, "reservas"), {
    nombre: nombre.trim(),
    telefono: telefono.trim(),
    paqueteId: paquete.id,
    paquete: paquete.nombre,
    categoria: paquete.categoria,
    precio: paquete.precio,
    fecha,
    hora,
    estado: "Pendiente",
    fechaRegistro: serverTimestamp()
  });

  return docRef.id;
}

export async function obtenerHorariosOcupados(fecha) {
  if (!fecha) return [];

  const q = query(collection(db, "reservas"), where("fecha", "==", fecha));
  const snapshot = await getDocs(q);

  return snapshot.docs
    .map(doc => doc.data())
    .filter(reserva => reserva.estado !== "Cancelada")
    .map(reserva => reserva.hora);
}

export async function horarioEstaOcupado(fecha, hora) {
  const ocupados = await obtenerHorariosOcupados(fecha);
  return ocupados.includes(hora);
}

// Función opcional para conectar rápido con un formulario existente.
// Tu formulario debe tener estos IDs:
// reservaForm, nombre, telefono, paquete, fecha, hora, precio
export function conectarFormularioReserva() {
  const form = document.getElementById("reservaForm");
  if (!form) return;

  const paqueteSelect = document.getElementById("paquete");
  const precioInput = document.getElementById("precio");

  if (paqueteSelect) {
    paqueteSelect.innerHTML = paquetesStreetStudio
      .map(p => `<option value="${p.id}">${p.nombre} - $${p.precio}</option>`)
      .join("");

    paqueteSelect.addEventListener("change", () => {
      const paquete = obtenerPaquetePorId(paqueteSelect.value);
      if (precioInput && paquete) precioInput.value = paquete.precio;
    });

    const paqueteInicial = obtenerPaquetePorId(paqueteSelect.value || 1);
    if (precioInput && paqueteInicial) precioInput.value = paqueteInicial.precio;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const boton = form.querySelector("button[type='submit']");
    if (boton) {
      boton.disabled = true;
      boton.textContent = "Guardando...";
    }

    try {
      await guardarReserva({
        nombre: document.getElementById("nombre")?.value,
        telefono: document.getElementById("telefono")?.value,
        paqueteId: document.getElementById("paquete")?.value,
        fecha: document.getElementById("fecha")?.value,
        hora: document.getElementById("hora")?.value
      });

      form.reset();
      alert("Gracias por registrarte. Te contactaremos.");
    } catch (error) {
      console.error(error);
      alert(error.message || "No se pudo guardar la reserva.");
    } finally {
      if (boton) {
        boton.disabled = false;
        boton.textContent = "Finalizar registro";
      }
    }
  });
}
