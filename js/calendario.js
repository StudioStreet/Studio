// js/calendario.js
// Controla fecha, horarios disponibles y bloqueo de horarios ocupados.

import { horariosDisponibles, obtenerHorariosOcupados } from "./reservas.js";

export async function cargarHorariosParaFecha(fecha, selectHoraId = "hora") {
  const selectHora = document.getElementById(selectHoraId);
  if (!selectHora) return;

  selectHora.innerHTML = `<option value="">Cargando horarios...</option>`;

  const ocupados = await obtenerHorariosOcupados(fecha);

  selectHora.innerHTML = `<option value="">Selecciona un horario</option>`;

  horariosDisponibles.forEach(hora => {
    const option = document.createElement("option");
    option.value = hora;
    option.textContent = ocupados.includes(hora) ? `${hora} - Ocupado` : hora;
    option.disabled = ocupados.includes(hora);
    selectHora.appendChild(option);
  });
}

export function inicializarCalendario(fechaInputId = "fecha", horaSelectId = "hora") {
  const fechaInput = document.getElementById(fechaInputId);
  if (!fechaInput) return;

  const hoy = new Date();
  hoy.setMinutes(hoy.getMinutes() - hoy.getTimezoneOffset());
  fechaInput.min = hoy.toISOString().split("T")[0];

  fechaInput.addEventListener("change", async () => {
    await cargarHorariosParaFecha(fechaInput.value, horaSelectId);
  });
}
