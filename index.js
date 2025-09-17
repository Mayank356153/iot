const express = require("express");
const admin = require("firebase-admin");
const cors = require("cors");
const bodyParser = require("body-parser");
const fs = require("fs/promises");
const path = require("path");

// __dirname is already a global variable. No need to declare it.

// Initialize Firebase Admin
// Correctly read the service account file using fs.promises.readFile
async function initializeFirebase() {
  try {
    const serviceAccountPath = path.join(__dirname, "service-account.json");
    const serviceAccountData = await fs.readFile(serviceAccountPath, "utf-8");
    const serviceAccount = JSON.parse(serviceAccountData);

    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
    console.log("Firebase Admin SDK initialized successfully.");
  } catch (error) {
    console.error("Failed to initialize Firebase Admin SDK:", error);
    process.exit(1);
  }
}

// Call the async initialization function
initializeFirebase();

const app = express();
app.use(cors());
app.use(bodyParser.json());

// Simple test route
app.get("/", (req, res) => {
  res.send("FCM backend is running");
});

// POST /send-notification
app.post("/send-notification", async (req, res) => {
  const { tokens, title, body, data } = req.body;

  if (!tokens || !Array.isArray(tokens) || tokens.length === 0 || !title || !body) {
    return res.status(400).json({ error: "Missing required fields (tokens, title, or body)" });
  }

  try {
    const message = {
      notification: { title, body },
      data: data || { click_action: "FLUTTER_NOTIFICATION_CLICK" },
    };

    const response = await admin.messaging().sendEachForMulticast({ tokens, ...message });
    console.log("Successfully sent messages:", response);
    res.json({ success: true, response });
  } catch (error) {
    console.error("Error sending messages:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
