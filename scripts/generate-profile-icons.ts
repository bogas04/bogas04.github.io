import sharp from "sharp";

await Promise.all([
  sharp("public/profile.png").resize(32, 32).png().toFile("public/favicon-32.png"),
  sharp("public/profile.png").resize(180, 180).png().toFile("public/apple-touch-icon.png"),
]);
