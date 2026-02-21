let port;
let transport;
let esploader;

const flashBtn = document.getElementById('flashBtn');
const portDisplay = document.getElementById('portDisplay');
const statusText = document.getElementById('status');

flashBtn.addEventListener('click', async () => {
    try {
        if (!navigator.serial) {
            statusText.innerText = "BROWSER NOT SUPPORTED";
            return;
        }

        // 1. Cleanup existing connection if any
        if (port) {
            try { await port.close(); } catch (e) {}
        }

        statusText.innerText = "SELECT DEVICE...";
        
        // 2. Request Port
        port = await navigator.serial.requestPort();
        
        // 3. Configure Transport
        // Arduino IDE uses specific DTR/RTS timing. esptool-js handles this in the transport.
        transport = new EsptoolStack.Transport(port);
        
        statusText.innerText = "SYNCHRONIZING...";

        // 4. Initialize Loader
        // 115200 is the standard for handshaking, even if flashing happens faster later.
        esploader = new EsptoolStack.ESPLoader(transport, 115200);
        
        // 5. Handshake (The part that usually fails if Arduino IDE is still 'listening')
        // We call main_fn() which performs the Reset -> Sync sequence.
        await esploader.main_fn();

        // 6. Success!
        const chipName = esploader.chip.CHIP_NAME;
        statusText.innerText = `CONNECTED: ${chipName}`;
        statusText.style.color = "#00f2ff";
        
        const info = port.getInfo();
        portDisplay.innerHTML = `<option>VID:${info.usbVendorId || 'UART'}</option>`;
        
        console.log("Connected to:", chipName);

    } catch (err) {
        console.error("Web Serial Error:", err);
        
        if (err.name === 'NetworkError') {
            statusText.innerText = "PORT BUSY - CLOSE ARDUINO IDE";
            alert("The port is currently locked. Close the Arduino IDE Serial Monitor and try again.");
        } else if (err.name === 'NotFoundError') {
            statusText.innerText = "NO DEVICE SELECTED";
        } else {
            statusText.innerText = "SYNC FAILED";
            alert("Handshake failed. Try this:\n1. Close Arduino IDE.\n2. Hold 'BOOT' button on ESP32.\n3. Click FLASH again.");
        }
    }
});