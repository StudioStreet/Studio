// Street Studio - Sistema de reservas con Firebase
// Archivo principal: conecta Firebase, guarda reservas y administra panel.

    /***************************************************************
     * 1. CONFIGURACIÓN FIREBASE
     * -------------------------------------------------------------
     * Pega aquí la configuración que te da Firebase:
     * Firebase Console > Configuración del proyecto > General > App web
     ***************************************************************/

    import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-app.js";
    import {
      getFirestore,
      collection,
      addDoc,
      getDocs,
      doc,
      updateDoc,
      deleteDoc,
      query,
      orderBy,
      where,
      serverTimestamp
    } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-firestore.js";
    import {
      getAuth,
      signInWithEmailAndPassword,
      signOut,
      onAuthStateChanged
    } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-auth.js";

    const firebaseConfig = {
      apiKey: "AIzaSyDr9eoKlE0hy6hJaztTgDtQ5LZQwoPoytY",
      authDomain: "street-studio-f99e2.firebaseapp.com",
      projectId: "street-studio-f99e2",
      storageBucket: "street-studio-f99e2.firebasestorage.app",
      messagingSenderId: "295963638097",
      appId: "1:295963638097:web:1d3e79975285770ff0bb70"
    };

    let appFirebase = null;
    let db = null;
    let auth = null;
    let firebaseReady = false;
    let currentUser = null;

    try {
      appFirebase = initializeApp(firebaseConfig);
      db = getFirestore(appFirebase);
      auth = getAuth(appFirebase);
      firebaseReady = !firebaseConfig.apiKey.includes("PEGA_AQUI");

      if (auth) {
        onAuthStateChanged(auth, (user) => {
          currentUser = user;
          if (window.currentPage === 'admin') renderAdmin(document.getElementById('app'));
        });
      }
    } catch (error) {
      console.error("Error Firebase:", error);
    }

    /***************************************************************
     * 2. DATOS DE SERVICIOS
     ***************************************************************/
    const services = [
      {
        id: 1,
        title: "RETRATO CALLEJERO",
        category: "Retrato",
        price: 1500,
        image: "images/callejero.jpeg",
        description: "Sesión cruda y auténtica en el corazón de la ciudad. Capturamos tu espíritu en los rincones más icónicos.",
        features: ["2 horas de sesión", "3 locaciones urbanas", "20 fotos editadas", "Cambios ilimitados"],
        rating: 4.9
      },
      {
        id: 2,
        title: "NEÓN NOCTURNO",
        category: "Editorial",
        price: 2800,
        image: "images/neon.jpg",
        description: "Estilo cyberpunk y cinematográfico aprovechando neones, reflejos y luces nocturnas.",
        features: ["3 horas nocturnas", "Luces LED portátiles", "15 fotos high-end", "Video corto para redes"],
        rating: 5.0
      },
      {
        id: 3,
        title: "BODA INDUSTRIAL",
        category: "Bodas",
        price: 12000,
        image: "https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8?auto=format&fit=crop&q=80&w=1000",
        description: "Cobertura documental, moderna y artística para bodas con una estética alternativa.",
        features: ["Cobertura 8 horas", "2 fotógrafos", "400+ fotos editadas", "Álbum de cuero"],
        rating: 4.8
      },
      {
        id: 4,
        title: "PRODUCTO URBANO",
        category: "Comercial",
        price: 3500,
        image: "images/producto2.jpeg",
        description: "Fotografía de producto en contexto real. Ideal para marcas de ropa, calzado o accesorios street.",
        features: ["Media jornada", "50 fotos e-commerce", "Derechos comerciales", "Estilismo básico"],
        rating: 4.7
      },
      {
        id: 5,
        title: "ESTUDIO MINIMALISTA",
        category: "Retrato",
        price: 1200,
        image: "images/vampira3.jpeg",
        description: "Fondo de concreto, luz dura y contraste. Retratos de estudio con carácter fuerte.",
        features: ["1 hora en estudio", "10 fotos retocadas", "Entrega 48h", "Asesoría de poses"],
        rating: 4.8
      },
      {
        id: 6,
        title: "BANDA Y ARTE",
        category: "Editorial",
        price: 4000,
        image: "images/banda2.jpg",
        description: "Creamos la portada de tu próximo álbum o material de prensa con estilo rockstar, grunge o hip-hop.",
        features: ["Sesión conceptual", "Arte digital", "Formatos Spotify", "Licencia comercial"],
        rating: 5.0
      },
      {
        id: 7,
        title: "VIDEOCLIP URBANO",
        category: "Video",
        price: 8000,
        image: "images/alexsp.jpg",
        description: "Producción de video 4K para artistas musicales, marcas de ropa o influencers.",
        features: ["Jornada 4 horas", "Grabación 4K", "Edición y montaje", "Color grading", "Drone opcional"],
        rating: 5.0
      }
    ];

    const availableHours = ["10:00", "12:00", "14:00", "16:00", "18:00"];
    let currentFilter = 'Todos';
    let bookingState = {
      serviceId: 1,
      date: '',
      hour: '',
      occupiedHours: []
    };

    /***************************************************************
     * 3. UTILIDADES
     ***************************************************************/
    function money(value) {
      return Number(value || 0).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
    }

    function todayISO() {
      const d = new Date();
      d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
      return d.toISOString().slice(0, 10);
    }

    function showModal(title, message, type = 'info') {
      const modal = document.getElementById('modal');
      const color = type === 'success' ? 'text-green-400' : type === 'error' ? 'text-street-red' : 'text-street-blue';
      const icon = type === 'success' ? 'fa-circle-check' : type === 'error' ? 'fa-circle-xmark' : 'fa-circle-info';
      modal.innerHTML = `
        <div class="bg-zinc-900 border border-zinc-800 max-w-md w-full p-8 rounded-2xl shadow-2xl fade-in text-center">
          <i class="fa-solid ${icon} ${color} text-5xl mb-4"></i>
          <h3 class="text-2xl font-black text-white uppercase mb-4">${title}</h3>
          <p class="text-zinc-300 mb-6">${message}</p>
          <button onclick="closeModal()" class="bg-street-blue hover:bg-street-fuchsia text-white px-8 py-3 rounded-lg uppercase font-bold transition-all">Aceptar</button>
        </div>`;
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }

    window.closeModal = function() {
      const modal = document.getElementById('modal');
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      modal.innerHTML = '';
    };

    function firebaseWarningHTML() {
      if (firebaseReady) return '';
      return `
        <div class="max-w-4xl mx-auto mb-8 bg-street-red/20 border border-street-red/60 text-red-100 p-5 rounded-xl">
          <p class="font-bold uppercase mb-2"><i class="fa-solid fa-triangle-exclamation"></i> Firebase todavía no está configurado</p>
          <p class="text-sm">Pega tu <b>firebaseConfig</b> real en este archivo. Mientras diga <b>PEGA_AQUI</b>, no se podrán guardar ni leer reservas.</p>
        </div>`;
    }

    function imageTag(service) {
      return `<img src="${service.image}" alt="${service.title}" class="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500 transform group-hover:scale-105" onerror="this.src='https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&q=80&w=1000'">`;
    }

    /***************************************************************
     * 4. NAVEGACIÓN
     ***************************************************************/
    window.navigateTo = function(page, serviceId = null) {
      const app = document.getElementById('app');
      window.currentPage = page;
      app.innerHTML = '';
      window.scrollTo(0, 0);
      const mobileMenu = document.getElementById('mobile-menu');
      if (mobileMenu && !mobileMenu.classList.contains('hidden')) mobileMenu.classList.add('hidden');

      if (page === 'home') renderHome(app);
      else if (page === 'store') renderStore(app);
      else if (page === 'about') renderAbout(app);
      else if (page === 'contact') renderContact(app);
      else if (page === 'booking') renderBooking(app, serviceId);
      else if (page === 'admin') renderAdmin(app);
      else renderHome(app);
    };

    window.toggleMobileMenu = function() {
      document.getElementById('mobile-menu').classList.toggle('hidden');
    };

    /***************************************************************
     * 5. PÁGINAS PÚBLICAS
     ***************************************************************/
    function renderHome(container) {
      container.innerHTML = `
        <div class="relative min-h-[90vh] flex items-center justify-center overflow-hidden bg-street-dark fade-in">
          <div class="absolute inset-0 z-0 opacity-40 grayscale" style="background-image:url('https://images.unsplash.com/photo-1519702272213-90d14b4860b7?auto=format&fit=crop&q=80&w=2000'); background-size:cover; background-position:center;"></div>
          <div class="absolute inset-0 bg-gradient-to-t from-street-dark via-street-dark/60 to-transparent z-10"></div>
          <div class="relative z-20 text-center px-4 max-w-4xl">
            <h2 class="text-street-fuchsia font-bold tracking-[0.5em] mb-4 uppercase text-sm md:text-base animate-pulse">EST. 2026 — TU CIUDAD</h2>
            <h1 class="bubble-graffiti text-5xl md:text-7xl mb-8">Street Studio</h1>
            <p class="text-zinc-300 text-lg md:text-xl mb-10 max-w-2xl mx-auto font-light">Fotografía con carácter. Sin poses forzadas. Solo tú y la energía de la calle.</p>
            <div class="flex flex-col md:flex-row gap-4 justify-center">
              <button onclick="navigateTo('store')" class="bg-street-blue text-white px-8 py-4 font-black uppercase text-lg shadow-lg shadow-street-blue/40 hover:bg-street-fuchsia hover:shadow-street-fuchsia/40 transition-all transform hover:-translate-y-1">VER PAQUETES</button>
              <button onclick="navigateTo('booking')" class="border-2 border-street-fuchsia text-street-fuchsia px-8 py-4 font-black uppercase text-lg hover:bg-street-fuchsia hover:text-white transition-all">RESERVAR</button>
            </div>
          </div>
        </div>`;
    }

    function renderStore(container) {
      const categories = ['Todos', 'Retrato', 'Editorial', 'Bodas', 'Comercial', 'Video'];
      const filtered = currentFilter === 'Todos' ? services : services.filter(s => s.category === currentFilter);
      container.innerHTML = `
        <div class="bg-street-dark min-h-screen py-16 px-4 sm:px-6 lg:px-8 fade-in">
          <div class="max-w-7xl mx-auto">
            <div class="text-center mb-16">
              <h2 class="text-3xl md:text-5xl font-black text-white uppercase mb-4 text-shadow-street text-shadow-street-red">NUESTROS <span class="text-street-blue">SERVICIOS</span></h2>
              <div class="w-24 h-1 bg-street-fuchsia mx-auto shadow-lg shadow-street-fuchsia/50"></div>
            </div>

            <div class="relative flex flex-wrap justify-center gap-4 mb-12 p-2 bg-zinc-900 rounded-lg shadow-inner shadow-zinc-800">
              ${categories.map(cat => `
                <button onclick="setFilter('${cat}')" class="relative z-10 px-6 py-2 text-sm font-bold uppercase transition-all ${currentFilter === cat ? 'bg-street-fuchsia text-white shadow-md shadow-street-fuchsia/50' : 'bg-transparent text-zinc-400 hover:text-street-blue'} rounded-md">${cat}</button>
              `).join('')}
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              ${filtered.map(s => `
                <div class="group relative bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden shadow-lg hover:border-street-fuchsia transition-all duration-300 flex flex-col h-full">
                  <div class="relative h-64 overflow-hidden">
                    ${imageTag(s)}
                    <div class="absolute top-4 right-4 bg-street-red text-white px-3 py-1 text-xs font-bold uppercase z-20 rounded-sm">${s.category}</div>
                  </div>
                  <div class="p-6 flex-grow flex flex-col justify-between">
                    <div>
                      <h3 class="text-xl font-black text-white uppercase leading-tight mb-2 text-shadow-street text-shadow-street-blue">${s.title}</h3>
                      <p class="text-zinc-400 text-sm mb-4">${s.description}</p>
                    </div>
                    <div class="mt-4 pt-4 border-t border-zinc-800 flex items-center justify-between">
                      <span class="text-3xl font-black text-street-fuchsia">${money(s.price)}</span>
                      <button onclick="navigateTo('booking', ${s.id})" class="text-street-blue text-sm font-bold uppercase flex items-center gap-2 hover:text-street-fuchsia transition-colors">RESERVAR <i class="fa-solid fa-arrow-right"></i></button>
                    </div>
                  </div>
                </div>`).join('')}
            </div>
          </div>
        </div>`;
    }

    window.setFilter = function(cat) {
      currentFilter = cat;
      renderStore(document.getElementById('app'));
    };

    function renderAbout(container) {
      container.innerHTML = `
        <div class="bg-street-dark min-h-screen py-16 px-4 sm:px-6 lg:px-8 fade-in">
          <div class="max-w-5xl mx-auto">
            <div class="text-center mb-16">
              <h2 class="text-4xl md:text-6xl font-black text-white uppercase mb-4 text-shadow-street text-shadow-street-fuchsia">LA CREW <span class="text-street-blue">DETRÁS</span></h2>
              <p class="text-zinc-400 text-lg max-w-2xl mx-auto">No somos solo fotógrafos. Somos artistas, narradores y parte de la cultura.</p>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-12 items-center mb-20">
              <div class="w-full aspect-[4/5] bg-zinc-900 border border-zinc-800 shadow-lg relative overflow-hidden">
                <img src="images/nosotros.jpeg" class="w-full h-full object-cover opacity-70" onerror="this.src='https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&q=80&w=1000'" />
                <div class="absolute inset-0 bg-gradient-to-t from-street-dark to-transparent"></div>
                <div class="absolute bottom-4 left-4 text-white font-black text-3xl uppercase">El Ojo de la Calle</div>
              </div>
              <div class="text-zinc-300">
                <h3 class="text-3xl font-black text-white uppercase mb-4 text-shadow-street text-shadow-street-blue">QUIÉNES SOMOS</h3>
                <p class="text-lg font-light mb-4">Nacimos del asfalto. Street Studio es nuestra identidad: un colectivo de artistas visuales que encuentra belleza en lo crudo, lo real y lo no filtrado.</p>
                <p class="text-lg font-light mb-6">Empezamos con cámaras prestadas y una obsesión por documentar la vida urbana. Esa misma pasión impulsa cada proyecto.</p>
                <div class="flex gap-4"><span class="text-xs uppercase font-bold text-street-fuchsia border border-street-fuchsia px-3 py-1">Autenticidad</span><span class="text-xs uppercase font-bold text-street-blue border border-street-blue px-3 py-1">Creatividad</span></div>
              </div>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-12">
              <div class="bg-zinc-900 p-8 border border-zinc-800 shadow-xl"><h3 class="text-3xl font-black text-street-fuchsia uppercase mb-4">MISIÓN</h3><p class="text-zinc-300 text-lg font-light">Inmortalizar la cultura urbana, transformando momentos ordinarios en arte extraordinario.</p></div>
              <div class="bg-zinc-900 p-8 border border-zinc-800 shadow-xl"><h3 class="text-3xl font-black text-street-blue uppercase mb-4">VISIÓN</h3><p class="text-zinc-300 text-lg font-light">Ser referente de narrativa visual urbana, creando un legado visual que inspire a nuevas generaciones.</p></div>
            </div>
          </div>
        </div>`;
    }

    function renderContact(container) {
      container.innerHTML = `
        <div class="bg-street-dark min-h-screen py-20 px-6 fade-in">
          <div class="max-w-3xl mx-auto text-center">
            <h2 class="text-5xl md:text-6xl font-black text-white uppercase mb-12 text-shadow-street text-shadow-street-blue">Conecta con <span class="text-street-fuchsia">Street Studio</span></h2>
            <p class="text-zinc-300 text-lg mb-16 max-w-xl mx-auto font-light">Estamos listos para tu proyecto. Elige la red que prefieras y hablemos.</p>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-10">
              ${contactCard('fa-whatsapp', 'WhatsApp', 'Reserva al instante', 'https://wa.me/525648045296')}
              ${contactCard('fa-facebook-f', 'Facebook', 'Síguenos en redes', 'https://www.facebook.com/profile.php?id=61582050567570')}
              ${contactCard('fa-tiktok', 'TikTok', 'Contenido y backstage', 'https://www.tiktok.com/@street_studi0')}
            </div>
          </div>
        </div>`;
    }

    function contactCard(icon, title, text, url) {
      return `<a href="${url}" target="_blank" class="group bg-zinc-900 border border-zinc-800 p-8 rounded-2xl shadow-lg hover:shadow-street-fuchsia/50 transition-all flex flex-col items-center"><div class="w-20 h-20 flex items-center justify-center rounded-full bg-street-fuchsia/20 border border-street-fuchsia group-hover:bg-street-blue/20 group-hover:border-street-blue transition-all"><i class="fa-brands ${icon} text-street-fuchsia group-hover:text-street-blue text-5xl transition-all"></i></div><p class="mt-6 text-xl font-bold text-white uppercase tracking-wide group-hover:text-street-blue transition-all">${title}</p><p class="text-zinc-400 text-sm mt-2">${text}</p></a>`;
    }

    /***************************************************************
     * 6. SISTEMA DE RESERVAS
     ***************************************************************/
    async function renderBooking(container, serviceId = null) {
      if (serviceId) bookingState.serviceId = serviceId;
      const selectedService = services.find(s => s.id === Number(bookingState.serviceId)) || services[0];

      container.innerHTML = `
        <div class="bg-street-dark min-h-screen py-16 px-4 sm:px-6 lg:px-8 fade-in">
          ${firebaseWarningHTML()}
          <div class="max-w-6xl mx-auto">
            <div class="text-center mb-12">
              <h2 class="text-3xl md:text-5xl font-black text-white uppercase mb-4 text-shadow-street text-shadow-street-fuchsia">RESERVA TU <span class="text-street-blue">SESIÓN</span></h2>
              <p class="text-zinc-400">Elige paquete, fecha y horario. Al finalizar aparecerá el mensaje: “Te contactaremos”.</p>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-5 gap-8">
              <div class="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl">
                <h3 class="text-white font-black uppercase text-xl mb-6">Paquete seleccionado</h3>
                <select id="booking-service" class="w-full mb-6 px-4 py-3 bg-street-dark border border-zinc-800 rounded-lg text-zinc-200 focus:outline-none focus:border-street-blue">
                  ${services.map(s => `<option value="${s.id}" ${s.id === selectedService.id ? 'selected' : ''}>${s.title} - ${money(s.price)}</option>`).join('')}
                </select>
                <div class="relative h-60 rounded-xl overflow-hidden border border-zinc-800 mb-6">
                  <img src="${selectedService.image}" class="w-full h-full object-cover" onerror="this.src='https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&q=80&w=1000'">
                  <div class="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent"></div>
                  <div class="absolute bottom-4 left-4 right-4">
                    <p class="text-xs uppercase text-street-blue font-bold">${selectedService.category}</p>
                    <h4 class="text-white text-2xl font-black uppercase">${selectedService.title}</h4>
                  </div>
                </div>
                <p class="text-zinc-400 text-sm mb-4">${selectedService.description}</p>
                <div class="text-4xl font-black text-street-fuchsia mb-4">${money(selectedService.price)}</div>
                <ul class="space-y-2 text-sm text-zinc-400">
                  ${selectedService.features.map(f => `<li><i class="fa-solid fa-check text-street-blue mr-2"></i>${f}</li>`).join('')}
                </ul>
              </div>

              <div class="lg:col-span-3 bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl">
                <form id="booking-form" class="space-y-6">
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label class="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Nombre completo</label>
                      <div class="relative"><i class="fa-solid fa-user absolute top-4 left-3 text-zinc-500"></i><input id="client-name" type="text" required placeholder="Ej. Sarahi López" class="w-full pl-10 pr-4 py-3 bg-street-dark border border-zinc-800 rounded-lg text-zinc-200 focus:outline-none focus:border-street-blue"></div>
                    </div>
                    <div>
                      <label class="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Teléfono</label>
                      <div class="relative"><i class="fa-solid fa-phone absolute top-4 left-3 text-zinc-500"></i><input id="client-phone" type="tel" required placeholder="Ej. 5512345678" class="w-full pl-10 pr-4 py-3 bg-street-dark border border-zinc-800 rounded-lg text-zinc-200 focus:outline-none focus:border-street-blue"></div>
                    </div>
                  </div>

                  <div>
                    <label class="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Seleccionar día del calendario</label>
                    <input id="booking-date" type="date" min="${todayISO()}" required class="w-full px-4 py-3 bg-street-dark border border-zinc-800 rounded-lg text-zinc-200 focus:outline-none focus:border-street-fuchsia">
                  </div>

                  <div>
                    <label class="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-3">Horario disponible</label>
                    <div id="hours-container" class="grid grid-cols-2 md:grid-cols-5 gap-3">
                      ${availableHours.map(h => `<button type="button" onclick="selectHour('${h}')" data-hour="${h}" class="hour-btn border border-zinc-800 text-zinc-300 py-3 rounded-lg hover:border-street-blue hover:text-street-blue transition-all">${h}</button>`).join('')}
                    </div>
                    <p class="text-xs text-zinc-500 mt-3">Los horarios ocupados se bloquean automáticamente cuando la base de datos está conectada.</p>
                  </div>

                  <div class="bg-street-dark border border-zinc-800 rounded-xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                      <p class="text-xs uppercase text-zinc-500 font-bold">Total de la reserva</p>
                      <p id="booking-total" class="text-3xl font-black text-street-fuchsia">${money(selectedService.price)}</p>
                    </div>
                    <button id="booking-submit" type="submit" class="bg-street-blue hover:bg-street-fuchsia text-white px-8 py-4 rounded-lg uppercase font-black transition-all shadow-lg shadow-street-blue/30">Finalizar registro</button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>`;

      document.getElementById('booking-service').addEventListener('change', (e) => {
        bookingState.serviceId = Number(e.target.value);
        bookingState.hour = '';
        renderBooking(container, bookingState.serviceId);
      });

      document.getElementById('booking-date').addEventListener('change', async (e) => {
        bookingState.date = e.target.value;
        bookingState.hour = '';
        await loadOccupiedHours();
        refreshHourButtons();
      });

      document.getElementById('booking-form').addEventListener('submit', submitBooking);
      refreshHourButtons();
    }

    window.selectHour = function(hour) {
      if (bookingState.occupiedHours.includes(hour)) return;
      bookingState.hour = hour;
      refreshHourButtons();
    };

    function refreshHourButtons() {
      document.querySelectorAll('.hour-btn').forEach(btn => {
        const hour = btn.dataset.hour;
        btn.disabled = false;
        btn.className = "hour-btn border border-zinc-800 text-zinc-300 py-3 rounded-lg hover:border-street-blue hover:text-street-blue transition-all";
        if (bookingState.occupiedHours.includes(hour)) {
          btn.disabled = true;
          btn.className = "hour-btn border border-zinc-800 text-zinc-600 bg-zinc-950 py-3 rounded-lg line-through cursor-not-allowed";
          btn.innerHTML = `${hour} <i class="fa-solid fa-lock text-xs"></i>`;
        } else {
          btn.innerHTML = hour;
        }
        if (bookingState.hour === hour) {
          btn.className = "hour-btn border border-street-fuchsia bg-street-fuchsia text-white py-3 rounded-lg shadow-lg shadow-street-fuchsia/30";
        }
      });
    }

    async function loadOccupiedHours() {
      bookingState.occupiedHours = [];
      if (!firebaseReady || !bookingState.date) return;
      try {
        const q = query(collection(db, 'reservas'), where('fecha', '==', bookingState.date));
        const snap = await getDocs(q);
        bookingState.occupiedHours = snap.docs
          .map(d => d.data())
          .filter(r => r.estado !== 'Cancelada')
          .map(r => r.hora);
      } catch (error) {
        console.error(error);
        showModal('Error', 'No se pudieron revisar los horarios ocupados. Revisa Firebase y sus reglas.', 'error');
      }
    }

    async function submitBooking(e) {
      e.preventDefault();
      const button = document.getElementById('booking-submit');
      const nombre = document.getElementById('client-name').value.trim();
      const telefono = document.getElementById('client-phone').value.trim();
      const fecha = document.getElementById('booking-date').value;
      const service = services.find(s => s.id === Number(bookingState.serviceId));
      const hora = bookingState.hour;

      if (!nombre || !telefono || !fecha || !hora) {
        showModal('Faltan datos', 'Completa nombre, teléfono, fecha y horario.', 'error');
        return;
      }

      if (!firebaseReady) {
        showModal('Firebase no configurado', 'Pega tu firebaseConfig real para poder guardar la reserva en Firestore.', 'error');
        return;
      }

      button.disabled = true;
      button.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Guardando...';

      try {
        await addDoc(collection(db, 'reservas'), {
          nombre,
          telefono,
          servicioId: service.id,
          servicio: service.title,
          categoria: service.category,
          precio: service.price,
          fecha,
          hora,
          estado: 'Pendiente',
          fechaRegistro: serverTimestamp()
        });

        e.target.reset();
        bookingState.hour = '';
        bookingState.date = '';
        bookingState.occupiedHours = [];
        refreshHourButtons();
        showModal('Registro enviado', 'Gracias por registrarte. Te contactaremos a la brevedad para confirmar tu sesión.', 'success');
      } catch (error) {
        console.error(error);
        showModal('Error al guardar', 'No se pudo guardar la reserva. Revisa tu configuración de Firebase, Firestore y reglas de seguridad.', 'error');
      } finally {
        button.disabled = false;
        button.innerHTML = 'Finalizar registro';
      }
    }

    /***************************************************************
     * 7. PANEL ADMINISTRADOR
     ***************************************************************/
    function renderAdmin(container) {
      if (!firebaseReady) {
        container.innerHTML = `
          <div class="bg-street-dark min-h-screen py-16 px-4 fade-in">
            ${firebaseWarningHTML()}
            <div class="max-w-xl mx-auto bg-zinc-900 border border-zinc-800 rounded-2xl p-8 text-center">
              <h2 class="text-3xl font-black text-white uppercase mb-4">Panel Admin</h2>
              <p class="text-zinc-400 mb-6">Primero configura Firebase para usar el panel de administrador.</p>
              <button onclick="navigateTo('booking')" class="bg-street-blue hover:bg-street-fuchsia text-white px-8 py-3 rounded-lg uppercase font-bold">Ir a reservas</button>
            </div>
          </div>`;
        return;
      }

      if (!currentUser) renderAdminLogin(container);
      else renderAdminDashboard(container);
    }

    function renderAdminLogin(container) {
      container.innerHTML = `
        <div class="bg-street-dark min-h-screen py-16 px-4 fade-in">
          <div class="max-w-md mx-auto bg-zinc-900 border border-zinc-800 rounded-2xl p-8 shadow-xl">
            <div class="text-center mb-8">
              <h2 class="text-3xl font-black text-white uppercase mb-2">ADMIN</h2>
              <p class="text-zinc-400 text-sm">Entra con el correo y contraseña creados en Firebase Authentication.</p>
            </div>
            <form id="admin-login-form" class="space-y-5">
              <div>
                <label class="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Correo de administrador</label>
                <input id="admin-email" type="email" required placeholder="admin@streetstudio.com" class="w-full px-4 py-3 bg-street-dark border border-zinc-800 rounded-lg text-zinc-200 focus:outline-none focus:border-street-blue">
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Contraseña</label>
                <input id="admin-password" type="password" required placeholder="Contraseña" class="w-full px-4 py-3 bg-street-dark border border-zinc-800 rounded-lg text-zinc-200 focus:outline-none focus:border-street-fuchsia">
              </div>
              <button type="submit" class="w-full bg-street-blue hover:bg-street-fuchsia text-white px-8 py-4 rounded-lg uppercase font-black transition-all">Entrar</button>
            </form>
          </div>
        </div>`;

      document.getElementById('admin-login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('admin-email').value.trim();
        const password = document.getElementById('admin-password').value;
        try {
          await signInWithEmailAndPassword(auth, email, password);
          showModal('Acceso correcto', 'Bienvenida al panel de administración.', 'success');
          renderAdmin(document.getElementById('app'));
        } catch (error) {
          console.error(error);
          showModal('Acceso denegado', 'Correo o contraseña incorrectos. También revisa que Authentication esté activado en Firebase.', 'error');
        }
      });
    }

    async function renderAdminDashboard(container) {
      container.innerHTML = `
        <div class="bg-street-dark min-h-screen py-10 px-4 sm:px-6 lg:px-8 fade-in">
          <div class="max-w-7xl mx-auto">
            <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
              <div>
                <h2 class="text-3xl md:text-5xl font-black text-white uppercase text-shadow-street text-shadow-street-blue">Panel <span class="text-street-fuchsia">Admin</span></h2>
                <p class="text-zinc-400 mt-2">Registros guardados en Firestore / colección <b>reservas</b>.</p>
              </div>
              <button onclick="adminLogout()" class="bg-zinc-900 border border-zinc-700 hover:border-street-red text-white px-6 py-3 rounded-lg uppercase font-bold"><i class="fa-solid fa-right-from-bracket"></i> Salir</button>
            </div>

            <div id="admin-stats" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8"></div>

            <div class="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 mb-8">
              <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
                <input id="search-admin" type="text" placeholder="Buscar nombre o teléfono" class="px-4 py-3 bg-street-dark border border-zinc-800 rounded-lg text-zinc-200 focus:outline-none focus:border-street-blue">
                <input id="filter-date" type="date" class="px-4 py-3 bg-street-dark border border-zinc-800 rounded-lg text-zinc-200 focus:outline-none focus:border-street-fuchsia">
                <select id="filter-service" class="px-4 py-3 bg-street-dark border border-zinc-800 rounded-lg text-zinc-200 focus:outline-none focus:border-street-blue">
                  <option value="">Todos los paquetes</option>
                  ${services.map(s => `<option value="${s.title}">${s.title}</option>`).join('')}
                </select>
                <button onclick="exportReservationsCSV()" class="bg-street-blue hover:bg-street-fuchsia text-white px-4 py-3 rounded-lg uppercase font-bold"><i class="fa-solid fa-file-export"></i> Exportar CSV</button>
              </div>
            </div>

            <div class="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
              <div class="overflow-x-auto">
                <table class="w-full text-sm">
                  <thead class="bg-street-dark text-zinc-400 uppercase text-xs tracking-wider">
                    <tr>
                      <th class="px-4 py-4 text-left">Cliente</th>
                      <th class="px-4 py-4 text-left">Teléfono</th>
                      <th class="px-4 py-4 text-left">Servicio</th>
                      <th class="px-4 py-4 text-left">Fecha</th>
                      <th class="px-4 py-4 text-left">Hora</th>
                      <th class="px-4 py-4 text-left">Precio</th>
                      <th class="px-4 py-4 text-left">Estado</th>
                      <th class="px-4 py-4 text-left">Acciones</th>
                    </tr>
                  </thead>
                  <tbody id="admin-table" class="divide-y divide-zinc-800"></tbody>
                </table>
              </div>
            </div>
          </div>
        </div>`;

      await loadAdminReservations();
      ['search-admin', 'filter-date', 'filter-service'].forEach(id => {
        document.getElementById(id).addEventListener('input', renderAdminTable);
        document.getElementById(id).addEventListener('change', renderAdminTable);
      });
    }

    let adminReservations = [];

    async function loadAdminReservations() {
      const table = document.getElementById('admin-table');
      table.innerHTML = `<tr><td colspan="8" class="px-4 py-8 text-center text-zinc-400"><i class="fa-solid fa-spinner fa-spin"></i> Cargando reservas...</td></tr>`;
      try {
        const q = query(collection(db, 'reservas'), orderBy('fecha', 'desc'));
        const snap = await getDocs(q);
        adminReservations = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        renderStats();
        renderAdminTable();
      } catch (error) {
        console.error(error);
        table.innerHTML = `<tr><td colspan="8" class="px-4 py-8 text-center text-street-red">No se pudieron cargar los registros. Revisa Firestore, reglas e índices.</td></tr>`;
      }
    }

    function renderStats() {
      const total = adminReservations.length;
      const pendientes = adminReservations.filter(r => r.estado === 'Pendiente').length;
      const confirmadas = adminReservations.filter(r => r.estado === 'Confirmada').length;
      const ingresos = adminReservations.filter(r => r.estado !== 'Cancelada').reduce((sum, r) => sum + Number(r.precio || 0), 0);
      document.getElementById('admin-stats').innerHTML = `
        ${statCard('Reservas', total, 'fa-calendar-check', 'text-street-blue')}
        ${statCard('Pendientes', pendientes, 'fa-clock', 'text-yellow-400')}
        ${statCard('Confirmadas', confirmadas, 'fa-circle-check', 'text-green-400')}
        ${statCard('Ingresos', money(ingresos), 'fa-money-bill-wave', 'text-street-fuchsia')}
      `;
    }

    function statCard(title, value, icon, color) {
      return `<div class="bg-zinc-900 border border-zinc-800 rounded-2xl p-6"><div class="flex items-center justify-between"><div><p class="text-zinc-500 uppercase text-xs font-bold">${title}</p><p class="text-3xl font-black text-white mt-2">${value}</p></div><i class="fa-solid ${icon} ${color} text-4xl"></i></div></div>`;
    }

    function filteredReservations() {
      const search = (document.getElementById('search-admin')?.value || '').toLowerCase().trim();
      const date = document.getElementById('filter-date')?.value || '';
      const service = document.getElementById('filter-service')?.value || '';
      return adminReservations.filter(r => {
        const matchesSearch = !search || `${r.nombre} ${r.telefono}`.toLowerCase().includes(search);
        const matchesDate = !date || r.fecha === date;
        const matchesService = !service || r.servicio === service;
        return matchesSearch && matchesDate && matchesService;
      });
    }

    function renderAdminTable() {
      const rows = filteredReservations();
      const table = document.getElementById('admin-table');
      if (!rows.length) {
        table.innerHTML = `<tr><td colspan="8" class="px-4 py-8 text-center text-zinc-500">No hay registros con esos filtros.</td></tr>`;
        return;
      }
      table.innerHTML = rows.map(r => {
        const estadoClass = r.estado === 'Confirmada' ? 'bg-green-500/20 text-green-300 border-green-500/40' : r.estado === 'Cancelada' ? 'bg-red-500/20 text-red-300 border-red-500/40' : 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40';
        const waText = encodeURIComponent(`Hola ${r.nombre}. Tu sesión de ${r.servicio} para el día ${r.fecha} a las ${r.hora} ha sido confirmada. Street Studio.`);
        return `
          <tr class="hover:bg-street-dark/50 transition-all">
            <td class="px-4 py-4 text-white font-bold">${r.nombre || '-'}</td>
            <td class="px-4 py-4 text-zinc-300">${r.telefono || '-'}</td>
            <td class="px-4 py-4 text-zinc-300">${r.servicio || '-'}</td>
            <td class="px-4 py-4 text-zinc-300">${r.fecha || '-'}</td>
            <td class="px-4 py-4 text-zinc-300">${r.hora || '-'}</td>
            <td class="px-4 py-4 text-street-fuchsia font-bold">${money(r.precio)}</td>
            <td class="px-4 py-4"><span class="border ${estadoClass} px-3 py-1 rounded-full text-xs uppercase font-bold">${r.estado || 'Pendiente'}</span></td>
            <td class="px-4 py-4">
              <div class="flex flex-wrap gap-2">
                <button onclick="updateReservationStatus('${r.id}', 'Confirmada')" class="bg-green-600 hover:bg-green-500 text-white px-3 py-2 rounded text-xs font-bold" title="Confirmar"><i class="fa-solid fa-check"></i></button>
                <button onclick="updateReservationStatus('${r.id}', 'Cancelada')" class="bg-yellow-600 hover:bg-yellow-500 text-white px-3 py-2 rounded text-xs font-bold" title="Cancelar"><i class="fa-solid fa-ban"></i></button>
                <a href="https://wa.me/52${String(r.telefono || '').replace(/\D/g, '')}?text=${waText}" target="_blank" class="bg-green-700 hover:bg-green-600 text-white px-3 py-2 rounded text-xs font-bold" title="WhatsApp"><i class="fa-brands fa-whatsapp"></i></a>
                <button onclick="deleteReservation('${r.id}')" class="bg-street-red hover:bg-red-700 text-white px-3 py-2 rounded text-xs font-bold" title="Eliminar"><i class="fa-solid fa-trash"></i></button>
              </div>
            </td>
          </tr>`;
      }).join('');
    }

    window.updateReservationStatus = async function(id, estado) {
      try {
        await updateDoc(doc(db, 'reservas', id), { estado });
        await loadAdminReservations();
        showModal('Actualizado', `La reserva fue marcada como ${estado}.`, 'success');
      } catch (error) {
        console.error(error);
        showModal('Error', 'No se pudo actualizar la reserva.', 'error');
      }
    };

    window.deleteReservation = async function(id) {
      const ok = confirm('¿Seguro que quieres eliminar esta reserva?');
      if (!ok) return;
      try {
        await deleteDoc(doc(db, 'reservas', id));
        await loadAdminReservations();
        showModal('Eliminado', 'La reserva fue eliminada.', 'success');
      } catch (error) {
        console.error(error);
        showModal('Error', 'No se pudo eliminar la reserva.', 'error');
      }
    };

    window.adminLogout = async function() {
      await signOut(auth);
      renderAdmin(document.getElementById('app'));
    };

    window.exportReservationsCSV = function() {
      const rows = filteredReservations();
      const headers = ['Nombre', 'Telefono', 'Servicio', 'Categoria', 'Fecha', 'Hora', 'Precio', 'Estado'];
      const csvRows = [headers.join(',')];
      rows.forEach(r => {
        csvRows.push([
          r.nombre, r.telefono, r.servicio, r.categoria, r.fecha, r.hora, r.precio, r.estado
        ].map(v => `"${String(v ?? '').replaceAll('"', '""')}"`).join(','));
      });
      const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `reservas-street-studio-${todayISO()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    };

    /***************************************************************
     * 8. INICIO
     ***************************************************************/
    document.addEventListener('DOMContentLoaded', () => {
      navigateTo('home');
    });
