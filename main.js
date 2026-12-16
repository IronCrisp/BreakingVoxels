import * as THREE from 'three';
import * as CANNON from 'cannon-es';

// --- 1. SETUP SCENE & CAMERA ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87CEEB); 
scene.fog = new THREE.Fog(0x87CEEB, 30, 100);

const camera = new THREE.PerspectiveCamera(
    65,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
);

camera.position.set(0, 8, 25);
camera.lookAt(-0.5, 5, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

// --- FIRST-PERSON CAMERA CONTROLS ---

let yaw = Math.PI;
let pitch = -0.00;

const keys = {};
const movementSpeed = 12;
const sprintMultiplier = 2;
const mouseSensitivity = 0.002;
const rotationSpeed = 1.8; // Radians per second

let isPointerLocked = false;
let isErasing = false;

function updateCameraLook() {
    const direction = new THREE.Vector3(
        Math.sin(yaw) * Math.cos(pitch),
        Math.sin(pitch),
        Math.cos(yaw) * Math.cos(pitch)
    );

    camera.lookAt(camera.position.clone().add(direction));
}

// --- MOUSELOOK TOGGLE ---
const mouselookToggle = document.getElementById('mouselook-toggle');
let mouselookEnabled = false;

// Crosshair
const crosshair = document.createElement('div');
crosshair.id = 'crosshair';
const crosshairStyle = document.createElement('style');
crosshairStyle.textContent = `
    #crosshair {
        position: fixed;
        top: 50%;
        left: 50%;
        width: 18px;
        height: 18px;
        transform: translate(-50%, -50%);
        pointer-events: none;
        z-index: 9999;
        display: none;
    }
    #crosshair::before,
    #crosshair::after {
        content: '';
        position: absolute;
        background: rgba(255, 255, 255, 0.85);
        box-shadow: 0 0 2px rgba(0, 0, 0, 0.9);
        border-radius: 2px;
    }
    #crosshair::before { width: 18px; height: 2px; top: 8px; left: 0; }
    #crosshair::after  { width: 2px; height: 18px; top: 0; left: 8px; }
`;
document.head.appendChild(crosshairStyle);
document.body.appendChild(crosshair);

mouselookToggle.addEventListener('change', () => {
    mouselookEnabled = mouselookToggle.checked;
    crosshair.style.display = mouselookEnabled ? 'block' : 'none';
    if (!mouselookEnabled && isPointerLocked) {
        document.exitPointerLock();
    }
});

renderer.domElement.addEventListener('mousedown', () => {
    if (mouselookEnabled && !isPointerLocked) {
        renderer.domElement.requestPointerLock();
    }
});

document.addEventListener('pointerlockchange', () => {
    isPointerLocked = document.pointerLockElement === renderer.domElement;
});

// --- MOUSEMOVE (preview + erase sweep) ---
window.addEventListener('mousemove', (event) => {
    const activeTool = document.getElementById('tool-select').value;
    const buildShape = document.getElementById('build-shape').value;

    if (isErasing) {
        updateRaycasterMouse(event);
        const intersects = raycaster.intersectObject(voxelMesh);
        if (intersects.length > 0) {
            eraseVoxelArea(intersects[0].point, brushX, brushY, brushZ);
        }
        return;
    }

if (activeTool === 'build' && buildShape === 'voxel') {
    const rayEvent = (isPointerLocked && mouselookEnabled)
        ? { clientX: window.innerWidth / 2, clientY: window.innerHeight / 2 }
        : event;

    const target = computeBuildTarget(rayEvent);

    if (target) {
    previewMesh.scale.set(brushX, brushY, brushZ);
    previewMesh.position.set(
        target.x,
        target.y + (brushY - 1) / 2,
        target.z
    );
    previewMesh.visible = true;
} else {
        previewMesh.visible = false;
    }
} else {
    previewMesh.visible = false;
}
});

// First-person mouse movement
document.addEventListener('mousemove', (event) => {
    if (!isPointerLocked || !mouselookEnabled) return;

    yaw -= event.movementX * mouseSensitivity;
    pitch -= event.movementY * mouseSensitivity;

    pitch = THREE.MathUtils.clamp(pitch, -Math.PI / 2 + 0.01, Math.PI / 2 - 0.01);
    updateCameraLook();
});

document.addEventListener('pointerlockchange', () => {
    if (!isPointerLocked && mouselookEnabled) {
        mouselookEnabled = false;
        mouselookToggle.checked = false;
    }
});

// --- SAVE / LOAD ---
document.getElementById('btn-save').addEventListener('click', () => {
    const data = [];
    for (let i = 0; i < voxelPositions.length; i++) {
        const pos = voxelPositions[i];
        if (!pos) continue;
        const col = new THREE.Color();
        voxelMesh.getColorAt(i, col);
        data.push({ x: pos.x, y: pos.y, z: pos.z, color: '#' + col.getHexString() });
    }
    localStorage.setItem('breakingvoxels-save', JSON.stringify(data));
    alert(`💾 Saved ${data.length} voxels to browser storage.`);
});

document.getElementById('btn-load').addEventListener('click', () => {
    const raw = localStorage.getItem('breakingvoxels-save');
    if (!raw) return alert('No saved scene found.');
    const data = JSON.parse(raw);
    if (!data.length) return alert('Save file is empty.');

    if (!voxelMesh) generateStructure('wall');
    voxelPositions = [];
    voxelMesh.count = 0;
    voxelMesh.instanceMatrix.needsUpdate = true;

    data.forEach(v => addVoxel(new THREE.Vector3(v.x, v.y, v.z), v.color));
    alert(`📂 Loaded ${data.length} voxels.`);
});

// --- KEYBOARD INPUT ---
window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();

    if (
        event.target.tagName === 'INPUT' ||
        event.target.tagName === 'SELECT' ||
        event.target.tagName === 'TEXTAREA'
    ) return;

    // Wireframe turns red immediately when Shift is held
    if (key === 'shift') {
        previewMaterial.color.set(0xff3333);
    }

    if ([
        'w', 'a', 's', 'd',
        'q', 'e',
        ' ', 'control', 'shift'
    ].includes(key)) {
        keys[key] = true;
        event.preventDefault();
    }
});

window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    keys[key] = false;

    if (key === 'shift') {
        previewMaterial.color.set(0xffffff);
    }
});

window.addEventListener('blur', () => {
    Object.keys(keys).forEach(key => { keys[key] = false; });
    previewMaterial.color.set(0xffffff);
});

// --- FIRST-PERSON MOVEMENT ---
function updateCameraMovement(delta) {
    if (keys['e']) yaw -= rotationSpeed * delta;
    if (keys['q']) yaw += rotationSpeed * delta;

    if (keys['q'] || keys['e']) updateCameraLook();

    const forward = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const right   = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));

    const movement = new THREE.Vector3();

    if (keys['w']) movement.add(forward);
    if (keys['s']) movement.sub(forward);
    if (keys['a']) movement.add(right);
    if (keys['d']) movement.sub(right);

    if (keys[' ']) movement.y += 1;
    if (keys['control']) movement.y -= 1;

    if (movement.lengthSq() > 0) {
        movement.normalize();
        const speed = movementSpeed * (keys['shift'] ? sprintMultiplier : 1);
        camera.position.addScaledVector(movement, speed * delta);
    }
}

updateCameraLook();

// --- 2. LIGHTING & GROUND ---
scene.add(new THREE.HemisphereLight(0xc5e3ff, 0x536342, 1.0));
const dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
dirLight.position.set(20, 30, 10);
dirLight.castShadow = true;
dirLight.shadow.camera.left = -30;
dirLight.shadow.camera.right = 30;
dirLight.shadow.camera.top = 30;
dirLight.shadow.camera.bottom = -30;
scene.add(dirLight);

const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) });
const groundBody = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Plane() });
groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
world.addBody(groundBody);

// Procedural grass texture
const grassCanvas = document.createElement('canvas');
grassCanvas.width = 256;
grassCanvas.height = 256;
const grassContext = grassCanvas.getContext('2d');
grassContext.fillStyle = '#587c42';
grassContext.fillRect(0, 0, 256, 256);
for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const radius = Math.random() * 3 + 1;
    const shades = ['#668c4c','#496d38','#759451','#536f3b','#829b5b'];
    grassContext.fillStyle = shades[Math.floor(Math.random() * shades.length)];
    grassContext.globalAlpha = Math.random() * 0.35 + 0.1;
    grassContext.beginPath();
    grassContext.arc(x, y, radius, 0, Math.PI * 2);
    grassContext.fill();
}
grassContext.globalAlpha = 1;

const grassTexture = new THREE.CanvasTexture(grassCanvas);
grassTexture.wrapS = THREE.RepeatWrapping;
grassTexture.wrapT = THREE.RepeatWrapping;
grassTexture.repeat.set(35, 35);
grassTexture.colorSpace = THREE.SRGBColorSpace;

const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(100, 100),
    new THREE.MeshStandardMaterial({ map: grassTexture, roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// --- 3. GLOBAL VARIABLES ---
let voxelMesh = null;
let activeDebris = [];
const DEBRIS_LIFETIME = 5;
let activeProjectiles = [];
let activeExplosions = [];

// Nuke
let activeNukes = [];
let nukeOnCooldown = false;
const NUKE_COOLDOWN = 4;
const NUKE_FALL_HEIGHT = 35;
const NUKE_FALL_SPEED = 25;
let NUKE_RADIUS = 12;

const nukeRadiusSlider = document.getElementById('nuke-radius-slider');
const nukeRadiusValue = document.getElementById('nuke-radius-value');
const nukeRadiusContainer = document.getElementById('nuke-radius-container');

nukeRadiusSlider.addEventListener('input', () => {
    NUKE_RADIUS = Number(nukeRadiusSlider.value);
    nukeRadiusValue.textContent = NUKE_RADIUS;
});

let cameraShakeIntensity = 0;

const voxelGeometry = new THREE.BoxGeometry(1, 1, 1);
const voxelMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
const dummy = new THREE.Object3D();

// Wireframe preview
const previewGeometry = new THREE.BoxGeometry(1.01, 1.01, 1.01);
const previewEdges = new THREE.EdgesGeometry(previewGeometry);
const previewMaterial = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.85,
    depthTest: true
});
const previewMesh = new THREE.LineSegments(previewEdges, previewMaterial);
previewMesh.visible = false;
scene.add(previewMesh);

let explosionRadius = 2.0;

// Brush size
let brushX = 1, brushY = 1, brushZ = 1;
const brushXSlider = document.getElementById('brush-x');
const brushYSlider = document.getElementById('brush-y');
const brushZSlider = document.getElementById('brush-z');
const brushXVal = document.getElementById('brush-x-val');
const brushYVal = document.getElementById('brush-y-val');
const brushZVal = document.getElementById('brush-z-val');
const brushSizeValue = document.getElementById('brush-size-value');

function updateBrushUI() {
    brushX = Number(brushXSlider.value);
    brushY = Number(brushYSlider.value);
    brushZ = Number(brushZSlider.value);
    brushXVal.textContent = brushX;
    brushYVal.textContent = brushY;
    brushZVal.textContent = brushZ;
    brushSizeValue.textContent = `${brushX} × ${brushY} × ${brushZ}`;
    updatePreviewSize();
}

brushXSlider.addEventListener('input', updateBrushUI);
brushYSlider.addEventListener('input', updateBrushUI);
brushZSlider.addEventListener('input', updateBrushUI);
updateBrushUI();

let voxelPositions = [];
let importedImageVoxels = null;

function updatePreviewSize() {
    previewMesh.scale.set(brushX, brushY, brushZ);
}
updatePreviewSize();

// --- 4. PROCEDURAL GENERATION ---
function generateStructure(type) {
    if (voxelMesh) {
        scene.remove(voxelMesh);
        voxelMesh.dispose();
    }
    activeDebris.forEach(debris => {
        scene.remove(debris.mesh);
        world.removeBody(debris.body);
        debris.mesh.material.dispose();
    });
    activeDebris = [];
    voxelPositions = [];

    let maxCount = (type === 'wall') ? 200 : 500;

    voxelMesh = new THREE.InstancedMesh(voxelGeometry, voxelMaterial, maxCount);
    voxelMesh.castShadow = true;
    voxelMesh.receiveShadow = true;

    voxelMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(maxCount * 3), 3);
    voxelMesh.instanceColor.setUsage(THREE.DynamicDrawUsage);

    scene.add(voxelMesh);

    const defaultColor = new THREE.Color(0xd4af37);
    let index = 0;

    if (type === 'wall') {
        for (let x = 0; x < 20; x++) {
            for (let y = 0; y < 10; y++) {
                dummy.position.set(x - 10, y + 0.5, 0);
                dummy.updateMatrix();
                voxelMesh.setMatrixAt(index, dummy.matrix);
                voxelMesh.setColorAt(index, defaultColor);
                voxelPositions.push(dummy.position.clone());
                index++;
            }
        }
    } else if (type === 'pyramid') {
        for (let y = 0; y < 10; y++) {
            const size = 10 - y;
            for (let x = 0; x < size; x++) {
                for (let z = 0; z < size; z++) {
                    dummy.position.set(x - size / 2, y + 0.5, z - size / 2);
                    dummy.updateMatrix();
                    voxelMesh.setMatrixAt(index, dummy.matrix);
                    voxelMesh.setColorAt(index, defaultColor);
                    voxelPositions.push(dummy.position.clone());
                    index++;
                }
            }
        }
    }
    voxelMesh.count = index;
    voxelMesh.instanceMatrix.needsUpdate = true;
    if (voxelMesh.instanceColor) voxelMesh.instanceColor.needsUpdate = true;
}

generateStructure('wall');

// --- AUDIO SETUP ---
const listener = new THREE.AudioListener();
camera.add(listener);

// Unlock the AudioContext on first user gesture
function unlockAudio() {
    if (listener.context.state === 'suspended') {
        listener.context.resume();
    }
}
window.addEventListener('pointerdown', unlockAudio, { once: true });
window.addEventListener('keydown', unlockAudio, { once: true });

const audioLoader = new THREE.AudioLoader();
const base = import.meta.env.BASE_URL;

const sounds = {
    cannon:         null,
    nuke:           null,
    bowling_strike: null,
    pop:            null
};

audioLoader.load(`${base}sounds/cannon.ogg`,         buf => sounds.cannon         = buf);
audioLoader.load(`${base}sounds/nuke.ogg`,           buf => sounds.nuke           = buf);
audioLoader.load(`${base}sounds/bowling_strike.ogg`, buf => sounds.bowling_strike = buf);
audioLoader.load(`${base}sounds/pop.ogg`,            buf => sounds.pop            = buf);

function playSound(key, volume = 0.5) {
    const buffer = sounds[key];
    if (!buffer) return;
    const audio = new THREE.Audio(listener);
    audio.setBuffer(buffer);
    audio.setVolume(volume);
    audio.play();
}

// Play 3D positional sound (attenuates with distance)
function playPositionalSound(key, position, volume = 0.8) {
    const buffer = sounds[key];
    if (!buffer) return;
    const audio = new THREE.PositionalAudio(listener);
    audio.setBuffer(buffer);
    audio.setVolume(volume);
    audio.setRefDistance(5);

    const anchor = new THREE.Object3D();
    anchor.position.copy(position);
    anchor.add(audio);
    scene.add(anchor);

    audio.play();
    audio.onEnded = () => scene.remove(anchor);
}

// Throttle for rapid-fire events
const throttle = (fn, ms) => {
    let last = 0;
    return (...args) => {
        const now = performance.now();
        if (now - last > ms) {
            last = now;
            fn(...args);
        }
    };
};

// --- 5. BUILDING & DESTRUCTION LOGIC ---
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

function updateRaycasterMouse(event) {
    if (isPointerLocked && mouselookEnabled) {
        mouse.set(0, 0);
    } else {
        mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    }
    raycaster.setFromCamera(mouse, camera);
}

function addVoxel(position, colorHex) {
    const snapX = Math.round(position.x);
    const snapY = Math.round(position.y - 0.5) + 0.5;
    const snapZ = Math.round(position.z);

    for (let i = 0; i < voxelPositions.length; i++) {
        const pos = voxelPositions[i];
        if (!pos) continue;
        if (pos.x === snapX && pos.y === snapY && pos.z === snapZ) return;
    }

if (!window.__placeThrottle) {
    window.__placeThrottle = throttle(() => playSound('pop', 0.3), 120);
}
window.__placeThrottle();

    let newIndex = voxelPositions.findIndex(pos => pos === null);
    if (newIndex === -1) newIndex = voxelPositions.length;

    if (newIndex >= voxelMesh.instanceMatrix.count) {
        const oldMesh = voxelMesh;
        const newMax = oldMesh.instanceMatrix.count * 2;
        const newMesh = new THREE.InstancedMesh(voxelGeometry, voxelMaterial, newMax);
        newMesh.castShadow = true;
        newMesh.receiveShadow = true;
        newMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(newMax * 3), 3);
        newMesh.instanceColor.setUsage(THREE.DynamicDrawUsage);

        for (let i = 0; i < oldMesh.count; i++) {
            const matrix = new THREE.Matrix4();
            oldMesh.getMatrixAt(i, matrix);
            newMesh.setMatrixAt(i, matrix);
            const color = new THREE.Color();
            oldMesh.getColorAt(i, color);
            newMesh.setColorAt(i, color);
        }

        newMesh.count = oldMesh.count;
        scene.add(newMesh);
        scene.remove(oldMesh);
        voxelMesh = newMesh;
    }

    dummy.position.set(snapX, snapY, snapZ);
    dummy.updateMatrix();
    voxelMesh.setMatrixAt(newIndex, dummy.matrix);
    voxelMesh.setColorAt(newIndex, new THREE.Color(colorHex));
    voxelPositions[newIndex] = dummy.position.clone();
    voxelMesh.count = Math.max(voxelMesh.count, newIndex + 1);
    voxelMesh.instanceMatrix.needsUpdate = true;
    voxelMesh.instanceColor.needsUpdate = true;
}

function addVoxelChunk(center, sizeX, sizeY, sizeZ, colorHex) {
    const halfX = Math.floor(sizeX / 2);
    const halfZ = Math.floor(sizeZ / 2);

    for (let dx = -halfX; dx <= halfX; dx++) {
        for (let dy = 0; dy < sizeY; dy++) {        // ← starts at 0, grows up
            for (let dz = -halfZ; dz <= halfZ; dz++) {
                addVoxel(
                    new THREE.Vector3(
                        center.x + dx,
                        center.y + dy,
                        center.z + dz
                    ),
                    colorHex
                );
            }
        }
    }
}

function getCameraBuildOrientation() {
    const forwardX = Math.sin(yaw);
    const forwardZ = Math.cos(yaw);
    const faceX = Math.abs(forwardX) > Math.abs(forwardZ);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    return {
        faceX,
        widthSign: faceX ? Math.sign(rightZ) || 1 : Math.sign(rightX) || 1
    };
}

function spawnStructure(type, origin, color) {
    const { faceX, widthSign } = getCameraBuildOrientation();

    if (type === 'wall') {
        for (let x = 0; x < 20; x++) {
            for (let y = 0; y < 10; y++) {
                const offset = (x - 10) * widthSign;
                const position = faceX
                    ? new THREE.Vector3(origin.x, origin.y + y, origin.z + offset)
                    : new THREE.Vector3(origin.x + offset, origin.y + y, origin.z);
                addVoxel(position, color);
            }
        }
    } else if (type === 'pyramid') {
        for (let y = 0; y < 10; y++) {
            const size = 10 - y;
            for (let x = 0; x < size; x++) {
                for (let z = 0; z < size; z++) {
                    const offsetX = (x - Math.floor(size / 2)) * widthSign;
                    const offsetZ = z - Math.floor(size / 2);
                    const position = faceX
                        ? new THREE.Vector3(origin.x + offsetZ, origin.y + y, origin.z + offsetX)
                        : new THREE.Vector3(origin.x + offsetX, origin.y + y, origin.z + offsetZ);
                    addVoxel(position, color);
                }
            }
        }
    } else if (type === 'cube') {
        for (let x = -2; x <= 2; x++)
            for (let y = 0; y < 5; y++)
                for (let z = -2; z <= 2; z++)
                    addVoxel(new THREE.Vector3(origin.x + x, origin.y + y, origin.z + z), color);
    } else if (type === 'tower') {
        for (let x = -1; x <= 1; x++)
            for (let y = 0; y < 15; y++)
                for (let z = -1; z <= 1; z++)
                    addVoxel(new THREE.Vector3(origin.x + x, origin.y + y, origin.z + z), color);
    } else if (type === 'platform') {
        for (let x = -5; x <= 5; x++)
            for (let z = -5; z <= 5; z++)
                addVoxel(new THREE.Vector3(origin.x + x, origin.y, origin.z + z), color);
     } else if (type === 'sphere') {
    const radius = Math.max(brushX, brushY, brushZ);
    console.log('[sphere] spawn at', origin, 'radius', radius);

    // No safety cap — trust the sliders (max is 8 in HTML)
    for (let x = -radius; x <= radius; x++) {
        for (let y = -radius; y <= radius; y++) {
            for (let z = -radius; z <= radius; z++) {
                if (x * x + y * y + z * z <= radius * radius) {
                    addVoxel(
                        new THREE.Vector3(
                            origin.x + x,
                            origin.y + y + radius,
                            origin.z + z
                        ),
                        color
                    );
                }
            }
        }
    }
}
}

// --- PNG TO VOXEL IMPORTER ---
async function importPNG(file) {
    if (!file || file.type !== 'image/png') {
        alert('Please select a PNG image.');
        return;
    }
    const status = document.getElementById('image-status');

    try {
        status.textContent = 'Processing image...';
        const bitmap = await createImageBitmap(file);
        const maxDimension = 64;
        const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
        const width = Math.max(1, Math.round(bitmap.width * scale));
        const height = Math.max(1, Math.round(bitmap.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        context.clearRect(0, 0, width, height);
        context.imageSmoothingEnabled = false;
        context.drawImage(bitmap, 0, 0, width, height);

        const imageData = context.getImageData(0, 0, width, height);
        const pixels = [];

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const index = (y * width + x) * 4;
                const r = imageData.data[index];
                const g = imageData.data[index + 1];
                const b = imageData.data[index + 2];
                const a = imageData.data[index + 3];
                if (a < 16) continue;

                const color = '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
                pixels.push({ x, y, color });
            }
        }

        importedImageVoxels = { width, height, pixels };
        bitmap.close();
        status.textContent = `Loaded: ${width} × ${height} | ${pixels.length} voxels`;
        document.getElementById('build-shape').value = 'image';
    } catch (error) {
        console.error('PNG import failed:', error);
        status.textContent = 'Failed to import image.';
    }
}

function spawnImportedImage(origin) {
    if (!importedImageVoxels) {
        alert('Import a PNG image first.');
        return;
    }
    const { width, height, pixels } = importedImageVoxels;
    const { faceX, widthSign } = getCameraBuildOrientation();

    for (const pixel of pixels) {
        const horizontalOffset = (pixel.x - Math.floor(width / 2)) * widthSign;
        const verticalOffset = height - 1 - pixel.y;
        const position = faceX
            ? new THREE.Vector3(origin.x, origin.y + verticalOffset, origin.z + horizontalOffset)
            : new THREE.Vector3(origin.x + horizontalOffset, origin.y + verticalOffset, origin.z);
        addVoxel(position, pixel.color);
    }

    console.log(`Spawned PNG figure with ${pixels.length} voxels.`);
}

function handleStructurePlacement(event, type) {
    updateRaycasterMouse(event);
    const intersects = raycaster.intersectObjects([voxelMesh, ground].filter(Boolean));
    if (intersects.length === 0) return;

    const intersect = intersects[0];
    let origin;

    if (intersect.object === ground) {
        origin = new THREE.Vector3(
            Math.round(intersect.point.x),
            0.5,
            Math.round(intersect.point.z)
        );
    } else {
        const normal = intersect.face.normal.clone();
        normal.transformDirection(intersect.object.matrixWorld);
        const target = intersect.point.clone().addScaledVector(normal, 0.5);
        origin = new THREE.Vector3(
            Math.round(target.x),
            Math.floor(target.y) + 0.5,
            Math.round(target.z)
        );
    }

    if (type === 'image') {
        spawnImportedImage(origin);
    } else {
        const selectedColor = document.getElementById('color-picker').value;
        spawnStructure(type, origin, selectedColor);
    }
}

function createExplosion(position) {
    const geo = new THREE.SphereGeometry(0.1, 16, 16);
    const mat = new THREE.MeshBasicMaterial({
        color: 0xffaa00, wireframe: true, transparent: true, opacity: 1
    });
    const explosionMesh = new THREE.Mesh(geo, mat);
    explosionMesh.position.copy(position);
    scene.add(explosionMesh);
    activeExplosions.push({
        mesh: explosionMesh, age: 0, maxAge: 0.4, radius: explosionRadius
    });
    cameraShakeIntensity = 0.8;
}

function destroyVoxels(hitPoint) {
    createExplosion(hitPoint);
    playPositionalSound('bowling_strike', hitPoint, 0.6);

    for (let i = 0; i < voxelMesh.count; i++) {
        const position = voxelPositions[i];
        if (!position) continue;

        const matrix = new THREE.Matrix4();
        voxelMesh.getMatrixAt(i, matrix);
        const quaternion = new THREE.Quaternion();
        const scale = new THREE.Vector3();
        matrix.decompose(new THREE.Vector3(), quaternion, scale);

        if (scale.x === 0) continue;

        const distance = hitPoint.distanceTo(position);

        if (distance < explosionRadius) {
            const debrisColor = new THREE.Color();
            if (voxelMesh.instanceColor) {
                const r = voxelMesh.instanceColor.array[i * 3];
                const g = voxelMesh.instanceColor.array[i * 3 + 1];
                const b = voxelMesh.instanceColor.array[i * 3 + 2];
                debrisColor.setRGB(r, g, b);
            }

            scale.set(0, 0, 0);
            matrix.compose(position, quaternion, scale);
            voxelMesh.setMatrixAt(i, matrix);
            voxelPositions[i] = null;

            const debrisMat = new THREE.MeshStandardMaterial({
                color: 0xffffff, roughness: 0.7,
                transparent: true, opacity: 1, depthWrite: false
            });
            debrisMat.color.copy(debrisColor);

            const debrisMesh = new THREE.Mesh(voxelGeometry, debrisMat);
            debrisMesh.castShadow = true;
            debrisMesh.receiveShadow = true;
            debrisMesh.position.copy(position);
            scene.add(debrisMesh);

            const debrisBody = new CANNON.Body({
                mass: 1,
                shape: new CANNON.Box(new CANNON.Vec3(0.5, 0.5, 0.5)),
                position: new CANNON.Vec3(position.x, position.y, position.z),
            });

            const forceDir = position.clone().sub(hitPoint).normalize();
            const force = new CANNON.Vec3(forceDir.x * 12, forceDir.y * 12 + 3, forceDir.z * 12);
            debrisBody.applyImpulse(force, debrisBody.position);

            world.addBody(debrisBody);
            activeDebris.push({ mesh: debrisMesh, body: debrisBody, age: 0 });
        }
    }
    voxelMesh.instanceMatrix.needsUpdate = true;
}

// Convert a single voxel (by index) into physics debris.
function convertVoxelToDebris(index) {
    const position = voxelPositions[index];
    if (!position) return;

    const debrisColor = new THREE.Color();
    if (voxelMesh.instanceColor) {
        const r = voxelMesh.instanceColor.array[index * 3];
        const g = voxelMesh.instanceColor.array[index * 3 + 1];
        const b = voxelMesh.instanceColor.array[index * 3 + 2];
        debrisColor.setRGB(r, g, b);
    }

    const matrix = new THREE.Matrix4();
    voxelMesh.getMatrixAt(index, matrix);
    const q = new THREE.Quaternion();
    matrix.decompose(new THREE.Vector3(), q, new THREE.Vector3());
    matrix.compose(position, q, new THREE.Vector3(0, 0, 0));
    voxelMesh.setMatrixAt(index, matrix);
    voxelPositions[index] = null;
if (!window.__eraseThrottle) {
    window.__eraseThrottle = throttle(() => playSound('bowling_strike', 0.3), 120);
}
window.__eraseThrottle();
    voxelMesh.instanceMatrix.needsUpdate = true;

    const debrisMat = new THREE.MeshStandardMaterial({
        color: 0xffffff, roughness: 0.7,
        transparent: true, opacity: 1, depthWrite: false
    });
    debrisMat.color.copy(debrisColor);

    const debrisMesh = new THREE.Mesh(voxelGeometry, debrisMat);
    debrisMesh.castShadow = true;
    debrisMesh.receiveShadow = true;
    debrisMesh.position.copy(position);
    scene.add(debrisMesh);

    const debrisBody = new CANNON.Body({
        mass: 1,
        shape: new CANNON.Box(new CANNON.Vec3(0.5, 0.5, 0.5)),
        position: new CANNON.Vec3(position.x, position.y, position.z)
    });
    debrisBody.applyImpulse(
        new CANNON.Vec3(
            (Math.random() - 0.5) * 2,
            3,
            (Math.random() - 0.5) * 2
        ),
        debrisBody.position
    );
    world.addBody(debrisBody);
    activeDebris.push({ mesh: debrisMesh, body: debrisBody, age: 0 });
}

// Find the closest voxel and convert it to debris.
function eraseSingleVoxel(hitPoint) {
    let closestIndex = -1;
    let closestDist = Infinity;

    for (let i = 0; i < voxelMesh.count; i++) {
        const pos = voxelPositions[i];
        if (!pos) continue;
        const d = hitPoint.distanceTo(pos);
        if (d < 0.8 && d < closestDist) {
            closestDist = d;
            closestIndex = i;
        }
    }

    if (closestIndex === -1) return;
    convertVoxelToDebris(closestIndex);
}

// Brush-aware erase: removes all voxels inside an X×Y×Z box around center.
function eraseVoxelArea(center, sizeX, sizeY, sizeZ) {
    const halfX = Math.floor(sizeX / 2);
    const halfY = Math.floor(sizeY / 2);
    const halfZ = Math.floor(sizeZ / 2);

    for (let i = 0; i < voxelMesh.count; i++) {
        const pos = voxelPositions[i];
        if (!pos) continue;

        if (
            Math.abs(pos.x - center.x) <= halfX + 0.5 &&
            Math.abs(pos.y - center.y) <= halfY + 0.5 &&
            Math.abs(pos.z - center.z) <= halfZ + 0.5
        ) {
            convertVoxelToDebris(i);
        }
    }
}

// --- NUKE SYSTEM ---
function launchNuke(target) {
    if (nukeOnCooldown) return;

    nukeOnCooldown = true;
    const nukeOption = document.querySelector('#tool-select option[value="nuke"]');
    if (nukeOption) nukeOption.textContent = 'Nuke (In progress...)';

    const nuke = new THREE.Group();

    const bodyMaterial = new THREE.MeshStandardMaterial({
        color: 0x303030, metalness: 0.7, roughness: 0.3
    });
    const noseMaterial = new THREE.MeshStandardMaterial({
        color: 0xff3300, emissive: 0x661100
    });

    const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.3, 1.5, 12),
        bodyMaterial
    );
    const nose = new THREE.Mesh(
        new THREE.ConeGeometry(0.3, 0.7, 12),
        noseMaterial
    );

    nose.rotation.z = Math.PI;
    nose.position.y = -1.1;
    body.castShadow = true;
    nose.castShadow = true;

    nuke.add(body);
    nuke.add(nose);
    nuke.position.set(target.x, target.y + NUKE_FALL_HEIGHT, target.z);
    scene.add(nuke);

    activeNukes.push({
        mesh: nuke,
        target: target.clone(),
        phase: 'falling',
        timer: 0
    });

    playSound('nuke', 0.8);
}

function impactNuke(nuke) {
    scene.remove(nuke.mesh);
    nuke.mesh.traverse(child => {
        if (child.isMesh) {
            child.geometry.dispose();
            child.material.dispose();
        }
    });

    const previousRadius = explosionRadius;
    explosionRadius = NUKE_RADIUS;
    destroyVoxels(nuke.target);
    explosionRadius = previousRadius;

    const explosion = activeExplosions[activeExplosions.length - 1];
    if (explosion) explosion.maxAge = 2.5;

    cameraShakeIntensity = 2.5;
    nuke.phase = 'impact';
    nuke.timer = 0;
    playPositionalSound('bowling_strike', nuke.target, 1.0);
}

// --- 6. INPUT HANDLING ---
window.addEventListener('mousedown', (event) => {
    if (event.target.id !== 'c' && event.target.tagName !== 'CANVAS') return;
    if (event.button !== 0) return;

    const activeTool = document.getElementById('tool-select').value;
    const buildShape = document.getElementById('build-shape').value;

    if (activeTool === 'build') {
        if (keys['shift'] && buildShape === 'voxel') {
            isErasing = true;
            updateRaycasterMouse(event);
            const hit = raycaster.intersectObject(voxelMesh);
            if (hit.length > 0) {
                eraseVoxelArea(hit[0].point, brushX, brushY, brushZ);
            }
            return;
        }

        if (buildShape === 'voxel') {
            handleBuildClick(event);
        } else {
            handleStructurePlacement(event, buildShape);
        }
    } else {
        updateRaycasterMouse(event);

        if (activeTool === 'nuke') {
            if (nukeOnCooldown) return;
            const intersects = raycaster.intersectObjects([voxelMesh, ground].filter(Boolean));
            if (intersects.length > 0) launchNuke(intersects[0].point);
        } else if (activeTool === 'cannon') {
            const sphereGeo = new THREE.SphereGeometry(0.4, 16, 16);
            const sphereMat = new THREE.MeshStandardMaterial({ color: 0xff3300, emissive: 0xaa1100 });
            const projectileMesh = new THREE.Mesh(sphereGeo, sphereMat);
            projectileMesh.castShadow = true;
            scene.add(projectileMesh);

            const projectileBody = new CANNON.Body({
                mass: 5,
                shape: new CANNON.Sphere(0.4),
                position: new CANNON.Vec3(camera.position.x, camera.position.y, camera.position.z)
            });

            const shootDir = raycaster.ray.direction.clone().normalize();
            const force = 120;
            projectileBody.applyImpulse(
                new CANNON.Vec3(shootDir.x * force, shootDir.y * force, shootDir.z * force)
            );

            world.addBody(projectileBody);
            activeProjectiles.push({ mesh: projectileMesh, body: projectileBody });
            playSound('cannon', 0.6);
        } else if (activeTool === 'laser') {
            const intersects = raycaster.intersectObject(voxelMesh);
            if (intersects.length > 0) destroyVoxels(intersects[0].point);
        }
    }
});

window.addEventListener('mouseup', () => {
    isErasing = false;
});

function handleBuildClick(event) {
    updateRaycasterMouse(event);
    const intersects = raycaster.intersectObjects([voxelMesh, ground].filter(Boolean));
    if (intersects.length === 0) return;

    const intersect = intersects[0];

    if (keys['shift'] && intersect.object === voxelMesh) {
        eraseSingleVoxel(intersect.point);
        return;
    }

    let targetPos;
    if (intersect.object === ground) {
        targetPos = new THREE.Vector3(
            Math.round(intersect.point.x),
            0.5,
            Math.round(intersect.point.z)
        );
    } else {
        const instanceMatrix = new THREE.Matrix4();
        voxelMesh.getMatrixAt(intersect.instanceId, instanceMatrix);
        const voxelCenter = new THREE.Vector3().setFromMatrixPosition(instanceMatrix);
        voxelCenter.applyMatrix4(voxelMesh.matrixWorld);

        const normal = intersect.face.normal.clone();
        normal.transformDirection(instanceMatrix);
        normal.transformDirection(voxelMesh.matrixWorld);

        targetPos = voxelCenter.add(normal);
    }

    const selectedColor = document.getElementById('color-picker').value;

    if (brushX > 1 || brushY > 1 || brushZ > 1) {
        addVoxelChunk(targetPos, brushX, brushY, brushZ, selectedColor);
    } else {
        addVoxel(targetPos, selectedColor);
    }
}

function computeBuildTarget(event) {
    updateRaycasterMouse(event);
    const intersects = raycaster.intersectObjects([voxelMesh, ground].filter(Boolean));
    if (intersects.length === 0) return null;

    const intersect = intersects[0];

    if (intersect.object === ground) {
        return new THREE.Vector3(
            Math.round(intersect.point.x),
            0.5,
            Math.round(intersect.point.z)
        );
    }

    const instanceMatrix = new THREE.Matrix4();
    voxelMesh.getMatrixAt(intersect.instanceId, instanceMatrix);
    const voxelCenter = new THREE.Vector3().setFromMatrixPosition(instanceMatrix);
    voxelCenter.applyMatrix4(voxelMesh.matrixWorld);

    const normal = intersect.face.normal.clone();
    normal.transformDirection(instanceMatrix);
    normal.transformDirection(voxelMesh.matrixWorld);

    // One voxel outward from the hit face surface
    const surface = voxelCenter.clone().addScaledVector(normal, 0.5);

    // Snap to voxel center
    return new THREE.Vector3(
        Math.round(surface.x),
        Math.round(surface.y - 0.5) + 0.5,
        Math.round(surface.z)
    );
}

// --- 7. UI EVENT LISTENERS ---
document.getElementById('radius-slider').addEventListener('input', (e) => {
    explosionRadius = parseFloat(e.target.value);
    document.getElementById('radius-val').innerText = explosionRadius.toFixed(1);
});

const imageUpload = document.getElementById('image-upload');
if (imageUpload) {
    imageUpload.addEventListener('change', async (event) => {
        const file = event.target.files[0];
        if (file) await importPNG(file);
    });
}

const toolSelect = document.getElementById('tool-select');
const buildOptions = document.getElementById('build-options');

function updateToolOptions() {
    const brushGroup = document.getElementById('brush-size-group');
    const shapeVal = document.getElementById('build-shape').value;
    brushGroup.style.display =
        (toolSelect.value === 'build' && shapeVal === 'voxel') ? 'block' : 'none';

    buildOptions.style.display =
        toolSelect.value === 'build' ? 'flex' : 'none';

    nukeRadiusContainer.style.display =
        toolSelect.value === 'nuke' ? 'block' : 'none';

    if (toolSelect.value !== 'build' || document.getElementById('build-shape').value !== 'voxel') {
        previewMesh.visible = false;
    }
}

toolSelect.addEventListener('change', updateToolOptions);

document.getElementById('build-shape').addEventListener('change', () => {
    if (document.getElementById('build-shape').value !== 'voxel') {
        previewMesh.visible = false;
    }
    const brushGroup = document.getElementById('brush-size-group');
    const shapeVal = document.getElementById('build-shape').value;
    brushGroup.style.display =
        (toolSelect.value === 'build' && shapeVal === 'voxel') ? 'block' : 'none';
});

updateToolOptions();

document.getElementById('btn-reset').addEventListener('click', () => {
    previewMesh.visible = false;
    voxelPositions = [];

    if (voxelMesh) {
        voxelMesh.count = 0;
        voxelMesh.instanceMatrix.needsUpdate = true;
    }

    activeDebris.forEach(debris => {
        scene.remove(debris.mesh);
        world.removeBody(debris.body);
        debris.mesh.material.dispose();
    });
    activeDebris = [];
});

// --- 8. ANIMATION LOOP ---
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);

    const delta = clock.getDelta();

    updateCameraMovement(delta);
    world.step(1 / 60, delta, 3);

    // Update falling nukes
    for (let i = activeNukes.length - 1; i >= 0; i--) {
        const nuke = activeNukes[i];

        if (nuke.phase === 'falling') {
            nuke.mesh.position.y -= NUKE_FALL_SPEED * delta;
            if (nuke.mesh.position.y <= nuke.target.y + 1.7) {
                impactNuke(nuke);
            }
        } else if (nuke.phase === 'impact') {
            nuke.timer += delta;
            if (nuke.timer >= 2.5) {
                activeNukes.splice(i, 1);
                nukeOnCooldown = false;
                const nukeOption = document.querySelector('#tool-select option[value="nuke"]');
                if (nukeOption) nukeOption.textContent = 'Nuke';
            }
        }
    }

    // Sync debris
    for (let i = activeDebris.length - 1; i >= 0; i--) {
        const debris = activeDebris[i];
        debris.mesh.position.copy(debris.body.position);
        debris.mesh.quaternion.copy(debris.body.quaternion);

        debris.age += delta;
        const fade = Math.max(0, 1 - debris.age / DEBRIS_LIFETIME);
        debris.mesh.material.opacity = fade;

        if (debris.age >= DEBRIS_LIFETIME || debris.body.position.y < -10) {
            scene.remove(debris.mesh);
            world.removeBody(debris.body);
            debris.mesh.material.dispose();
            activeDebris.splice(i, 1);
        }
    }

    // Sync projectiles + collisions
    for (let i = activeProjectiles.length - 1; i >= 0; i--) {
        const proj = activeProjectiles[i];
        proj.mesh.position.copy(proj.body.position);
        let hasHit = false;

        for (let j = 0; j < voxelPositions.length; j++) {
            const voxelPos = voxelPositions[j];
            if (!voxelPos) continue;
            const dx = Math.abs(proj.mesh.position.x - voxelPos.x);
            const dy = Math.abs(proj.mesh.position.y - voxelPos.y);
            const dz = Math.abs(proj.mesh.position.z - voxelPos.z);

            if (dx < 0.9 && dy < 0.9 && dz < 0.9) {
                destroyVoxels(proj.mesh.position.clone());
                hasHit = true;
                break;
            }
        }

        if (hasHit || proj.body.position.y < -5 || proj.body.position.length() > 100) {
            scene.remove(proj.mesh);
            world.removeBody(proj.body);
            activeProjectiles.splice(i, 1);
        }
    }

    // Animate explosions
    for (let i = activeExplosions.length - 1; i >= 0; i--) {
        const exp = activeExplosions[i];
        exp.age += delta;
        const progress = exp.age / exp.maxAge;
        exp.mesh.scale.setScalar(progress * exp.radius * 2.5);
        exp.mesh.material.opacity = 1 - progress;
        if (progress >= 1) {
            scene.remove(exp.mesh);
            activeExplosions.splice(i, 1);
        }
    }

    if (cameraShakeIntensity > 0.01) {
        camera.position.x += (Math.random() - 0.5) * cameraShakeIntensity;
        camera.position.y += (Math.random() - 0.5) * cameraShakeIntensity;
        cameraShakeIntensity *= 0.85;
    }

    renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});