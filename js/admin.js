// js/admin.js
// Panel administrador para leer, actualizar y eliminar reservas.

import { auth, db } from "./firebase.js";
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.4/firebase-auth.js";
import {
  collection,
  getDocs,
  query,
  orderBy,
  doc,
  updateDoc,
  deleteDoc
} from "https://www.gstatic.com/firebasejs/10.12.4/firebase-firestore.js";

let reservasAdmin = [];

export function inicializarAdmin() {
  const loginForm = document.getElementById("adminLoginForm");
  const logoutBtn = document.getElementById("adminLogout");

  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("adminEmail")?.value;
      const password = document.getElementById("adminPassword")?.value;

      try {
        await signInWithEmailAndPassword(auth, email, password);
      } catch (error) {
        console.error(error);
        alert("No se pudo iniciar sesión. Revisa correo y contraseña.");
      }
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      await signOut(auth);
    });
  }

  onAuthStateChanged(auth, async (user) => {
    const loginBox = document.getElementById("adminLoginBox");
    const panelBox = document.getElementById("adminPanelBox");

    if (user) {
      if (loginBox) loginBox.style.display = "none";
      if (panelBox) panelBox.style.display = "block";
      await cargarReservasAdmin();
    } else {
      if (loginBox) loginBox.style.display = "block";
      if (panelBox) panelBox.style.display = "none";
    }
  });
}

export async function cargarReservasAdmin() {
  const tabla = document.getElementById("tablaReservas");
  if (!tabla) return;

  tabla.innerHTML = `<tr><td colspan="8">Cargando reservas...</td></tr>`;

  try {
    const q = query(collection(db, "reservas"), orderBy("fecha", "desc"));
    const snapshot = await getDocs(q);

    reservasAdmin = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    pintarReservas(reservasAdmin);
  } catch (error) {
    console.error(error);
    tabla.innerHTML = `<tr><td colspan="8">Error al cargar reservas. Revisa reglas de Firestore.</td></tr>`;
  }
}

export function pintarReservas(reservas) {
  const tabla = document.getElementById("tablaReservas");
  if (!tabla) return;

  if (!reservas.length) {
    tabla.innerHTML = `<tr><td colspan="8">No hay reservas todavía.</td></tr>`;
    return;
  }

  tabla.innerHTML = reservas.map(r => {
    const telefonoLimpio = String(r.telefono || "").replace(/\D/g, "");
    const textoWhatsApp = encodeURIComponent(`Hola ${r.nombre}. Tu sesión de ${r.paquete} para el día ${r.fecha} a las ${r.hora} ha sido confirmada. Street Studio.`);

    return `
      <tr>
        <td>${r.nombre || "-"}</td>
        <td>${r.telefono || "-"}</td>
        <td>${r.paquete || "-"}</td>
        <td>${r.fecha || "-"}</td>
        <td>${r.hora || "-"}</td>
        <td>$${r.precio || 0}</td>
        <td>${r.estado || "Pendiente"}</td>
        <td>
          <button onclick="confirmarReserva('${r.id}')">Confirmar</button>
          <button onclick="cancelarReserva('${r.id}')">Cancelar</button>
          <button onclick="eliminarReserva('${r.id}')">Eliminar</button>
          <a target="_blank" href="https://wa.me/52${telefonoLimpio}?text=${textoWhatsApp}">WhatsApp</a>
        </td>
      </tr>
    `;
  }).join("");
}

export async function cambiarEstadoReserva(id, estado) {
  await updateDoc(doc(db, "reservas", id), { estado });
  await cargarReservasAdmin();
}

export async function eliminarReservaPorId(id) {
  const seguro = confirm("¿Seguro que quieres eliminar esta reserva?");
  if (!seguro) return;

  await deleteDoc(doc(db, "reservas", id));
  await cargarReservasAdmin();
}

export function exportarCSV() {
  if (!reservasAdmin.length) {
    alert("No hay reservas para exportar.");
    return;
  }

  const encabezados = ["Nombre", "Telefono", "Paquete", "Fecha", "Hora", "Precio", "Estado"];
  const filas = reservasAdmin.map(r => [
    r.nombre,
    r.telefono,
    r.paquete,
    r.fecha,
    r.hora,
    r.precio,
    r.estado
  ]);

  const csv = [encabezados, ...filas]
    .map(fila => fila.map(valor => `"${String(valor ?? "").replaceAll('"', '""')}"`).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "reservas_street_studio.csv";
  a.click();
  URL.revokeObjectURL(url);
}

window.confirmarReserva = (id) => cambiarEstadoReserva(id, "Confirmada");
window.cancelarReserva = (id) => cambiarEstadoReserva(id, "Cancelada");
window.eliminarReserva = (id) => eliminarReservaPorId(id);
window.exportarCSV = exportarCSV;
