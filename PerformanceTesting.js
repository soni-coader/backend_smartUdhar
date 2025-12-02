import http from 'k6/http';
import { sleep } from 'k6';

export const options = {
  vus: 100,
  duration: '10s',
  cloud: {
    projectID: 5865169,
    name: 'Test (28/11/2025-17:18:41)'
  }
};

export default function () {
  const url = 'http://localhost:5000/store-auth/login-otp';

  const payload = JSON.stringify({
    mobile: "7234567890",
    roles: "store"
  });

  const params = {
    headers: {
      "accept": "application/json",
      "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJfaWQiOiI2OGU2MzAyYTYwMTFiOGZkZTJmMTU2YWMiLCJpYXQiOjE3NjMwOTcxMzAsImV4cCI6MTc2MzEwNDMzMH0.ctlQae6I4nf-4L-R6rm29HVjhADpq7KNuUTTDQg6pMA",
      "Content-Type": "application/json"
    }
  };

  http.post(url, payload, params);

  sleep(1);
}
