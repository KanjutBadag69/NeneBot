const fs = require('fs');

// ─────────────────────────────────────────────────────────────────────────────
// Shared: build a category command list text
// ─────────────────────────────────────────────────────────────────────────────
function buildCategoryText(category, commands, msg, sock, isSudo) {
    let filtered = [];
    if (category === "all") {
        filtered = commands;
    } else if (category === "group") {
        filtered = commands.filter(x =>
            x.commandInfo.onlyInGroups ||
            ["tagall", "tagadmin", "ban", "add", "promote", "demote", "mute", "unmute", "gmute", "ungmute"].some(p =>
                x.commandInfo.pattern.includes(p)
            )
        );
    } else if (category === "download") {
        filtered = commands.filter(x =>
            ["video", "music", "tiktok", "insta", "wp", "ss", "dream", "sticker", "asticker"].some(p =>
                x.commandInfo.pattern.includes(p)
            )
        );
    } else if (category === "owner") {
        filtered = commands.filter(x => x.commandInfo.access === "sudo");
    }

    const listText = filtered
        .filter(x => !x.commandInfo.dontAddCommandList &&
            (x.commandInfo.access !== "sudo" || isSudo) &&
            (!x.commandInfo.onlyInGroups || msg.key.remoteJid.endsWith('@g.us')) &&
            !(msg.key.remoteJid.split("@")[0] === sock.user.id.split("@")[0] && x.commandInfo.notAvaliablePersonelChat))
        .map((x, index, array) => {
            const { pattern, desc, usage, warn } = x.commandInfo;
            const cmd = `${global.handlers[0]}${pattern.replace(/[\^\$\.\*\+\?\(\)\[\]\{\}\\\\/]/g, '').replace("sS", "")}`;
            return `⌨️ \`\`\`${cmd}\`\`\`${desc ? `\nℹ️ ${desc}` : ''}${usage ? `\n💻 \`\`\`${usage}\`\`\`` : ''}${warn ? `\n⚠️ ${warn}` : ''}${index !== array.length - 1 ? '\n\n' : ''}`;
        })
        .join('');

    const categoryNames = {
        all: "⚔️ All Commands",
        group: "👥 Group Admin Commands",
        download: "📥 Downloader Commands",
        owner: "⚙️ Owner/Sudo Commands"
    };

    return `📜 *${categoryNames[category]}*\n\n${listText.trimEnd()}`;
}

global.buildCategoryText = buildCategoryText;

// ─────────────────────────────────────────────────────────────────────────────
// MENU BANNER: kirim banner NeneBot sebagai header menu.
// Gambar: src/menu_banner.jpg. Jika teks menu muat di caption (<= 1000 karakter),
// menu dikirim sebagai caption gambar. Jika terlalu panjang, banner dikirim dengan
// caption singkat lalu teks menu menyusul sebagai pesan terpisah.
// Jika gambar tidak ada, menu dikirim sebagai teks biasa.
// ─────────────────────────────────────────────────────────────────────────────
const MENU_BANNER_PATH = require('path').join(__dirname, '../src/menu_banner.jpg');
const CAPTION_LIMIT = 1000;
async function sendMenuWithBanner(sock, jid, text, quoted, isFromMe, msgKey) {
    const opts = quoted ? { quoted } : {};
    if (!fs.existsSync(MENU_BANNER_PATH)) {
        if (isFromMe) return await sock.sendMessage(jid, { text, edit: msgKey });
        return await sock.sendMessage(jid, { text }, opts);
    }
    if (text.length <= CAPTION_LIMIT) {
        return await sock.sendMessage(jid, { image: { url: MENU_BANNER_PATH }, caption: text }, opts);
    }
    await sock.sendMessage(jid, { image: { url: MENU_BANNER_PATH }, caption: '✨ *NeneBot Menu*' }, opts);
    return await sock.sendMessage(jid, { text }, opts);
}

// ─────────────────────────────────────────────────────────────────────────────
// MENU SONG: kirim lagu setelah menu terkirim.
// Taruh file lagu di folder media/ dengan nama "menu" (menu.mp3 / menu.m4a / menu.ogg dll).
// Kalau file tidak ada, lagu dilewati tanpa error.
// ─────────────────────────────────────────────────────────────────────────────
const MENU_SONG_MIME = {
    '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg; codecs=opus',
    '.opus': 'audio/ogg; codecs=opus', '.wav': 'audio/wav', '.aac': 'audio/aac'
};
async function sendMenuSong(sock, jid, quoted) {
    try {
        const dir = require('path').join(__dirname, '../media');
        const file = fs.readdirSync(dir).find(f => {
            const ext = require('path').extname(f).toLowerCase();
            return MENU_SONG_MIME[ext] && require('path').basename(f, ext).toLowerCase() === 'menu';
        });
        if (!file) return;
        const ext = require('path').extname(file).toLowerCase();
        await sock.sendMessage(jid, {
            audio: { url: require('path').join(dir, file) },
            mimetype: MENU_SONG_MIME[ext],
            ptt: false
        }, quoted ? { quoted } : {});
    } catch (err) {
        console.error('[menu-song] gagal kirim lagu:', err.message);
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// MENU command
// ─────────────────────────────────────────────────────────────────────────────
addCommand({ pattern: "^men(u|ü) ?(.*)", access: "all", dontAddCommandList: true }, async (msg, match, sock, rawMessage) => {
    let inputCommand = match[2].trim().toLowerCase();

    // Map digit shortcuts
    if (inputCommand === "1") inputCommand = "group";
    else if (inputCommand === "2") inputCommand = "download";
    else if (inputCommand === "3") inputCommand = "owner";
    else if (inputCommand === "4") inputCommand = "all";

    const userId = msg.key.participant || msg.key.remoteJid;
    const isSudo = msg.key.fromMe || global.isSudo(userId);
    const grupId = msg.key.remoteJid;
    const prefix = global.handlers[0];

    async function sendText(text) {
        if (msg.key.fromMe) {
            return await sock.sendMessage(grupId, { text, edit: msg.key });
        } else {
            return await sock.sendMessage(grupId, { text }, { quoted: rawMessage.messages[0] });
        }
    }

    if (!inputCommand) inputCommand = "all";

    if (["all", "group", "download", "owner"].includes(inputCommand)) {
        const menuText = buildCategoryText(inputCommand, global.commands, msg, sock, isSudo);
        await sendMenuWithBanner(sock, grupId, menuText, rawMessage.messages[0], msg.key.fromMe, msg.key);
        return await sendMenuSong(sock, grupId, rawMessage.messages[0]);
    }
    // ── Single command lookup ────────────────────────────────────────────────
    var command = global.commands
        .filter(x => !x.commandInfo.dontAddCommandList &&
            (x.commandInfo.access !== "sudo" || isSudo) &&
            (!x.commandInfo.onlyInGroups || grupId.endsWith('@g.us')) &&
            !(grupId.split("@")[0] === sock.user.id.split("@")[0] && x.commandInfo.notAvaliablePersonelChat))
        .find(x => x.commandInfo.pattern.replace(/[\^\$\.\*\+\?\(\)\[\]\{\}\\\\/]/g, '').replace("sS", "").replace(/ /gmi, "") === inputCommand.replace(/ /gmi, ""));

    if (fs.existsSync(`./modules/${inputCommand}.js`)) command = false;
    let menuText = "";

    if (command) {
        const { pattern, desc, usage, warn, access } = command.commandInfo;
        if (access === "sudo" && !isSudo) {
            menuText = `❌ Command not found: ${inputCommand}`;
        } else {
            menuText = `⌨️ \`\`\`${prefix}${pattern.replace(/[\^\$\.\*\+\?\(\)\[\]\{\}\\\\/]/g, '').replace("sS", "")}\`\`\`${desc ? `\nℹ️ ${desc}` : ''}${usage ? `\n💻 \`\`\`${usage}\`\`\`` : ''}${warn ? `\n⚠️ ${warn}` : ''}`;
        }
    } else {
        try {
            const fileContent = fs.readFileSync(`./modules/${inputCommand}.js`, "utf8");
            const patternValues = fileContent.match(/pattern:\s*"(.*?)"/g)?.map(m => m.split('"')[1].replace(/\\\\/g, "\\")) || [];
            patternValues.forEach(OGpattern => {
                const cmd = global.commands
                    .filter(x => !x.commandInfo.dontAddCommandList &&
                        (x.commandInfo.access !== "sudo" || isSudo) &&
                        (!x.commandInfo.onlyInGroups || grupId.endsWith('@g.us')) &&
                        !(grupId.split("@")[0] === sock.user.id.split("@")[0] && x.commandInfo.notAvaliablePersonelChat))
                    .find(x => x.commandInfo.pattern === OGpattern);
                if (cmd) {
                    const { pattern, desc, usage, warn, access } = cmd.commandInfo;
                    if (access === "sudo" && !isSudo) {
                        menuText = `❌ Command not found: ${inputCommand}`;
                    } else {
                        menuText += `⌨️ \`\`\`${prefix}${pattern.replace(/[\^\$\.\*\+\?\(\)\[\]\{\}\\\\/]/g, '').replace("sS", "")}\`\`\`${desc ? `\nℹ️ ${desc}` : ''}${usage ? `\n💻 \`\`\`${usage}\`\`\`` : ''}${warn ? `\n⚠️ ${warn}` : ''}\n\n`;
                    }
                }
            });
        } catch {
            const allCmds = global.commands.filter(x => !x.commandInfo.dontAddCommandList &&
                (x.commandInfo.access !== "sudo" || isSudo) &&
                (!x.commandInfo.onlyInGroups || grupId.endsWith('@g.us')) &&
                !(grupId.split("@")[0] === sock.user.id.split("@")[0] && x.commandInfo.notAvaliablePersonelChat));

            const modules_means = allCmds.map(x => ({
                pattern: x.commandInfo.pattern.replace(/[\^\$\.\*\+\?\(\)\[\]\{\}\\\\/]/g, '').replace("sS", ""),
                similarity_score: global.similarity.default.stringSimilarity(inputCommand,
                    x.commandInfo.pattern.replace(/[\^\$\.\*\+\?\(\)\[\]\{\}\\\\/]/g, '').replace("sS", "").replace(prefix, ""))
            }));
            modules_means.sort((a, b) => b.similarity_score - a.similarity_score);
            menuText = `_❌ Command not found: ${inputCommand}_\n\n_Did you mean:_ \`\`\`${prefix}${modules_means[0].pattern}\`\`\``;
        }
    }

    await sendText(menuText.trimEnd());
    return await sendMenuSong(sock, grupId, rawMessage.messages[0]);
});

// ─────────────────────────────────────────────────────────────────────────────
// onMessage interceptor: legacy reply with 1-4 to dashboard text
// ─────────────────────────────────────────────────────────────────────────────
addCommand({ pattern: "onMessage", access: "all", dontAddCommandList: true }, async (msg, match, sock, rawMessage) => {
    let text = msg?.message?.conversation || msg?.message?.extendedTextMessage?.text;
    if (!text) return;

    text = text.trim();
    if (!/^[1-4]$/.test(text)) return;

    const quotedMsg = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    if (!quotedMsg) return;

    const quotedText = quotedMsg.conversation || quotedMsg.extendedTextMessage?.text || quotedMsg.imageMessage?.caption || quotedMsg.videoMessage?.caption || quotedMsg.protocolMessage?.editedMessage?.extendedTextMessage?.text || "";
    if (!quotedText) return;

    if (quotedText.includes("NENEBOT") || quotedText.includes("ZORO MENU") || quotedText.includes("RORONOA ZORO MENU") || quotedText.includes("RORONOA ZORO CONSOLE") || quotedText.includes("Zoro Bot Dashboard") || quotedText.includes("ZORO CONSOLE")) {
        const categoryMap = { "1": "group", "2": "download", "3": "owner", "4": "all" };
        const category = categoryMap[text];
        const userId = msg.key.participant || msg.key.remoteJid;
        const isSudo = msg.key.fromMe || global.isSudo(userId);
        const grupId = msg.key.remoteJid;

        const menuText = buildCategoryText(category, global.commands, msg, sock, isSudo);
        await sock.sendMessage(grupId, { text: menuText }, { quoted: rawMessage.messages[0] });
    }
});