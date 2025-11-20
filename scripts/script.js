import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// =============================================================
// 1. Настройка сцены
// =============================================================
const canvas = document.querySelector('#webgl-solar');
const scene = new THREE.Scene();

// Загрузчик текстур
const textureLoader = new THREE.TextureLoader();

// Добавляем звездный фон (CubeTexture было бы лучше, но сделаем простой сферы)
const starGeometry = new THREE.BufferGeometry();
const starCount = 5000;
const starPos = new Float32Array(starCount * 3);
for(let i=0; i<starCount*3; i++) {
    starPos[i] = (Math.random() - 0.5) * 400; // Разброс звезд
}
starGeometry.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
const starMaterial = new THREE.PointsMaterial({color: 0xffffff, size: 0.1});
const stars = new THREE.Points(starGeometry, starMaterial);
scene.add(stars);

const sizes = {
    width: window.innerWidth,
    height: window.innerHeight
};

const camera = new THREE.PerspectiveCamera(45, sizes.width / sizes.height, 0.1, 1000);
camera.position.set(0, 40, 60); // Вид сверху-сбоку
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true
});
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.maxDistance = 200;

// =============================================================
// 2. Создание объектов
// =============================================================

// --- СОЛНЦЕ ---
const sunGeometry = new THREE.SphereGeometry(4, 32, 32);
const sunMaterial = new THREE.MeshBasicMaterial({
    color: 0xffdd00, // Желтый
});
const sun = new THREE.Mesh(sunGeometry, sunMaterial);
scene.add(sun);

// Источник света внутри Солнца
const sunLight = new THREE.PointLight(0xffffff, 2, 300); // Белый свет, интенсивность 2, дистанция 300
scene.add(sunLight);
// Добавим немного окружающего света, чтобы тени не были абсолютно черными
scene.add(new THREE.AmbientLight(0x333333));


// --- ПЛАНЕТЫ ---
// Данные о планетах. Масштабы не 1:1, а подобраны для красивой картинки.
// textures: используем надежные ссылки с imgur (загруженные сообществом three.js)
const planetsData = [
    { name: "Mercury", radius: 0.8, dist: 7, speed: 0.02, color: 0xafbfdd, texture: 'https://upload.wikimedia.org/wikipedia/commons/3/30/Mercury_in_color_-_Prockter07_centered.jpg' }, // Ссылка для примера, лучше заменить на бесшовную
    { name: "Venus", radius: 1.2, dist: 10, speed: 0.015, color: 0xd3a567, texture: null },
    { name: "Earth", radius: 1.3, dist: 14, speed: 0.01, color: 0x2233ff, texture: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/Earth_to_Sky_Texture.jpg/1200px-Earth_to_Sky_Texture.jpg' },
    { name: "Mars", radius: 0.9, dist: 18, speed: 0.008, color: 0xdd4422, texture: null },
    { name: "Jupiter", radius: 2.5, dist: 26, speed: 0.004, color: 0xdcb68a, texture: null },
    { name: "Saturn", radius: 2.2, dist: 35, speed: 0.003, color: 0xfbe29d, hasRing: true },
    { name: "Uranus", radius: 1.6, dist: 44, speed: 0.002, color: 0x88ffff, texture: null },
    { name: "Neptune", radius: 1.5, dist: 52, speed: 0.001, color: 0x3344ff, texture: null }
];

const planetsMeshes = []; // Сюда будем складывать готовые объекты

// Функция создания планеты
const createPlanet = (data) => {
    // 1. Создаем контейнер (Pivot), чтобы вращать планету вокруг солнца
    // Это "невидимая палка", один конец в центре солнца, на другом - планета
    const orbitGroup = new THREE.Group();
    scene.add(orbitGroup);

    // 2. Сама планета
    const geometry = new THREE.SphereGeometry(data.radius, 32, 32);
    
    // Если есть текстура - грузим, если нет - просто цвет
    let material;
    if(data.texture) {
         // Для простоты примера используем цвет, чтобы не зависеть от внешних URL, которые часто "умирают"
         // Но я оставлю логику для текстур закомментированной ниже
         material = new THREE.MeshStandardMaterial({ color: data.color });
    } else {
        material = new THREE.MeshStandardMaterial({ 
            color: data.color,
            roughness: 0.7,
        });
    }

    const planet = new THREE.Mesh(geometry, material);
    planet.position.x = data.dist; // Сдвигаем по оси X на расстояние орбиты
    
    // Добавляем планету в её орбитальную группу
    orbitGroup.add(planet);

    // 3. Орбита (Линия пути)
    const orbitGeometry = new THREE.RingGeometry(data.dist - 0.05, data.dist + 0.05, 64);
    const orbitMaterial = new THREE.MeshBasicMaterial({ 
        color: 0xffffff, 
        opacity: 0.1, 
        transparent: true, 
        side: THREE.DoubleSide 
    });
    const orbitLine = new THREE.Mesh(orbitGeometry, orbitMaterial);
    orbitLine.rotation.x = Math.PI * 0.5; // Поворачиваем, чтобы лежала горизонтально
    scene.add(orbitLine); // Орбиту добавляем отдельно в сцену, она не должна вращаться

    // 4. Кольца Сатурна (Опционально)
    if (data.hasRing) {
        const ringGeo = new THREE.RingGeometry(data.radius + 0.5, data.radius + 2.5, 32);
        const ringMat = new THREE.MeshStandardMaterial({ 
            color: 0xaaaaaa, 
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.6
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = Math.PI * 0.5; // Поворачиваем
        ring.rotation.y = Math.PI * 0.1; // Немного наклоняем для красоты
        planet.add(ring); // Прикрепляем кольцо к планете
    }

    // Сохраняем ссылки, чтобы анимировать
    planetsMeshes.push({
        mesh: planet,
        group: orbitGroup,
        speed: data.speed,
        selfRotation: Math.random() * 0.02 + 0.005, // Случайная скорость вращения вокруг оси
        dist: data.dist
    });
};

// Генерируем все планеты
planetsData.forEach(data => createPlanet(data));


// =============================================================
// 3. Анимация
// =============================================================
const clock = new THREE.Clock();

const animate = () => {
    const elapsedTime = clock.getElapsedTime();

    // Вращаем Солнце
    sun.rotation.y = elapsedTime * 0.05;

    // Вращаем планеты
    planetsMeshes.forEach(obj => {
        // Вращение вокруг Солнца (по орбите)
        obj.group.rotation.y = elapsedTime * obj.speed * 5; // * 5 чтобы не ждать год :)

        // Вращение вокруг своей оси
        obj.mesh.rotation.y += obj.selfRotation;
    });

    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
};

animate();

// =============================================================
// 4. Ресайз
// =============================================================
window.addEventListener('resize', () => {
    sizes.width = window.innerWidth;
    sizes.height = window.innerHeight;

    camera.aspect = sizes.width / sizes.height;
    camera.updateProjectionMatrix();

    renderer.setSize(sizes.width, sizes.height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});