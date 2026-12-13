addCommand({ pattern: "^repo$", access: "all", desc: "Get the bot's GitHub repository link." }, async (msg, match, sock, rawMessage) => {
    const grupId = msg.key.remoteJid;
    const repoText = `⚔️ *NeneBot GitHub Repository* ⚔️\n\n` +
                     `🌟 *Star the repo to show support!*\n` +
                     `🔗 https://github.com/KanjutBadag69/NeneBot\n\n` +
                     `_Developer: *Nozomi*_`;

    if (msg.key.fromMe) {
        return await sock.sendMessage(grupId, { text: repoText, edit: msg.key });
    } else {
        return await sock.sendMessage(grupId, { text: repoText }, { quoted: rawMessage.messages[0] });
    }
});
