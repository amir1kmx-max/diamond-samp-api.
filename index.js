const express = require("express");
const dgram = require("dgram");

const app = express();
const PORT = process.env.PORT || 3000;

const SERVER_IP = "85.133.205.40";
const SERVER_PORT = 9999;

app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    next();
});

function queryServer() {
    return new Promise((resolve) => {
        const socket = dgram.createSocket("udp4");

        const ip = SERVER_IP.split(".").map(Number);

        const packet = Buffer.from([
            83, 65, 77, 80,
            ...ip,
            SERVER_PORT & 255,
            (SERVER_PORT >> 8) & 255,
            105
        ]);

        const timer = setTimeout(() => {
            socket.close();
            resolve({ online: false });
        }, 4000);

        socket.on("message", (msg) => {
            clearTimeout(timer);
            socket.close();

            try {
                if (msg[0] !== 105) {
                    return resolve({ online: false });
                }

                const players = msg.readUInt16LE(2);
                const maxPlayers = msg.readUInt16LE(4);

                let offset = 6;

                function readString() {
                    const end = msg.indexOf(0, offset);
                    if (end === -1) return "";
                    const value = msg.toString("utf8", offset, end);
                    offset = end + 1;
                    return value;
                }

                resolve({
                    online: true,
                    players,
                    maxPlayers,
                    hostname: readString(),
                    gamemode: readString(),
                    language: readString()
                });
            } catch {
                resolve({ online: false });
            }
        });

        socket.on("error", () => {
            clearTimeout(timer);
            socket.close();
            resolve({ online: false });
        });

        socket.send(packet, SERVER_PORT, SERVER_IP);
    });
}

app.get("/", (req, res) => {
    res.send("Diamond Samp API is running!");
});

app.get("/api/status", async (req, res) => {
    const data = await queryServer();
    res.json(data);
});

app.listen(PORT, "0.0.0.0", () => {
    console.log("Diamond Samp API started on port " + PORT);
});
