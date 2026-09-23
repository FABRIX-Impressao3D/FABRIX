import express from "express";

const app = express();
const port = Number(process.env.PORT) || 3333;

app.get("/health", (req, res) => {
  return res.status(200).json({
    status: "ok",
    message: "FABRIX API está rodando",
  });
});

app.listen(port, () => {
  console.log(`A API do FABRIX está rodando em http://localhost:${port}`);
});
