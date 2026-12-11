let berjalan = false;

export async function startBackground(video) {
  if (berjalan) return;
  berjalan = true;

  // kanvas kerja DeepAR: seukuran kamera, di luar layar
  const w = video.videoWidth || 640;
  const h = video.videoHeight || 480;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.style.cssText = `position:fixed;left:-10000px;top:0;width:${w}px;height:${h}px`;
  document.body.appendChild(canvas);

  try {
    const deepar = await import("deepar");
    const deepAR = await deepar.initialize({
      licenseKey: process.env.NEXT_PUBLIC_DEEPAR_KEY,
      canvas,
      rootPath: "https://cdn.jsdelivr.net/npm/deepar@5.6.22/",
      additionalOptions: { cameraConfig: { disableDefaultCamera: true } },
    });
    deepAR.setVideoElement(video, true);
    await deepAR.switchEffect("/assets/bg.deepar");

    // hasil efek ditampilkan persis seperti video kamera
    const hasil = document.createElement("video");
    hasil.muted = true;
    hasil.playsInline = true;
    hasil.srcObject = canvas.captureStream(30);
    hasil.style.cssText =
      "position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover";
    await hasil.play();
    video.parentElement.appendChild(hasil);

    console.log("[BG] kamera", w, h, "| kanvas", canvas.width, canvas.height);
  } catch (e) {
    berjalan = false;
    canvas.remove();
    console.warn("DeepAR gagal:", e);
  }
}
