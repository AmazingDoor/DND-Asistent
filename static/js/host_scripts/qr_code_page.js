const socket = io({
    transports: ["websocket"],
    query: {role: "host"}
});

export async function getQROverlay(name) {
    const overlay = document.createElement('div');
    overlay.classList.add('overlay-background');
    overlay.innerHTML = `
        <div class=close-button-container>
            <button class=close-overlay-button>
                X
            </button>
        </div>
        <div class=join-qr-text-container>
            <h1 id=join-campaign-name>${name}</h1>
        </div>
        <div id=join-qr-container>
            <img id=qr-image>
        </div>
    `;
    await addQRCode(overlay);

    return overlay;
}

function addQRCode(overlay) {
    return new Promise((resolve) => {
        socket.once("qr-code-generated", (data) => {
            const blob = new Blob([data.image], {
                type: "image/png"
            });

            const image_url = URL.createObjectURL(blob);
            const img = overlay.querySelector("#qr-image");
            img.src = image_url;
            resolve(data);
        });
        socket.emit("require-qr-code");

    });
}
