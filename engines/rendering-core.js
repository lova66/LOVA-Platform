(function (root, factory) {
  const api = factory(root && root.LOVA_GEOMETRY, root && root.LOVA_MESH);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.LOVA_RENDERING = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (G, M) {
  "use strict";
  if (!G || !M) throw new Error("Geometry and mesh cores must load first");

  function parseColor(value) {
    const hex = String(value || "#B8B8B8").replace("#", "");
    if (hex.length !== 6) throw new TypeError("Color must be six-digit hex");
    const result = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16));
    if (result.some(n => !Number.isFinite(n))) throw new TypeError("Invalid color");
    return result;
  }

  function createScene(options = {}) {
    const background = options.background || "#F2EFE8";
    parseColor(background);
    const objects = [];
    const lights = [{ direction: G.normalize({ x: -0.5, y: -1, z: -0.7 }), intensity: 0.85 }];
    let camera = {
      position: { x: 4, y: 3, z: 6 },
      target: { x: 0, y: 0, z: 0 },
      up: { x: 0, y: 1, z: 0 },
      fov: 48,
      near: 0.1
    };

    function addMesh(input = {}) {
      const id = String(input.id || "").trim();
      if (!id || objects.some(item => item.id === id)) throw new Error("Unique object id required");
      const transform = input.transform || {};
      const material = input.material || {};
      const item = {
        id,
        name: String(input.name || "Mesh"),
        geometry: M.validate(input.geometry),
        transform: {
          translate: G.vector(transform.translate || { x: 0, y: 0, z: 0 }),
          rotate: G.vector(transform.rotate || { x: 0, y: 0, z: 0 }),
          scale: G.vector(transform.scale || { x: 1, y: 1, z: 1 })
        },
        material: {
          color: parseColor(material.color || "#B8B8B8"),
          roughness: Math.max(0, Math.min(1, Number(material.roughness ?? 0.7)))
        }
      };
      objects.push(item);
      return JSON.parse(JSON.stringify(item));
    }

    function setCamera(patch = {}) {
      camera = { ...camera, ...patch };
      camera.position = G.vector(camera.position);
      camera.target = G.vector(camera.target);
      camera.up = G.vector(camera.up);
      if (!(camera.fov > 1 && camera.fov < 150) || !(camera.near > 0)) {
        throw new RangeError("Invalid camera projection");
      }
      return JSON.parse(JSON.stringify(camera));
    }

    function addDirectionalLight(input = {}) {
      const direction = input.direction || { x: -1, y: -2, z: -1 };
      const intensity = Number(input.intensity ?? 0.8);
      if (!Number.isFinite(intensity) || intensity < 0 || intensity > 4) {
        throw new RangeError("Light intensity must be 0..4");
      }
      lights.push({ direction: G.normalize(direction), intensity });
      return lights.length - 1;
    }

    function render(options = {}) {
      const width = Math.floor(Number(options.width || 320));
      const height = Math.floor(Number(options.height || 240));
      if (width < 16 || height < 16 || width > 768 || height > 768) {
        throw new RangeError("Render dimensions must be 16..768");
      }

      const bg = parseColor(background);
      const pixels = new Uint8ClampedArray(width * height * 4);
      const depth = new Float64Array(width * height);
      depth.fill(Infinity);
      for (let i = 0; i < width * height; i += 1) {
        pixels[i * 4] = bg[0];
        pixels[i * 4 + 1] = bg[1];
        pixels[i * 4 + 2] = bg[2];
        pixels[i * 4 + 3] = 255;
      }

      const forward = G.normalize(G.subtract(camera.target, camera.position));
      const right = G.normalize(G.cross(forward, camera.up));
      const up = G.normalize(G.cross(right, forward));
      const focal = 0.5 * height / Math.tan(camera.fov * Math.PI / 360);
      function project(point) {
        const relative = G.subtract(point, camera.position);
        const z = G.dot(relative, forward);
        if (z < camera.near) return null;
        return {
          x: width / 2 + G.dot(relative, right) * focal / z,
          y: height / 2 - G.dot(relative, up) * focal / z,
          z
        };
      }
      function edge(a, b, x, y) {
        return (x - a.x) * (b.y - a.y) - (y - a.y) * (b.x - a.x);
      }
      function paintTriangle(points, rgb) {
        const a = points[0], b = points[1], c = points[2];
        const area = edge(a, b, c.x, c.y);
        if (Math.abs(area) < 1e-8) return;
        const minX = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x)));
        const maxX = Math.min(width - 1, Math.ceil(Math.max(a.x, b.x, c.x)));
        const minY = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y)));
        const maxY = Math.min(height - 1, Math.ceil(Math.max(a.y, b.y, c.y)));
        for (let y = minY; y <= maxY; y += 1) {
          for (let x = minX; x <= maxX; x += 1) {
            const px = x + 0.5, py = y + 0.5;
            const wa = edge(b, c, px, py) / area;
            const wb = edge(c, a, px, py) / area;
            const wc = 1 - wa - wb;
            if (wa < -1e-8 || wb < -1e-8 || wc < -1e-8) continue;
            const z = 1 / (wa / a.z + wb / b.z + wc / c.z);
            const index = y * width + x;
            if (z >= depth[index]) continue;
            depth[index] = z;
            const offset = index * 4;
            pixels[offset] = rgb[0];
            pixels[offset + 1] = rgb[1];
            pixels[offset + 2] = rgb[2];
            pixels[offset + 3] = 255;
          }
        }
      }

      let triangles = 0;
      for (const object of objects) {
        const vertices = object.geometry.vertices.map(point => G.transform(point, object.transform));
        for (const face of object.geometry.faces) {
          for (let k = 1; k < face.length - 1; k += 1) {
            const ids = [face[0], face[k], face[k + 1]];
            const points = ids.map(index => project(vertices[index]));
            if (points.some(point => point === null)) continue;
            const normal = G.normalize(G.cross(
              G.subtract(vertices[ids[1]], vertices[ids[0]]),
              G.subtract(vertices[ids[2]], vertices[ids[0]])
            ));
            let intensity = 0.2;
            for (const light of lights) {
              intensity += light.intensity * Math.max(0, G.dot(normal, G.scale(light.direction, -1)));
            }
            intensity = Math.min(1.35, intensity);
            const rgb = object.material.color.map(value => Math.min(255, Math.round(value * intensity)));
            paintTriangle(points, rgb);
            triangles += 1;
          }
        }
      }

      let shadedPixels = 0;
      for (let i = 0; i < depth.length; i += 1) if (depth[i] < Infinity) shadedPixels += 1;
      return {
        width,
        height,
        pixels,
        statistics: { objects: objects.length, triangles, shadedPixels },
        background
      };
    }

    return Object.freeze({ addMesh, setCamera, addDirectionalLight, render });
  }

  return Object.freeze({ version: "1.0.0", createScene });
});
