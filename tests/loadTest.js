import http from "k6/http";
import { check, sleep } from "k6";
import { SharedArray } from "k6/data";

// Configuración por entorno
const BASE_URL = __ENV.BASE_URL || "https://fakestoreapi.com";
const LOGIN_PATH = __ENV.LOGIN_PATH || "/auth/login";

// Status esperado (por defecto 200 )
const EXPECTED_STATUS = Number(__ENV.EXPECTED_STATUS || 200);

// Ruta del CSV
const USERS_CSV_PATH = __ENV.USERS_CSV_PATH || "./data/usuarios.csv";

const users = new SharedArray("users", function () {
  return open(USERS_CSV_PATH)
    .split("\n")
    .slice(1) // sin header
    .map((line) => line.trim())
    .filter((line) => line.length > 0) // evita líneas vacías
    .map((line) => {
      const [username, passwd] = line.split(",");
      return {
        username: (username || "").trim(),
        passwd: (passwd || "").trim(),
      };
    })
    .filter((u) => u.username && u.passwd); // evita usuarios inválidos
});

// Ramp-up / stages + thresholds
export const options = {
  stages: [
    { duration: "20s", target: 5 },
    { duration: "20s", target: 20 },
    { duration: "20s", target: 20 },
    { duration: "20s", target: 0 },
  ],
  thresholds: {
    http_req_duration: ["p(95)<1500"],
    http_req_failed: ["rate<0.03"],
    checks: ["rate>0.97"],
  },
};

export default function () {
  if (!users.length) {
    throw new Error(
      `No hay usuarios válidos en el CSV: ${USERS_CSV_PATH}. Revisa formato y filas vacías.`
    );
  }

  const user = users[Math.floor(Math.random() * users.length)];
  const url = `${BASE_URL}${LOGIN_PATH}`;

  const payload = JSON.stringify({
    username: user.username,
    password: user.passwd,
  });

  const res = http.post(url, payload, {
    headers: { "Content-Type": "application/json" },
  });

  // Check alineado al status real esperado (por defecto 200)
  check(res, {
    [`status is ${EXPECTED_STATUS}`]: (r) => r.status === EXPECTED_STATUS,
  });

  sleep(1);
}
