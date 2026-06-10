const { Client, GatewayIntentBits } = require('discord.js');
const { WebSocketServer } = require('ws');

// Переменные окружения (задаются на хостинге)
const DISCORD_BOT_TOKEN = process.env.DISCORD_BOT_TOKEN;
const DISCORD_CHANNEL_ID = process.env.DISCORD_CHANNEL_ID;
const PORT = process.env.PORT || 8080; // Render сам выдает порт

if (!DISCORD_BOT_TOKEN || !DISCORD_CHANNEL_ID) {
    console.error("❌ ОШИБКА: Переменные DISCORD_BOT_TOKEN или DISCORD_CHANNEL_ID не настроены на хостинге!");
    process.exit(1);
}

// 1. Запуск WebSocket сервера для Tampermonkey
const wss = new WebSocketServer({ port: PORT });
let browserClient = null;

wss.on('connection', (ws) => {
    console.log("► Скрипт игры успешно подключился к WebSocket мосту!");
    browserClient = ws;
    
    ws.on('close', () => {
        console.log("❌ Скрипт игры отключился от моста.");
        browserClient = null;
    });
});

// 2. Создание Дискорд бота
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

client.on('ready', () => {
    console.log(`► Дискорд бот ${client.user.tag} запущен и готов к работе!`);
});

client.on('messageCreate', (message) => {
    // Слушаем только нужный канал
    if (message.channel.id !== DISCORD_CHANNEL_ID) return;
    
    // Игнорируем сообщения от вебхука LovelyBot, чтобы не зациклить чат
    if (message.author.discriminator === "0000" && message.author.username === "LovelyBot") return;

    // Форматируем сообщение для отправки в игру
    const gameMessage = `${message.author.username}: ${message.content}`;
    console.log(`[ДС -> Игра] ${gameMessage}`);

    // Отправляем сообщение в Tampermonkey (в игру)
    if (browserClient && browserClient.readyState === browserClient.OPEN) {
        browserClient.send(JSON.stringify({ message: gameMessage }));
    }
});

client.login(DISCORD_BOT_TOKEN);