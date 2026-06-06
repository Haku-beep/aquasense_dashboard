import { ref, set } from "firebase/database";

let databaseInstance = null;
let getCurrentDeviceFunction = null;

// Referensi DOM Kontrol
const btnFeedNow = document.getElementById("btnFeedNow");
const sliderThreshold = document.getElementById("sliderThreshold");
const displayThreshold = document.getElementById("displayThreshold");
const btnSaveThreshold = document.getElementById("btnSaveThreshold");

const btnSaveSchedule = document.getElementById("btnSaveSchedule");
const s1_hour = document.getElementById("slot1_hour");
const s1_min = document.getElementById("slot1_minute");
const s1_chk = document.getElementById("slot1_enabled");

const s2_hour = document.getElementById("slot2_hour");
const s2_min = document.getElementById("slot2_minute");
const s2_chk = document.getElementById("slot2_enabled");

export function initControls(db, getDeviceFunc) {
    databaseInstance = db;
    getCurrentDeviceFunction = getDeviceFunc;

    // A. Penanganan Slider Threshold LDR
    sliderThreshold.addEventListener("input", (e) => {
        displayThreshold.innerText = e.target.value;
    });

    btnSaveThreshold.addEventListener("click", () => {
        const targetDevice = getCurrentDeviceFunction();
        const finalThresholdValue = parseInt(sliderThreshold.value);
        
        // Push langsung ke path control/light_threshold di Firebase Realtime Database
        set(ref(databaseInstance, `aquarium/${targetDevice}/control/light_threshold`), finalThresholdValue)
            .then(() => alert(`Sukses! Ambang batas LDR ${targetDevice} berhasil diubah ke: ${finalThresholdValue}`))
            .catch((err) => alert("Gagal memperbarui database: " + err.message));
    });

    // B. Penanganan Tombol Manual Feed Now
    btnFeedNow.addEventListener("click", () => {
        const targetDevice = getCurrentDeviceFunction();
        
        // Kunci tombol agar user tidak melakukan spamming klik saat motor servo sedang bekerja di lapangan
        btnFeedNow.disabled = true;
        
        set(ref(databaseInstance, `aquarium/${targetDevice}/control/feed_now`), true)
            .then(() => {
                console.log(`Perintah Feed Now dikirim sukses ke ${targetDevice}`);
                // Buka kembali kunci tombol setelah siklus animasi pakan web selesai (5 detik)
                setTimeout(() => { btnFeedNow.disabled = false; }, 5000);
            })
            .catch((err) => {
                alert("Gagal memicu pakan: " + err.message);
                btnFeedNow.disabled = false;
            });
    });

    // C. Penanganan Simpan Paket Manajemen Jadwal Makan
    btnSaveSchedule.addEventListener("click", () => {
        const targetDevice = getCurrentDeviceFunction();
        
        // Validasi input form jam dan menit sebelum ditembak ke cloud
        if (!validateTimeInputs()) {
            alert("Format waktu salah! Jam harus berada di rentang 0-23 dan Menit 0-59.");
            return;
        }

        const bundleScheduleJSON = {
            slot_1: {
                hour: parseInt(s1_hour.value) || 0,
                minute: parseInt(s1_min.value) || 0,
                enabled: s1_chk.checked
            },
            slot_2: {
                hour: parseInt(s2_hour.value) || 0,
                minute: parseInt(s2_min.value) || 0,
                enabled: s2_chk.checked
            }
        };

        set(ref(databaseInstance, `aquarium/${targetDevice}/schedule`), bundleScheduleJSON)
            .then(() => alert(`Jadwal pakan otomatis perangkat ${targetDevice} sukses diperbarui!`))
            .catch((err) => alert("Gagal menyimpan parameter jadwal: " + err.message));
    });
}

export function updateThresholdUI(value) {
    if (document.activeElement === sliderThreshold) return; // Jangan timpa jika user sedang menggeser slider
    sliderThreshold.value = value;
    displayThreshold.innerText = value;
}

export function updateScheduleUI(schedule) {
    // Inject data dari cloud langsung ke kolom isian form agar tetap sinkron
    if (schedule.slot_1 && document.activeElement !== s1_hour && document.activeElement !== s1_min) {
        s1_hour.value = schedule.slot_1.hour;
        s1_min.value = schedule.slot_1.minute;
        s1_chk.checked = schedule.slot_1.enabled;
    }
    if (schedule.slot_2 && document.activeElement !== s2_hour && document.activeElement !== s2_min) {
        s2_hour.value = schedule.slot_2.hour;
        s2_min.value = schedule.slot_2.minute;
        s2_chk.checked = schedule.slot_2.enabled;
    }
}

function validateTimeInputs() {
    const h1 = parseInt(s1_hour.value); const m1 = parseInt(s1_min.value);
    const h2 = parseInt(s2_hour.value); const m2 = parseInt(s2_min.value);
    
    if (h1 < 0 || h1 > 23 || m1 < 0 || m1 > 59) return false;
    if (h2 < 0 || h2 > 23 || m2 < 0 || m2 > 59) return false;
    return true;
}