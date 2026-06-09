// --- JakeCraft 3D Engine Starter ---
// WebGL + Java-style camera movement

const canvas = document.getElementById("game");
const gl = canvas.getContext("webgl");

canvas.width = innerWidth;
canvas.height = innerHeight;

// Basic shader setup
const vertexShaderSrc = `
attribute vec3 position;
uniform mat4 projection;
uniform mat4 view;
void main() {
  gl_Position = projection * view * vec4(position, 1.0);
}
`;

const fragmentShaderSrc = `
precision mediump float;
void main() {
  gl_FragColor = vec4(0.6, 0.8, 1.0, 1.0);
}
`;

function compileShader(type, src) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  return shader;
}

const vs = compileShader(gl.VERTEX_SHADER, vertexShaderSrc);
const fs = compileShader(gl.FRAGMENT_SHADER, fragmentShaderSrc);

const program = gl.createProgram();
gl.attachShader(program, vs);
gl.attachShader(program, fs);
gl.linkProgram(program);
gl.useProgram(program);

// Cube vertices
const cube = new Float32Array([
  -1,-1,-1,  1,-1,-1,  1, 1,-1,
  -1,-1,-1,  1, 1,-1, -1, 1,-1,
  -1,-1, 1,  1,-1, 1,  1, 1, 1,
  -1,-1, 1,  1, 1, 1, -1, 1, 1,
]);

const buffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
gl.bufferData(gl.ARRAY_BUFFER, cube, gl.STATIC_DRAW);

const posLoc = gl.getAttribLocation(program, "position");
gl.enableVertexAttribArray(posLoc);
gl.vertexAttribPointer(posLoc, 3, gl.FLOAT, false, 0, 0);

// Camera
let camX = 0, camY = 1.6, camZ = 5;
let yaw = 0, pitch = 0;
let keys = {};

document.addEventListener("keydown", e => keys[e.key] = true);
document.addEventListener("keyup", e => keys[e.key] = false);

canvas.requestPointerLock = canvas.requestPointerLock || canvas.webkitRequestPointerLock;
canvas.onclick = () => canvas.requestPointerLock();

document.addEventListener("mousemove", e => {
  if (document.pointerLockElement === canvas) {
    yaw -= e.movementX * 0.002;
    pitch -= e.movementY * 0.002;
    pitch = Math.max(-1.5, Math.min(1.5, pitch));
  }
});

// Matrix helpers
function mat4() {
  return new Float32Array(16);
}

function perspective(out, fov, aspect, near, far) {
  const f = 1.0 / Math.tan(fov / 2);
  out[0] = f / aspect;
  out[5] = f;
  out[10] = (far + near) / (near - far);
  out[11] = -1;
  out[14] = (2 * far * near) / (near - far);
}

function look(out, x, y, z, yaw, pitch) {
  const cx = Math.cos(yaw), sx = Math.sin(yaw);
  const cy = Math.cos(pitch), sy = Math.sin(pitch);

  const fx = cx * cy;
  const fy = sy;
  const fz = sx * cy;

  out[0] = cx; out[1] = 0; out[2] = sx; out[3] = 0;
  out[4] = sx * sy; out[5] = cy; out[6] = -cx * sy; out[7] = 0;
  out[8] = -sx * cy; out[9] = sy; out[10] = cx * cy; out[11] = 0;
  out[12] = -(x * out[0] + y * out[4] + z * out[8]);
  out[13] = -(x * out[1] + y * out[5] + z * out[9]);
  out[14] = -(x * out[2] + y * out[6] + z * out[10]);
  out[15] = 1;
}

const projection = mat4();
perspective(projection, Math.PI / 3, canvas.width / canvas.height, 0.1, 1000);

const projectionLoc = gl.getUniformLocation(program, "projection");
const viewLoc = gl.getUniformLocation(program, "view");

gl.uniformMatrix4fv(projectionLoc, false, projection);

function loop() {
  // Movement
  const speed = 0.1;
  const forwardX = Math.sin(yaw);
  const forwardZ = Math.cos(yaw);

  if (keys["w"]) { camX += forwardX * speed; camZ += forwardZ * speed; }
  if (keys["s"]) { camX -= forwardX * speed; camZ -= forwardZ * speed; }
  if (keys["a"]) { camX += forwardZ * speed; camZ -= forwardX * speed; }
  if (keys["d"]) { camX -= forwardZ * speed; camZ += forwardX * speed; }

  const view = mat4();
  look(view, camX, camY, camZ, yaw, pitch);

  gl.uniformMatrix4fv(viewLoc, false, view);

  gl.clearColor(0.4, 0.6, 1.0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);

  gl.drawArrays(gl.TRIANGLES, 0, cube.length / 3);

  requestAnimationFrame(loop);
}

loop();
