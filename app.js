import express from "express";
import multer from "multer";
import AWS from "aws-sdk";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

// Helper variables for __dirname in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Express app setup
const app = express();
const port = process.env.PORT || 3000;

app.set("view engine", "ejs");
app.use(express.static("public"));
app.use(express.urlencoded({ extended: true }));

// AWS SDK configuration
AWS.config.update({
  region: process.env.AWS_REGION,
});

const s3 = new AWS.S3();

// Multer setup (in-memory file storage)
const upload = multer({ storage: multer.memoryStorage() });

// Home page — show images
app.get("/", async (req, res) => {
  try {
    const data = await s3.listObjectsV2({
      Bucket: process.env.S3_BUCKET_NAME,
    }).promise();

    const images = data.Contents.map((item) => {
      return `https://${process.env.S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${item.Key}`;
    });

    res.render("index", { images });
  } catch (err) {
    console.error("Error fetching images:", err);
    res.send("Error loading gallery.");
  }
});

// Upload form page
app.get("/upload", (req, res) => {
  res.render("upload");
});

// Handle file upload
app.post("/upload", upload.single("image"), async (req, res) => {
  if (!req.file) {
    return res.send("Please select an image to upload.");
  }

  const params = {
    Bucket: process.env.S3_BUCKET_NAME,
    Key: `${Date.now()}_${path.basename(req.file.originalname)}`,
    Body: req.file.buffer,
    ContentType: req.file.mimetype,
  };

  try {
    await s3.upload(params).promise();
    console.log("Image uploaded:", params.Key);
    res.redirect("/");
  } catch (err) {
    console.error("Upload failed:", err);
    res.send("Failed to upload image.");
  }
});

app.listen(port, () => {
  console.log(`✅ Server running at http://localhost:${port}`);
});
