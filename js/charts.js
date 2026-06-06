let chartInstance = null;
const maxDataPoints = 15; // Jumlah sampel data maksimal yang terlihat di layar grafik
let labelsArray = [];
let tempDataset = [];
let lightDataset = [];

export function initChart() {
    const ctx = document.getElementById("realtimeChart").getContext("2d");
    
    // Inisialisasi struktur awal Chart.js dengan dual Axis (Y-Left untuk Suhu, Y-Right untuk LDR)
    chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labelsArray,
            datasets: [
                {
                    label: 'Suhu (°C)',
                    data: tempDataset,
                    borderColor: '#00b0ff',
                    backgroundColor: 'rgba(0, 176, 255, 0.1)',
                    borderWidth: 3,
                    tension: 0.4, // Membuat garis kurva melengkung halus (smooth)
                    yAxisID: 'yTemp'
                },
                {
                    label: 'Intensitas Cahaya (ADC)',
                    data: lightDataset,
                    borderColor: '#ffc400',
                    backgroundColor: 'transparent',
                    borderWidth: 2,
                    borderDash: [5, 5], // Garis putus-putus untuk membedakan tipe sensor
                    tension: 0.2,
                    yAxisID: 'yLight'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { labels: { color: '#8fa0c0', font: { family: 'Plus Jakarta Sans' } } }
            },
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.03)' },
                    ticks: { color: '#8fa0c0' }
                },
                yTemp: {
                    type: 'linear',
                    position: 'left',
                    min: 10,
                    max: 50, // Rentang ideal suhu air akuarium biasa
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#00b0ff' }
                },
                yLight: {
                    type: 'linear',
                    position: 'right',
                    min: 0,
                    max: 4095, // Rentang resolusi 12-bit ADC milik ESP32
                    grid: { drawOnChartArea: false }, // Menghilangkan tabrakan garis grid silang
                    ticks: { color: '#ffc400' }
                }
            }
        }
    });
}

export function updateChartData(temperature, lightValue) {
    if (!chartInstance) return;

    const currentTime = new Date().toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    // Tambah entri baris data baru ke dalam array buffer
    labelsArray.push(currentTime);
    tempDataset.push(temperature);
    lightDataset.push(lightValue);

    // Geser grafik ke kiri jika jumlah data sudah melewati ambang batas maks (Rolling Buffer mechanism)
    if (labelsArray.length > maxDataPoints) {
        labelsArray.shift();
        tempDataset.shift();
        lightDataset.shift();
    }

    // Perintahkan library Chart.js untuk menggambar ulang grafik secara dinamis
    chartInstance.update();
}