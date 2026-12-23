// doctor-map.js — Map & Maharashtra hospital directory (no AI/Gemini, no API key)
const DoctorMap = (() => {
  const DIRECTORY = [
    // Ravet / Pimpri-Chinchwad
    { city: "Ravet", name: "Global Hospital & Research Centre | Ravet, Pune", hours: "Mon–Sun: Open 24 hours", phone: "093560 62962", address: "Sec No 29 Plot 1, Ravet High St, next to D-Mart, Ravet, Pimpri-Chinchwad, MH 412101", lat: 18.6476, lon: 73.7495 },
    { city: "Ravet", name: "Aaradhya Clinic", hours: "Mon–Sun: 10AM - 9PM", phone: "089991 62312", address: "Shop No 1, Krushnai Market, Aundh - Ravet BRTS Rd, near S B Patil School, Ravet, Pune 412101", lat: 18.6435, lon: 73.7521 },
    { city: "Ravet", name: "Ojas Multispeciality Hospital Ravet", hours: "Mon–Sun: Open 24 hours", phone: "", address: "Bhondve Chowk, S.R.No-203/1, DY Patil College Rd, Sector 32A, Ravet, Pimpri-Chinchwad 412101", lat: 18.6512, lon: 73.7448 },
    { city: "Ravet", name: "Yashashree Hospital", hours: "Mon–Sun: Open 24 hours", phone: "099231 13511", address: "2nd Floor, Shantai Corner Building, SB Patil College Rd, Ravet, Pimpri-Chinchwad 412101", lat: 18.6458, lon: 73.7482 },
    { city: "Ravet", name: "SWASTHYA CLINIC", hours: "Mon–Sun: 9AM - 9:30PM", phone: "080 4806 7831", address: "Sonigara Bizz, 97, Maske Vasti Rd, Ravet, Pimpri-Chinchwad 412101", lat: 18.6490, lon: 73.7412 },
    // Mumbai
    { city: "Mumbai", name: "Lilavati Hospital And Research Centre", hours: "Mon–Sun: Open 24 hours", phone: "022 6930 1000", address: "A-791, Bandra Reclamation Rd, Bandra West, Mumbai, MH 400050", lat: 19.0510, lon: 72.8286 },
    { city: "Mumbai", name: "Sir H. N. Reliance Foundation Hospital", hours: "Mon–Sun: 8AM - 8PM", phone: "1800 890 1111", address: "Raja Ram Mohan Roy Rd, Girgaon, Mumbai, MH 400004", lat: 18.9585, lon: 72.8199 },
    { city: "Mumbai", name: "Gleneagles Hospital", hours: "Mon–Sun: Open 24 hours", phone: "092402 61611", address: "35, Dr Ernest Borges Rd, Parel East, Mumbai, MH 400012", lat: 19.0005, lon: 72.8403 },
    { city: "Mumbai", name: "Kokilaben Dhirubhai Ambani Hospital", hours: "Mon–Sun: Open 24 hours", phone: "022 7192 0000", address: "Rao Saheb Achutrao Patwardhan Marg, Andheri West, Mumbai, MH 400053", lat: 19.1313, lon: 72.8251 },
    { city: "Mumbai", name: "Manubhai Shah Medical & Research Centre", hours: "Mon–Sun: 8AM - 8PM", phone: "022 4978 8976", address: "Bombay Cotton Mills Estate, Kalachowki, Byculla East, Mumbai, MH 400033", lat: 18.9854, lon: 72.8415 },
    // Nagpur
    { city: "Nagpur", name: "Arihant Multispeciality Hospital", hours: "Mon–Sun: Open 24 hours", phone: "098233 30604", address: "Opp. Capitol Heights, VR Mall Baidyanath Sqr, Untkhana, Nagpur, MH 440024", lat: 21.1355, lon: 79.0928 },
    { city: "Nagpur", name: "KRIMS Hospitals", hours: "Mon–Sun: Open 24 hours", phone: "0712 245 1188", address: "275, Central Bazar Road, Ramdaspeth, Nagpur, MH 440010", lat: 21.1359, lon: 79.0762 },
    { city: "Nagpur", name: "Wockhardt Super Specialty Hospital", hours: "Mon–Sun: Open 24 hours", phone: "086056 04444", address: "1643, N Ambazari Rd, Shankar Nagar, Nagpur, MH 440010", lat: 21.1380, lon: 79.0598 },
    { city: "Nagpur", name: "Orange City Hospital & Research Institute", hours: "Mon–Sun: Open 24 hours", phone: "", address: "19, Khamla Road, Veer Sawarkar Square, Nagpur, MH 440015", lat: 21.1165, lon: 79.0638 },
    { city: "Nagpur", name: "Swasthyam Superspeciality Hospital", hours: "Mon–Sun: Open 24 hours", phone: "086008 88444", address: "97/98, Wardha Rd, Near Sai Mandir, Vivekanand Nagar, Nagpur, MH 440015", lat: 21.1128, lon: 79.0695 },
    // Nashik
    { city: "Nashik", name: "Sahyadri Superspeciality Hospital, Nashik", hours: "Mon–Sun: Open 24 hours", phone: "020 4713 8733", address: "Mumbai-Agra Rd, Dwarka Circle, Nashik, MH 422011", lat: 19.9912, lon: 73.7990 },
    { city: "Nashik", name: "Life Care Hospital", hours: "Mon–Sun: Open 24 hours", phone: "0253 671 6666", address: "New Nashik, Mumbai Agra Highway, Lekha Nagar, Nashik, MH 422009", lat: 19.9749, lon: 73.7785 },
    { city: "Nashik", name: "Vakratunda Hospital & Research Institute", hours: "Mon–Sun: Open 24 hours", phone: "0253 238 6001", address: "The Wellness Square, Pathardi Phata, Nashik, MH 422010", lat: 19.9542, lon: 73.7582 },
    { city: "Nashik", name: "Magnum Multispeciality Hospital", hours: "Mon–Sun: Open 24 hours", phone: "0253 299 4030", address: "Nashik-Pune Hwy, opp. Bytco College, Nashik Road, MH 422101", lat: 19.9554, lon: 73.8415 },
    { city: "Nashik", name: "Apollo Hospitals, Nashik", hours: "Mon–Sun: Open 24 hours", phone: "080 6904 9750", address: "Swaminarayan Nagar, New Adgaon Naka, Panchavati, Nashik, MH 422003", lat: 20.0155, lon: 73.8065 },
    // Chhatrapati Sambhajinagar
    { city: "Chhatrapati Sambhajinagar", name: "Elitecare Hospital", hours: "Mon–Sun: Open 24 hours", phone: "082750 08484", address: "Plot 10, Aditya Nagar Rd, Garkheda, Chhatrapati Sambhajinagar, MH 431005", lat: 19.8645, lon: 75.3490 },
    { city: "Chhatrapati Sambhajinagar", name: "Mahaveer Hospital", hours: "Mon–Sun: Open 24 hours", phone: "092601 08108", address: "Bizz Zone, Connaught Place, CIDCO, Chhatrapati Sambhajinagar, MH 431003", lat: 19.8768, lon: 75.3620 },
    { city: "Chhatrapati Sambhajinagar", name: "Aarogyam Women & Children Care Hospital", hours: "Mon–Sun: Open 24 hours", phone: "080070 70308", address: "Plot 25 A, TV Centre Rd, Hudco, Chhatrapati Sambhajinagar, MH 431003", lat: 19.8950, lon: 75.3525 },
    { city: "Chhatrapati Sambhajinagar", name: "ANJALI HOSPITAL (Maternity & Multispeciality)", hours: "Mon–Sun: Open 24 hours", phone: "092700 81128", address: "N12/D, TV Center, Hudco, Chhatrapati Sambhajinagar, MH 431003", lat: 19.8968, lon: 75.3510 },
    { city: "Chhatrapati Sambhajinagar", name: "Pentagon Hospital", hours: "Mon–Sun: Open 24 hours", phone: "084214 54555", address: "Sharda Business Hub, Beed Bypass Rd, Chhatrapati Sambhajinagar, MH 431009", lat: 19.8525, lon: 75.3420 },
    // Kolhapur
    { city: "Kolhapur", name: "New Life Multispeciality Hospital", hours: "Mon–Sun: Open 24 hours", phone: "0231 299 2518", address: "Opp. Puikhadi Petrol Pump, New Vashi Naka, Kolhapur, MH 416011", lat: 16.6780, lon: 74.2285 },
    { city: "Kolhapur", name: "Sachin Multispeciality Hospital", hours: "Mon–Sun: Open 24 hours", phone: "073503 02525", address: "The Icon Building, Rajarampuri 6th Lane, Kolhapur, MH 416008", lat: 16.6975, lon: 74.2412 },
    { city: "Kolhapur", name: "Morya Multispeciality Hospital", hours: "Mon–Sun: Open 24 hours", phone: "077689 99006", address: "9th Ln, Mahalaxminagar, Rajarampuri, Kolhapur, MH 416008", lat: 16.6952, lon: 74.2435 },
    { city: "Kolhapur", name: "Sunrise Multispeciality Hospital", hours: "Mon–Sun: Open 24 hours", phone: "0231 253 2969", address: "Plot 70, near Hotel K Tree, Shivaji Park, Kolhapur, MH 416001", lat: 16.7068, lon: 74.2448 }
  ];

  const escapeHtml = (str) => String(str).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));

  const haversineKm = (lat1, lon1, lat2, lon2) => {
    const toRad = (d) => (d * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  let map, markersLayer, userMarker = null, els = {};

  function render(items, statusText, origin = null) {
    markersLayer.clearLayers();
    els.status.textContent = statusText;

    if (!items.length) {
      els.results.innerHTML = `<div class="doctor-card"><h3>No matching listings</h3><p>Try another Maharashtra hub or clear the locality filter.</p></div>`;
      return;
    }

    const bounds = [];
    const layers = [];

    els.results.innerHTML = items.map((doc, idx) => {
      const dist = origin ? `${haversineKm(origin.lat, origin.lon, doc.lat, doc.lon).toFixed(1)} km away · ` : "";
      bounds.push([doc.lat, doc.lon]);

      const marker = L.circleMarker([doc.lat, doc.lon], {
        radius: 9,
        color: "#08221e",
        weight: 2,
        fillColor: "#2dd4bf",
        fillOpacity: 0.95
      }).bindPopup(`<strong>${escapeHtml(doc.name)}</strong><br>${escapeHtml(doc.address)}`);

      marker.addTo(markersLayer);
      layers.push(marker);

      return `
        <article class="doctor-card" data-idx="${idx}">
          <span class="badge">${escapeHtml(doc.city)}</span>
          <h3>${escapeHtml(doc.name)}</h3>
          <p>${escapeHtml(dist + doc.address)}</p>
          <p>${escapeHtml(doc.hours)}${doc.phone ? ` · ${escapeHtml(doc.phone)}` : ""}</p>
          <button type="button" data-lat="${doc.lat}" data-lon="${doc.lon}">Focus on map</button>
        </article>
      `;
    }).join("");

    els.results.querySelectorAll("button[data-lat]").forEach((btn, idx) => {
      btn.addEventListener("click", () => {
        map.setView([Number(btn.dataset.lat), Number(btn.dataset.lon)], 15);
        if (layers[idx]) layers[idx].openPopup();
      });
    });

    if (origin) bounds.push([origin.lat, origin.lon]);
    if (bounds.length > 1) map.fitBounds(bounds, { padding: [32, 32], maxZoom: 14 });
    else map.setView(bounds[0], 14);

    setTimeout(() => map.invalidateSize(), 50);
  }

  function filterCity(preset) {
    if (preset === "ALL") return render(DIRECTORY, `Showing all ${DIRECTORY.length} Maharashtra hub listings.`);
    const matches = DIRECTORY.filter((d) => d.city === preset);
    render(matches, `Showing ${matches.length} listings for ${preset}.`);
  }

  function useLocation() {
    if (!navigator.geolocation) {
      els.status.textContent = "Geolocation is not supported by this browser.";
      return;
    }
    els.status.textContent = "Locating...";
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const origin = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        if (userMarker) map.removeLayer(userMarker);
        userMarker = L.circleMarker([origin.lat, origin.lon], {
          radius: 9, color: "#ffffff", weight: 2, fillColor: "#ff896f", fillOpacity: 1
        }).bindPopup("Your location").addTo(map);

        const nearest = [...DIRECTORY]
          .sort((a, b) => haversineKm(origin.lat, origin.lon, a.lat, a.lon) - haversineKm(origin.lat, origin.lon, b.lat, b.lon))
          .slice(0, 8);
        render(nearest, "Showing 8 closest Maharashtra listings to your location.", origin);
      },
      () => {
        els.status.textContent = "Location permission denied; showing selected Maharashtra hub.";
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  function init(cfg) {
    const byId = (id) => document.getElementById(id);
    els = {
      results: byId(cfg.resultsId),
      status: byId(cfg.statusId),
      preset: byId(cfg.presetSelectId),
      locality: byId(cfg.localityInputId),
      searchBtn: byId(cfg.searchBtnId),
      locateBtn: byId(cfg.locateBtnId)
    };

    map = L.map(cfg.mapId, { preferCanvas: true }).setView([18.6476, 73.7495], 13);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors"
    }).addTo(map);
    markersLayer = L.layerGroup().addTo(map);

    els.preset.addEventListener("change", (e) => {
      els.locality.value = "";
      filterCity(e.target.value);
    });

    els.searchBtn.addEventListener("click", () => {
      const q = els.locality.value.trim().toLowerCase();
      if (!q) return filterCity(els.preset.value);
      const matches = DIRECTORY.filter((d) =>
        d.name.toLowerCase().includes(q) || d.address.toLowerCase().includes(q) || d.city.toLowerCase().includes(q)
      );
      render(matches, `Found ${matches.length} matching listing(s) for "${els.locality.value.trim()}".`);
    });

    els.locateBtn.addEventListener("click", useLocation);

    filterCity(cfg.defaultCity || "Ravet");
    setTimeout(() => map.invalidateSize(), 100);
    window.addEventListener("resize", () => map.invalidateSize());
  }

  return { init, filterCity, useLocation };
})();
