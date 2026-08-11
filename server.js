const express = require("express");
const cors = require("cors");
require("dotenv").config();

const pool = require("./db");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {

    res.json({
        message: "Media Gallery API is running"
    });

});
        

function verifyToken(req, res, next) {

    const authHeader =
        req.headers.authorization;

    if (!authHeader) {

        return res.status(401).json({
            success: false,
            message: "Token required"
        });

    }

    const token =
        authHeader.replace("Bearer ", "");

    if (token !== process.env.API_TOKEN) {

        return res.status(403).json({
            success: false,
            message: "Invalid token"
        });

    }

    next();
}











app.get("/api/media", async (req, res) => {

    try {

        const [rows] = await pool.query(`
            SELECT *
            FROM media
            ORDER BY id DESC
        `);

        res.json({
            success: true,
            media: rows
        });

    } catch (error) {

        console.error("GET MEDIA ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load media"
        });

    }

});

app.get("/api/media/:id", async (req, res) => {

    try {

        const { id } = req.params;

        const [rows] = await pool.query(
            `
            SELECT *
            FROM media
            WHERE id = ?
            `,
            [id]
        );

        if (rows.length === 0) {

            return res.status(404).json({
                success: false,
                message: "Media not found"
            });

        }

        res.json({
            success: true,
            media: rows[0]
        });

    } catch (error) {

        console.error("GET SINGLE MEDIA ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load media"
        });

    }

});

app.post("/api/media",verifyToken, async (req, res) => {

    try {

        const {
            title,
            price,
            link,
            fbLink,
            type
        } = req.body;

        if (!title || !link) {

            return res.status(400).json({
                success: false,
                message: "Title and link are required"
            });

        }

        const [result] = await pool.query(
            `
            INSERT INTO media
            (
                title,
                price,
                link,
                fb_link,
                type
            )
            VALUES (?, ?, ?, ?, ?)
            `,
            [
                title,
                price || 0,
                link,
                fbLink || "",
                type || "photo"
            ]
        );

        res.status(201).json({

            success: true,

            message: "Media added successfully",

            media: {
                id: result.insertId,
                title,
                price: price || 0,
                link,
                fbLink: fbLink || "",
                type: type || "photo"
            }

        });

    } catch (error) {

        console.error("ADD MEDIA ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Failed to add media"
        });

    }

});

app.delete("/api/media/:id",verifyToken, async (req, res) => {

    const connection = await pool.getConnection();

    try {

        const { id } = req.params;

        await connection.beginTransaction();

        await connection.query(
            `
            DELETE FROM gallery_photos
            WHERE media_id = ?
            `,
            [id]
        );

        const [result] = await connection.query(
            `
            DELETE FROM media
            WHERE id = ?
            `,
            [id]
        );

        if (result.affectedRows === 0) {

            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Media not found"
            });

        }

        await connection.commit();

        res.json({

            success: true,

            message: "Media and gallery deleted successfully"

        });

    } catch (error) {

        await connection.rollback();

        console.error("DELETE MEDIA ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Failed to delete media"
        });

    } finally {

        connection.release();

    }

});

app.get("/api/gallery/:mediaId", async (req, res) => {

    try {

        const { mediaId } = req.params;

        const [rows] = await pool.query(
            `
            SELECT *
            FROM gallery_photos
            WHERE media_id = ?
            ORDER BY id DESC
            `,
            [mediaId]
        );

        res.json({

            success: true,

            gallery: rows

        });

    } catch (error) {

        console.error("GET GALLERY ERROR:", error);

        res.status(500).json({

            success: false,

            message: "Failed to load gallery"

        });

    }

});

app.post("/api/gallery",verifyToken, async (req, res) => {

    try {

        const {
            mediaId,
            photo,
            description
        } = req.body;

        if (!mediaId) {

            return res.status(400).json({

                success: false,

                message: "Media ID is required"

            });

        }

        if (!photo && !description) {

            return res.status(400).json({

                success: false,

                message: "Photo or description is required"

            });

        }

        const [result] = await pool.query(
            `
            INSERT INTO gallery_photos
            (
                media_id,
                photo,
                description
            )
            VALUES (?, ?, ?)
            `,
            [
                mediaId,
                photo || "",
                description || ""
            ]
        );

        res.status(201).json({

            success: true,

            message: "Gallery item added successfully",

            gallery: {

                id: result.insertId,

                media_id: mediaId,

                photo: photo || "",

                description: description || ""

            }

        });

    } catch (error) {

        console.error("ADD GALLERY ERROR:", error);

        res.status(500).json({

            success: false,

            message: "Failed to add gallery item"

        });

    }

});

app.delete("/api/gallery/:id",verifyToken, async (req, res) => {

    try {

        const { id } = req.params;

        const [result] = await pool.query(
            `
            DELETE FROM gallery_photos
            WHERE id = ?
            `,
            [id]
        );

        if (result.affectedRows === 0) {

            return res.status(404).json({

                success: false,

                message: "Gallery item not found"

            });

        }

        res.json({

            success: true,

            message: "Gallery item deleted successfully"

        });

    } catch (error) {

        console.error("DELETE GALLERY ERROR:", error);

        res.status(500).json({

            success: false,

            message: "Failed to delete gallery item"

        });

    }

});

app.use((req, res) => {

    res.status(404).json({

        success: false,

        message: "API route not found"

    });

});

app.use((err, req, res, next) => {

    console.error("SERVER ERROR:", err);

    res.status(500).json({

        success: false,

        message: "Internal server error"

    });

});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {

    console.log(
        `Server running on http://localhost:${PORT}`
    );

});