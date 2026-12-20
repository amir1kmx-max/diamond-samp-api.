const express = require("express");
const dgram = require("dgram");

const app = express();
const PORT = process.env.PORT || 3000;

const IP = "85.133.205.40";
const GAME_PORT = 9999;

app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    next();
});

function queryServer() {
    return new Promise((resolve) => {
        const socket = dgram.createSocket("udp4");

        const packet = Buffer.from([
            83, 65, 77, 80,
            85, 133, 205, 40,
            GAME_PORT & 255,
            (GAME_PORT >> 8) & 255,
            105
        ]);

        const timer = setTimeout(() => {
            socket.close();
            resolve({ online: false });
        }, 5000);

        socket.on("message", (msg) => {
            clearTimeout(timer);
            socket.close();

            try {
                if (msg[0] !== 105 || msg.length < 10) {
                    return resolve({ online: false });
                }

                let offset = 1;
                const password = msg[offset++];
                const players = msg.readUInt16LE(offset);
                offset += 2;

                const maxPlayers = msg.readUInt16LE(offset);
                offset += 2;

                function readString() {
                    const length = msg.readUInt32LE(offset);
                    offset += 4;

                    const value = msg.toString(
                        "utf8", offset, offset + length
                    );

                    offset += length;
                    return value;
                }

                resolve({
                    online: true,
                    password: password === 1,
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

        socket.send(packet, GAME_PORT, IP);
    });
}

app.get("/", (req, res) => {
    res.send("Diamond Samp API is running!");
});

app.get("/api/status", async (req, res) => {
    res.json(await queryServer());
});

app.listen(PORT, "0.0.0.0", () => {
    console.log("API started on port " + PORT);
});
