const TEST_IMAGE_URL = "https://placehold.co/400x300/png?text=food";

async function main() {
  const imgRes = await fetch(TEST_IMAGE_URL);
  if (!imgRes.ok) throw new Error(`image fetch ${imgRes.status}`);
  const buffer = Buffer.from(await imgRes.arrayBuffer());
  const mime = imgRes.headers.get("content-type") ?? "image/png";
  const image = `data:${mime};base64,${buffer.toString("base64")}`;

  const res = await fetch("http://localhost:3001/api/ingredients/recognize", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ image, locale: "ko" }),
  });

  const body = await res.json();
  console.log("HTTP", res.status);
  console.log(JSON.stringify(body, null, 2));
  process.exit(res.ok ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
