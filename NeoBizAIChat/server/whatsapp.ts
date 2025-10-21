// Reference: whatsapp-web.js integration
import pkg from "whatsapp-web.js";
const { Client, LocalAuth } = pkg;
import QRCode from "qrcode";
import { storage } from "./storage";
import { handleIncomingMessage } from "./gemini-assistant";

let whatsappClient: Client | null = null;
let isInitializing = false;

export async function initializeWhatsApp(): Promise<void> {
  if (whatsappClient || isInitializing) {
    return;
  }

  isInitializing = true;

  try {
    whatsappClient = new Client({
      authStrategy: new LocalAuth({
        clientId: "neobiz-ai-chat",
      }),
      puppeteer: {
        headless: true,
        args: [
          "--no-sandbox",
          "--disable-setuid-sandbox",
          "--disable-dev-shm-usage",
          "--disable-accelerated-2d-canvas",
          "--no-first-run",
          "--no-zygote",
          "--disable-gpu",
        ],
      },
    });

    whatsappClient.on("qr", async (qr) => {
      console.log("QR Code received");
      try {
        const qrDataUrl = await QRCode.toDataURL(qr);
        await storage.updateWhatsappSession({
          status: "qr_ready",
          qrCode: qrDataUrl,
        });
      } catch (error) {
        console.error("Error generating QR code:", error);
      }
    });

    whatsappClient.on("ready", async () => {
      console.log("WhatsApp client is ready!");
      await storage.updateWhatsappSession({
        status: "connected",
        qrCode: null,
        lastConnected: new Date(),
      });
    });

    whatsappClient.on("authenticated", async () => {
      console.log("WhatsApp authenticated");
      await storage.updateWhatsappSession({
        status: "connected",
      });
    });

    whatsappClient.on("auth_failure", async (msg) => {
      console.error("Authentication failure:", msg);
      await storage.updateWhatsappSession({
        status: "disconnected",
        qrCode: null,
      });
    });

    whatsappClient.on("disconnected", async (reason) => {
      console.log("WhatsApp disconnected:", reason);
      await storage.updateWhatsappSession({
        status: "disconnected",
        qrCode: null,
      });
      whatsappClient = null;
    });

    whatsappClient.on("message", async (message) => {
      try {
        const config = await storage.getBusinessConfig();
        if (!config?.aiEnabled) {
          return;
        }

        const contact = await message.getContact();
        const response = await handleIncomingMessage(
          message.body,
          contact.number,
          contact.pushname || contact.number
        );

        if (response) {
          await message.reply(response);
        }
      } catch (error) {
        console.error("Error handling message:", error);
      }
    });

    await storage.saveWhatsappSession({
      sessionId: "neobiz-session-" + Date.now(),
      status: "connecting",
      qrCode: null,
      pairingCode: null,
    });

    await whatsappClient.initialize();
    isInitializing = false;
  } catch (error) {
    console.error("Error initializing WhatsApp:", error);
    isInitializing = false;
    whatsappClient = null;
    await storage.updateWhatsappSession({
      status: "disconnected",
    });
  }
}

export async function disconnectWhatsApp(): Promise<void> {
  if (whatsappClient) {
    await whatsappClient.destroy();
    whatsappClient = null;
    await storage.updateWhatsappSession({
      status: "disconnected",
      qrCode: null,
    });
  }
}

export async function pairWithCode(code: string): Promise<void> {
  if (!whatsappClient) {
    throw new Error("WhatsApp client not initialized");
  }

  await storage.updateWhatsappSession({
    pairingCode: code,
    status: "connecting",
  });

  // Note: Pairing code functionality depends on whatsapp-web.js version
  // This is a placeholder for the actual implementation
}

export function getWhatsAppClient(): Client | null {
  return whatsappClient;
}
