const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();

app.use(
  cors({
    origin: "*",
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const uploadDir = path.join(__dirname, "upload_images");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
  console.log(" Created upload_images directory");
}

app.use("/upload_images", express.static(uploadDir));

const db = mysql.createConnection({
  host: "sql7.freesqldatabase.com",
  user: "sql7802131",
  password: "8ZFucNZrfR",
  database: "sql7802131",
  port: 3306,
});

db.connect((err) => {
  if (err) {
    console.error(" Database connection failed:", err);
    console.error("Error details:", err.message);
  } else {
    console.log(" Connected to MySQL database");
  }
});

db.query(
  `
    CREATE TABLE IF NOT EXISTS images (
        id INT AUTO_INCREMENT PRIMARY KEY,
        filename VARCHAR(255) NOT NULL,
        path VARCHAR(255) NOT NULL,
        uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
`,
  (err) => {
    if (err) {
      console.error(" Error creating table:", err);
    } else {
      console.log(" Images table ready");
    }
  }
);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueName + path.extname(file.originalname));
  },
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
});

app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    message: "Server is running",
    timestamp: new Date().toISOString(),
    uploadDir: uploadDir,
  });
});

app.get("/test", (req, res) => {
  res.json({ message: "Test endpoint works!", timestamp: new Date() });
});

app.get("/images", (req, res) => {
  console.log("📨 GET /images request received");

  db.query("SELECT * FROM images ORDER BY uploaded_at DESC", (err, results) => {
    if (err) {
      console.error(" Database error:", err);
      return res.status(500).json({
        message: "Database error",
        error: err.message,
      });
    }
    console.log(` Sending ${results.length} images to client`);
    res.json(results);
  });
});

app.delete("/images/:id", (req, res) => {
  const imageId = req.params.id;
  console.log(`🗑️ DELETE request for image ID: ${imageId}`);

  db.query("SELECT * FROM images WHERE id = ?", [imageId], (err, results) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).json({ message: "Database error" });
    }

    if (results.length === 0) {
      console.log("Image not found in database");
      return res.status(404).json({ message: "Image not found" });
    }

    const image = results[0];
    console.log("Found image:", image);

    const filename = image.path.replace("/upload_images/", "");
    const filePath = path.join(uploadDir, filename);

    console.log("Attempting to delete file:", filePath);

    fs.unlink(filePath, (fsErr) => {
      if (fsErr) {
        console.error("Failed to delete file from filesystem:", fsErr);
      } else {
        console.log("File deleted successfully from filesystem");
      }

      db.query("DELETE FROM images WHERE id = ?", [imageId], (delErr) => {
        if (delErr) {
          console.error("Failed to delete from database:", delErr);
          return res
            .status(500)
            .json({ message: "Failed to delete from database" });
        }

        console.log("Image deleted successfully from database");
        res.json({ message: "Image deleted successfully" });
      });
    });
  });
});

app.post("/upload", upload.array("images", 10), (req, res) => {
  console.log("📨 POST /upload");
  console.log("Files received:", req.files ? req.files.length : 0);

  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ message: "No files uploaded" });
  }

  const files = req.files.map((file) => ({
    filename: file.filename,
    path: `/upload_images/${file.filename}`,
  }));

  const values = files.map((f) => [f.filename, f.path]);

  db.query(
    "INSERT INTO images (filename, path) VALUES ?",
    [values],
    (err, result) => {
      if (err) {
        console.error("DB error:", err);
        return res
          .status(500)
          .json({ message: "Database error", error: err.message });
      }

      console.log("Saved to DB:", result.affectedRows);
      res.json({
        message: `Uploaded ${files.length} image(s) successfully.`,
        images: files,
      });
    }
  );
});

app.use((error, req, res, next) => {
  console.error("Server error:", error);
  res.status(500).json({
    message: "Internal server error",
    error: error.message,
  });
});

app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(` Server running on http://localhost:${PORT}`);
  console.log(` Upload directory: ${uploadDir}`);
  console.log(` Health check: http://localhost:${PORT}/health`);
  console.log(` Images endpoint: http://localhost:${PORT}/images`);
});
