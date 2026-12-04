// The MIT License (MIT)

// Copyright (c) 2014 Joey Dehnert

// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:

// The above copyright notice and this permission notice shall be included in
// all copies or substantial portions of the Software.

// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// DEALINGS IN THE SOFTWARE.

"use strict";

const options = new URLSearchParams(location.search);
const isGorb = options.get("edition") === "gorb";
if (isGorb) {
  document.documentElement.classList.add("gorb");
  document.title = "Gorb Boy Camera";
  document.querySelector("h1").textContent = "Gorb Boy Camera";
  document.querySelector("#save").download = "gorb-boy-camera.png";
} else if (options.get("layout") === "classic") {
  document.documentElement.classList.add("classic");
}

const video = document.querySelector("video");
const canvas = document.querySelector("canvas");
const context = canvas.getContext("2d", { willReadFrequently: true });
const status = document.querySelector('[role="status"]');
const start = document.querySelector("#start");
const capture = document.querySelector("#capture");
const retake = document.querySelector("#retake");
const stop = document.querySelector("#stop");
const save = document.querySelector("#save");
const palette = [[15, 56, 15], [48, 98, 48], [139, 172, 15], [155, 188, 15]];
const frame = new Image();
if (!isGorb) frame.src = "./images/gboy-screencap.jpg";

let stream;
let animation;
let cameraRequest = 0;

function render() {
  if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
    const scale = Math.max(canvas.width / video.videoWidth, canvas.height / video.videoHeight);
    const width = canvas.width / scale;
    const height = canvas.height / scale;
    context.save();
    context.translate(canvas.width, 0);
    context.scale(-1, 1);
    context.drawImage(video, (video.videoWidth - width) / 2, (video.videoHeight - height) / 2,
      width, height, 0, 0, canvas.width, canvas.height);
    context.restore();

    const image = context.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = image.data;
    for (let i = 0; i < pixels.length; i += 4) {
      const green = pixels[i + 1];
      const color = palette[green <= 77 ? 0 : green <= 135 ? 1 : green <= 180 ? 2 : 3];
      pixels.set(color, i);
    }
    context.putImageData(image, 0, 0);
    capture.disabled = false;
  }
  animation = requestAnimationFrame(render);
}

function showLiveCamera() {
  capture.hidden = false;
  capture.disabled = true;
  retake.hidden = save.hidden = true;
  save.removeAttribute("href");
  status.textContent = "Camera is live.";
  render();
}

function stopCamera(message = "Camera stopped.") {
  cameraRequest++;
  cancelAnimationFrame(animation);
  stream?.getTracks().forEach(track => track.stop());
  stream = undefined;
  video.srcObject = null;
  context.clearRect(0, 0, canvas.width, canvas.height);
  capture.hidden = retake.hidden = stop.hidden = save.hidden = true;
  save.removeAttribute("href");
  start.hidden = false;
  start.disabled = false;
  status.textContent = message;
}

start.addEventListener("click", async () => {
  if (!navigator.mediaDevices?.getUserMedia) {
    status.textContent = "Camera access requires a supported browser and HTTPS or localhost.";
    return;
  }

  const request = ++cameraRequest;
  start.disabled = true;
  status.textContent = "Waiting for camera access…";
  try {
    const camera = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    if (request !== cameraRequest) {
      camera.getTracks().forEach(track => track.stop());
      return;
    }
    stream = camera;
    camera.getVideoTracks().forEach(track => {
      track.addEventListener("ended", () => {
        if (stream === camera) stopCamera("Camera disconnected. You can start it again.");
      }, { once: true });
    });
    video.srcObject = stream;
    await video.play();
    if (request !== cameraRequest) return;
    start.hidden = true;
    stop.hidden = false;
    showLiveCamera();
  } catch (error) {
    if (request !== cameraRequest) return;
    stopCamera(error.name === "NotAllowedError"
      ? "Camera access was denied. Check your browser permissions and try again."
      : "Could not start the camera. Check that it is connected and available.");
  }
});

function drawReceipt(photo) {
  const { width, height } = photo.canvas;
  const ink = "#292624";
  const paper = "#f8f3e7";

  // Leave the pixels outside the cut paper transparent.
  photo.save();
  photo.beginPath();
  photo.moveTo(0, 0);
  for (let x = 8; x <= width; x += 8) {
    photo.lineTo(x, x % 16 ? 7 : 0);
  }
  photo.lineTo(width, height);
  for (let x = width - 8; x >= 0; x -= 8) {
    photo.lineTo(x, height - (x % 16 ? 7 : 0));
  }
  photo.closePath();
  photo.clip();

  const stock = photo.createLinearGradient(0, 0, width, 0);
  stock.addColorStop(0, "#e8dfce");
  stock.addColorStop(0.07, paper);
  stock.addColorStop(0.93, paper);
  stock.addColorStop(1, "#e8dfce");
  photo.fillStyle = stock;
  photo.fillRect(0, 0, width, height);

  const print = document.createElement("canvas");
  print.width = canvas.width;
  print.height = canvas.height;
  const printContext = print.getContext("2d");
  const image = context.getImageData(0, 0, print.width, print.height);
  const inkPalette = [[41, 38, 36], [104, 97, 88], [179, 170, 154], [248, 243, 231]];
  const tones = new Map(palette.map((color, index) => [color[1], inkPalette[index]]));
  for (let i = 0; i < image.data.length; i += 4) {
    image.data.set(tones.get(image.data[i + 1]), i);
  }
  printContext.putImageData(image, 0, 0);
  photo.drawImage(print, 24, 112, print.width * 4, print.height * 4);

  photo.fillStyle = ink;
  photo.textAlign = "center";
  photo.font = "bold 30px monospace";
  photo.fillText("Ultra Gorb Boy Camera <3", width / 2, 66);
  photo.font = "22px monospace";
  photo.fillText("suhnthun.com", width / 2, height - 23);
  photo.strokeStyle = ink;
  photo.setLineDash([8, 6]);
  photo.beginPath();
  photo.moveTo(24, 89.5);
  photo.lineTo(width - 24, 89.5);
  photo.moveTo(24, 586.5);
  photo.lineTo(width - 24, 586.5);
  photo.stroke();
  photo.restore();
}

capture.addEventListener("click", () => {
  cancelAnimationFrame(animation);
  const output = document.createElement("canvas");
  output.width = isGorb ? 560 : 785;
  output.height = isGorb ? 656 : 785;
  const photo = output.getContext("2d");
  photo.imageSmoothingEnabled = false;

  if (isGorb) {
    drawReceipt(photo);
  } else if (frame.naturalWidth) {
    photo.drawImage(frame, 0, 0, output.width, output.height);
    photo.drawImage(canvas, 158, 192, 473, 431);
  } else {
    output.width = canvas.width;
    output.height = canvas.height;
    photo.drawImage(canvas, 0, 0);
  }

  save.href = output.toDataURL("image/png");
  capture.hidden = true;
  retake.hidden = save.hidden = false;
  status.textContent = "Photo captured.";
});

retake.addEventListener("click", showLiveCamera);
stop.addEventListener("click", () => stopCamera());
window.addEventListener("pagehide", () => stopCamera());
