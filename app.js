(function(){
  "use strict";

  /* ================= CONFIG ================= */
  var ADMIN_PASSWORD = "Adminq123";
  var SITE_USERNAME = "std";
  var SITE_PASSWORD = "kj";
  var GATE_SESSION_KEY = "kanjuruhan_sarpras_gate_ok";
  var STORAGE_KEY = "kanjuruhan_sarpras_bookings_v1";
  var COLLECTION_NAME = "bookings";

  var FACILITIES = [
    { id:"stadion-utama",   label:"Stadion Utama Kanjuruhan",         color:"var(--f-stadion-utama)"  },
    { id:"stadion-luar",    label:"Stadion Luar/Latihan Kanjuruhan",  color:"var(--f-stadion-luar)"   },
    { id:"gor",             label:"GOR Kanjuruhan",                   color:"var(--f-gor)"            },
    { id:"kolam-indoor",    label:"Kolam Renang Indoor",              color:"var(--f-kolam-indoor)"   },
    { id:"kolam-outdoor",   label:"Kolam Renang Outdoor/Latihan",     color:"var(--f-kolam-outdoor)"  },
    { id:"lintasan",        label:"Lintasan Sepatu Roda",             color:"var(--f-lintasan)"       },
    { id:"areal-terbuka",   label:"Halaman Parkir Aspal",             color:"var(--f-areal)"          },
    { id:"multi-venue",     label:"Stadion Kahuripan Talok",          color:"var(--f-kahuripan)"      },
    { id:"fasilitas-lain",  label:"Fasilitas Lain (dilengkapi keterangan)", color:"var(--f-lain)"      }
  ];
  var FACILITY_MAP = {};
  FACILITIES.forEach(function(f){ FACILITY_MAP[f.id] = f; });

  var MONTH_NAMES = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
  var DAY_NAMES_LONG = ["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"];
  var STATUS_LABEL = { confirmed:"Terkonfirmasi", tentative:"Tentatif", cancelled:"Dibatalkan" };

  /* ================= STATE ================= */
  var today = new Date();
  var state = {
    year: today.getFullYear(),
    month: today.getMonth(),
    bookings: [],
    isAdmin: false,
    activeFilters: {},
    editingId: null,
    dayModalDate: null,
    recapFacilityFilter: null
  };
  FACILITIES.forEach(function(f){ state.activeFilters[f.id] = true; });

  /* ================= HELPERS ================= */
  function pad(n){ return n < 10 ? "0"+n : ""+n; }
  function dateKey(y,m,d){ return y + "-" + pad(m+1) + "-" + pad(d); }
  function todayKey(){ var t = new Date(); return dateKey(t.getFullYear(), t.getMonth(), t.getDate()); }
  function parseKey(key){ var p = key.split("-").map(Number); return new Date(p[0], p[1]-1, p[2]); }
  function uid(){ return "b" + Date.now().toString(36) + Math.random().toString(36).slice(2,7); }
  function escapeHtml(str){
    return String(str == null ? "" : str).replace(/[&<>"']/g, function(c){
      return ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[c];
    });
  }
  function timeToMinutes(t){ var p = t.split(":").map(Number); return p[0]*60 + p[1]; }

  function toast(msg, type){
    var wrap = document.getElementById("toastWrap");
    var el = document.createElement("div");
    el.className = "toast" + (type === "error" ? " error" : "");
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(function(){
      el.style.transition = "opacity .25s ease";
      el.style.opacity = "0";
      setTimeout(function(){ el.remove(); }, 250);
    }, 2600);
  }

  /* ================= SEED DATA ================= */
  function buildSeedData(){
    var y = today.getFullYear(), m = today.getMonth();
    function d(day){ return dateKey(y, m, Math.min(day, new Date(y,m+1,0).getDate())); }
    return [
      { id:uid(), date:d(3),  startTime:"06:00", endTime:"08:00", name:"Latihan Rutin Arema FC", facilities:["stadion-utama"], pic:"Bagian Perawatan Lapangan", phone:"0341-123456", status:"confirmed", notes:"Gunakan pintu selatan." },
      { id:uid(), date:d(5),  startTime:"15:00", endTime:"17:30", name:"Turnamen Bulu Tangkis Antar Instansi", facilities:["gor"], pic:"Dinas Pemuda & Olahraga", phone:"0341-654321", status:"confirmed", notes:"" },
      { id:uid(), date:d(5),  startTime:"07:00", endTime:"09:00", name:"Senam Pagi Komunitas Sehat", facilities:["areal-terbuka"], pic:"Komunitas Malang Sehat", phone:"", status:"tentative", notes:"Menunggu konfirmasi jumlah peserta." },
      { id:uid(), date:d(9),  startTime:"08:00", endTime:"12:00", name:"Kejuaraan Renang Antar Sekolah", facilities:["kolam-indoor","kolam-outdoor"], pic:"Panitia O2SN Kota Malang", phone:"0341-778899", status:"confirmed", notes:"" },
      { id:uid(), date:d(12), startTime:"16:00", endTime:"18:00", name:"Latihan Skateboard & Sepatu Roda Komunitas", facilities:["lintasan"], pic:"Komunitas Roda Malang", phone:"0812-3456-7890", status:"confirmed", notes:"" },
      { id:uid(), date:d(15), startTime:"09:00", endTime:"21:00", name:"Festival Olahraga Kota (Multi Cabang)", facilities:["stadion-utama","gor"], pic:"Panitia Hari Jadi Kota Malang", phone:"0341-990011", status:"confirmed", notes:"Melibatkan Stadion Utama dan GOR Kanjuruhan secara bersamaan." },
      { id:uid(), date:d(18), startTime:"14:00", endTime:"16:00", name:"Latihan Fisik Cadangan Tim U-18", facilities:["stadion-luar"], pic:"Pelatih Fisik Akademi", phone:"", status:"tentative", notes:"" },
      { id:uid(), date:d(21), startTime:"19:00", endTime:"21:00", name:"Laga Uji Coba Arema FC vs Tim Tamu", facilities:["stadion-utama"], pic:"Manajemen Arema FC", phone:"0341-112233", status:"confirmed", notes:"Perkiraan penonton 15.000." },
      { id:uid(), date:d(23), startTime:"06:30", endTime:"08:00", name:"Kelas Renang Anak", facilities:["kolam-outdoor"], pic:"Instruktur Renang Kanjuruhan", phone:"0812-1111-2222", status:"confirmed", notes:"" },
      { id:uid(), date:d(27), startTime:"13:00", endTime:"15:00", name:"Sewa Lapangan Komunitas Futsal", facilities:["gor"], pic:"Komunitas Futsal Sejahtera", phone:"0813-4455-6677", status:"cancelled", notes:"Dibatalkan oleh penyewa." },
      { id:uid(), date:d(19), startTime:"15:30", endTime:"17:30", name:"Latihan Tim Cadangan U-20", facilities:["multi-venue"], pic:"Pelatih Akademi Talok", phone:"0341-556677", status:"confirmed", notes:"Lokasi: Stadion Kahuripan Talok." },
      { id:uid(), date:d(25), startTime:"10:00", endTime:"12:00", name:"Rapat Koordinasi Panitia Turnamen", facilities:["fasilitas-lain"], pic:"Sekretariat Pengelola Sarpras", phone:"", status:"tentative", notes:"Ruang rapat lantai 2 gedung pengelola." }
    ];
  }

  /* ================= DATA STORE (localStorage / Firebase Firestore) ================= */
  var Store = (function(){
    var mode = "local";      // "local" | "cloud" | "error"
    var db = null;
    var onChange = function(){};
    var seedAttempted = false;

    function isFirebaseConfigured(){
      var c = window.FIREBASE_CONFIG;
      if(!c) return false;
      if(!c.apiKey || c.apiKey.indexOf("YOUR_") === 0) return false;
      if(!c.projectId || c.projectId.indexOf("YOUR_") === 0) return false;
      return true;
    }

    function readLocal(){
      try{
        var raw = localStorage.getItem(STORAGE_KEY);
        if(!raw){
          var seed = buildSeedData();
          writeLocal(seed);
          return seed;
        }
        var parsed = JSON.parse(raw);
        if(!Array.isArray(parsed)) throw new Error("format tidak valid");
        return parsed;
      }catch(e){
        console.error("Gagal membaca data lokal, memakai data contoh:", e);
        var seedData = buildSeedData();
        writeLocal(seedData);
        return seedData;
      }
    }
    function writeLocal(data){
      try{
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      }catch(e){
        toast("Gagal menyimpan data ke penyimpanan lokal browser ini.", "error");
      }
    }

    function initLocal(cb){
      mode = "local";
      onChange = cb;
      onChange(readLocal(), mode);
    }

    function seedCloud(){
      if(seedAttempted) return;
      seedAttempted = true;
      var seed = buildSeedData();
      var batch = db.batch();
      seed.forEach(function(b){
        var copy = Object.assign({}, b);
        delete copy.id;
        batch.set(db.collection(COLLECTION_NAME).doc(b.id), copy);
      });
      batch.commit().catch(function(e){ console.error("Gagal mengisi data contoh awal ke cloud:", e); });
    }

    function initCloud(cb){
      mode = "cloud";
      onChange = cb;
      try{
        if(!firebase.apps.length){ firebase.initializeApp(window.FIREBASE_CONFIG); }
        db = firebase.firestore();
        db.collection(COLLECTION_NAME).onSnapshot(function(snapshot){
          var data = [];
          snapshot.forEach(function(doc){
            var d = doc.data();
            d.id = doc.id;
            data.push(d);
          });
          if(data.length === 0){ seedCloud(); }
          onChange(data, mode);
        }, function(err){
          console.error("Firestore error:", err);
          mode = "error";
          onChange([], mode);
        });
      }catch(e){
        console.error("Gagal menginisialisasi Firebase, beralih ke mode lokal:", e);
        initLocal(cb);
      }
    }

    function init(cb){
      if(typeof firebase !== "undefined" && isFirebaseConfigured()){
        initCloud(cb);
      } else {
        initLocal(cb);
      }
    }

    function add(booking){
      if(mode === "cloud"){
        var copy = Object.assign({}, booking);
        delete copy.id;
        return db.collection(COLLECTION_NAME).doc(booking.id).set(copy);
      }
      var data = readLocal();
      data.push(booking);
      writeLocal(data);
      onChange(data, mode);
      return Promise.resolve();
    }

    function update(id, booking){
      if(mode === "cloud"){
        var copy = Object.assign({}, booking);
        delete copy.id;
        return db.collection(COLLECTION_NAME).doc(id).set(copy);
      }
      var data = readLocal();
      var idx = data.findIndex(function(b){ return b.id === id; });
      if(idx > -1) data[idx] = booking;
      writeLocal(data);
      onChange(data, mode);
      return Promise.resolve();
    }

    function remove(id){
      if(mode === "cloud"){
        return db.collection(COLLECTION_NAME).doc(id).delete();
      }
      var data = readLocal().filter(function(b){ return b.id !== id; });
      writeLocal(data);
      onChange(data, mode);
      return Promise.resolve();
    }

    function replaceAll(newData){
      newData.forEach(function(b){ if(!b.id) b.id = uid(); });
      if(mode === "cloud"){
        return db.collection(COLLECTION_NAME).get().then(function(snap){
          var batch = db.batch();
          snap.forEach(function(doc){ batch.delete(doc.ref); });
          newData.forEach(function(b){
            var copy = Object.assign({}, b);
            delete copy.id;
            batch.set(db.collection(COLLECTION_NAME).doc(b.id), copy);
          });
          return batch.commit();
        });
      }
      writeLocal(newData);
      onChange(newData, mode);
      return Promise.resolve();
    }

    function signInAdmin(){
      if(mode === "cloud") return firebase.auth().signInAnonymously();
      return Promise.resolve();
    }
    function signOutAdmin(){
      if(mode === "cloud" && firebase.auth().currentUser) return firebase.auth().signOut();
      return Promise.resolve();
    }
    function getMode(){ return mode; }

    return { init:init, add:add, update:update, remove:remove, replaceAll:replaceAll, signInAdmin:signInAdmin, signOutAdmin:signOutAdmin, getMode:getMode };
  })();

  /* ================= STATUS INDICATOR ================= */
  function updateStatusPill(mode){
    var pill = document.getElementById("statusPill");
    var footer = document.getElementById("footerNote");
    pill.classList.remove("mode-cloud", "mode-local", "mode-error");
    if(mode === "cloud"){
      pill.textContent = "🟢 Online (tersimpan di cloud)";
      pill.classList.add("mode-cloud");
      footer.textContent = "Data tersimpan di cloud (Firebase) dan otomatis tersinkron untuk semua pengguna secara real-time. Gunakan menu Data untuk ekspor/impor cadangan.";
    } else if(mode === "local"){
      pill.textContent = "🟡 Mode Lokal (browser ini saja)";
      pill.classList.add("mode-local");
      footer.textContent = "Firebase belum dikonfigurasi — data hanya tersimpan di browser ini (localStorage) dan tidak dibagikan ke pengguna lain. Lihat README.md untuk mengaktifkan mode online.";
    } else {
      pill.textContent = "🔴 Gagal terhubung ke cloud";
      pill.classList.add("mode-error");
      footer.textContent = "Terjadi kendala koneksi ke database cloud. Periksa konfigurasi Firebase dan koneksi internet Anda, lalu muat ulang halaman.";
    }
  }

  /* ================= RENDER: LEGEND / FILTER ================= */
  function renderLegend(){
    var wrap = document.getElementById("legendList");
    wrap.innerHTML = "";

    var allIds = FACILITIES.map(function(f){ return f.id; });
    var checkedCount = allIds.filter(function(id){ return state.activeFilters[id]; }).length;
    var allChecked = checkedCount === allIds.length;
    var noneChecked = checkedCount === 0;

    var selectAllRow = document.createElement("label");
    selectAllRow.className = "legend-item legend-select-all";
    selectAllRow.innerHTML =
      '<input type="checkbox" id="legendSelectAll" ' + (allChecked ? "checked" : "") + '>' +
      '<span><b>Pilih Semua / Hapus Semua</b></span>';
    wrap.appendChild(selectAllRow);
    var selectAllCb = selectAllRow.querySelector("input");
    selectAllCb.indeterminate = !allChecked && !noneChecked;
    selectAllCb.addEventListener("change", function(){
      var newVal = selectAllCb.checked;
      FACILITIES.forEach(function(f){ state.activeFilters[f.id] = newVal; });
      renderLegend();
      renderCalendar();
    });

    FACILITIES.forEach(function(f){
      var row = document.createElement("label");
      row.className = "legend-item" + (state.activeFilters[f.id] ? "" : " off");
      row.innerHTML =
        '<input type="checkbox" data-fac="' + f.id + '" ' + (state.activeFilters[f.id] ? "checked" : "") + '>' +
        '<span class="legend-dot" style="background:' + f.color + ';"></span>' +
        '<span>' + escapeHtml(f.label) + '</span>';
      wrap.appendChild(row);
    });
    wrap.querySelectorAll('input[data-fac]').forEach(function(cb){
      cb.addEventListener("change", function(){
        state.activeFilters[cb.getAttribute("data-fac")] = cb.checked;
        renderLegend();
        renderCalendar();
      });
    });
  }

  /* ================= RENDER: FACILITY CHECKBOXES (form) ================= */
  function renderFacilityCheckboxes(selected){
    var wrap = document.getElementById("facilityCheckboxes");
    wrap.innerHTML = "";
    FACILITIES.forEach(function(f){
      var id = "fac_" + f.id;
      var label = document.createElement("label");
      label.innerHTML =
        '<input type="checkbox" id="' + id + '" value="' + f.id + '" ' + (selected && selected.indexOf(f.id) > -1 ? "checked" : "") + '>' +
        '<span>' + escapeHtml(f.label) + '</span>';
      wrap.appendChild(label);
    });
  }
  function getCheckedFacilities(){
    var boxes = document.querySelectorAll("#facilityCheckboxes input[type=checkbox]:checked");
    var out = [];
    boxes.forEach(function(b){ out.push(b.value); });
    return out;
  }

  /* ================= RENDER: CALENDAR ================= */
  function bookingsForDate(key){
    return state.bookings.filter(function(b){
      if(b.date !== key) return false;
      return b.facilities.some(function(fid){ return state.activeFilters[fid]; });
    }).sort(function(a,b){ return timeToMinutes(a.startTime) - timeToMinutes(b.startTime); });
  }

  function renderCalendar(){
    var grid = document.getElementById("calendarGrid");
    grid.innerHTML = "";
    var y = state.year, m = state.month;
    document.getElementById("monthTitle").textContent = MONTH_NAMES[m] + " " + y;

    var firstDow = (new Date(y, m, 1).getDay() + 6) % 7; // Senin = 0
    var daysInMonth = new Date(y, m+1, 0).getDate();
    var daysInPrevMonth = new Date(y, m, 0).getDate();
    var tKey = todayKey();

    var monthTotal = 0, monthConfirmed = 0;
    var monthFacilitySet = {};

    for(var i = 0; i < 42; i++){
      var dayNum = i - firstDow + 1;
      var cellDate, cellMonth, cellYear, otherMonth = false;
      if(dayNum < 1){
        cellDate = daysInPrevMonth + dayNum; cellMonth = m - 1; cellYear = y;
        if(cellMonth < 0){ cellMonth = 11; cellYear = y - 1; }
        otherMonth = true;
      } else if(dayNum > daysInMonth){
        cellDate = dayNum - daysInMonth; cellMonth = m + 1; cellYear = y;
        if(cellMonth > 11){ cellMonth = 0; cellYear = y + 1; }
        otherMonth = true;
      } else {
        cellDate = dayNum; cellMonth = m; cellYear = y;
      }
      var key = dateKey(cellYear, cellMonth, cellDate);
      var dayEvents = bookingsForDate(key);

      if(!otherMonth){
        state.bookings.filter(function(b){ return b.date === key; }).forEach(function(b){
          monthTotal++;
          if(b.status === "confirmed") monthConfirmed++;
          b.facilities.forEach(function(fid){ monthFacilitySet[fid] = true; });
        });
      }

      var cell = document.createElement("div");
      cell.className = "day-cell" + (otherMonth ? " other-month" : "") + (key === tKey ? " is-today" : "");
      cell.setAttribute("data-date", key);

      var html = '<div class="day-num-row"><span class="day-num">' + cellDate + '</span>';
      html += '<button class="day-add hidden" type="button" data-add-date="' + key + '" title="Tambah jadwal">+</button></div>';
      html += '<div class="day-events">';
      var shown = dayEvents.slice(0, 3);
      shown.forEach(function(ev){
        var fac = FACILITY_MAP[ev.facilities[0]] || { color:"var(--ink-faint)", label:"" };
        html += '<div class="event-chip' + (ev.status === "cancelled" ? " status-cancelled" : "") + '" style="border-left-color:' + fac.color + '">' +
          escapeHtml(ev.startTime) + ' ' + escapeHtml(ev.name) + '</div>';
      });
      if(dayEvents.length > 3){
        html += '<div class="event-more">+' + (dayEvents.length - 3) + ' lainnya</div>';
      }
      html += '</div>';
      cell.innerHTML = html;

      cell.addEventListener("click", function(){
        openDayModal(this.getAttribute("data-date"));
      });

      grid.appendChild(cell);
    }

    document.getElementById("statTotal").textContent = monthTotal;
    document.getElementById("statConfirmed").textContent = monthConfirmed;
    document.getElementById("statFacility").textContent = Object.keys(monthFacilitySet).length;

    updateAdminVisibility();
    grid.querySelectorAll("[data-add-date]").forEach(function(btn){
      btn.addEventListener("click", function(e){
        e.stopPropagation();
        openFormModal(null, this.getAttribute("data-add-date"));
      });
    });

    renderAgenda();
    renderRecap();
  }

  /* ================= RENDER: REKAP BULANAN ================= */
  function renderRecapFilterButtons(){
    var wrap = document.getElementById("recapFacilityButtons");
    wrap.innerHTML = "";

    var allBtn = document.createElement("button");
    allBtn.type = "button";
    allBtn.className = "btn btn-sm " + (state.recapFacilityFilter === null ? "btn-accent" : "btn-outline");
    allBtn.textContent = "Semua Fasilitas";
    allBtn.addEventListener("click", function(){
      state.recapFacilityFilter = null;
      renderRecap();
    });
    wrap.appendChild(allBtn);

    FACILITIES.forEach(function(f){
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-sm " + (state.recapFacilityFilter === f.id ? "btn-accent" : "btn-outline");
      btn.textContent = f.label;
      btn.addEventListener("click", function(){
        state.recapFacilityFilter = f.id;
        renderRecap();
      });
      wrap.appendChild(btn);
    });
  }

  function renderRecap(){
    renderRecapFilterButtons();

    var filterFac = state.recapFacilityFilter;
    var titleSuffix = filterFac ? " · " + (FACILITY_MAP[filterFac] ? FACILITY_MAP[filterFac].label : filterFac) : "";
    document.getElementById("recapTitle").textContent = "Rekap Kegiatan Bulanan — " + MONTH_NAMES[state.month] + " " + state.year + titleSuffix;

    var monthBookings = state.bookings
      .filter(function(b){
        var d = parseKey(b.date);
        if(d.getFullYear() !== state.year || d.getMonth() !== state.month) return false;
        if(filterFac && b.facilities.indexOf(filterFac) === -1) return false;
        return true;
      })
      .sort(function(a,b){
        if(a.date !== b.date) return a.date < b.date ? -1 : 1;
        return timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
      });

    var counts = {};
    FACILITIES.forEach(function(f){ counts[f.id] = 0; });
    monthBookings.forEach(function(b){
      b.facilities.forEach(function(fid){ if(counts.hasOwnProperty(fid)) counts[fid]++; });
    });
    var summaryWrap = document.getElementById("recapSummary");
    var summaryHtml = '<div class="recap-chip"><span class="rc-dot" style="background:var(--primary)"></span>Total kegiatan: <b>' + monthBookings.length + '</b></div>';
    FACILITIES.forEach(function(f){
      if(counts[f.id] > 0){
        summaryHtml += '<div class="recap-chip"><span class="rc-dot" style="background:' + f.color + ';"></span>' + escapeHtml(f.label) + ': <b>' + counts[f.id] + '</b></div>';
      }
    });
    summaryWrap.innerHTML = summaryHtml;

    var tbody = document.getElementById("recapTableBody");
    if(monthBookings.length === 0){
      tbody.innerHTML = '<tr><td colspan="6" class="empty-note">' + (filterFac ? "Belum ada kegiatan tercatat untuk fasilitas ini pada bulan ini." : "Belum ada kegiatan tercatat pada bulan ini.") + '</td></tr>';
      return;
    }
    var rows = "";
    monthBookings.forEach(function(b){
      var d = parseKey(b.date);
      var dateLabel = d.getDate() + " " + MONTH_NAMES[d.getMonth()].slice(0,3);
      var fac = FACILITY_MAP[b.facilities[0]] || { color:"var(--ink-faint)" };
      rows += '<tr>' +
        '<td class="recap-date">' + dateLabel + '</td>' +
        '<td>' + escapeHtml(b.name) + '</td>' +
        '<td><span class="recap-fac-dot" style="background:' + fac.color + '"></span>' + escapeHtml(facilityLabels(b.facilities)) + '</td>' +
        '<td>' + escapeHtml(b.startTime) + '–' + escapeHtml(b.endTime) + '</td>' +
        '<td>' + escapeHtml(b.pic || "-") + '</td>' +
        '<td><span class="badge badge-' + b.status + '">' + STATUS_LABEL[b.status] + '</span></td>' +
      '</tr>';
    });
    tbody.innerHTML = rows;
  }

  /* ================= RENDER: AGENDA ================= */
  function renderAgenda(){
    var wrap = document.getElementById("agendaList");
    var tKey = todayKey();
    var upcoming = state.bookings
      .filter(function(b){ return b.date >= tKey && b.status !== "cancelled" && b.facilities.some(function(fid){ return state.activeFilters[fid]; }); })
      .sort(function(a,b){
        if(a.date !== b.date) return a.date < b.date ? -1 : 1;
        return timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
      })
      .slice(0, 6);

    if(upcoming.length === 0){
      wrap.innerHTML = '<p class="empty-note">Belum ada jadwal mendatang.</p>';
      return;
    }
    wrap.innerHTML = "";
    upcoming.forEach(function(b){
      var fac = FACILITY_MAP[b.facilities[0]] || { color:"var(--ink-faint)" };
      var dObj = parseKey(b.date);
      var dateLabel = DAY_NAMES_LONG[dObj.getDay()].slice(0,3) + ", " + dObj.getDate() + " " + MONTH_NAMES[dObj.getMonth()].slice(0,3);
      var item = document.createElement("div");
      item.className = "agenda-item";
      item.innerHTML =
        '<span class="agenda-dot" style="background:' + fac.color + '"></span>' +
        '<div>' +
          '<div class="agenda-date">' + dateLabel + ' · ' + escapeHtml(b.startTime) + '</div>' +
          '<div class="agenda-name">' + escapeHtml(b.name) + '</div>' +
          '<div class="agenda-meta">' + facilityLabels(b.facilities) + '</div>' +
        '</div>';
      wrap.appendChild(item);
    });
  }

  function facilityLabels(ids){
    return ids.map(function(id){ return FACILITY_MAP[id] ? FACILITY_MAP[id].label : id; }).join(", ");
  }

  /* ================= DAY MODAL ================= */
  function openDayModal(key){
    state.dayModalDate = key;
    var dObj = parseKey(key);
    document.getElementById("dayModalTitle").textContent =
      DAY_NAMES_LONG[dObj.getDay()] + ", " + dObj.getDate() + " " + MONTH_NAMES[dObj.getMonth()] + " " + dObj.getFullYear();

    var list = state.bookings.filter(function(b){ return b.date === key; })
      .sort(function(a,b){ return timeToMinutes(a.startTime) - timeToMinutes(b.startTime); });

    var body = document.getElementById("dayModalBody");
    if(list.length === 0){
      body.innerHTML = '<p class="empty-note">Belum ada jadwal pemakaian pada tanggal ini.</p>';
    } else {
      var html = "";
      list.forEach(function(b){
        var fac = FACILITY_MAP[b.facilities[0]] || { color:"var(--ink-faint)" };
        var badgeClass = "badge-" + b.status;
        html += '<div class="booking-row" style="border-left-color:' + fac.color + '">' +
          '<div class="b-left">' +
            '<div class="b-time">' + escapeHtml(b.startTime) + ' – ' + escapeHtml(b.endTime) + '<span class="badge ' + badgeClass + '">' + STATUS_LABEL[b.status] + '</span></div>' +
            '<div class="b-name">' + escapeHtml(b.name) + '</div>' +
            '<div class="b-fac">' + escapeHtml(facilityLabels(b.facilities)) + '</div>' +
            (b.pic ? '<div class="b-meta">PIC: ' + escapeHtml(b.pic) + (b.phone ? " · " + escapeHtml(b.phone) : "") + '</div>' : "") +
            (b.notes ? '<div class="b-meta">' + escapeHtml(b.notes) + '</div>' : "") +
          '</div>' +
          '<div class="b-actions admin-only ' + (state.isAdmin ? "" : "hidden") + '">' +
            '<button class="btn-icon" data-edit="' + b.id + '" title="Edit">✎</button>' +
            '<button class="btn-icon" data-del="' + b.id + '" title="Hapus">🗑</button>' +
          '</div>' +
        '</div>';
      });
      body.innerHTML = html;
      body.querySelectorAll("[data-edit]").forEach(function(btn){
        btn.addEventListener("click", function(){ openFormModal(this.getAttribute("data-edit"), key); });
      });
      body.querySelectorAll("[data-del]").forEach(function(btn){
        btn.addEventListener("click", function(){ deleteBooking(this.getAttribute("data-del")); });
      });
    }

    document.getElementById("btnAddFromDay").classList.toggle("hidden", !state.isAdmin);
    showModal("dayModalBackdrop");
  }

  function deleteBooking(id){
    var b = state.bookings.find(function(x){ return x.id === id; });
    if(!b) return;
    if(!confirm('Hapus jadwal "' + b.name + '"? Tindakan ini tidak dapat dibatalkan.')) return;
    Store.remove(id).then(function(){
      if(state.dayModalDate) openDayModal(state.dayModalDate);
      toast("Jadwal dihapus.");
    }).catch(function(err){
      console.error(err);
      toast("Gagal menghapus jadwal. Periksa koneksi Anda.", "error");
    });
  }

  /* ================= FORM MODAL ================= */
  function openFormModal(bookingId, defaultDate){
    state.editingId = bookingId;
    var existing = bookingId ? state.bookings.find(function(b){ return b.id === bookingId; }) : null;

    document.getElementById("formModalTitle").textContent = existing ? "Edit Jadwal" : "Tambah Jadwal";
    document.getElementById("fName").value = existing ? existing.name : "";
    document.getElementById("fDate").value = existing ? existing.date : (defaultDate || todayKey());
    document.getElementById("fStart").value = existing ? existing.startTime : "08:00";
    document.getElementById("fEnd").value = existing ? existing.endTime : "10:00";
    document.getElementById("fStatus").value = existing ? existing.status : "confirmed";
    document.getElementById("fPic").value = existing ? existing.pic : "";
    document.getElementById("fPhone").value = existing ? (existing.phone || "") : "";
    document.getElementById("fNotes").value = existing ? (existing.notes || "") : "";
    renderFacilityCheckboxes(existing ? existing.facilities : []);

    document.getElementById("btnDeleteBooking").classList.toggle("hidden", !existing);
    showModal("formModalBackdrop");
  }

  function overlaps(aStart, aEnd, bStart, bEnd){
    return aStart < bEnd && aEnd > bStart;
  }

  function submitForm(){
    var name = document.getElementById("fName").value.trim();
    var date = document.getElementById("fDate").value;
    var start = document.getElementById("fStart").value;
    var end = document.getElementById("fEnd").value;
    var status = document.getElementById("fStatus").value;
    var pic = document.getElementById("fPic").value.trim();
    var phone = document.getElementById("fPhone").value.trim();
    var notes = document.getElementById("fNotes").value.trim();
    var facilities = getCheckedFacilities();

    if(!name){ toast("Nama kegiatan wajib diisi.", "error"); return; }
    if(!date){ toast("Tanggal wajib diisi.", "error"); return; }
    if(!start || !end){ toast("Jam mulai dan selesai wajib diisi.", "error"); return; }
    if(timeToMinutes(end) <= timeToMinutes(start)){ toast("Jam selesai harus lebih besar dari jam mulai.", "error"); return; }
    if(facilities.length === 0){ toast("Pilih minimal satu fasilitas.", "error"); return; }
    if(!pic){ toast("Penanggung jawab wajib diisi.", "error"); return; }

    var startMin = timeToMinutes(start), endMin = timeToMinutes(end);
    var conflict = state.bookings.find(function(b){
      if(b.id === state.editingId) return false;
      if(b.date !== date) return false;
      if(b.status === "cancelled") return false;
      var shareFacility = b.facilities.some(function(f){ return facilities.indexOf(f) > -1; });
      if(!shareFacility) return false;
      return overlaps(startMin, endMin, timeToMinutes(b.startTime), timeToMinutes(b.endTime));
    });
    if(conflict){
      var proceed = confirm('Jadwal ini bentrok dengan "' + conflict.name + '" (' + conflict.startTime + '–' + conflict.endTime + ') pada fasilitas yang sama. Tetap simpan?');
      if(!proceed) return;
    }

    /* === PERINGATAN KEGIATAN BERSAMAAN DENGAN STADION UTAMA KANJURUHAN === */
    var isBookingStadionUtama = facilities.indexOf("stadion-utama") > -1;

    // Cari kegiatan aktif lain di tanggal yang sama yang menggunakan Stadion Utama
    var existingStadionUtama = state.bookings.filter(function(b){
      return b.id !== state.editingId && b.date === date && b.status !== "cancelled" && b.facilities.indexOf("stadion-utama") > -1;
    });

    // Cari kegiatan aktif lain di tanggal yang sama di fasilitas apapun
    var otherBookingsSameDay = state.bookings.filter(function(b){
      return b.id !== state.editingId && b.date === date && b.status !== "cancelled";
    });

    if(existingStadionUtama.length > 0){
      // Kondisi 1: Jadwal yang ditambah/diedit berada di hari yang sama dengan kegiatan Stadion Utama yang sudah terdaftar
      var daftarAcaraStadion = existingStadionUtama.map(function(b){
        return "• " + b.name + " (" + b.startTime + " - " + b.endTime + ")";
      }).join("\n");

      var pesanPeringatan = "⚠️ PERINGATAN JADWAL BERSAMAAN!\n\n" +
        "Pada tanggal ini terdapat kegiatan di STADION UTAMA KANJURUHAN:\n" +
        daftarAcaraStadion + "\n\n" +
        "Anjuran: Harap periksa kembali jadwal untuk mengantisipasi kepadatan area, parkir, dan koordinasi keamanan.\n\n" +
        "Apakah Anda yakin ingin TETAP MENAMBAHKAN kegiatan ini di hari yang sama?";

      if(!confirm(pesanPeringatan)) return;

    } else if(isBookingStadionUtama && otherBookingsSameDay.length > 0){
      // Kondisi 2: Jadwal yang akan disimpan memakai Stadion Utama, sementara sudah ada kegiatan lain di fasilitas lain pada hari itu
      var daftarAcaraLain = otherBookingsSameDay.map(function(b){
        return "• " + b.name + " [" + facilityLabels(b.facilities) + "] (" + b.startTime + " - " + b.endTime + ")";
      }).join("\n");

      var pesanPeringatan2 = "⚠️ PERINGATAN JADWAL BERSAMAAN!\n\n" +
        "Anda akan menambahkan kegiatan di STADION UTAMA KANJURUHAN pada tanggal yang sudah memiliki kegiatan lain:\n" +
        daftarAcaraLain + "\n\n" +
        "Anjuran: Harap periksa kembali jadwal dan alur penggunaan area sarpras secara menyeluruh.\n\n" +
        "Apakah Anda yakin ingin TETAP MENYIMPAN kegiatan ini?";

      if(!confirm(pesanPeringatan2)) return;
    }
    /* =================================================================== */

    var bookingObj, promise;
    if(state.editingId){
      bookingObj = { id: state.editingId, name:name, date:date, startTime:start, endTime:end, status:status, facilities:facilities, pic:pic, phone:phone, notes:notes };
      promise = Store.update(state.editingId, bookingObj);
    } else {
      bookingObj = { id: uid(), name:name, date:date, startTime:start, endTime:end, status:status, facilities:facilities, pic:pic, phone:phone, notes:notes };
      promise = Store.add(bookingObj);
    }

    var btn = document.getElementById("btnSaveForm");
    btn.disabled = true;
    promise.then(function(){
      hideModal("formModalBackdrop");
      toast("Jadwal berhasil disimpan.");
      if(state.dayModalDate === date) openDayModal(date);
    }).catch(function(err){
      console.error(err);
      toast("Gagal menyimpan jadwal. Periksa koneksi internet Anda.", "error");
    }).then(function(){ btn.disabled = false; });
  }

  /* ================= ADMIN ================= */
  function updateAdminVisibility(){
    document.getElementById("adminPill").classList.toggle("show", state.isAdmin);
    document.getElementById("btnAdminToggle").textContent = state.isAdmin ? "Keluar Admin" : "Masuk Admin";
    document.querySelectorAll(".day-add").forEach(function(el){ el.classList.toggle("hidden", !state.isAdmin); });
    document.getElementById("resetSection").classList.toggle("hidden", !state.isAdmin);
  }

  function doLogin(){
    var val = document.getElementById("fPassword").value;
    if(val !== ADMIN_PASSWORD){ toast("Kata sandi salah.", "error"); return; }
    var btn = document.getElementById("btnDoLogin");
    btn.disabled = true;
    Store.signInAdmin().then(function(){
      state.isAdmin = true;
      hideModal("loginModalBackdrop");
      document.getElementById("fPassword").value = "";
      updateAdminVisibility();
      renderCalendar();
      toast("Berhasil masuk sebagai admin.");
    }).catch(function(err){
      console.error(err);
      toast("Gagal masuk sebagai admin. Pastikan sign-in method 'Anonymous' sudah diaktifkan di Firebase Authentication.", "error");
    }).then(function(){ btn.disabled = false; });
  }
  function doLogout(){
    Store.signOutAdmin().then(function(){
      state.isAdmin = false;
      updateAdminVisibility();
      renderCalendar();
      toast("Keluar dari mode admin.");
    }).catch(function(err){
      console.error(err);
      state.isAdmin = false;
      updateAdminVisibility();
      renderCalendar();
      toast("Keluar dari mode admin.");
    });
  }

  /* ================= MODAL HELPERS ================= */
  function showModal(id){ document.getElementById(id).classList.add("open"); }
  function hideModal(id){ document.getElementById(id).classList.remove("open"); }
  function closeAllModals(){
    document.querySelectorAll(".modal-backdrop.open").forEach(function(m){ m.classList.remove("open"); });
  }

  /* ================= DATA EXPORT / IMPORT / RESET ================= */
  function exportData(){
    var blob = new Blob([JSON.stringify(state.bookings, null, 2)], { type:"application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "jadwal-sarpras-kanjuruhan-" + todayKey() + ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast("Data berhasil diekspor.");
  }

  function importData(file){
    var reader = new FileReader();
    reader.onload = function(e){
      try{
        var parsed = JSON.parse(e.target.result);
        if(!Array.isArray(parsed)) throw new Error("bukan array");
        var valid = parsed.every(function(b){
          return b && typeof b === "object" && b.date && b.startTime && b.endTime && Array.isArray(b.facilities);
        });
        if(!valid) throw new Error("struktur data tidak sesuai");
        Store.replaceAll(parsed).then(function(){
          hideModal("dataModalBackdrop");
          toast("Data berhasil diimpor.");
        }).catch(function(err){
          console.error(err);
          toast("Gagal menyimpan data hasil impor. Periksa koneksi Anda.", "error");
        });
      }catch(err){
        toast("File tidak valid atau rusak.", "error");
      }
    };
    reader.onerror = function(){ toast("Gagal membaca file.", "error"); };
    reader.readAsText(file);
  }

  function resetData(){
    var warn = "Reset seluruh data ke contoh awal?" + (Store.getMode() === "cloud" ? " Ini akan mengganti data untuk SEMUA pengguna online." : " Data pada browser ini akan hilang.");
    if(!confirm(warn)) return;
    Store.replaceAll(buildSeedData()).then(function(){
      hideModal("dataModalBackdrop");
      toast("Data direset ke contoh awal.");
    }).catch(function(err){
      console.error(err);
      toast("Gagal mereset data.", "error");
    });
  }

  /* ================= EVENT WIRING ================= */
  function wireEvents(){
    document.getElementById("btnPrevMonth").addEventListener("click", function(){
      state.month--; if(state.month < 0){ state.month = 11; state.year--; }
      renderCalendar();
    });
    document.getElementById("btnNextMonth").addEventListener("click", function(){
      state.month++; if(state.month > 11){ state.month = 0; state.year++; }
      renderCalendar();
    });
    document.getElementById("btnToday").addEventListener("click", function(){
      state.month = today.getMonth(); state.year = today.getFullYear();
      renderCalendar();
    });

    document.getElementById("btnAdminToggle").addEventListener("click", function(){
      if(state.isAdmin){ doLogout(); } else { showModal("loginModalBackdrop"); }
    });
    document.getElementById("btnDoLogin").addEventListener("click", doLogin);
    document.getElementById("loginForm").addEventListener("submit", function(e){ e.preventDefault(); doLogin(); });
    document.getElementById("btnCancelLogin").addEventListener("click", function(){ hideModal("loginModalBackdrop"); document.getElementById("fPassword").value = ""; });
    document.getElementById("loginModalClose").addEventListener("click", function(){ hideModal("loginModalBackdrop"); document.getElementById("fPassword").value = ""; });

    document.getElementById("dayModalClose").addEventListener("click", function(){ hideModal("dayModalBackdrop"); });
    document.getElementById("btnCloseDayModal").addEventListener("click", function(){ hideModal("dayModalBackdrop"); });
    document.getElementById("btnAddFromDay").addEventListener("click", function(){
      openFormModal(null, state.dayModalDate);
    });

    document.getElementById("formModalClose").addEventListener("click", function(){ hideModal("formModalBackdrop"); });
    document.getElementById("btnCancelForm").addEventListener("click", function(){ hideModal("formModalBackdrop"); });
    document.getElementById("btnSaveForm").addEventListener("click", submitForm);
    document.getElementById("bookingForm").addEventListener("submit", function(e){ e.preventDefault(); submitForm(); });
    document.getElementById("btnDeleteBooking").addEventListener("click", function(){
      if(state.editingId) deleteBooking(state.editingId);
      hideModal("formModalBackdrop");
    });

    document.getElementById("btnDataMenu").addEventListener("click", function(){ showModal("dataModalBackdrop"); });
    document.getElementById("dataModalClose").addEventListener("click", function(){ hideModal("dataModalBackdrop"); });
    document.getElementById("btnCloseData").addEventListener("click", function(){ hideModal("dataModalBackdrop"); });
    document.getElementById("btnExport").addEventListener("click", exportData);
    document.getElementById("btnImportTrigger").addEventListener("click", function(){ document.getElementById("fileImport").click(); });
    document.getElementById("fileImport").addEventListener("change", function(e){
      if(e.target.files && e.target.files[0]) importData(e.target.files[0]);
      e.target.value = "";
    });
    document.getElementById("btnReset").addEventListener("click", resetData);

    document.querySelectorAll(".modal-backdrop").forEach(function(backdrop){
      backdrop.addEventListener("click", function(e){
        if(e.target === backdrop) hideModal(backdrop.id);
      });
    });
    document.addEventListener("keydown", function(e){
      if(e.key === "Escape") closeAllModals();
    });
  }

  /* ================= GERBANG LOGIN PENGUNJUNG ================= */
  function isGatePassed(){
    try{ return sessionStorage.getItem(GATE_SESSION_KEY) === "1"; }
    catch(e){ return false; }
  }
  function markGatePassed(){
    try{ sessionStorage.setItem(GATE_SESSION_KEY, "1"); }catch(e){}
  }
  function revealSite(){
    document.getElementById("siteGate").classList.add("hidden");
    document.getElementById("siteContent").classList.remove("hidden");
  }
  function wireGate(){
    document.getElementById("gateForm").addEventListener("submit", function(e){
      e.preventDefault();
      var u = document.getElementById("gateUsername").value.trim();
      var p = document.getElementById("gatePassword").value;
      if(u === SITE_USERNAME && p === SITE_PASSWORD){
        markGatePassed();
        revealSite();
        startApp();
      } else {
        toast("Username atau password salah.", "error");
        document.getElementById("gatePassword").value = "";
      }
    });
  }

  /* ================= INIT ================= */
  function startApp(){
    renderLegend();
    wireEvents();
    Store.init(function(data, mode){
      state.bookings = data;
      updateStatusPill(mode);
      renderCalendar();
      if(state.dayModalDate && document.getElementById("dayModalBackdrop").classList.contains("open")){
        openDayModal(state.dayModalDate);
      }
    });
  }
  function init(){
    wireGate();
    if(isGatePassed()){
      revealSite();
      startApp();
    }
  }
  init();
})();
