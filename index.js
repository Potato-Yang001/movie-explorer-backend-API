let express = require("express");
const cors = require("cors");
const { Pool } = require("pg");
const path = require("path");
const { DATABASE_URL } = process.env;
require("dotenv").config();

let app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

async function getPostgresVersion() {
  const client = await pool.connect();

  try {
    const res = await client.query("SELECT version()");
    console.log(res.rows[0]);
  } finally {
    client.release();
  }
}

getPostgresVersion();

/*app.post("/", (req, res) => {
  res.sendFile(path.join(__dirname + "/index.html"));
});*/

// create favorites
app.post("/favorites", async (req, res) => {
  const client = await pool.connect();

  try {
    const { username, movie_id, title, poster_url, watch_time } = req.body;
    console.log("Receive favorites", req.body);

    const favoritesResult = await client.query(
      "INSERT INTO favorites (username, movie_id, title, poster_url, watch_time) VALUES ($1,$2,$3,$4, $5) RETURNING*",
      [username, movie_id, title, poster_url, watch_time],
    );

    res.status(201).json(favoritesResult.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
});

// get favorites
app.get("/favorites", async (req, res) => {
  const client = await pool.connect();

  try {
    const result = await client.query("SELECT * FROM favorites");
    res.json(result.rows);
  } catch (error) {
    res.status(500).send("Error occurred");
  } finally {
    client.release();
  }
});

// delete favorites
app.delete("/favorites/:id", async (req, res) => {
  const id = req.params.id;
  const client = await pool.connect();

  try {
    const deleteFavorite = "DELETE FROM favorites WHERE id = $1";
    await client.query(deleteFavorite, [id]);

    res
      .status(200)
      .json({ message: "Movie delete successfully form the favorites" });
  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    client.release();
  }
});

//update the watch time
app.put("/favorites/:id", async (req, res) => {
  const id = req.params.id;
  const { watch_time } = req.body;
  const client = await pool.connect();

  try {
    const updateMovie = "UPDATE favorites SET watch_time = $1 WHERE id = $2";
    const result = await client.query(updateMovie, [watch_time, id]);

    if (result.rowCount === 0) {
      res.status(404).json({ message: "Movie not found" });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
});

app.listen(3000, () => {
  console.log("Okie, can start");
});
