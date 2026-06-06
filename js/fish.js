const svgFish = document.getElementById("svgFish");
const fishStatusLabel = document.getElementById("fishStatusLabel");
const fishFood = document.getElementById("fishFood");
const aquariumWater = document.getElementById("aquariumWater");

let currentState = "HEALTHY";
let fedTimeoutToken = null;

export function updateFishState(state) {
    if (currentState === state) return; // Lewati jika state sama untuk menghemat render proses

    // Proteksi state: jika sedang makan, abaikan perintah transisi balik ke healthy sementara waktu
    if (currentState === "FEEDING" && state === "HEALTHY") return;

    currentState = state;

    // Bersihkan seluruh class animasi yang melekat pada objek ikan
    svgFish.className.baseVal = "svg-fish";

    if (state === "HEALTHY") {
        svgFish.classList.add("healthy");
        fishStatusLabel.innerText = "Healthy";
        fishStatusLabel.style.backgroundColor = "rgba(0, 230, 118, 0.3)";
        fishStatusLabel.style.color = "#00e676";
    } 
    else if (state === "FEEDING") {
        svgFish.classList.add("feeding");
        fishStatusLabel.innerText = "Feeding...";
        fishStatusLabel.style.backgroundColor = "rgba(255, 179, 0, 0.4)";
        fishStatusLabel.style.color = "#ffb300";

        // Luncurkan animasi makanan jatuh ke air
        fishFood.classList.add("dropping");

        // Skema State Machine: Pindah otomatis dari FEEDING menuju FED setelah durasi pakan 1.5 detik
        setTimeout(() => {
            fishFood.classList.remove("dropping");
            updateFishState("FED");
        }, 1500);
    } 
    else if (state === "FED") {
        svgFish.classList.add("fed");
        fishStatusLabel.innerText = "Fed";
        fishStatusLabel.style.backgroundColor = "rgba(0, 229, 255, 0.3)";
        fishStatusLabel.style.color = "#00e5ff";

        // Buat efek gelembung air melimpah sebagai tanda ekspresi ceria ikan setelah kenyang
        for (let i = 0; i < 8; i++) {
            setTimeout(() => spawnSingleBubble(Math.random() * 60 + 20), i * 150);
        }

        // Kembalikan ikan ke pola berenang santai normal setelah menari ceria selama 4 detik
        if (fedTimeoutToken) clearTimeout(fedTimeoutToken);
        fedTimeoutToken = setTimeout(() => {
            currentState = "HEALTHY"; // Force reset status bypass proteksi
            updateFishState("HEALTHY");
        }, 4000);
    } 
    else if (state === "OFFLINE") {
        svgFish.classList.add("offline");
        fishStatusLabel.innerText = "Device Offline";
        fishStatusLabel.style.backgroundColor = "rgba(255, 82, 82, 0.3)";
        fishStatusLabel.style.color = "#ff5252";
    }
}

// Fungsi Generator Gelembung Udara Latar Belakang Otomatis
export function createBubbles() {
    setInterval(() => {
        // Hanya buat gelembung jika sistem sedang terkoneksi ke alat fisik
        if (currentState !== "OFFLINE") {
            const randomLeftPercentage = Math.random() * 90 + 5;
            spawnSingleBubble(randomLeftPercentage);
        }
    }, 1200);
}

function spawnSingleBubble(leftLocation) {
    const bubble = document.createElement("div");
    bubble.className = "bubble";
    
    // Variasikan diameter ukuran gelembung air secara acak agar natural
    const size = Math.random() * 10 + 6;
    bubble.style.width = `${size}px`;
    bubble.style.height = `${size}px`;
    bubble.style.left = `${leftLocation}%`;
    
    aquariumWater.appendChild(bubble);

    // Hapus elemen div gelembung setelah animasi selesai ke permukaan air agar memori browser tidak penuh
    setTimeout(() => {
        bubble.remove();
    }, 6000);
}