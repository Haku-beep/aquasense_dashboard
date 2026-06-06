import { initializeApp } from "firebase/app";
import { getDatabase, ref, onValue, off } from "firebase/database";
import { initChart, updateChartData } from "./charts.js";
import { updateFishState, createBubbles } from "./fish.js";
import { initControls, updateScheduleUI, updateThresholdUI } from "./controls.js";

// --- KONFIGURASI FIREBASE REALTIME DATABASE (Murni data dari prompt) ---
const firebaseConfig = {
    databaseURL: "https://aquasense-penyu-default-rtdb.asia-southeast1.firebasedatabase.app"
};

// Inisialisasi Firebase Core & Database Service
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// State Manajemen Dashboard Global
let currentDevice = "AQ001";
let activeRef = null;

// Elemen DOM Inti
const deviceSelector = document.getElementById("deviceSelector");
const statusBadge = document.getElementById("statusBadge");

// Elemen Tampilan Nilai Sensor
const valTemp = document.getElementById("valTemperature");
const valHum = document.getElementById("valHumidity");
const valLight = document.getElementById("valLight");
const valLamp = document.getElementById("valLamp");
const iconLampContainer = document.getElementById("iconLampContainer");

function connectToDevice(deviceId) {
    // 1. Bersihkan listener lama jika ada perpindahan device
    if (activeRef) {
        off(activeRef);
        console.log(`Memutus koneksi listener lama dari perangkat: ${currentDevice}`);
    }

    currentDevice = deviceId;
    activeRef = ref(db, `aquarium/${currentDevice}`);

    console.log(`Membuka koneksi WebSocket baru ke perangkat: ${currentDevice}`);

    // 2. Pasang Listener Tunggal secara Realtime Berbasis Pohon JSON Perangkat
    onValue(activeRef, (snapshot) => {
        const data = snapshot.val();
        if (!data) {
            console.error(`Perangkat ${deviceId} tidak ditemukan di database.`);
            setUIDisconnected();
            return;
        }

        // Jalankan Parsing Data dari Cabang JSON Masing-masing
        parseSensors(data.sensors);
        parseControls(data.control);
        parseSchedules(data.schedule);
        parseHistory(data.history);
    }, (error) => {
        console.error("Terjadi kegagalan sinkronisasi database: ", error);
        setUIDisconnected();
    });
}

function parseSensors(sensors) {
    if (!sensors) return;

    // A. Periksa Status Online Perangkat (Heartbeat Alat)
    if (sensors.online === true) {
        statusBadge.className = "status-badge online";
        statusBadge.querySelector(".text").innerText = "ONLINE";
        updateFishState("HEALTHY");
    } else {
        setUIDisconnected();
    }

    // B. Perbarui Komponen Teks Nilai Fisik Sensor
    valTemp.innerText = sensors.temperature !== undefined ? sensors.temperature.toFixed(1) : "--.-";
    valHum.innerText = sensors.humidity !== undefined ? sensors.humidity : "--";
    valLight.innerText = sensors.light !== undefined ? sensors.light : "----";

    // C. Perbarui Status Visual Indikator Relay Lampu
    if (sensors.lamp === true) {
        valLamp.innerText = "ON (MENYALA)";
        valLamp.style.color = "#00e676";
        iconLampContainer.classList.add("active");
    } else {
        valLamp.innerText = "OFF (MATI)";
        valLamp.style.color = "#ffffff";
        iconLampContainer.classList.remove("active");
    }

    // D. Alirkan Data ke Grafik Chart.js
    if (sensors.temperature !== undefined && sensors.light !== undefined) {
        updateChartData(sensors.temperature, sensors.light);
    }
}

function parseControls(control) {
    if (!control) return;
    updateThresholdUI(control.light_threshold);
    
    // Cegah interupsi jika ikan sedang dalam animasi makan
    const currentTextStatus = document.getElementById("fishStatusLabel").innerText;
    if (control.feed_now === true && currentTextStatus !== "FEEDING...") {
        updateFishState("FEEDING");
    }
}

function parseSchedules(schedule) {
    if (!schedule) return;
    updateScheduleUI(schedule);
}

function parseHistory(history) {
    const tableBody = document.getElementById("historyTableBody");
    if (!history || !history.feeding) {
        tableBody.innerHTML = `<tr><td colspan="2" class="empty-table">Belum ada aktivitas makan.</td></tr>`;
        return;
    }

    let rowsHTML = "";
    // Ubah objek riwayat pakan menjadi bentuk array lalu balik urutannya (terbaru di atas)
    const records = Object.entries(history.feeding);
    records.reverse();

    // Batasi visualisasi maksimal hanya 5 riwayat terakhir agar dashboard tetap bersih
    const maxDisplayedRecords = records.slice(0, 5);

    maxDisplayedRecords.forEach(([key, record]) => {
        let formattedTime = "Waktu tidak valid";
        if (record.timestamp) {
            const dateObj = new Date(record.timestamp * 1000);
            formattedTime = dateObj.toLocaleDateString("id-ID") + " " + dateObj.toLocaleTimeString("id-ID", {hour: '2-digit', minute:'2-digit'});
        }
        
        let typeText = "Manual Web";
        if (record.type === "scheduled_slot1") typeText = "Otomatis (Slot 1)";
        if (record.type === "scheduled_slot2") typeText = "Otomatis (Slot 2)";

        rowsHTML += `<tr><td>${formattedTime}</td><td><strong>${typeText}</strong></td></tr>`;
    });

    tableBody.innerHTML = rowsHTML;
}

function setUIDisconnected() {
    statusBadge.className = "status-badge offline";
    statusBadge.querySelector(".text").innerText = "OFFLINE";
    valTemp.innerText = "--.-";
    valHum.innerText = "--";
    valLight.innerText = "----";
    valLamp.innerText = "OFFLINE";
    valLamp.style.color = "var(--color-danger)";
    iconLampContainer.classList.remove("active");
    updateFishState("OFFLINE");
}

// Inisialisasi Seluruh Sistem Saat DOM Selesai Dimuat
document.addEventListener("DOMContentLoaded", () => {
    initChart();
    createBubbles();
    initControls(db, () => currentDevice); // Teruskan database & fungsi pembaca device aktif
    
    // Hubungkan alat pertama kali sesuai default selector
    connectToDevice(deviceSelector.value);

    // Event Handler Perpindahan Dropdown Menu Perangkat
    deviceSelector.addEventListener("change", (e) => {
        connectToDevice(e.target.value);
    });
});