import http from 'k6/http';
import { check, sleep } from 'k6';
import { SharedArray } from 'k6/data';

// Leemos el archivo CSV y lo guardamos en una variable
const users = new SharedArray('users', function () {
  return open('./data/usuarios.csv') // Leemos el archivo CSV como texto
    .split('\n') // Separamos las filas por línea
    .slice(1) // Eliminamos la cabecera
    .map((line) => {
      const [username, passwd] = line.split(','); // Separamos cada línea por coma
      return { username, passwd }; // Devolvemos el objeto con los datos
    });
});

export let options = {
  vus: 20, // 20 usuarios virtuales (para alcanzar los 20 TPS)
  duration: '1m', // Duración de la prueba
  thresholds: {
    'http_req_duration': ['p(95)<1500'], // El 95% de las peticiones deben tener un tiempo de respuesta menor a 1.5 segundos
    'http_req_failed': ['rate<0.03'], // La tasa de error debe ser menor al 3%
  },
};

export default function () {
  // Obtener un usuario aleatorio del archivo CSV
  const user = users[Math.floor(Math.random() * users.length)];

  const url = 'https://fakestoreapi.com/auth/login'; // Asegúrate de reemplazar con el URL correcto de tu servicio

  const payload = JSON.stringify({
    username: user.username.trim(),
    password: user.passwd.trim(),
  });

  const headers = {
    'Content-Type': 'application/json',
  };

    // Imprimir el cuerpo de la solicitud antes de enviarla
  //console.log(`Payload: ${JSON.stringify(payload).trim()}`);


  // Realizamos la petición HTTP POST
  const res = http.post(url, payload, { headers });

  // Verificamos que el status de la respuesta sea 201 Creado
  check(res, {
    'is status 201': (r) => r.status === 201,
  });

  // Hacemos una pausa entre peticiones (simula el comportamiento del usuario real)
  sleep(1); // Sleep por 1 segundo para simular un intervalo real entre las solicitudes
}
